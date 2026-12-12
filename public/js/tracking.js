import {
  $,
  $$,
  api,
  authReady,
  copyText,
  escapeHtml,
  flash,
  fmtDate,
  fmtDateTime,
  fmtDay,
  fmtTime,
  icon,
  initTrackingForm,
  normalizeNumber,
  renderRecentChips,
  statusClass,
  toast
} from './common.js';

const root = $('[data-track-root]');
const form = $('[data-track-form]');
const recentChips = $('[data-track-recent]');
const dateInput = form?.querySelector('input[name="date"]');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let latest = null;
let lastQuery = null;

const tracker = initTrackingForm({
  form,
  tabs: $$('[data-track-tab]'),
  errorEl: $('[data-track-error]'),
  dateWrap: $('[data-pod-date]'),
  onSubmit({ mode, number, date }) {
    runSearch({ mode, number, date }, { updateUrl: true, scroll: true });
  }
});

/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

const HEADLINES = {
  delivered: 'Delivered successfully',
  out_for_delivery: 'Arriving today',
  in_transit: 'Your package is on the way',
  label_created: 'Label created and ready'
};

const STEP_ICONS = {
  label: 'tag',
  picked_up: 'box',
  in_transit: 'truck',
  out_for_delivery: 'truck',
  delivered: 'check'
};

const EVENT_ICONS = {
  label: 'tag',
  picked: 'box',
  arrived: 'pin',
  departed: 'truck',
  out: 'truck',
  delivered: 'check'
};

function renderLoading() {
  root.innerHTML = `
    <div class="skeleton-card" aria-hidden="true">
      <div class="sk sk--pill"></div>
      <div class="sk sk--title"></div>
      <div class="sk sk--line"></div>
      <div class="sk sk--line sk--line-short"></div>
      <div class="sk sk--box"></div>
      <div class="sk sk--steps"></div>
    </div>
    <div class="sk-grid" aria-hidden="true">
      <div class="sk sk-card"></div>
      <div class="sk sk-card"></div>
    </div>
    <div class="sk sk-timeline" aria-hidden="true"></div>
    <p class="sr-only" role="status">Loading tracking details…</p>`;
}

function renderRecentHost() {
  const host = root.querySelector('[data-recent-host]');
  if (host) renderRecentChips(host, { label: 'Recent searches:' });
}

function renderEmpty() {
  latest = null;
  root.innerHTML = `
    <div class="empty-card">
      <span class="empty-card__art">
        ${icon('box', 38)}
      </span>
      <h2>Track any shipment</h2>
      <p>Enter a tracking number above to see live status, delivery estimates and the full scan history for your package.</p>
      <p class="empty-card__foot"><a class="link" href="/login">Log in to My UPS</a> to see your saved shipments.</p>
    </div>
    <div data-recent-host></div>`;
  renderRecentHost();
  document.title = 'Track a shipment | UPS';
}

function timelineHtml(events, deliveredTo) {
  if (!events.length) return '';
  const groups = [];
  events.forEach((event) => {
    const key = new Date(event.time).toDateString();
    let group = groups.find((item) => item.key === key);
    if (!group) {
      group = { key, time: event.time, events: [] };
      groups.push(group);
    }
    group.events.push(event);
  });

  return `<ol class="timeline">
    ${groups
      .map(
        (group) => `
        <li class="timeline__day">${escapeHtml(fmtDay(group.time))}</li>
        ${group.events
          .map((event) => {
            const isLatest = event === events[0];
            const isDelivered = event.kind === 'delivered';
            const meta = isDelivered && deliveredTo
              ? `${escapeHtml(event.location)} · Signed by ${escapeHtml(deliveredTo)}`
              : escapeHtml(event.location);
            return `
            <li class="timeline__event ${isLatest ? 'is-latest' : ''} ${isDelivered ? 'timeline__event--delivered' : ''}">
              <span class="timeline__dot">${icon(EVENT_ICONS[event.kind] || 'info', 15)}</span>
              <div class="timeline__body">
                <div class="timeline__row">
                  <p class="timeline__desc">${escapeHtml(event.description)}</p>
                  <span class="timeline__time">${escapeHtml(fmtTime(event.time))}</span>
                </div>
                <p class="timeline__meta">${meta}</p>
              </div>
            </li>`;
          })
          .join('')}`
      )
      .join('')}
  </ol>`;
}

