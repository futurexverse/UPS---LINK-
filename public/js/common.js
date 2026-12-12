/* ==========================================================================
   UPS — shared client helpers
   ========================================================================== */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/* --------------------------------------------------------------------------
   Icons
   -------------------------------------------------------------------------- */

const ICON_PATHS = {
  box: '<path d="m21 8-9-5-9 5v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  truck: '<path d="M14 17H5V6h9v11Zm0-7h4l3 4v3h-7"/><circle cx="7.5" cy="17.5" r="1.6"/><circle cx="17.5" cy="17.5" r="1.6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="7" rx="2"/><path d="M6 14h12v7H6z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.4 3.9 5.6 3.9 9s-1.4 6.6-3.9 9c-2.5-2.4-3.9-5.6-3.9-9S9.5 5.4 12 3Z"/>',
  shield: '<path d="M12 3 20 6v6c0 5-3.4 8.2-8 9.6C7.4 20.2 4 17 4 12V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  headset: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19v1a2 2 0 0 1-2 2h-3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="16.6" r="1" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.6" r="1" fill="currentColor" stroke="none"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  plane: '<path d="M10.2 13.8 4 12l-1 2 6 2.6L10.5 21l2-.8-.4-4.4 3.8 2.6 1.8-1.8-5.9-5.4L16 6.5c.7-.7 2.2-1.2 3-1.2.4 0 .7.3.7.7 0 .8-.5 2.3-1.2 3l-4.7 4.2 2.6 3.8-1.8 1.8-5.4-5.9Z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.7"/><path d="M6.4 7.4A16.7 16.7 0 0 0 2.5 12S6 18 12 18a9.4 9.4 0 0 0 3.7-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  tag: '<path d="M20 13 13 20l-9-9V4h7l9 9Z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.4l6.1-.8L12 3Z"/>'
};

export function icon(name, size = 18, className = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

/* --------------------------------------------------------------------------
   API
   -------------------------------------------------------------------------- */

export async function api(path, options = {}) {
  const { method = 'GET', body, signal } = options;
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error((data && data.error) || `Request failed with status ${response.status}.`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

/* --------------------------------------------------------------------------
   Formatting + escaping
   -------------------------------------------------------------------------- */

const DATE_SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const DATE_LONG = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const DATE_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const DATE_FULL = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const TIME_FMT = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

export function fmtDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_SHORT.format(date);
}

export function fmtDateLong(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_LONG.format(date);
}

export function fmtDay(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_DAY.format(date);
}

export function fmtFullDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_FULL.format(date);
}

export function fmtTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : TIME_FMT.format(date);
}

export function fmtDateTime(value) {
  return `${fmtDate(value)} · ${fmtTime(value)}`;
}

export function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function statusClass(status) {
  return `badge badge--${String(status || 'info').replace(/_/g, '-')}`;
}

export function etaLabel(shipment) {
  if (!shipment) return '';
  if (shipment.deliveredAt) return `Delivered ${fmtDate(shipment.deliveredAt)}`;
  if (shipment.estimatedDelivery) return `Arrives ${fmtDate(shipment.estimatedDelivery)}`;
  return 'Awaiting delivery estimate';
}

export function savedShipmentCard(shipment, options = {}) {
  const removable = Boolean(options.removable);
  const trackHref = `/track?number=${encodeURIComponent(shipment.number)}`;
  return `
    <article class="saved-card">
      <span class="saved-card__icon">${icon('box', 22)}</span>
      <div>
        <div class="saved-card__route">
          ${escapeHtml(shipment.origin)}
          ${icon('arrowRight', 14)}
          ${escapeHtml(shipment.destination)}
        </div>
        <div class="saved-card__meta">
          <span class="${statusClass(shipment.status)}">${escapeHtml(shipment.statusLabel)}</span>
          <span>${escapeHtml(etaLabel(shipment))}</span>
          <span class="saved-card__number">${escapeHtml(shipment.number)}</span>
        </div>
      </div>
      <div class="saved-card__actions">
        <a class="btn btn--outline-dark btn--sm" href="${trackHref}">Track</a>
        ${
          removable
            ? `<button class="remove-btn" type="button" data-remove="${escapeHtml(shipment.number)}" aria-label="Remove shipment ${escapeHtml(shipment.number)}">${icon('trash', 16)}</button>`
            : ''
        }
      </div>
    </article>`;
}

/* --------------------------------------------------------------------------
   Toast + flash messages
   -------------------------------------------------------------------------- */

let toastRegion = null;

function ensureToastRegion() {
  if (!toastRegion) {
    toastRegion = document.createElement('div');
    toastRegion.className = 'toast-region';
    toastRegion.setAttribute('aria-live', 'polite');
    toastRegion.setAttribute('aria-atomic', 'false');
    document.body.appendChild(toastRegion);
  }
  return toastRegion;
}

