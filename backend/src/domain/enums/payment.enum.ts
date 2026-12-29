export enum PaymentMethod {
  JAIB_WALLET = 'JAIB_WALLET',
  DIGITAL_WALLET = 'DIGITAL_WALLET',
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',
}

export const PAYMENT_METHOD_LABELS_AR: Record<PaymentMethod, string> = {
  [PaymentMethod.JAIB_WALLET]: 'محفظة جيب',
  [PaymentMethod.DIGITAL_WALLET]: 'محفظة إلكترونية',
  [PaymentMethod.CASH_ON_DELIVERY]: 'الدفع عند الاستلام',
};

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

export enum DeliveryStatus {
  PENDING = 'PENDING',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
}

export enum ReadStatus {
  UNREAD = 'UNREAD',
  READ = 'READ',
}