function progressHtml(shipment) {
  return `<ol class="progress" style="--fill:${Math.max(5, Math.min(100, shipment.progress))}">
    ${shipment.steps
      .map((step) => {
        const state = step.done ? 'is-done' : step.current ? 'is-current' : '';
        const inner = step.done
          ? icon('check', 15)
          : step.current
            ? icon(STEP_ICONS[step.key] || 'box', 15)
            : '';
        return `<li class="progress__step ${state}">
          <span class="progress__dot">${inner}</span>
          <span class="progress__label">${escapeHtml(step.label)}</span>
          <span class="progress__date">${step.at ? escapeHtml(fmtDate(step.at)) : ''}</span>
        </li>`;
      })
      .join('')}
  </ol>`;
}

function renderShipment(shipment) {
  latest = shipment;

  const isDelivered = shipment.status === 'delivered';
  const eta = shipment.deliveredAt || shipment.estimatedDelivery;
  const earliest = shipment.events[shipment.events.length - 1];
  const shippedOn = earliest ? fmtDate(earliest.time) : '—';
  const transportIcon = /Air|Worldwide/i.test(shipment.service) ? 'plane' : 'truck';
  const referenceMode = Boolean(shipment.referenceSearch);
  const destinationLine = [
    shipment.destination.address,
    `${shipment.destination.city}, ${shipment.destination.state} ${shipment.destination.zip || ''}`.trim(),
    shipment.destination.country
  ]
    .filter(Boolean)
    .join(', ');

  const facts = [
    ...(referenceMode ? [['Tracking number', shipment.number]] : []),
    ['Service', shipment.service],
    ['Weight', shipment.weight],
    ['Pieces', String(shipment.pieces)],
    ['Dimensions', shipment.dimensions],
    ['Packaging', shipment.packaging],
    ['Reference', shipment.reference],
    ['Signature', shipment.signatureRequired ? 'Required' : 'Not required'],
    ['Shipped', shippedOn],
    ['Destination', destinationLine]
  ];

  root.innerHTML = `
    <div class="result-head">
      <div>
        <p class="result-head__label">${referenceMode ? 'Reference number' : 'Tracking number'}</p>
        <div class="result-head__number">
          ${escapeHtml(referenceMode ? shipment.reference : shipment.number)}
          <button class="copy-btn" type="button" data-copy-number="${escapeHtml(shipment.number)}" aria-label="Copy tracking number" title="Copy tracking number">
            ${icon('copy', 15)}
          </button>
        </div>
      </div>
      <div class="result-head__actions">
        <button class="btn btn--outline-dark btn--sm" type="button" data-save>
          ${icon('bookmark', 15)} Save to My UPS
        </button>
        <button class="btn btn--outline-dark btn--sm" type="button" data-print>
          ${icon('printer', 15)} Print
        </button>
      </div>
    </div>

    <section class="result-card status-card">
      <div class="status-top">
        <div class="status-main">
          <span class="${statusClass(shipment.status)}">${escapeHtml(shipment.statusLabel)}</span>
          <h2>${escapeHtml(HEADLINES[shipment.status] || 'Shipment status')}</h2>
          <p class="status-detail">${escapeHtml(shipment.statusDetail)}</p>
        </div>
        <div class="eta-box ${isDelivered ? 'eta-box--delivered' : ''}">
          <span class="eta-box__label">${isDelivered ? 'Delivered' : 'Estimated delivery'}</span>
          <strong class="eta-box__value">${escapeHtml(fmtDay(eta))}</strong>
          <span class="eta-box__sub">
            ${
              isDelivered
                ? `at ${escapeHtml(fmtTime(shipment.deliveredAt))}${shipment.deliveredTo ? ` · ${escapeHtml(shipment.deliveredTo)}` : ''}`
                : `by ${escapeHtml(fmtTime(eta))}`
            }
          </span>
          <span class="eta-box__loc">${icon('pin', 13)} ${escapeHtml(shipment.currentLocation)}</span>
        </div>
      </div>

      <div class="status-progress">
        ${progressHtml(shipment)}
      </div>

      <div class="status-actions">
        <span class="status-actions__meta">Last updated ${escapeHtml(fmtDateTime(shipment.lastUpdate))}</span>
        <span class="status-actions__spacer"></span>
        <button class="btn btn--ghost btn--sm" type="button" data-copy-number="${escapeHtml(shipment.number)}">
          ${icon('copy', 15)} Copy number
        </button>
        <button class="btn btn--outline-dark btn--sm" type="button" data-updates-jump>
          ${icon('mail', 15)} Get updates
        </button>
      </div>
    </section>

    <div class="result-grid">
      <section class="result-card result-card--pad journey-card">
        <div class="card-head">
          <h2>Journey</h2>
          <span>${escapeHtml(shipment.service)}</span>
        </div>
        <div class="journey">
          <div class="journey__point">
            <span class="journey__dot"></span>
            <div>
              <span class="journey__cap">Shipped from</span>
              <span class="journey__city">${escapeHtml(shipment.origin.city)}, ${escapeHtml(shipment.origin.state)}</span>
              <span class="journey__small">${escapeHtml(shippedOn)}</span>
            </div>
          </div>
          <div class="journey__line">
            <span class="journey__icon">${icon(transportIcon, 15)}</span>
          </div>
          <div class="journey__point journey__point--end">
            <div>
              <span class="journey__cap">${isDelivered ? 'Delivered to' : 'Going to'}</span>
              <span class="journey__city">${escapeHtml(shipment.destination.city)}, ${escapeHtml(shipment.destination.state)}</span>
              <span class="journey__small">${escapeHtml(destinationLine)}</span>
              <span class="journey__small">${escapeHtml(fmtDate(eta))}</span>
            </div>
            <span class="journey__dot journey__dot--gold"></span>
          </div>
        </div>
        <div class="journey__now">
          <span class="pulse-dot"></span>
          Last scan in ${escapeHtml(shipment.currentLocation)} · ${escapeHtml(fmtTime(shipment.lastUpdate))}
        </div>
      </section>

      <section class="result-card result-card--pad details-card">
        <div class="card-head">
          <h2>Shipment details</h2>
          <span>${shipment.pieces} ${shipment.pieces === 1 ? 'piece' : 'pieces'}</span>
        </div>
        <dl class="facts">
          ${facts
            .map(
              ([label, value]) => `
              <div class="fact">
                <dt>${escapeHtml(label)}</dt>
                <dd>${escapeHtml(value)}</dd>
              </div>`
            )
            .join('')}
        </dl>
      </section>
    </div>

    <section class="result-card timeline-card">
      <div class="timeline-head">
        <div class="card-head">
          <h2>Tracking history</h2>
          <span>${shipment.events.length} scan${shipment.events.length === 1 ? '' : 's'}</span>
        </div>
      </div>
      ${timelineHtml(shipment.events, shipment.deliveredTo)}
    </section>

    <section class="updates-card" id="updates">
      <div>
        <h2>Get delivery updates</h2>
        <p>We&rsquo;ll email you when this shipment is scanned, out for delivery or delivered.</p>
      </div>
      <form class="updates-form" data-updates-form novalidate>
        <input type="email" name="email" placeholder="you@example.com" aria-label="Email address for delivery updates" autocomplete="email">
        <button class="btn btn--gold" type="submit">Notify me</button>
      </form>
    </section>`;

  document.title = `${shipment.number} | UPS Tracking`;
}

