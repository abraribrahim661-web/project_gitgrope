import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface CreatePaymentData {
  orderId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  walletPhone: string;
  transactionRef: string;
  paymentStatus: PaymentStatus;
  providerMessage: string | null;
}

export interface UpdatePaymentResultData {
  paymentStatus: PaymentStatus;
  providerMessage: string | null;
  verifiedAt: Date | null;
}

export interface PaymentRepository {
  create(data: CreatePaymentData): Promise<Payment>;
  findById(id: number): Promise<Payment | null>;
  findByTransactionRef(transactionRef: string): Promise<Payment | null>;
  findByOrderId(orderId: number): Promise<Payment[]>;
  updateResult(id: number, data: UpdatePaymentResultData): Promise<Payment>;
}
