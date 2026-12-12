import {
  $,
  $$,
  api,
  authReady,
  initTrackingForm,
  renderRecentChips,
  savedShipmentCard
} from './common.js';

const form = $('[data-track-form]');
const dateInput = form?.querySelector('input[name="date"]');

const tracker = initTrackingForm({
  form,
  tabs: $$('[data-track-tab]'),
  errorEl: $('[data-track-error]'),
  dateWrap: $('[data-pod-date]'),
  onSubmit({ mode, number, date }) {
    const params = new URLSearchParams({ mode, number });
    if (date) params.set('date', date);
    window.location.href = `/track?${params.toString()}`;
  }
});

/* Recent searches */
const recentContainer = $('[data-home-recent]');
renderRecentChips(recentContainer);

recentContainer?.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-recent-number]');
  if (!chip || !tracker) return;
  tracker.setMode(chip.dataset.recentMode || 'number');
  tracker.input.value = chip.dataset.recentNumber;
  if (dateInput) dateInput.value = chip.dataset.recentDate || '';
  form.requestSubmit();
});

/* Saved shipments for signed-in users */
const user = await authReady;

if (user) {
  try {
    const data = await api('/api/shipments');
    const shipments = data.shipments || [];
    if (shipments.length) {
      const section = $('[data-home-shipments]');
      const list = $('[data-home-shipments-list]');
      const name = $('[data-home-name]');
      if (section && list) {
        section.hidden = false;
        if (name) name.textContent = user.firstName;
        list.innerHTML = shipments.slice(0, 3).map((shipment) => savedShipmentCard(shipment)).join('');
      }
    }
  } catch {
    /* keep the section hidden if the request fails */
  }
}