function renderError(error) {
  latest = null;
  const code = error.data?.code || '';
  const isPodPending = code === 'POD_PENDING';
  const isFormatError = code.includes('INVALID') || code === 'MISSING_NUMBER' || code === 'FUTURE_DATE' || code === 'NOT_FOUND';
  const headline = isPodPending
    ? "Proof of delivery isn't ready yet"
    : isFormatError
      ? "We couldn't find that shipment"
      : 'Something went wrong';
  const tips = isPodPending
    ? `<li>${icon('info', 15)} Proof of delivery becomes available after a package is delivered.</li>
       <li>${icon('check', 15)} You can still follow this shipment from the tracking page.</li>`
    : `<li>${icon('check', 15)} Double-check the number for typos, then try again.</li>
       <li>${icon('check', 15)} Tracking numbers are 18 characters starting with 1Z, or 9–30 digits.</li>`;

  root.innerHTML = `
    <div class="error-card">
      <span class="error-card__art">${icon('alert', 36)}</span>
      <h2>${headline}</h2>
      <p>${escapeHtml(error.message)}</p>
      <ul class="error-list">
        ${error.data?.hint ? `<li>${icon('info', 15)} ${escapeHtml(error.data.hint)}</li>` : ''}
        ${tips}
      </ul>
      <div class="error-card__actions">
        <button class="btn btn--gold btn--sm" type="button" data-retry>Try again</button>
        <a class="btn btn--outline-dark btn--sm" href="/track">Start a new search</a>
      </div>
    </div>
    <div data-recent-host></div>`;
  renderRecentHost();
  document.title = isPodPending ? 'Proof of delivery | UPS' : 'Tracking not found | UPS';
}

/* --------------------------------------------------------------------------
   Search flow
   -------------------------------------------------------------------------- */

