import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '../../../components/ui/status-badge';
import { formatCurrency, formatDateTime } from '../../../utils/format';
import type { OrderDto } from '../types/order.types';
import { OrderStepper } from './order-stepper';

const PAYMENT_STATUS_AR: Record<string, string> = {
  PENDING: 'بانتظار التأكيد',
  PAID: 'مدفوع',
  FAILED: 'فشل الدفع',
};

interface OrderCardProps {
  order: OrderDto;
  viewMode: 'customer' | 'merchant';
  actions?: ReactNode;
}

export function OrderCard({ order, viewMode, actions }: OrderCardProps) {
  return (
    <article className={`card order-card order-card-${viewMode}`}>
      <div className="card-body">
        <div className="order-header">
          <div>
            <div className="order-number">طلب رقم {order.orderNumber}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {formatDateTime(order.orderDate)}
            </div>
          </div>
          <StatusBadge status={order.orderStatus} label={order.orderStatusLabel} />
        </div>

        <OrderStepper currentStatus={order.orderStatus} />

        {order.orderStatus === 'CANCELLED' && order.rejectionReason && (
          <div className="alert alert-danger" style={{ marginTop: 10 }}>
            <AlertTriangle size={17} />
            <span>
              <strong>سبب الإلغاء / الرفض:</strong> {order.rejectionReason}
            </span>
          </div>
        )}

        <div className="order-meta-grid">
          <div className="meta-box">
            <span className="meta-box-label">{viewMode === 'customer' ? 'التاجر' : 'العميل'}</span>
            <strong>{viewMode === 'customer' ? order.merchantName : `${order.customerName} (${order.customerPhone})`}</strong>
          </div>
          <div className="meta-box">
            <span className="meta-box-label">عنوان التوصيل</span>
            <strong>{order.addressDetails}</strong>
          </div>
          {order.payment && (
            <div className="meta-box">
              <span className="meta-box-label">الدفع</span>
              <strong>
                {order.payment.paymentMethodLabel} — {PAYMENT_STATUS_AR[order.payment.paymentStatus] ?? order.payment.paymentStatus}
              </strong>
            </div>
          )}
        </div>

        <table className="order-items-table">
          <thead>
            <tr>
              <th>المنتج</th>
              <th>الكمية</th>
              <th>سعر الوحدة</th>
              <th>الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {order.details.map((item) => (
              <tr key={item.id}>
                <td data-label="المنتج">
                  <div className="order-product-cell">
                    {item.productImage && <img src={item.productImage} alt="" />}
                    <span>{item.productName}</span>
                  </div>
                </td>
                <td data-label="الكمية">{item.quantity}</td>
                <td data-label="سعر الوحدة">{formatCurrency(item.unitPrice)}</td>
                <td data-label="الإجمالي" className="order-item-total">
                  {formatCurrency(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="order-footer">
          <div style={{ fontSize: '1.08rem', fontWeight: 800 }}>
            إجمالي الطلب: <span style={{ color: 'var(--primary)' }}>{formatCurrency(order.orderTotal)}</span>
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
        </div>
      </div>
    </article>
  );
}
