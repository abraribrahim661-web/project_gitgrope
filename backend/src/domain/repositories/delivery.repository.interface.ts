import { Delivery } from '../entities/delivery.entity';
import {
  DeliveryStatus,
  OrderStatus,
} from '../value-objects/delivery-status.enum';

export interface DeliveryOrderItemView {
  orderDetailId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface DeliveryDetailsView {
  deliveryId: number;
  orderId: number;
  deliveryStatus: DeliveryStatus;
  deliveryDate: string | null;
  deliveryPerson: {
    accountId: number;
    name: string;
    phone: string;
  };
  order: {
    orderId: number;
    orderDate: string;
    orderStatus: string;
    orderTotal: number;
  };
  customer: {
    accountId: number;
    name: string;
    phone: string;
  };
  merchant: {
    accountId: number;
    name: string;
    phone: string;
  };
  address: {
    addressId: number;
    addressDetails: string;
  };
  items: DeliveryOrderItemView[];
}

export interface AssignableOrderView {
  orderId: number;
  orderDate: string;
  orderStatus: string;
  orderTotal: number;
  customerName: string;
  customerPhone: string;
  merchantName: string;
  addressDetails: string;
  hasDelivery: boolean;
  deliveryId: number | null;
  deliveryStatus: DeliveryStatus | null;
  assignedDeliveryPersonName: string | null;
}

export interface DeliveryPersonSummaryView {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  activeDeliveriesCount: number;
}

export interface DeliveryStatsView {
  total: number;
  assigned: number;
  outForDelivery: number;
  delivered: number;
  cancelled: number;
}

export interface OrderForAssignmentRecord {
  orderId: number;
  orderStatus: string;
  hasDelivery: boolean;
}

export interface UpdateDeliveryStatusParams {
  deliveryId: number;
  orderId: number;
  newDeliveryStatus: DeliveryStatus;
  newOrderStatus: OrderStatus | null;
  deliveryDate: Date | null;
}

export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');

/**
 * Domain repository port for Delivery persistence & transactional sync with CUSTOMER_ORDER.
 */
export interface IDeliveryRepository {
  findById(deliveryId: number): Promise<Delivery | null>;
  findDetailsById(deliveryId: number): Promise<DeliveryDetailsView | null>;
  findAllDetails(): Promise<DeliveryDetailsView[]>;
  findDetailsByDeliveryPerson(
    deliveryPersonId: number,
    statuses?: DeliveryStatus[],
  ): Promise<DeliveryDetailsView[]>;
  getStatsByDeliveryPerson(deliveryPersonId: number): Promise<DeliveryStatsView>;
  findOrderForAssignment(orderId: number): Promise<OrderForAssignmentRecord | null>;
  findAssignableOrders(): Promise<AssignableOrderView[]>;
  findDeliveryPersonnel(): Promise<DeliveryPersonSummaryView[]>;
  createAssignment(
    orderId: number,
    deliveryPersonId: number,
  ): Promise<DeliveryDetailsView>;
  updateStatusTransaction(
    params: UpdateDeliveryStatusParams,
  ): Promise<DeliveryDetailsView>;
}