async function runSearch(query, options = {}) {
  lastQuery = query;
  const params = new URLSearchParams({ mode: query.mode, number: query.number });
  if (query.date) params.set('date', query.date);

  if (options.updateUrl !== false) {
    history.replaceState(null, '', `/track?${params.toString()}`);
  }
  if (options.scroll) {
    $('.track-page')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  renderLoading();
  root.setAttribute('aria-busy', 'true');

  try {
    const data = await api(`/api/track?${params.toString()}`);
    renderShipment(data.shipment);
    renderRecentChips(recentChips);
  } catch (error) {
    renderError(error);
  } finally {
    root.setAttribute('aria-busy', 'false');
  }
}

/* --------------------------------------------------------------------------
   Save to My UPS
   -------------------------------------------------------------------------- */

async function saveShipment(button) {
  if (!latest) return;
  const user = await authReady;

  if (!user) {
    flash('Log in to save shipments to My UPS.', 'info');
    const next = encodeURIComponent(`/track?mode=number&number=${latest.number}`);
    window.location.href = `/login?next=${next}`;
    return;
  }

  button.disabled = true;
  button.classList.add('is-loading');

  try {
    const data = await api('/api/shipments', {
      method: 'POST',
      body: { number: latest.number }
    });
    button.classList.remove('is-loading', 'btn--outline-dark');
    button.classList.add('btn--dark');
    button.innerHTML = `${icon('check', 15)} Saved to My UPS`;
    toast(data.message || 'Shipment saved to My UPS.');
  } catch (error) {
    button.disabled = false;
    button.classList.remove('is-loading');
    toast(error.message, 'error');
  }
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

document.addEventListener('click', async (event) => {
  const recent = event.target.closest('[data-recent-number]');
  if (recent && tracker) {
    tracker.setMode(recent.dataset.recentMode || 'number');
    tracker.input.value = recent.dataset.recentNumber;
    if (dateInput) dateInput.value = recent.dataset.recentDate || '';
    tracker.form.requestSubmit();
    return;
  }

  const copy = event.target.closest('[data-copy-number]');
  if (copy) {
    const value = copy.dataset.copyNumber || latest?.number || '';
    if (!value) return;
    const copied = await copyText(value);
    toast(copied ? 'Tracking number copied to your clipboard.' : 'Could not copy — please select it manually.', copied ? 'success' : 'error');
    return;
  }

  const save = event.target.closest('[data-save]');
  if (save) {
    await saveShipment(save);
    return;
  }

  if (event.target.closest('[data-print]')) {
    window.print();
    return;
  }

  if (event.target.closest('[data-updates-jump]')) {
    const section = $('#updates');
    section?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => section?.querySelector('input')?.focus(), 450);
    return;
  }

  if (event.target.closest('[data-retry]')) {
    if (lastQuery) runSearch(lastQuery, { updateUrl: false });
    else renderEmpty();
  }
});

root.addEventListener('submit', async (event) => {
  const updateForm = event.target.closest('[data-updates-form]');
  if (!updateForm) return;
  event.preventDefault();

  const input = updateForm.querySelector('input[type="email"]');
  const button = updateForm.querySelector('button[type="submit"]');
  const email = input?.value.trim() || '';

  if (!EMAIL_RE.test(email)) {
    toast('Enter a valid email address to get updates.', 'error');
    input?.focus();
    return;
  }

  if (button) {
    button.disabled = true;
    button.classList.add('is-loading');
  }

  try {
    await api('/api/newsletter', { method: 'POST', body: { email } });
    updateForm.outerHTML = `
      <div class="updates-done">
        ${icon('check', 18)}
        <span>You&rsquo;re signed up. We&rsquo;ll email <strong>${escapeHtml(email)}</strong> when this shipment moves.</span>
      </div>`;
    toast('Delivery updates are on the way.');
  } catch (error) {
    toast(error.message, 'error');
    if (button) {
      button.disabled = false;
      button.classList.remove('is-loading');
    }
  }
});

/* --------------------------------------------------------------------------
   Initial load
   -------------------------------------------------------------------------- */

renderRecentChips(recentChips);

if (form) {
  const params = new URLSearchParams(window.location.search);
  const rawNumber = (params.get('number') || '').trim();
  const rawMode = params.get('mode') || 'number';
  const mode = ['number', 'reference', 'pod'].includes(rawMode) ? rawMode : 'number';
  const date = params.get('date') || '';

  tracker?.setMode(mode);

  if (rawNumber) {
    const number = mode === 'reference' ? rawNumber : normalizeNumber(rawNumber);
    tracker.input.value = rawNumber;
    if (dateInput) dateInput.value = date;
    runSearch({ mode, number, date }, { updateUrl: false });
  } else {
    renderEmpty();
  }
} else {
  renderEmpty();
}
