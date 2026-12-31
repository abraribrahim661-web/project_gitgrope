import { AccountType } from '../../domain/enums/account-type.enum';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import {
  InvalidOrderTransitionException,
  OrderNotFoundException,
  PaymentAccessDeniedException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import {
  OrderTrackingViewDto,
  toOrderTrackingView,
} from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';
import { computeAllowedNextStatuses } from './get-user-orders.use-case';

export interface UpdateOrderStatusInput {
  orderId: number;
  nextStatus: OrderStatus;
  note?: string;
  rejectionReason?: string;
  actorId: number;
  actorRole: AccountType;
}

const DEFAULT_STATUS_NOTES: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_REVIEW]: 'تم استلام طلبك ومطابقة الأصناف بالنظام',
  [OrderStatus.ACCEPTED]: 'تم تأكيد توفر المنتجات وقبول الطلب',
  [OrderStatus.PREPARING]: 'جاري جمع وتغليف المنتجات بعناية وحفظ درجات الحرارة المناسبة',
  [OrderStatus.OUT_FOR_DELIVERY]: 'استلم المندوب الطلب وهو في طريقه إلى عنوانك',
  [OrderStatus.DELIVERED]: 'تم تسليم الطلب بنجاح عند باب المنزل',
  [OrderStatus.CANCELLED]: 'تم إلغاء الطلب',
};

export class UpdateOrderStatusUseCase {
  constructor(private readonly orderRepository: OrderTrackingRepository) {}

  async execute(input: UpdateOrderStatusInput): Promise<OrderTrackingViewDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new OrderNotFoundException();
    }

    const canAccess =
      input.actorRole === AccountType.ADMIN ||
      (input.actorRole === AccountType.CUSTOMER && order.customerId === input.actorId) ||
      (input.actorRole === AccountType.MERCHANT && order.merchantId === input.actorId) ||
      (input.actorRole === AccountType.DELIVERY_PERSON &&
        order.deliveryPersonId === input.actorId);

    if (!canAccess) {
      throw new PaymentAccessDeniedException();
    }

    // Domain rule: blocks terminal edits, skipped stages, and unpaid progression.
    const transitionCheck = order.canTransitionTo(input.nextStatus);
    if (!transitionCheck.allowed) {
      throw new InvalidOrderTransitionException(
        transitionCheck.reason ?? 'الانتقال غير مسموح به',
      );
    }

    // Role permission rule.
    const allowedForRole = computeAllowedNextStatuses(order, input.actorRole);
    if (!allowedForRole.includes(input.nextStatus)) {
      throw new PaymentAccessDeniedException(
        'ليس لديك صلاحية لتحديث الطلب إلى هذه المرحلة',
      );
    }

    const reason =
      input.nextStatus === OrderStatus.CANCELLED
        ? input.rejectionReason?.trim() || null
        : null;

    const note =
      input.note?.trim() ||
      (reason ? `تم إلغاء الطلب: ${reason}` : DEFAULT_STATUS_NOTES[input.nextStatus]);

    const updated = await this.orderRepository.updateStatusWithHistory({
      orderId: order.id,
      expectedCurrentStatus: order.orderStatus,
      nextStatus: input.nextStatus,
      note,
      rejectionReason: reason,
      changedByAccountId: input.actorId,
    });

    return toOrderTrackingView(
      updated,
      computeAllowedNextStatuses(updated, input.actorRole),
    );
  }
}
