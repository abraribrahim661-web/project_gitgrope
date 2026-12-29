import { PaymentMethod } from '../enums/payment-method.enum';
import { PaymentStatus } from '../enums/payment-status.enum';

export interface PaymentProps {
  id: number;
  orderId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  walletPhone: string;
  transactionRef: string;
  paymentStatus: PaymentStatus;
  providerMessage: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Payment {
  public readonly id: number;
  public readonly orderId: number;
  public readonly amount: number;
  public readonly paymentMethod: PaymentMethod;
  public readonly walletPhone: string;
  public readonly transactionRef: string;
  public readonly paymentStatus: PaymentStatus;
  public readonly providerMessage: string | null;
  public readonly verifiedAt: Date | null;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: PaymentProps) {
    this.id = props.id;
    this.orderId = props.orderId;
    this.amount = props.amount;
    this.paymentMethod = props.paymentMethod;
    this.walletPhone = props.walletPhone;
    this.transactionRef = props.transactionRef;
    this.paymentStatus = props.paymentStatus;
    this.providerMessage = props.providerMessage;
    this.verifiedAt = props.verifiedAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  isVerifiedSuccess(): boolean {
    return this.paymentStatus === PaymentStatus.SUCCESS && this.verifiedAt !== null;
  }
}
