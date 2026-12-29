import {
  AdminCategoryOption,
  AdminDashboardStats,
  AdminMerchantDetails,
  AdminMerchantSummary,
  AdminOrderDetails,
  AdminOrderFilter,
  AdminOrderSummary,
  AdminProductFilter,
  AdminProductSummary,
  AdminReportsData,
  AdminUserFilter,
  AdminUserSummary,
  canTransitionOrderStatus,
  DateRangeFilter,
  IAdminRepository,
  UpdateAdminProductInput,
  UpdateAdminUserInput,
} from '@domain/repositories/admin.repository.interface';
import {
  DeliveryStatus,
  isOrderStatus,
  OrderStatus,
} from '@domain/value-objects/delivery-status.enum';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../errors/app-errors';

export class GetAdminDashboardStatsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(): Promise<AdminDashboardStats> {
    return this.adminRepo.getDashboardStats();
  }
}

export class ListAdminUsersUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(filter: AdminUserFilter): Promise<AdminUserSummary[]> {
    return this.adminRepo.listUsers(filter);
  }
}

export class GetAdminUserByIdUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  async execute(accountId: number): Promise<AdminUserSummary> {
    const user = await this.adminRepo.getUserById(accountId);
    if (!user) throw new NotFoundError('المستخدم غير موجود.');
    return user;
  }
}

export class UpdateAdminUserUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}

  async execute(
    accountId: number,
    data: UpdateAdminUserInput,
  ): Promise<AdminUserSummary> {
    const existing = await this.adminRepo.getUserById(accountId);
    if (!existing) throw new NotFoundError('المستخدم غير موجود.');

    const payload: UpdateAdminUserInput = {};
    if (data.name !== undefined) {
      const cleanedName = data.name.trim();
      if (cleanedName.length < 2) {
        throw new BadRequestError('يجب أن يتكون الاسم من حرفين على الأقل.');
      }
      payload.name = cleanedName;
    }

    if (data.phone !== undefined) {
      const cleanedPhone = data.phone.trim();
      if (cleanedPhone.length < 6) {
        throw new BadRequestError('رقم الهاتف غير صالح.');
      }
      const phoneTaken = await this.adminRepo.existsOtherUserByPhone(
        cleanedPhone,
        accountId,
      );
      if (phoneTaken) {
        throw new ConflictError('رقم الهاتف مستخدم لحساب آخر بالفعل.');
      }
      payload.phone = cleanedPhone;
    }

    if (data.email !== undefined) {
      if (data.email === null || data.email.trim() === '') {
        payload.email = null;
      } else {
        const cleanedEmail = data.email.trim().toLowerCase();
        const emailTaken = await this.adminRepo.existsOtherUserByEmail(
          cleanedEmail,
          accountId,
        );
        if (emailTaken) {
          throw new ConflictError('البريد الإلكتروني مستخدم لحساب آخر بالفعل.');
        }
        payload.email = cleanedEmail;
      }
    }

    if (Object.keys(payload).length === 0) {
      throw new BadRequestError('لا توجد بيانات لتحديثها.');
    }

    return this.adminRepo.updateUser(accountId, payload);
  }
}

export class ListAdminMerchantsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(search?: string): Promise<AdminMerchantSummary[]> {
    return this.adminRepo.listMerchants(search);
  }
}

export class GetAdminMerchantDetailsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  async execute(merchantId: number): Promise<AdminMerchantDetails> {
    const merchant = await this.adminRepo.getMerchantDetails(merchantId);
    if (!merchant) throw new NotFoundError('التاجر غير موجود.');
    return merchant;
  }
}

export class ListAdminCategoriesUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(): Promise<AdminCategoryOption[]> {
    return this.adminRepo.listCategories();
  }
}

export class ListAdminProductsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(filter: AdminProductFilter): Promise<AdminProductSummary[]> {
    return this.adminRepo.listProducts(filter);
  }
}

