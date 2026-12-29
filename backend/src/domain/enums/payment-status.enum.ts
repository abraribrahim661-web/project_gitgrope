export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

export const PAYMENT_STATUS_LABELS_AR: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'بانتظار السداد',
  [PaymentStatus.SUCCESS]: 'تم الدفع بنجاح',
  [PaymentStatus.FAILED]: 'فشل الدفع',
};
