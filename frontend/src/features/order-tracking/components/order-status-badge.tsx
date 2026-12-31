import type { PaymentStatus } from '../../payments/types/payment.types';
import { PAYMENT_STATUS_LABELS } from '../../payments/types/payment.types';
import type { OrderStatus } from '../types/order-tracking.types';
import {
  ORDER_STATUS_ICONS,
  ORDER_STATUS_LABELS,
} from '../types/order-tracking.types';

function getOrderPillClass(status: OrderStatus): string {
  switch (status) {
    case 'DELIVERED':
      return 'mt-pill-success';
    case 'ACCEPTED':
    case 'PREPARING':
    case 'OUT_FOR_DELIVERY':
      return 'mt-pill-primary';
    case 'CANCELLED':
      return 'mt-pill-error';
    case 'PENDING_REVIEW':
    default:
      return 'mt-pill-warning';
  }
}

export function OrderStatusBadge({
  status,
  showPulse = false,
}: {
  status: OrderStatus;
  showPulse?: boolean;
}) {
  const isActive =
    status !== 'DELIVERED' && status !== 'CANCELLED';

  return (
    <span className={`mt-pill ${getOrderPillClass(status)}`}>
      {showPulse && isActive ? (
        <span className="mt-pulse-dot" />
      ) : (
        <span
          className={`material-symbols-outlined ${status === 'DELIVERED' ? 'mt-icon-fill' : ''}`}
          style={{ fontSize: 13 }}
        >
          {ORDER_STATUS_ICONS[status]}
        </span>
      )}
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const pillClass =
    status === 'SUCCESS'
      ? 'mt-pill-success'
      : status === 'FAILED'
        ? 'mt-pill-error'
        : 'mt-pill-warning';

  const icon =
    status === 'SUCCESS'
      ? 'verified'
      : status === 'FAILED'
        ? 'error'
        : 'hourglass_top';

  return (
    <span className={`mt-pill ${pillClass}`}>
      <span
        className={`material-symbols-outlined ${status === 'SUCCESS' ? 'mt-icon-fill' : ''}`}
        style={{ fontSize: 13 }}
      >
        {icon}
      </span>
      <span>{PAYMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}
