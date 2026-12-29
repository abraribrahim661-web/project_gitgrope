import { Module } from '@nestjs/common';
import {
  ADDRESS_REPOSITORY,
  type AddressRepository,
} from './application/interfaces/address.repository.interface.js';
import {
  CART_REPOSITORY,
  type CartRepository,
} from './application/interfaces/cart.repository.interface.js';
import { NOTIFICATION_REPOSITORY } from './application/interfaces/notification.repository.interface.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from './application/interfaces/order.repository.interface.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from './application/interfaces/product.repository.interface.js';
import { CreateAddressUseCase } from './application/use-cases/addresses/create-address.use-case.js';
import { GetCustomerAddressesUseCase } from './application/use-cases/addresses/get-customer-addresses.use-case.js';
import { AddToCartUseCase } from './application/use-cases/cart/add-to-cart.use-case.js';
import { ClearCartUseCase } from './application/use-cases/cart/clear-cart.use-case.js';
import { GetCartUseCase } from './application/use-cases/cart/get-cart.use-case.js';
import { RemoveCartItemUseCase } from './application/use-cases/cart/remove-cart-item.use-case.js';
import { UpdateCartItemQuantityUseCase } from './application/use-cases/cart/update-cart-item-quantity.use-case.js';
import { ListProductsUseCase } from './application/use-cases/catalog/list-products.use-case.js';
import { AcceptOrderUseCase } from './application/use-cases/orders/accept-order.use-case.js';
import { CancelOrderUseCase } from './application/use-cases/orders/cancel-order.use-case.js';
import { CreateOrderUseCase } from './application/use-cases/orders/create-order.use-case.js';
import { GetCustomerOrdersUseCase } from './application/use-cases/orders/get-customer-orders.use-case.js';
import { GetMerchantOrdersUseCase } from './application/use-cases/orders/get-merchant-orders.use-case.js';
import { GetOrderByIdUseCase } from './application/use-cases/orders/get-order-by-id.use-case.js';
import { RejectOrderUseCase } from './application/use-cases/orders/reject-order.use-case.js';
import { UpdateOrderStatusUseCase } from './application/use-cases/orders/update-order-status.use-case.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { PrismaAddressRepository } from './infrastructure/repositories/prisma-address.repository.js';
import { PrismaCartRepository } from './infrastructure/repositories/prisma-cart.repository.js';
import { PrismaNotificationRepository } from './infrastructure/repositories/prisma-notification.repository.js';
import { PrismaOrderRepository } from './infrastructure/repositories/prisma-order.repository.js';
import { PrismaProductRepository } from './infrastructure/repositories/prisma-product.repository.js';
import {
  ADDRESS_USE_CASES,
  AddressController,
} from './presentation/controllers/address.controller.js';
import { CART_USE_CASES, CartController } from './presentation/controllers/cart.controller.js';
import {
  MERCHANT_ORDER_USE_CASES,
  MerchantOrderController,
} from './presentation/controllers/merchant-order.controller.js';
import { NotificationController } from './presentation/controllers/notification.controller.js';
import {
  ORDER_USE_CASES,
  OrderController,
} from './presentation/controllers/order.controller.js';
import {
  PRODUCT_USE_CASES,
  ProductController,
} from './presentation/controllers/product.controller.js';
import { AuthModule } from './presentation/modules/auth.module.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [
    CartController,
    OrderController,
    MerchantOrderController,
    ProductController,
    AddressController,
    NotificationController,
  ],
  providers: [
    // Infrastructure: repository bindings (inward dependency inversion)
    { provide: CART_REPOSITORY, useClass: PrismaCartRepository },
    { provide: PRODUCT_REPOSITORY, useClass: PrismaProductRepository },
    { provide: ORDER_REPOSITORY, useClass: PrismaOrderRepository },
    { provide: ADDRESS_REPOSITORY, useClass: PrismaAddressRepository },
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },

    // Application: Cart use cases
    {
      provide: CART_USE_CASES.GET,
      useFactory: (cartRepo: CartRepository) => new GetCartUseCase(cartRepo),
      inject: [CART_REPOSITORY],
    },
    {
      provide: CART_USE_CASES.ADD,
      useFactory: (cartRepo: CartRepository, productRepo: ProductRepository) =>
        new AddToCartUseCase(cartRepo, productRepo),
      inject: [CART_REPOSITORY, PRODUCT_REPOSITORY],
    },
    {
      provide: CART_USE_CASES.UPDATE_QUANTITY,
      useFactory: (cartRepo: CartRepository, productRepo: ProductRepository) =>
        new UpdateCartItemQuantityUseCase(cartRepo, productRepo),
      inject: [CART_REPOSITORY, PRODUCT_REPOSITORY],
    },
    {
      provide: CART_USE_CASES.REMOVE_ITEM,
      useFactory: (cartRepo: CartRepository) => new RemoveCartItemUseCase(cartRepo),
      inject: [CART_REPOSITORY],
    },
    {
      provide: CART_USE_CASES.CLEAR,
      useFactory: (cartRepo: CartRepository) => new ClearCartUseCase(cartRepo),
      inject: [CART_REPOSITORY],
    },

    // Application: Order use cases
    {
      provide: ORDER_USE_CASES.CREATE,
      useFactory: (
        cartRepo: CartRepository,
        addressRepo: AddressRepository,
        orderRepo: OrderRepository,
      ) => new CreateOrderUseCase(cartRepo, addressRepo, orderRepo),
      inject: [CART_REPOSITORY, ADDRESS_REPOSITORY, ORDER_REPOSITORY],
    },
    {
      provide: ORDER_USE_CASES.LIST_CUSTOMER,
      useFactory: (orderRepo: OrderRepository) => new GetCustomerOrdersUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },
    {
      provide: ORDER_USE_CASES.GET_BY_ID,
      useFactory: (orderRepo: OrderRepository) => new GetOrderByIdUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },
    {
      provide: ORDER_USE_CASES.CANCEL,
      useFactory: (orderRepo: OrderRepository) => new CancelOrderUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },

    // Application: Merchant order use cases
    {
      provide: MERCHANT_ORDER_USE_CASES.LIST,
      useFactory: (orderRepo: OrderRepository) => new GetMerchantOrdersUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },
    {
      provide: MERCHANT_ORDER_USE_CASES.ACCEPT,
      useFactory: (orderRepo: OrderRepository) => new AcceptOrderUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },
    {
      provide: MERCHANT_ORDER_USE_CASES.REJECT,
      useFactory: (orderRepo: OrderRepository) => new RejectOrderUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },
    {
      provide: MERCHANT_ORDER_USE_CASES.UPDATE_STATUS,
      useFactory: (orderRepo: OrderRepository) => new UpdateOrderStatusUseCase(orderRepo),
      inject: [ORDER_REPOSITORY],
    },

    // Application: Catalog & Address use cases
    {
      provide: PRODUCT_USE_CASES.LIST,
      useFactory: (productRepo: ProductRepository) => new ListProductsUseCase(productRepo),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: ADDRESS_USE_CASES.LIST,
      useFactory: (addressRepo: AddressRepository) => new GetCustomerAddressesUseCase(addressRepo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: ADDRESS_USE_CASES.CREATE,
      useFactory: (addressRepo: AddressRepository) => new CreateAddressUseCase(addressRepo),
      inject: [ADDRESS_REPOSITORY],
    },
  ],
})
export class AppModule {}
