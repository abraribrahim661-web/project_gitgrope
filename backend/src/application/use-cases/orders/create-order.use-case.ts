import type { PaymentMethod } from '../../../domain/enums/payment.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { AddressRepository } from '../../interfaces/address.repository.interface.js';
import type { CartRepository } from '../../interfaces/cart.repository.interface.js';
import type { CreateOrderGroupInput, OrderRepository } from '../../interfaces/order.repository.interface.js';
import { buildOrderCreatedMessage } from '../../services/order-notification.service.js';

export interface CreateOrderInput {
  customerId: number;
  addressId?: number;
  addressDetails?: string;
  contactPhone?: string;
  paymentMethod: PaymentMethod;
}

export class CreateOrderUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly addressRepository: AddressRepository,
    private readonly orderRepository: OrderRepository,
  ) {}

  async execute(input: CreateOrderInput): Promise<OrderResponseDto[]> {
    const cart = await this.cartRepository.getOrCreateByCustomerId(input.customerId);
    cart.ensureNotEmpty();

    // Verify stock for every item before creating any order (UC-01 alternative flow)
    for (const item of cart.items) {
      item.product.ensureStockAvailable(item.quantity);
    }

    // Resolve or create delivery address linked to the customer (02-ERD.md ADDRESS)
    let resolvedAddressId: number;
    if (input.addressId) {
      const address = await this.addressRepository.findById(input.addressId);
      if (!address) {
        throw new EntityNotFoundException('عنوان التوصيل المحدد غير موجود.');
      }
      if (address.customerId !== input.customerId) {
        throw new ForbiddenDomainException('لا يمكنك استخدام عنوان توصيل يخص عميلاً آخر.');
      }
      resolvedAddressId = address.id;
    } else if (input.addressDetails && input.addressDetails.trim().length >= 5) {
      const detailsWithPhone =
        input.contactPhone && input.contactPhone.trim().length > 0
          ? `${input.addressDetails.trim()} (هاتف: ${input.contactPhone.trim()})`
          : input.addressDetails.trim();
      const createdAddress = await this.addressRepository.create(input.customerId, detailsWithPhone);
      resolvedAddressId = createdAddress.id;
    } else {
      throw new ValidationDomainException('يرجى تحديد عنوان التوصيل أو إدخال عنوان واضح ومفصل.');
    }

    // Group items by merchant so each CUSTOMER_ORDER belongs to a single Merchant_ID
    const merchantGroups = cart.groupByMerchant();
    const orderGroupInputs: CreateOrderGroupInput[] = merchantGroups.map((group) => ({
      customerId: input.customerId,
      merchantId: group.merchantId,
      addressId: resolvedAddressId,
      orderTotal: group.subtotal,
      paymentMethod: input.paymentMethod,
      items: group.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.product.price,
      })),
      notificationMessage: buildOrderCreatedMessage(group.merchantName, group.subtotal),
    }));

    const createdOrders = await this.orderRepository.createOrdersFromCart(cart.id, orderGroupInputs);
    return createdOrders.map(toOrderResponseDto);
  }
}
