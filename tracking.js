'use strict';

/**
 * Shipment data for the UPS Delivery Experience project.
 *
 * Only the account's shipment is supported. Every lookup is resolved from the
 * fixed data below, so there is no random or leftover demo tracking data.
 *
 * No external APIs are used - all data is local for demonstration.
 */

const FEATURED_NUMBER = '6280591638275069284612';
const FEATURED_REFERENCE = 'ORD-628059';

const STATUS_LABELS = {
  label_created: 'Label Created',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered'
};

const ORIGIN = { city: 'Columbus', state: 'OH', zip: '43217' };
const HUB = { city: 'Louisville', state: 'KY', zip: '40213' };
const DESTINATION = {
  city: 'Roxbury',
  state: 'MA',
  zip: '02119',
  address: '151 Highland St',
  country: 'USA'
};

function normalizeTrackingNumber(value) {
  return String(value || '').toUpperCase().replace(/[\s-]/g, '');
}

function isValidTrackingNumber(value) {
  const n = normalizeTrackingNumber(value);
  return /^1Z[0-9A-Z]{16}$/.test(n) || /^[0-9]{9,30}$/.test(n);
}

function isValidReference(value) {
  return /^[A-Za-z0-9][A-Za-z0-9-]{5,29}$/.test(String(value || '').trim());
}

function notFound(message) {
  const error = new Error(message || "We couldn't find that shipment.");
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.hint = 'Check the tracking number and try again.';
  return error;
}

function locationLabel(loc) {
  return `${loc.city}, ${loc.state} ${loc.zip}`;
}

function utcTime(year, month, day, hour, minute) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0)).toISOString();
}

function makeEvent(time, loc, description, kind) {
  return {
    time,
    location: locationLabel(loc),
    city: `${loc.city}, ${loc.state}`,
    description,
    kind
  };
}

function buildFeaturedShipment(number) {
  const events = [
    makeEvent(utcTime(2026, 12, 12, 21, 7), HUB, 'Departed from UPS facility', 'departed'),
    makeEvent(utcTime(2026, 12, 12, 18, 42), HUB, 'Arrived at UPS facility', 'arrived'),
    makeEvent(utcTime(2026, 12, 12, 14, 7), ORIGIN, 'Departed from UPS facility', 'departed'),
    makeEvent(utcTime(2026, 12, 12, 9, 7), ORIGIN, 'Arrived at UPS facility', 'arrived'),
    makeEvent(utcTime(2026, 12, 11, 17, 7), ORIGIN, 'Picked up by UPS', 'picked'),
    makeEvent(utcTime(2026, 12, 11, 12, 7), ORIGIN, 'Label created', 'label')
  ];

  const steps = [
    { key: 'label', label: 'Label Created', at: events[5].time, done: true, current: false },
    { key: 'picked_up', label: 'Picked Up', at: events[4].time, done: true, current: false },
    { key: 'in_transit', label: 'In Transit', at: events[0].time, done: false, current: true },
    { key: 'out_for_delivery', label: 'Out for Delivery', at: null, done: false, current: false },
    { key: 'delivered', label: 'Delivered', at: null, done: false, current: false }
  ];

  return {
    number,
    trackingNumber: number,
    status: 'in_transit',
    statusLabel: STATUS_LABELS.in_transit,
    statusDetail:
      'Departed the UPS facility in Louisville, KY. Your package is in transit to Roxbury, MA and on schedule for delivery.',
    service: 'UPS Ground',
    weight: '3,850 lbs',
    dimensions: '189 x 73 x 57 in',
    pieces: 1,
    packaging: 'Customer Packaging',
    reference: FEATURED_REFERENCE,
    signatureRequired: false,
    origin: ORIGIN,
    destination: DESTINATION,
    hub: { city: HUB.city, state: HUB.state },
    progress: 72,
    steps,
    currentStep: 2,
    events,
    estimatedDelivery: utcTime(2026, 12, 15, 17, 0),
    deliveredAt: null,
    deliveredTo: null,
    lastUpdate: events[0].time,
    currentLocation: `${HUB.city}, ${HUB.state}`,
    shippedAt: events[5].time,
    simulated: true
  };
}

function seedForReference(reference) {
  const ref = String(reference || '').trim().toUpperCase().replace(/\s+/g, '');
  if (ref === FEATURED_REFERENCE || ref === '628059') return FEATURED_NUMBER;
  throw notFound("We couldn't find a shipment with that reference number.");
}

function generateTracking(rawNumber) {
  const number = normalizeTrackingNumber(rawNumber);
  if (number !== FEATURED_NUMBER) throw notFound();
  return buildFeaturedShipment(number);
}

function trackingSummary(rawNumber) {
  const shipment = generateTracking(rawNumber);
  return {
    number: shipment.number,
    status: shipment.status,
    statusLabel: shipment.statusLabel,
    statusDetail: shipment.statusDetail,
    service: shipment.service,
    origin: `${shipment.origin.city}, ${shipment.origin.state}`,
    destination: `${shipment.destination.city}, ${shipment.destination.state}`,
    estimatedDelivery: shipment.estimatedDelivery,
    deliveredAt: shipment.deliveredAt,
    progress: shipment.progress,
    currentLocation: shipment.currentLocation,
    lastUpdate: shipment.lastUpdate
  };
}

module.exports = {
  FEATURED_NUMBER,
  FEATURED_REFERENCE,
  normalizeTrackingNumber,
  isValidTrackingNumber,
  isValidReference,
  seedForReference,
  generateTracking,
  trackingSummary
};
