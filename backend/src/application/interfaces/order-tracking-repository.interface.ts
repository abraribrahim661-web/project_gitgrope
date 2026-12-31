import { OrderTracking } from '../../domain/entities/order-tracking.entity';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import { AccountType } from '../../domain/enums/account-type.enum';

export const ORDER_TRACKING_REPOSITORY = Symbol('ORDER_TRACKING_REPOSITORY');

export interface UpdateOrderStatusData {
  orderId: number;
  expectedCurrentStatus: OrderStatus;
  nextStatus: OrderStatus;
  note: string | null;
  rejectionReason: string | null;
  changedByAccountId: number;
}

export interface OrderTrackingRepository {
  findById(orderId: number): Promise<OrderTracking | null>;
  findForAccount(
    accountId: number,
    accountType: AccountType,
    statusFilter?: OrderStatus,
  ): Promise<OrderTracking[]>;
  updateStatusWithHistory(data: UpdateOrderStatusData): Promise<OrderTracking>;
}
