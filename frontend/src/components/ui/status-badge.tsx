import type { OrderStatus } from '../../features/orders/types/order.types';

const STATUS_CLASS_MAP: Record<OrderStatus, string> = {
  PENDING_REVIEW: 'status-pending',
  ACCEPTED: 'status-accepted',
  PREPARING: 'status-preparing',
  OUT_FOR_DELIVERY: 'status-delivery',
  DELIVERED: 'status-delivered',
  CANCELLED: 'status-cancelled',
};

export function StatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  return <span className={`status-badge ${STATUS_CLASS_MAP[status]}`}>{label}</span>;
}
