import {
  PaymentCaptureRequest,
  PaymentCaptureResult,
  PaymentGatewayPort,
  PayoutTransferRequest,
  PayoutTransferResult,
  RefundRequest,
  RefundResult,
} from './payment-gateway.port';

export class SandboxUsdPaymentAdapter implements PaymentGatewayPort {
  readonly providerKey = 'sandbox_usd';

  async capture(req: PaymentCaptureRequest): Promise<PaymentCaptureResult> {
    return {
      providerKey: this.providerKey,
      providerReference: `sbx_cap_${req.idempotencyKey.slice(0, 12)}`,
      status: 'captured',
      capturedAtUtc: new Date().toISOString(),
    };
  }

  async refund(req: RefundRequest): Promise<RefundResult> {
    return {
      providerKey: this.providerKey,
      refundReference: `sbx_ref_${req.idempotencyKey.slice(0, 12)}`,
      status: 'refunded',
    };
  }

  async transferPayout(req: PayoutTransferRequest): Promise<PayoutTransferResult> {
    return {
      providerKey: this.providerKey,
      transferReference: `sbx_pay_${req.idempotencyKey.slice(0, 12)}`,
      status: 'paid',
    };
  }
}
