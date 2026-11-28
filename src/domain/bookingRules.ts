import type { BookingStatus } from '../types/miqad.ts';

export interface TransitionContext {
  requiresDraft: boolean;
  revisionsUsed: number;
  revisionsAllowed: number;
}

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['countered', 'awaiting_payment', 'declined', 'expired', 'cancelled'],
  countered: ['awaiting_payment', 'declined', 'expired', 'cancelled'],
  awaiting_payment: ['confirmed', 'expired', 'cancelled'],
  confirmed: ['draft_submitted', 'published', 'cancelled', 'disputed'],
  draft_submitted: ['revision_requested', 'approved', 'cancelled', 'disputed'],
  revision_requested: ['draft_submitted', 'cancelled', 'disputed'],
  approved: ['published', 'cancelled', 'disputed'],
  published: ['completed', 'disputed'],
  completed: [],
  disputed: ['completed', 'cancelled', 'approved'],
  declined: [],
  expired: [],
  cancelled: [],
};

export function canTransitionBooking(
  from: BookingStatus,
  to: BookingStatus,
  ctx: TransitionContext,
): { allowed: boolean; reasonAr?: string; reasonEn?: string } {
  const allowedTargets = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowedTargets.includes(to)) {
    return {
      allowed: false,
      reasonAr: `الانتقال من ${from} إلى ${to} غير مسموح به.`,
      reasonEn: `Transition from ${from} to ${to} is not allowed.`,
    };
  }

  if (from === 'confirmed' && to === 'published' && ctx.requiresDraft) {
    return {
      allowed: false,
      reasonAr: 'هذه الخدمة تتطلب رفع المسودة واعتمادها قبل النشر.',
      reasonEn: 'This service requires draft approval before publishing.',
    };
  }

  if (from === 'confirmed' && to === 'draft_submitted' && !ctx.requiresDraft) {
    return {
      allowed: false,
      reasonAr: 'هذه الخدمة لا تتطلب مسودة وتنتقل مباشرة إلى النشر.',
      reasonEn: 'This service skips draft and moves directly to published.',
    };
  }

  if (to === 'revision_requested' && ctx.revisionsUsed >= ctx.revisionsAllowed) {
    return {
      allowed: false,
      reasonAr: 'تم استنفاد عدد التعديلات المتفق عليها.',
      reasonEn: 'Allowed revision count exhausted.',
    };
  }

  return { allowed: true };
}

export interface FinancialBreakdown {
  servicePriceMinor: number;
  buyerFeeMinor: number;
  totalChargedMinor: number;
  platformCommissionMinor: number;
  influencerNetMinor: number;
  platformTotalMinor: number;
}

export function calculateBookingFinancials(
  servicePriceMinor: number,
  commissionBps = 1500,
  buyerFeeBps = 500,
): FinancialBreakdown {
  const buyerFeeMinor = Math.round((servicePriceMinor * buyerFeeBps) / 10000);
  const totalChargedMinor = servicePriceMinor + buyerFeeMinor;
  const platformCommissionMinor = Math.round((servicePriceMinor * commissionBps) / 10000);
  const influencerNetMinor = servicePriceMinor - platformCommissionMinor;

  return {
    servicePriceMinor,
    buyerFeeMinor,
    totalChargedMinor,
    platformCommissionMinor,
    influencerNetMinor,
    platformTotalMinor: buyerFeeMinor + platformCommissionMinor,
  };
}

export function calculateCancellationSettlement(params: {
  servicePriceMinor: number;
  commissionBps: number;
  buyerFeeBps: number;
  cancelledBy: 'influencer' | 'company';
  daysBeforeSlot: number;
  hasDraftSubmitted: boolean;
  isPublished: boolean;
}) {
  if (params.isPublished) {
    return {
      allowed: false,
      refundPercent: 0,
      refundToCompanyMinor: 0,
      retainedServiceMinor: params.servicePriceMinor,
      platformCommissionMinor: 0,
      influencerNetMinor: 0,
    };
  }

  const base = calculateBookingFinancials(
    params.servicePriceMinor,
    params.commissionBps,
    params.buyerFeeBps,
  );

  if (params.cancelledBy === 'influencer') {
    return {
      allowed: true,
      refundPercent: 100,
      refundToCompanyMinor: base.totalChargedMinor,
      retainedServiceMinor: 0,
      platformCommissionMinor: 0,
      influencerNetMinor: 0,
    };
  }

  let refundPercent = 50;
  if (!params.hasDraftSubmitted && params.daysBeforeSlot > 7) {
    refundPercent = 100;
  } else if (!params.hasDraftSubmitted && params.daysBeforeSlot >= 3) {
    refundPercent = 75;
  }

  const retainedRatio = (100 - refundPercent) / 100;
  const retainedServiceMinor = Math.round(params.servicePriceMinor * retainedRatio);
  const retainedBuyerFeeMinor = Math.round((retainedServiceMinor * params.buyerFeeBps) / 10000);
  const platformCommissionMinor = Math.round((retainedServiceMinor * params.commissionBps) / 10000);
  const influencerNetMinor = retainedServiceMinor - platformCommissionMinor;
  const refundToCompanyMinor = base.totalChargedMinor - (retainedServiceMinor + retainedBuyerFeeMinor);

  return {
    allowed: true,
    refundPercent,
    refundToCompanyMinor,
    retainedServiceMinor,
    platformCommissionMinor,
    influencerNetMinor,
  };
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /(\+?\d[\d\s\-().]{6,}\d)/g;
const URL_RE = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
const HANDLE_RE = /(^|\s)@[a-zA-Z0-9._]{2,}/g;

export function maskContactDetails(
  rawBody: string,
  isPaid: boolean,
  locale: 'ar' | 'en' = 'ar',
): { sanitized: string; masked: boolean } {
  if (isPaid) {
    return { sanitized: rawBody, masked: false };
  }
  let masked = false;
  const tag = locale === 'ar' ? '[وسيلة تواصل محجوبة قبل الدفع]' : '[contact hidden until paid]';
  const apply = (str: string, re: RegExp) =>
    str.replace(re, (m) => {
      masked = true;
      return m.startsWith(' ') ? ` ${tag}` : tag;
    });

  let out = apply(rawBody, EMAIL_RE);
  out = apply(out, URL_RE);
  out = apply(out, PHONE_RE);
  out = apply(out, HANDLE_RE);
  return { sanitized: out, masked };
}

export function canBookInCountry(
  adLicenseRequired: boolean,
  influencerHasValidLicense: boolean,
): boolean {
  if (!adLicenseRequired) return true;
  return influencerHasValidLicense;
}

export function formatMinorUsd(minor: number): string {
  const dollars = minor / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: dollars % 1 === 0 ? 0 : 2,
  }).format(dollars);
}
