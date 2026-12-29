import { Check } from 'lucide-react';
import type { OrderStatus } from '../types/order.types';

const FLOW_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'PENDING_REVIEW', label: 'قيد المراجعة' },
  { status: 'ACCEPTED', label: 'تم قبول الطلب' },
  { status: 'PREPARING', label: 'قيد التجهيز' },
  { status: 'OUT_FOR_DELIVERY', label: 'خرج للتوصيل' },
  { status: 'DELIVERED', label: 'تم التسليم' },
];

export function OrderStepper({ currentStatus }: { currentStatus: OrderStatus }) {
  if (currentStatus === 'CANCELLED') {
    return null;
  }

  const activeIndex = FLOW_STEPS.findIndex((s) => s.status === currentStatus);

  return (
    <div className="stepper" aria-label="مراحل متابعة الطلب">
      {FLOW_STEPS.map((step, index) => {
        const isDone = index < activeIndex || currentStatus === 'DELIVERED';
        const isCurrent = index === activeIndex && currentStatus !== 'DELIVERED';

        return (
          <div
            key={step.status}
            className={`step-item ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
          >
            <span className="step-dot">{isDone ? <Check size={14} /> : index + 1}</span>
            <span>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
