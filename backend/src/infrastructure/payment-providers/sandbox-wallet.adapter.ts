import { Injectable } from '@nestjs/common';
import {
  InitiateProviderPaymentInput,
  InitiateProviderPaymentResult,
  PaymentProviderGateway,
  VerifyProviderPaymentInput,
  VerifyProviderPaymentResult,
} from '../../application/interfaces/payment-provider.interface';
import { PAYMENT_METHOD_LABELS_AR } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

/**
 * Sandbox digital wallet gateway adapter (implements PaymentProviderGateway).
 * Simulates server-side transaction verification until live provider credentials
 * (JAIB_API_BASE_URL, JAIB_MERCHANT_ID, JAIB_API_KEY) are supplied.
 *
 * Deterministic failure triggers for end-to-end testing:
 * - walletPhone ending in "000" -> insufficient balance rejection
 * - transactionRef containing "FAIL" or "REJECT" -> provider declined
 */
@Injectable()
export class SandboxDigitalWalletAdapter implements PaymentProviderGateway {
  public readonly isSandbox = true;

  async initiatePayment(
    input: InitiateProviderPaymentInput,
  ): Promise<InitiateProviderPaymentResult> {
    const methodName = PAYMENT_METHOD_LABELS_AR[input.paymentMethod];
    return {
      transactionRef: input.transactionRef,
      providerStatus: PaymentStatus.PENDING,
      message: `تم إرسال طلب الدفع عبر ${methodName} — بانتظار التحقق من نتيجة المعاملة`,
    };
  }

  async verifyTransaction(
    input: VerifyProviderPaymentInput,
  ): Promise<VerifyProviderPaymentResult> {
    const normalizedRef = input.transactionRef.trim().toUpperCase();
    const isValidPhone = /^\+?[0-9]{9,15}$/.test(input.walletPhone.trim());
    const isValidAmount = Number.isFinite(input.amount) && input.amount > 0;

    if (!isValidPhone) {
      return {
        status: PaymentStatus.FAILED,
        message: 'فشل التحقق: رقم المحفظة المدخل غير صالح لدى مزود الخدمة',
        verifiedAt: null,
      };
    }

    if (!isValidAmount || normalizedRef.length === 0) {
      return {
        status: PaymentStatus.FAILED,
        message: 'فشل التحقق: بيانات المبلغ أو رقم المرجع غير مكتملة',
        verifiedAt: null,
      };
    }

    if (input.walletPhone.trim().endsWith('000')) {
      return {
        status: PaymentStatus.FAILED,
        message: 'فشلت العملية: الرصيد غير كافٍ في المحفظة أو تم رفض الطلب من المزود',
        verifiedAt: null,
      };
    }

    if (normalizedRef.includes('FAIL') || normalizedRef.includes('REJECT')) {
      return {
        status: PaymentStatus.FAILED,
        message: 'فشلت العملية: تم رفض المعاملة من مزود المحفظة الإلكترونية',
        verifiedAt: null,
      };
    }

    const methodName = PAYMENT_METHOD_LABELS_AR[input.paymentMethod];
    return {
      status: PaymentStatus.SUCCESS,
      message: `تم تأكيد عملية الدفع بنجاح عبر ${methodName}`,
      verifiedAt: new Date(),
    };
  }
}
