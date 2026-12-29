import { IAccountRepository } from '@domain/repositories/account.repository.interface';
import {
  AssignableOrderView,
  DeliveryDetailsView,
  DeliveryPersonSummaryView,
  DeliveryStatsView,
  IDeliveryRepository,
} from '@domain/repositories/delivery.repository.interface';
import { AccountType } from '@domain/value-objects/account-type.enum';
import {
  DeliveryStatus,
  isOrderAssignable,
  mapDeliveryStatusToOrderStatus,
} from '@domain/value-objects/delivery-status.enum';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/app-errors';

export class AssignDeliveryUseCase {
  constructor(
    private readonly deliveryRepository: IDeliveryRepository,
    private readonly accountRepository: IAccountRepository,
  ) {}

  async execute(
    orderId: number,
    deliveryPersonId: number,
  ): Promise<DeliveryDetailsView> {
    const order = await this.deliveryRepository.findOrderForAssignment(orderId);
    if (!order) {
      throw new NotFoundError('الطلب غير موجود.');
    }
    if (order.hasDelivery) {
      throw new ConflictError('تم إسناد هذا الطلب إلى مسؤول توصيل مسبقًا.');
    }
    if (!isOrderAssignable(order.orderStatus)) {
      throw new BadRequestError(
        'لا يمكن إسناد هذا الطلب للتوصيل في حالته الحالية (يجب أن يكون مقبولًا أو قيد التجهيز).',
      );
    }

    const deliveryPerson =
      await this.accountRepository.findById(deliveryPersonId);
    if (!deliveryPerson) {
      throw new NotFoundError('حساب مسؤول التوصيل غير موجود.');
    }
    if (!deliveryPerson.isDeliveryPerson()) {
      throw new BadRequestError('الحساب المحدد ليس من نوع مسؤول توصيل.');
    }

    return this.deliveryRepository.createAssignment(orderId, deliveryPersonId);
  }
}

export class ListAllDeliveriesUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(): Promise<DeliveryDetailsView[]> {
    return this.deliveryRepository.findAllDetails();
  }
}

export class ListAssignableOrdersUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(): Promise<AssignableOrderView[]> {
    return this.deliveryRepository.findAssignableOrders();
  }
}

export class ListDeliveryPersonnelUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(): Promise<DeliveryPersonSummaryView[]> {
    return this.deliveryRepository.findDeliveryPersonnel();
  }
}

export class ListAssignedDeliveriesUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(deliveryPersonId: number): Promise<DeliveryDetailsView[]> {
    return this.deliveryRepository.findDetailsByDeliveryPerson(
      deliveryPersonId,
      [DeliveryStatus.ASSIGNED, DeliveryStatus.OUT_FOR_DELIVERY],
    );
  }
}

export class ListDeliveryHistoryUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(deliveryPersonId: number): Promise<DeliveryDetailsView[]> {
    return this.deliveryRepository.findDetailsByDeliveryPerson(
      deliveryPersonId,
      [DeliveryStatus.DELIVERED, DeliveryStatus.CANCELLED],
    );
  }
}

export class GetDeliveryStatsUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(deliveryPersonId: number): Promise<DeliveryStatsView> {
    return this.deliveryRepository.getStatsByDeliveryPerson(deliveryPersonId);
  }
}

export class GetDeliveryDetailsUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(
    deliveryId: number,
    requesterId: number,
    requesterRole: AccountType,
  ): Promise<DeliveryDetailsView> {
    const details = await this.deliveryRepository.findDetailsById(deliveryId);
    if (!details) {
      throw new NotFoundError('سجل التوصيل غير موجود.');
    }

    const isAdmin = requesterRole === AccountType.ADMIN;
    const isAssignedPerson =
      requesterRole === AccountType.DELIVERY_PERSON &&
      details.deliveryPerson.accountId === requesterId;

    if (!isAdmin && !isAssignedPerson) {
      throw new ForbiddenError('ليس لديك صلاحية عرض تفاصيل هذا التوصيل.');
    }

    return details;
  }
}

export class UpdateDeliveryStatusUseCase {
  constructor(private readonly deliveryRepository: IDeliveryRepository) {}

  async execute(params: {
    deliveryId: number;
    nextStatus: DeliveryStatus;
    requesterId: number;
    requesterRole: AccountType;
  }): Promise<DeliveryDetailsView> {
    const delivery = await this.deliveryRepository.findById(params.deliveryId);
    if (!delivery) {
      throw new NotFoundError('سجل التوصيل غير موجود.');
    }

    const isAdmin = params.requesterRole === AccountType.ADMIN;
    const isAssignedPerson =
      params.requesterRole === AccountType.DELIVERY_PERSON &&
      delivery.isAssignedTo(params.requesterId);

    if (!isAdmin && !isAssignedPerson) {
      throw new ForbiddenError('ليس لديك صلاحية تحديث حالة هذا التوصيل.');
    }

    if (delivery.deliveryStatus === params.nextStatus) {
      throw new ConflictError('حالة التوصيل محددة بالفعل بهذه القيمة.');
    }

    if (!delivery.canTransitionTo(params.nextStatus)) {
      throw new BadRequestError(
        `انتقال حالة التوصيل غير مسموح من "${delivery.deliveryStatus}" إلى "${params.nextStatus}".`,
      );
    }

    const nextOrderStatus = mapDeliveryStatusToOrderStatus(params.nextStatus);
    const deliveryDate =
      params.nextStatus === DeliveryStatus.DELIVERED ? new Date() : null;

    return this.deliveryRepository.updateStatusTransaction({
      deliveryId: delivery.deliveryId,
      orderId: delivery.orderId,
      newDeliveryStatus: params.nextStatus,
      newOrderStatus: nextOrderStatus,
      deliveryDate,
    });
  }
}