export class UpdateAdminProductUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}

  async execute(
    productId: number,
    data: UpdateAdminProductInput,
  ): Promise<AdminProductSummary> {
    const existing = await this.adminRepo.getProductById(productId);
    if (!existing) throw new NotFoundError('المنتج غير موجود.');

    if (data.categoryId !== undefined) {
      const catOk = await this.adminRepo.categoryExists(data.categoryId);
      if (!catOk) throw new BadRequestError('القسم المحدد غير موجود.');
    }
    if (data.price !== undefined && data.price <= 0) {
      throw new BadRequestError('يجب أن يكون سعر المنتج أكبر من صفر.');
    }
    if (data.availableQuantity !== undefined && data.availableQuantity < 0) {
      throw new BadRequestError('الكمية المتاحة لا يمكن أن تكون سالبة.');
    }

    return this.adminRepo.updateProduct(productId, data);
  }
}

export class DeleteAdminProductUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}

  async execute(productId: number): Promise<void> {
    const existing = await this.adminRepo.getProductById(productId);
    if (!existing) throw new NotFoundError('المنتج غير موجود.');
    if (existing.isUsedInHistory) {
      throw new ConflictError(
        'لا يمكن حذف هذا المنتج لأنه مرتبط بطلبات سابقة أو بسلة مشتريات. يمكنك ضبط الكمية إلى 0 لإيقاف عرضه.',
      );
    }
    await this.adminRepo.deleteProduct(productId);
  }
}

export class ListAdminOrdersUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  execute(filter: AdminOrderFilter): Promise<AdminOrderSummary[]> {
    return this.adminRepo.listOrders(filter);
  }
}

export class GetAdminOrderDetailsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}
  async execute(orderId: number): Promise<AdminOrderDetails> {
    const order = await this.adminRepo.getOrderDetails(orderId);
    if (!order) throw new NotFoundError('الطلب غير موجود.');
    return order;
  }
}

export class UpdateAdminOrderStatusUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}

  async execute(
    orderId: number,
    nextStatus: OrderStatus,
  ): Promise<AdminOrderDetails> {
    const existing = await this.adminRepo.getOrderDetails(orderId);
    if (!existing) throw new NotFoundError('الطلب غير موجود.');

    if (!isOrderStatus(existing.orderStatus)) {
      throw new BadRequestError('حالة الطلب الحالية غير معروفة.');
    }
    if (existing.orderStatus === nextStatus) {
      throw new ConflictError('الطلب بالفعل بهذه الحالة.');
    }
    if (!canTransitionOrderStatus(existing.orderStatus, nextStatus)) {
      throw new BadRequestError(
        `لا يمكن تغيير حالة الطلب من "${existing.orderStatus}" إلى "${nextStatus}".`,
      );
    }

    let nextDeliveryStatus: DeliveryStatus | null = null;
    let deliveryDate: Date | null = null;
    if (existing.deliveryId) {
      if (nextStatus === OrderStatus.OUT_FOR_DELIVERY) {
        nextDeliveryStatus = DeliveryStatus.OUT_FOR_DELIVERY;
      } else if (nextStatus === OrderStatus.DELIVERED) {
        nextDeliveryStatus = DeliveryStatus.DELIVERED;
        deliveryDate = new Date();
      } else if (nextStatus === OrderStatus.CANCELLED) {
        nextDeliveryStatus = DeliveryStatus.CANCELLED;
      }
    }

    return this.adminRepo.updateOrderStatusTransaction({
      orderId,
      nextOrderStatus: nextStatus,
      linkedDeliveryId: existing.deliveryId,
      nextDeliveryStatus,
      deliveryDate,
    });
  }
}

export class GetAdminReportsUseCase {
  constructor(private readonly adminRepo: IAdminRepository) {}

  execute(filter: DateRangeFilter): Promise<AdminReportsData> {
    if (filter.from && filter.to && filter.from > filter.to) {
      throw new BadRequestError(
        'تاريخ البداية يجب أن يكون قبل أو يساوي تاريخ النهاية.',
      );
    }
    return this.adminRepo.getReports(filter);
  }
}
