import {
  $,
  api,
  authReady,
  escapeHtml,
  fmtFullDate,
  savedShipmentCard,
  toast
} from './common.js';

const user = await authReady;

const hero = $('[data-account-hero]');
const gate = $('[data-account-gate]');
const content = $('[data-account-content]');
const list = $('[data-saved-list]');
const empty = $('[data-saved-empty]');

function showGate() {
  if (hero) hero.hidden = true;
  if (content) content.hidden = true;
  if (gate) gate.hidden = false;
}

if (!user) {
  showGate();
} else {
  if (hero) hero.hidden = false;
  if (content) content.hidden = false;
  if (gate) gate.hidden = true;

  const initials = $('[data-account-initials]');
  const first = $('[data-account-first]');
  const email = $('[data-account-email]');
  const since = $('[data-account-since]');
  const profileName = $('[data-profile-name]');
  const profileEmail = $('[data-profile-email]');
  const profileSince = $('[data-profile-since]');

  const fullName = `${user.firstName} ${user.lastName}`;
  if (initials) initials.textContent = user.initials || 'UPS';
  if (first) first.textContent = user.firstName;
  if (email) email.textContent = user.email;
  if (since) since.textContent = new Date(user.createdAt).getFullYear();
  if (profileName) profileName.textContent = fullName;
  if (profileEmail) profileEmail.textContent = user.email;
  if (profileSince) profileSince.textContent = fmtFullDate(user.createdAt);

  const miniInput = $('#mini-track-input');
  if (miniInput && user.savedShipments?.length) {
    miniInput.value = user.savedShipments[0].number;
  }

  const total = $('[data-stat-total]');
  const inTransit = $('[data-stat-transit]');
  const delivered = $('[data-stat-delivered]');

  const miniForm = $('[data-simple-track]');
  miniForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = miniForm.querySelector('input[name="number"]');
    const value = input?.value.trim();
    if (!value) {
      input?.focus();
      return;
    }
    window.location.href = `/track?number=${encodeURIComponent(value)}`;
  });

  async function loadShipments() {
    try {
      const data = await api('/api/shipments');
      const shipments = data.shipments || [];

      if (total) total.textContent = String(shipments.length);
      if (inTransit) {
        inTransit.textContent = String(
          shipments.filter((shipment) => shipment.status === 'in_transit' || shipment.status === 'out_for_delivery').length
        );
      }
      if (delivered) {
        delivered.textContent = String(shipments.filter((shipment) => shipment.status === 'delivered').length);
      }

      if (!shipments.length) {
        if (list) list.innerHTML = '';
        if (empty) empty.hidden = false;
        return;
      }

      if (empty) empty.hidden = true;
      if (list) {
        list.innerHTML = shipments.map((shipment) => savedShipmentCard(shipment, { removable: true })).join('');
      }
    } catch (error) {
      if (error.status === 401) {
        showGate();
        return;
      }
      if (list) {
        list.innerHTML = '';
      }
      toast(error.message, 'error');
    }
  }

  list?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;

    const number = button.dataset.remove;
    if (!window.confirm(`Remove shipment ${number} from My UPS?`)) return;

    button.disabled = true;
    try {
      const data = await api(`/api/shipments?number=${encodeURIComponent(number)}`, { method: 'DELETE' });
      toast(data.message || 'Shipment removed.');
      await loadShipments();
    } catch (error) {
      button.disabled = false;
      toast(error.message, 'error');
    }
  });

  loadShipments();
}
