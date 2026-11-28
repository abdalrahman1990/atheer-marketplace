export interface BookingFinancialBreakdown {
  servicePriceMinor: number;
  commissionBps: number;
  buyerFeeBps: number;
  buyerFeeMinor: number;
  totalChargedMinor: number;
  platformCommissionMinor: number;
  influencerNetMinor: number;
  platformGrossMarginMinor: number;
}

export function calculateBookingFinancials(
  servicePriceMinor: number,
  commissionBps = 1500,
  buyerFeeBps = 500,
): BookingFinancialBreakdown {
  if (!Number.isInteger(servicePriceMinor) || servicePriceMinor <= 0) {
    throw new Error('servicePriceMinor must be a positive integer in minor currency units.');
  }

  const buyerFeeMinor = Math.round((servicePriceMinor * buyerFeeBps) / 10000);
  const totalChargedMinor = servicePriceMinor + buyerFeeMinor;
  const platformCommissionMinor = Math.round((servicePriceMinor * commissionBps) / 10000);
  const influencerNetMinor = servicePriceMinor - platformCommissionMinor;
  const platformGrossMarginMinor = buyerFeeMinor + platformCommissionMinor;

  return {
    servicePriceMinor,
    commissionBps,
    buyerFeeBps,
    buyerFeeMinor,
    totalChargedMinor,
    platformCommissionMinor,
    influencerNetMinor,
    platformGrossMarginMinor,
  };
}

export interface CancellationSettlement {
  refundToCompanyMinor: number;
  retainedServiceMinor: number;
  retainedBuyerFeeMinor: number;
  platformCommissionMinor: number;
  influencerNetMinor: number;
  refundRatioBps: number;
}

export function calculateCancellationSettlement(params: {
  servicePriceMinor: number;
  commissionBps: number;
  buyerFeeBps: number;
  cancelledBy: 'influencer_or_default' | 'company';
  daysBeforeSlotUtc: number;
  hasDraftSubmitted: boolean;
  isPublished: boolean;
}): CancellationSettlement {
  if (params.isPublished) {
    throw new Error('Cancellation is forbidden after publish; open a dispute instead.');
  }

  const full = calculateBookingFinancials(
    params.servicePriceMinor,
    params.commissionBps,
    params.buyerFeeBps,
  );

  if (params.cancelledBy === 'influencer_or_default') {
    return {
      refundToCompanyMinor: full.totalChargedMinor,
      retainedServiceMinor: 0,
      retainedBuyerFeeMinor: 0,
      platformCommissionMinor: 0,
      influencerNetMinor: 0,
      refundRatioBps: 10000,
    };
  }

  // Company cancellation tiers:
  // > 7 days and no draft -> 100% refund
  // 3..7 days and no draft -> 75% refund (25% retained)
  // < 3 days or after draft -> 50% refund (50% retained)
  let refundRatioBps = 5000;
  if (!params.hasDraftSubmitted && params.daysBeforeSlotUtc > 7) {
    refundRatioBps = 10000;
  } else if (!params.hasDraftSubmitted && params.daysBeforeSlotUtc >= 3) {
    refundRatioBps = 7500;
  }

  const retainedRatioBps = 10000 - refundRatioBps;
  const retainedServiceMinor = Math.round((params.servicePriceMinor * retainedRatioBps) / 10000);
  const retainedBuyerFeeMinor = Math.round((retainedServiceMinor * params.buyerFeeBps) / 10000);
  const platformCommissionMinor = Math.round((retainedServiceMinor * params.commissionBps) / 10000);
  const influencerNetMinor = retainedServiceMinor - platformCommissionMinor;
  const refundToCompanyMinor = full.totalChargedMinor - (retainedServiceMinor + retainedBuyerFeeMinor);

  return {
    refundToCompanyMinor,
    retainedServiceMinor,
    retainedBuyerFeeMinor,
    platformCommissionMinor,
    influencerNetMinor,
    refundRatioBps,
  };
}
