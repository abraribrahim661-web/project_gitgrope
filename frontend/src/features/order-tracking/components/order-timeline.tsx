import type {
  OrderStatus,
  OrderStatusHistoryView,
} from '../types/order-tracking.types';
import {
  ORDER_LIFECYCLE_STAGES,
  ORDER_STATUS_DEFAULT_DESC,
  ORDER_STATUS_ICONS,
  ORDER_STATUS_LABELS,
} from '../types/order-tracking.types';

interface OrderTimelineProps {
  currentStatus: OrderStatus;
  statusHistory: OrderStatusHistoryView[];
  rejectionReason: string | null;
}

const PROGRESS_STAGES: OrderStatus[] = [
  'PENDING_REVIEW',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

function formatShortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('ar-YE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderTimeline({
  currentStatus,
  statusHistory,
  rejectionReason,
}: OrderTimelineProps) {
  const isCancelled = currentStatus === 'CANCELLED';

  const latestByStatus = new Map<OrderStatus, OrderStatusHistoryView>();
  for (const entry of statusHistory) {
    latestByStatus.set(entry.status, entry);
  }

  const currentProgressIndex = PROGRESS_STAGES.indexOf(currentStatus);
  const completedSet = new Set<OrderStatus>();
  for (const entry of statusHistory) {
    if (entry.status !== 'CANCELLED') {
      completedSet.add(entry.status);
    }
  }

  const fillPercent = (() => {
    if (isCancelled) {
      let maxIdx = 0;
      PROGRESS_STAGES.forEach((stage, idx) => {
        if (completedSet.has(stage)) {
          maxIdx = Math.max(maxIdx, idx);
        }
      });
      return Math.round((maxIdx / (ORDER_LIFECYCLE_STAGES.length - 1)) * 100);
    }
    if (currentProgressIndex < 0) return 0;
    return Math.round(
      (currentProgressIndex / (ORDER_LIFECYCLE_STAGES.length - 1)) * 100,
    );
  })();

  function getNodeState(stage: OrderStatus): string {
    if (stage === 'CANCELLED') {
      return isCancelled ? 'is-cancelled' : 'is-upcoming';
    }
    if (isCancelled) {
      return completedSet.has(stage) ? 'is-completed' : 'is-upcoming';
    }
    const stageIdx = PROGRESS_STAGES.indexOf(stage);
    if (stage === currentStatus) {
      return stage === 'DELIVERED' ? 'is-completed' : 'is-current';
    }
    if (currentProgressIndex > stageIdx || completedSet.has(stage)) {
      return 'is-completed';
    }
    return 'is-upcoming';
  }

  function getNodeIcon(stage: OrderStatus, state: string): string {
    if (state === 'is-completed') return 'check';
    if (state === 'is-current' && stage === 'PREPARING') return 'sync';
    return ORDER_STATUS_ICONS[stage];
  }

  return (
    <section className="mt-card" aria-label="مراحل توصيل الطلب">
      <div className="mt-section-head" style={{ marginBottom: 14 }}>
        <h2>مراحل متابعة الطلب</h2>
        <span className="mt-pill mt-pill-primary">6 مراحل معتمدة</span>
      </div>

      {/* Desktop 6-Stage Horizontal Stepper (Stitch 7) */}
      <div className="mt-stepper-desktop">
        <div className="mt-stepper-track" aria-hidden="true">
          <div
            className="mt-stepper-track-fill"
            style={{
              width: `${fillPercent}%`,
              background: isCancelled ? 'var(--mt-error)' : 'var(--mt-primary)',
            }}
          />
        </div>

        {ORDER_LIFECYCLE_STAGES.map((stage) => {
          const state = getNodeState(stage);
          const entry = latestByStatus.get(stage);
          const icon = getNodeIcon(stage, state);
          const isSpinning = state === 'is-current' && stage === 'PREPARING';

          return (
            <div key={stage} className={`mt-stepper-node ${state}`}>
              <div className="mt-stepper-circle">
                <span
                  className={`material-symbols-outlined ${isSpinning ? 'mt-spin' : ''}`}
                  style={{ fontSize: 19 }}
                >
                  {icon}
                </span>
              </div>
              <span className="mt-stepper-title">{ORDER_STATUS_LABELS[stage]}</span>
              <span className="mt-stepper-sub mt-num">
                {entry
                  ? formatShortTime(entry.createdAt)
                  : state === 'is-current'
                    ? 'الآن'
                    : stage === 'CANCELLED'
                      ? 'غير مفعل'
                      : 'قيد الانتظار'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mobile 6-Stage Vertical Timeline (Stitch 1 / 3) */}
      <div className="mt-timeline-mobile">
        {ORDER_LIFECYCLE_STAGES.map((stage, index) => {
          const state = getNodeState(stage);
          const entry = latestByStatus.get(stage);
          const icon = getNodeIcon(stage, state);
          const isLast = index === ORDER_LIFECYCLE_STAGES.length - 1;
          const isSpinning = state === 'is-current' && stage === 'PREPARING';
          const description =
            stage === 'CANCELLED' && isCancelled && rejectionReason
              ? `سبب الإلغاء: ${rejectionReason}`
              : entry?.note || ORDER_STATUS_DEFAULT_DESC[stage];

          return (
            <div key={stage} className={`mt-vstep ${state}`}>
              {!isLast && <span className="mt-vstep-line" aria-hidden="true" />}
              <div className="mt-vstep-dot">
                <span
                  className={`material-symbols-outlined ${isSpinning ? 'mt-spin' : ''}`}
                  style={{ fontSize: 17 }}
                >
                  {icon}
                </span>
              </div>
              <div className="mt-vstep-body">
                <div className="mt-vstep-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="mt-vstep-title">
                      {ORDER_STATUS_LABELS[stage]}
                    </span>
                    {state === 'is-current' && (
                      <span className="mt-pill mt-pill-primary">الآن</span>
                    )}
                    {state === 'is-cancelled' && (
                      <span className="mt-pill mt-pill-error">ملغي</span>
                    )}
                  </div>
                  <span
                    className="mt-num"
                    style={{ fontSize: 11, color: 'var(--mt-on-surface-variant)' }}
                  >
                    {entry
                      ? formatShortTime(entry.createdAt)
                      : stage === 'CANCELLED' && !isCancelled
                        ? 'حالة بديلة'
                        : 'بانتظار التحديث'}
                  </span>
                </div>
                <p className="mt-vstep-note">{description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
