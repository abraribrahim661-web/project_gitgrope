export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type PaymentMethodCode =
  | 'JEEB'
  | 'CASH_KURAIMI'
  | 'ONE_CASH'
  | 'FLOOSAK';

export interface PaymentMethodInfo {
  code: PaymentMethodCode;
  nameAr: string;
  shortNameAr: string;
  descriptionAr: string;
  recommended: boolean;
}

export interface PaymentView {
  id: number;
  orderId: number;
  amount: number;
  paymentMethod: PaymentMethodCode;
  paymentMethodLabelAr: string;
  walletPhone: string;
  transactionRef: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabelAr: string;
  providerMessage: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface OrderPaymentSummary {
  orderId: number;
  orderNumber: string;
  orderTotal: number;
  deliveryFee: number;
  district: string;
  itemCount: number;
  orderStatus: string;
  orderStatusLabelAr: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabelAr: string;
  isPaid: boolean;
  isSandboxProvider: boolean;
  latestPayment: PaymentView | null;
  attempts: PaymentView[];
}

export interface InitiatePaymentPayload {
  orderId: number;
  paymentMethod: PaymentMethodCode;
  walletPhone: string;
  transactionRef?: string;
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'بانتظار السداد',
  SUCCESS: 'تم الدفع بنجاح',
  FAILED: 'فشل الدفع',
};
