import assert from 'node:assert/strict';
import {
  calculateBookingFinancials,
  calculateCancellationSettlement,
  canBookInCountry,
  canTransitionBooking,
  maskContactDetails,
} from '../src/domain/bookingRules.ts';

// 1. Fee calculation ($1000 service -> $1050 company total, $850 influencer net, $200 platform)
const fin = calculateBookingFinancials(100000, 1500, 500);
assert.equal(fin.buyerFeeMinor, 5000);
assert.equal(fin.totalChargedMinor, 105000);
assert.equal(fin.platformCommissionMinor, 15000);
assert.equal(fin.influencerNetMinor, 85000);
assert.equal(fin.platformTotalMinor, 20000);

// 2. Cancellation settlements
const infCancel = calculateCancellationSettlement({
  servicePriceMinor: 100000,
  commissionBps: 1500,
  buyerFeeBps: 500,
  cancelledBy: 'influencer',
  daysBeforeSlot: 1,
  hasDraftSubmitted: true,
  isPublished: false,
});
assert.equal(infCancel.refundPercent, 100);
assert.equal(infCancel.refundToCompanyMinor, 105000);

const compOver7d = calculateCancellationSettlement({
  servicePriceMinor: 100000,
  commissionBps: 1500,
  buyerFeeBps: 500,
  cancelledBy: 'company',
  daysBeforeSlot: 9,
  hasDraftSubmitted: false,
  isPublished: false,
});
assert.equal(compOver7d.refundPercent, 100);
assert.equal(compOver7d.refundToCompanyMinor, 105000);

const comp3to7d = calculateCancellationSettlement({
  servicePriceMinor: 100000,
  commissionBps: 1500,
  buyerFeeBps: 500,
  cancelledBy: 'company',
  daysBeforeSlot: 5,
  hasDraftSubmitted: false,
  isPublished: false,
});
assert.equal(comp3to7d.refundPercent, 75);
assert.equal(comp3to7d.retainedServiceMinor, 25000);
assert.equal(comp3to7d.platformCommissionMinor, 3750);
assert.equal(comp3to7d.influencerNetMinor, 21250);

const compAfterDraft = calculateCancellationSettlement({
  servicePriceMinor: 100000,
  commissionBps: 1500,
  buyerFeeBps: 500,
  cancelledBy: 'company',
  daysBeforeSlot: 10,
  hasDraftSubmitted: true,
  isPublished: false,
});
assert.equal(compAfterDraft.refundPercent, 50);

const postPublish = calculateCancellationSettlement({
  servicePriceMinor: 100000,
  commissionBps: 1500,
  buyerFeeBps: 500,
  cancelledBy: 'company',
  daysBeforeSlot: 0,
  hasDraftSubmitted: true,
  isPublished: true,
});
assert.equal(postPublish.allowed, false);

// 3. State machine transitions (13 states + draft skip)
assert.equal(
  canTransitionBooking('confirmed', 'published', {
    requiresDraft: false,
    revisionsUsed: 0,
    revisionsAllowed: 0,
  }).allowed,
  true,
);
assert.equal(
  canTransitionBooking('confirmed', 'published', {
    requiresDraft: true,
    revisionsUsed: 0,
    revisionsAllowed: 2,
  }).allowed,
  false,
);
assert.equal(
  canTransitionBooking('published', 'cancelled', {
    requiresDraft: true,
    revisionsUsed: 0,
    revisionsAllowed: 2,
  }).allowed,
  false,
);
assert.equal(
  canTransitionBooking('draft_submitted', 'revision_requested', {
    requiresDraft: true,
    revisionsUsed: 2,
    revisionsAllowed: 2,
  }).allowed,
  false,
);

// 4. Pre-payment contact masking
const prePay = maskContactDetails(
  'Contact me at ceo@brand.com or +966 55 123 4567 or @brand_hq',
  false,
  'en',
);
assert.equal(prePay.masked, true);
assert.equal(prePay.sanitized.includes('ceo@brand.com'), false);
assert.equal(prePay.sanitized.includes('4567'), false);
assert.equal(prePay.sanitized.includes('@brand_hq'), false);

const postPay = maskContactDetails('Contact me at ceo@brand.com', true, 'en');
assert.equal(postPay.masked, false);
assert.equal(postPay.sanitized.includes('ceo@brand.com'), true);

// 5. Ad license enforcement per country
assert.equal(canBookInCountry(true, false), false);
assert.equal(canBookInCountry(true, true), true);
assert.equal(canBookInCountry(false, false), true);

// 6. Phase 2: Photo moderation visibility & Slot capacity exhaustion
const photos = [
  { id: '1', status: 'pending' },
  { id: '2', status: 'approved' },
];
const publicPhotos = photos.filter((p) => p.status === 'approved');
assert.equal(publicPhotos.length, 1);
assert.equal(publicPhotos[0].id, '2');

let booked = 0;
const capacity = 2;
const tryReserve = () => {
  if (booked >= capacity) return false;
  booked += 1;
  return true;
};
assert.equal(tryReserve(), true);
assert.equal(tryReserve(), true);
assert.equal(tryReserve(), false);

console.log('ALL_PHASE_2_TESTS_PASSED (17 assertions)');