export function toast(message, type = 'success') {
  const region = ensureToastRegion();
  const element = document.createElement('div');
  element.className = `toast toast--${type}`;
  element.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const iconWrap = document.createElement('span');
  iconWrap.className = 'toast__icon';
  iconWrap.innerHTML = icon(type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check', 15);

  const text = document.createElement('span');
  text.textContent = message;

  element.append(iconWrap, text);
  region.appendChild(element);

  requestAnimationFrame(() => element.classList.add('is-visible'));

  window.setTimeout(() => {
    element.classList.remove('is-visible');
    window.setTimeout(() => element.remove(), 260);
  }, 4200);
}

const FLASH_KEY = 'ups_flash_message';

export function flash(message, type = 'success') {
  try {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type }));
  } catch {
    /* storage unavailable - ignore */
  }
}

function consumeFlash() {
  try {
    const raw = sessionStorage.getItem(FLASH_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_KEY);
    const parsed = JSON.parse(raw);
    if (parsed && parsed.message) {
      window.setTimeout(() => toast(parsed.message, parsed.type || 'success'), 350);
    }
  } catch {
    /* ignore */
  }
}

/* --------------------------------------------------------------------------
   Clipboard
   -------------------------------------------------------------------------- */

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------------------
   Recent searches (localStorage)
   -------------------------------------------------------------------------- */

const RECENT_KEY = 'ups_recent_tracking_v2';
const LEGACY_RECENT_KEY = 'ups_recent_tracking';
const MAX_RECENT = 5;

/* Drop search history from the earlier demo build once. */
try {
  localStorage.removeItem(LEGACY_RECENT_KEY);
} catch {
  /* ignore */
}

export function getRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRecent(number, mode = 'number', date = '') {
  try {
    const entry = { number: String(number).trim(), mode, date: date || '', at: Date.now() };
    const list = getRecent().filter((item) => !(item.number === entry.number && item.mode === entry.mode));
    list.unshift(entry);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {
    /* ignore */
  }
}

export function renderRecentChips(container, options = {}) {
  if (!container) return;
  const recent = getRecent();
  if (!recent.length) {
    container.hidden = true;
    return;
  }
  const label = options.label || 'Recent:';
  container.hidden = false;
  container.innerHTML =
    `<span>${escapeHtml(label)}</span>` +
    recent
      .map(
        (item) =>
          `<button type="button" class="chip" data-recent-number="${escapeHtml(item.number)}" data-recent-mode="${escapeHtml(item.mode)}" data-recent-date="${escapeHtml(item.date || '')}">${escapeHtml(item.number)}</button>`
      )
      .join('');
}

/* --------------------------------------------------------------------------
   Field errors + password toggles
   -------------------------------------------------------------------------- */

export function setFieldError(input, message) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.add('is-invalid');
  field.classList.remove('is-valid');
  const error = field.querySelector('.field-error');
  if (error) {
    error.innerHTML = `${icon('alert', 13)}<span>${escapeHtml(message)}</span>`;
  }
  input.setAttribute('aria-invalid', 'true');
}

export function clearFieldError(input) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.remove('is-invalid');
  const error = field.querySelector('.field-error');
  if (error) error.textContent = '';
  input.removeAttribute('aria-invalid');
}

export function clearAllErrors(form) {
  $$('.field', form).forEach((field) => field.classList.remove('is-invalid'));
  $$('.field-error', form).forEach((error) => {
    error.textContent = '';
  });
  $$('[aria-invalid]', form).forEach((input) => input.removeAttribute('aria-invalid'));
  const formError = form.querySelector('[data-form-error]');
  if (formError) {
    formError.hidden = true;
    formError.textContent = '';
  }
}

export function showFormError(form, message) {
  const box = form.querySelector('[data-form-error]');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = `${icon('alert', 16)}<span>${escapeHtml(message)}</span>`;
}

function initPasswordToggles() {
  $$('[data-pw-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.closest('.input-wrap')?.querySelector('input');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.innerHTML = icon(show ? 'eyeOff' : 'eye', 18);
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(show));
    });
  });
}

/* --------------------------------------------------------------------------
   Tracking form engine
   -------------------------------------------------------------------------- */

const TRACKING_PATTERN = /^1Z[0-9A-Z]{16}$/;
const NUMERIC_PATTERN = /^[0-9]{9,30}$/;
const REFERENCE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{5,29}$/;

export function isTrackingNumber(value) {
  const normalized = String(value || '').toUpperCase().replace(/[\s-]/g, '');
  return TRACKING_PATTERN.test(normalized) || NUMERIC_PATTERN.test(normalized);
}

