import type { AuthorizedRequestFn } from '../../payments/services/payment-api';
import type { OrderStatus, OrderTrackingView } from '../types/order-tracking.types';

export function fetchOrdersList(
  authorizedRequest: AuthorizedRequestFn,
  statusFilter?: OrderStatus,
): Promise<OrderTrackingView[]> {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
  return authorizedRequest<OrderTrackingView[]>(`/orders${query}`, {
    method: 'GET',
  });
}

export function fetchOrderTracking(
  authorizedRequest: AuthorizedRequestFn,
  orderId: number,
): Promise<OrderTrackingView> {
  return authorizedRequest<OrderTrackingView>(`/orders/${orderId}/tracking`, {
    method: 'GET',
  });
}

export function updateOrderStatusApi(
  authorizedRequest: AuthorizedRequestFn,
  orderId: number,
  payload: { status: OrderStatus; note?: string; rejectionReason?: string },
): Promise<OrderTrackingView> {
  return authorizedRequest<OrderTrackingView>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: payload,
  });
}

export function cancelOrderApi(
  authorizedRequest: AuthorizedRequestFn,
  orderId: number,
  reason?: string,
): Promise<OrderTrackingView> {
  return authorizedRequest<OrderTrackingView>(`/orders/${orderId}/cancel`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
}
