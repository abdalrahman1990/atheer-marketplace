export interface PaymentCaptureRequest {
  bookingId: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
}

export interface PaymentCaptureResult {
  providerKey: string;
  providerReference: string;
  status: 'captured' | 'failed';
  capturedAtUtc: string;
}

export interface PayoutTransferRequest {
  payoutId: string;
  beneficiaryReference: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
}

export interface PayoutTransferResult {
  providerKey: string;
  transferReference: string;
  status: 'scheduled' | 'paid' | 'failed';
}

export interface RefundRequest {
  paymentReference: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
}

export interface RefundResult {
  providerKey: string;
  refundReference: string;
  status: 'refunded' | 'failed';
}

export interface PaymentGatewayPort {
  readonly providerKey: string;
  capture(req: PaymentCaptureRequest): Promise<PaymentCaptureResult>;
  refund(req: RefundRequest): Promise<RefundResult>;
  transferPayout(req: PayoutTransferRequest): Promise<PayoutTransferResult>;
}
