import { apiRequest } from '../../../services/api/http-client';
import type { NotificationDto, OrderDto, OrderStatus, PaymentMethod } from '../types/order.types';

export function createOrderApi(payload: {
  addressId?: number;
  addressDetails?: string;
  contactPhone?: string;
  paymentMethod: PaymentMethod;
}): Promise<OrderDto[]> {
  return apiRequest<OrderDto[]>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCustomerOrders(): Promise<OrderDto[]> {
  return apiRequest<OrderDto[]>('/orders');
}

export function cancelOrderApi(orderId: number, reason?: string): Promise<OrderDto> {
  return apiRequest<OrderDto>(`/orders/${orderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function fetchMerchantOrders(): Promise<OrderDto[]> {
  return apiRequest<OrderDto[]>('/merchant/orders');
}

export function acceptOrderApi(orderId: number): Promise<OrderDto> {
  return apiRequest<OrderDto>(`/merchant/orders/${orderId}/accept`, { method: 'POST' });
}

export function rejectOrderApi(orderId: number, reason: string): Promise<OrderDto> {
  return apiRequest<OrderDto>(`/merchant/orders/${orderId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function updateOrderStatusApi(orderId: number, status: OrderStatus): Promise<OrderDto> {
  return apiRequest<OrderDto>(`/merchant/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchNotifications(): Promise<NotificationDto[]> {
  return apiRequest<NotificationDto[]>('/notifications');
}