export function normalizeNumber(value) {
  return String(value || '').toUpperCase().replace(/[\s-]/g, '');
}

const PLACEHOLDERS = {
  number: 'Enter your tracking number',
  reference: 'Enter a reference number',
  pod: 'Enter the tracking number'
};

export function initTrackingForm({ form, tabs, errorEl, dateWrap, onSubmit }) {
  if (!form) return null;

  let mode = 'number';
  const input = form.querySelector('input[name="number"]');
  const dateInput = form.querySelector('input[name="date"]');

  if (!input) return null;

  const hideError = () => {
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    input.removeAttribute('aria-invalid');
  };

  const showError = (message) => {
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.innerHTML = `${icon('alert', 14)}<span>${escapeHtml(message)}</span>`;
    }
    input.setAttribute('aria-invalid', 'true');
  };

  const setMode = (next, focus = false) => {
    mode = next;
    if (tabs) {
      tabs.forEach((tab) => {
        const active = tab.dataset.trackTab === next;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
    }
    input.placeholder = PLACEHOLDERS[next] || PLACEHOLDERS.number;
    if (dateWrap) dateWrap.hidden = next !== 'pod';
    hideError();
    if (focus) input.focus();
  };

  if (tabs) {
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => setMode(tab.dataset.trackTab, true));
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const raw = input.value.trim();
    const normalized = mode === 'reference' ? raw : normalizeNumber(raw);
    const date = dateInput ? dateInput.value : '';

    if (!raw) {
      showError(
        mode === 'reference'
          ? 'Enter a reference number to continue.'
          : mode === 'pod'
            ? 'Enter the tracking number and delivery date.'
            : 'Enter a tracking number to see the latest status.'
      );
      input.focus();
      return;
    }

    if (mode === 'reference') {
      if (!REFERENCE_PATTERN.test(raw)) {
        showError('Reference numbers must be 6–30 letters or numbers.');
        input.focus();
        return;
      }
    } else if (!isTrackingNumber(raw)) {
      showError('That tracking number looks incomplete. Check the number and try again.');
      input.focus();
      return;
    }

    if (mode === 'pod') {
      if (!date) {
        showError('Choose the delivery date for the proof of delivery.');
        if (dateInput) dateInput.focus();
        return;
      }
      const parsed = new Date(`${date}T12:00:00`);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now()) {
        showError('Delivery date cannot be in the future.');
        if (dateInput) dateInput.focus();
        return;
      }
    }

    hideError();
    addRecent(normalized, mode, date);
    onSubmit({ mode, number: normalized, date });
  });

  return { setMode, getMode: () => mode, showError, hideError, input, form };
}

/* --------------------------------------------------------------------------
   Header chrome + auth
   -------------------------------------------------------------------------- */

export let currentUser = null;

function accountMarkup(user) {
  const initials = escapeHtml(user.initials || `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`);
  return `
    <div class="account" data-account>
      <button class="account__btn" type="button" data-account-toggle aria-expanded="false" aria-haspopup="true" aria-label="Open account menu">
        <span class="avatar">${initials}</span>
        <span class="account__name">${escapeHtml(user.firstName)}</span>
        ${icon('chevronDown', 15, 'account__chevron')}
      </button>
      <div class="account__menu" data-account-menu hidden>
        <div class="account__head">
          <strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong>
          <span>${escapeHtml(user.email)}</span>
        </div>
        <a href="/my-ups">${icon('home', 16)} My UPS</a>
        <a href="/my-ups#shipments">${icon('box', 16)} My shipments</a>
        <a href="/track">${icon('search', 16)} Track a package</a>
        <button type="button" class="account__logout" data-logout>${icon('logout', 16)} Log out</button>
      </div>
    </div>`;
}

function renderAuth(user) {
  const area = $('[data-auth-area]');
  const topbar = $('[data-auth-topbar]');
  const mobile = $('[data-auth-mobile]');

  if (area) {
    area.innerHTML = user
      ? accountMarkup(user)
      : `<a class="btn btn--gold btn--sm" href="/login">Log in</a>`;
  }

  if (topbar) {
    topbar.innerHTML = user
      ? `<span class="topbar__user">Hi, ${escapeHtml(user.firstName)}</span><a href="/my-ups">My UPS</a>`
      : `<a href="/login">Log in</a>`;
  }

  if (mobile) {
    mobile.innerHTML = user
      ? `<div class="mobile-menu__user">
           <span class="avatar">${escapeHtml(user.initials || '')}</span>
           <div><strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong><span>${escapeHtml(user.email)}</span></div>
         </div>
         <a class="btn btn--outline-dark btn--block" href="/my-ups">My UPS</a>
         <button class="btn btn--outline-dark btn--block" type="button" data-logout>Log out</button>`
      : `<a class="btn btn--gold btn--block" href="/login">Log in</a>`;
  }

  $$('[data-account-toggle]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const menu = button.parentElement.querySelector('[data-account-menu]');
      if (!menu) return;
      const open = menu.hidden;
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    });
  });
}

