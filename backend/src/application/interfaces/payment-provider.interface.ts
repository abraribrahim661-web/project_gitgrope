import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

export const PAYMENT_PROVIDER_GATEWAY = Symbol('PAYMENT_PROVIDER_GATEWAY');

export interface InitiateProviderPaymentInput {
  orderId: number;
  orderNumber: string;
  amount: number;
  paymentMethod: PaymentMethod;
  walletPhone: string;
  transactionRef: string;
}

export interface InitiateProviderPaymentResult {
  transactionRef: string;
  providerStatus: PaymentStatus;
  message: string;
}

export interface VerifyProviderPaymentInput {
  transactionRef: string;
  paymentMethod: PaymentMethod;
  walletPhone: string;
  amount: number;
}

export interface VerifyProviderPaymentResult {
  status: PaymentStatus;
  message: string;
  verifiedAt: Date | null;
}

export interface PaymentProviderGateway {
  readonly isSandbox: boolean;
  initiatePayment(
    input: InitiateProviderPaymentInput,
  ): Promise<InitiateProviderPaymentResult>;
  verifyTransaction(
    input: VerifyProviderPaymentInput,
  ): Promise<VerifyProviderPaymentResult>;
}
