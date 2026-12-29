import { ORDER_STATUS_LABELS_AR, OrderStatus } from '../../domain/enums/order-status.enum.js';

export function buildOrderCreatedMessage(merchantName: string, total: number): string {
  return `تم إرسال طلبك إلى «${merchantName}» بإجمالي ${total.toFixed(2)} ر.ي وهو الآن قيد المراجعة.`;
}

export function buildOrderStatusChangedMessage(
  orderId: number,
  status: OrderStatus,
  rejectionReason?: string | null,
): string {
  const orderNumber = `MRS-${String(orderId).padStart(5, '0')}`;
  if (status === OrderStatus.CANCELLED && rejectionReason) {
    return `تم إلغاء الطلب ${orderNumber}. السبب: ${rejectionReason}`;
  }
  return `تم تحديث حالة الطلب ${orderNumber} إلى «${ORDER_STATUS_LABELS_AR[status]}».`;
}
