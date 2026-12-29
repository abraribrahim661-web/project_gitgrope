import {
  canTransitionDeliveryStatus,
  DeliveryStatus,
} from '../value-objects/delivery-status.enum';

export interface DeliveryProps {
  deliveryId: number;
  orderId: number;
  deliveryPersonId: number;
  deliveryStatus: DeliveryStatus;
  deliveryDate: Date | null;
}

/**
 * Delivery Domain Entity (mirrors `DELIVERY` in 02-ERD.md).
 * Encapsulates ownership checks and approved delivery status transitions.
 * Pure TypeScript — independent of NestJS, Prisma, and HTTP.
 */
export class Delivery {
  private readonly _deliveryId: number;
  private readonly _orderId: number;
  private readonly _deliveryPersonId: number;
  private _deliveryStatus: DeliveryStatus;
  private _deliveryDate: Date | null;

  private constructor(props: DeliveryProps) {
    this._deliveryId = props.deliveryId;
    this._orderId = props.orderId;
    this._deliveryPersonId = props.deliveryPersonId;
    this._deliveryStatus = props.deliveryStatus;
    this._deliveryDate = props.deliveryDate;
  }

  static create(props: DeliveryProps): Delivery {
    return new Delivery(props);
  }

  get deliveryId(): number {
    return this._deliveryId;
  }

  get orderId(): number {
    return this._orderId;
  }

  get deliveryPersonId(): number {
    return this._deliveryPersonId;
  }

  get deliveryStatus(): DeliveryStatus {
    return this._deliveryStatus;
  }

  get deliveryDate(): Date | null {
    return this._deliveryDate;
  }

  isAssignedTo(deliveryPersonId: number): boolean {
    return this._deliveryPersonId === deliveryPersonId;
  }

  isTerminal(): boolean {
    return (
      this._deliveryStatus === DeliveryStatus.DELIVERED ||
      this._deliveryStatus === DeliveryStatus.CANCELLED
    );
  }

  canTransitionTo(nextStatus: DeliveryStatus): boolean {
    return canTransitionDeliveryStatus(this._deliveryStatus, nextStatus);
  }
}