export const authReady = (async () => {
  try {
    const data = await api('/api/auth/me');
    currentUser = data.user || null;
  } catch {
    currentUser = null;
  }
  renderAuth(currentUser);
  return currentUser;
})();

function initHeaderChrome() {
  const header = $('[data-site-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const searchButton = $('[data-search-toggle]');
  const searchPanel = $('[data-header-search]');
  if (searchButton && searchPanel) {
    searchButton.addEventListener('click', () => {
      const open = searchPanel.hidden;
      searchPanel.hidden = !open;
      searchButton.setAttribute('aria-expanded', String(open));
      if (open) searchPanel.querySelector('input')?.focus();
    });
  }

  const navButton = $('[data-nav-toggle]');
  const mobileMenu = $('[data-mobile-menu]');
  if (navButton && mobileMenu) {
    navButton.addEventListener('click', () => {
      const open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      navButton.setAttribute('aria-expanded', String(open));
      navButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.hidden = true;
        navButton.setAttribute('aria-expanded', 'false');
        navButton.setAttribute('aria-label', 'Open menu');
      });
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (searchPanel && !searchPanel.hidden) {
      searchPanel.hidden = true;
      searchButton?.setAttribute('aria-expanded', 'false');
    }
    if (mobileMenu && !mobileMenu.hidden) {
      mobileMenu.hidden = true;
      navButton?.setAttribute('aria-expanded', 'false');
    }
    $$('[data-account-menu]').forEach((menu) => {
      menu.hidden = true;
      menu.parentElement?.querySelector('[data-account-toggle]')?.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-account]')) {
      $$('[data-account-menu]').forEach((menu) => {
        menu.hidden = true;
        menu.parentElement?.querySelector('[data-account-toggle]')?.setAttribute('aria-expanded', 'false');
      });
    }
    if (!event.target.closest('[data-site-header]') && searchPanel && !searchPanel.hidden) {
      searchPanel.hidden = true;
      searchButton?.setAttribute('aria-expanded', 'false');
    }
  });

  const page = document.body.dataset.page;
  if (page) {
    $$(`.nav__link[data-nav="${page}"]`).forEach((link) => link.setAttribute('aria-current', 'page'));
  }
}

/* Delegated actions that can appear on any page */
function initDelegatedActions() {
  document.addEventListener('click', async (event) => {
    const logoutButton = event.target.closest('[data-logout]');
    if (logoutButton) {
      event.preventDefault();
      logoutButton.disabled = true;
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch {
        /* still clear locally */
      }
      flash("You've been logged out.", 'info');
      window.location.href = '/';
      return;
    }

    const demo = event.target.closest('[data-demo-toast]');
    if (demo) {
      event.preventDefault();
      toast(demo.dataset.demoToast || 'This feature is not available right now.', 'info');
    }
  });
}

function initNewsletters() {
  $$('[data-newsletter]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const note = form.querySelector('[data-newsletter-note]');
      const input = form.querySelector('input[type="email"]');
      const button = form.querySelector('button[type="submit"]');
      const email = input?.value.trim() || '';

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        if (note) {
          note.textContent = 'Please enter a valid email address.';
          note.className = 'newsletter__note is-error';
        }
        input?.focus();
        return;
      }

      if (button) {
        button.disabled = true;
        button.classList.add('is-loading');
      }
      try {
        const data = await api('/api/newsletter', { method: 'POST', body: { email } });
        if (note) {
          note.textContent = data.message || "You're on the list.";
          note.className = 'newsletter__note is-success';
        }
        form.reset();
      } catch (error) {
        if (note) {
          note.textContent = error.message;
          note.className = 'newsletter__note is-error';
        }
      } finally {
        if (button) {
          button.disabled = false;
          button.classList.remove('is-loading');
        }
      }
    });
  });
}

function initReveal() {
  const items = $$('[data-reveal]');
  if (!items.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }
  if (!('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  items.forEach((item) => observer.observe(item));
}

function initMisc() {
  $$('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
  initPasswordToggles();
  initNewsletters();
  initReveal();
  consumeFlash();
}

/* Boot shared chrome as soon as the module loads (scripts are deferred). */
initHeaderChrome();
initDelegatedActions();
initMisc();
