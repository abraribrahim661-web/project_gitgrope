import { Module } from '@nestjs/common';
import {
  CreateAddressUseCase,
  DeleteAddressUseCase,
  GetAddressByIdUseCase,
  ListCustomerAddressesUseCase,
  UpdateAddressUseCase,
} from '@application/use-cases/addresses/address.use-cases';
import {
  AssignDeliveryUseCase,
  GetDeliveryDetailsUseCase,
  GetDeliveryStatsUseCase,
  ListAllDeliveriesUseCase,
  ListAssignableOrdersUseCase,
  ListAssignedDeliveriesUseCase,
  ListDeliveryHistoryUseCase,
  ListDeliveryPersonnelUseCase,
  UpdateDeliveryStatusUseCase,
} from '@application/use-cases/delivery/delivery.use-cases';
import {
  ACCOUNT_REPOSITORY,
  IAccountRepository,
} from '@domain/repositories/account.repository.interface';
import {
  ADDRESS_REPOSITORY,
  IAddressRepository,
} from '@domain/repositories/address.repository.interface';
import {
  DELIVERY_REPOSITORY,
  IDeliveryRepository,
} from '@domain/repositories/delivery.repository.interface';
import { PrismaAddressRepository } from '@infrastructure/repositories/prisma-address.repository';
import { PrismaDeliveryRepository } from '@infrastructure/repositories/prisma-delivery.repository';
import { AddressesController } from '@presentation/controllers/addresses.controller';
import { DeliveriesController } from '@presentation/controllers/deliveries.controller';
import { IdentityModule } from './identity.module';

/**
 * FR-10 Module: Delivery Management & Customer Addresses.
 * Reuses IdentityModule exports (ACCOUNT_REPOSITORY, TOKEN_SERVICE, guards).
 */
@Module({
  imports: [IdentityModule],
  controllers: [AddressesController, DeliveriesController],
  providers: [
    { provide: ADDRESS_REPOSITORY, useClass: PrismaAddressRepository },
    { provide: DELIVERY_REPOSITORY, useClass: PrismaDeliveryRepository },
    {
      provide: ListCustomerAddressesUseCase,
      useFactory: (repo: IAddressRepository) =>
        new ListCustomerAddressesUseCase(repo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: GetAddressByIdUseCase,
      useFactory: (repo: IAddressRepository) => new GetAddressByIdUseCase(repo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: CreateAddressUseCase,
      useFactory: (repo: IAddressRepository) => new CreateAddressUseCase(repo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: UpdateAddressUseCase,
      useFactory: (repo: IAddressRepository) => new UpdateAddressUseCase(repo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: DeleteAddressUseCase,
      useFactory: (repo: IAddressRepository) => new DeleteAddressUseCase(repo),
      inject: [ADDRESS_REPOSITORY],
    },
    {
      provide: AssignDeliveryUseCase,
      useFactory: (
        deliveryRepo: IDeliveryRepository,
        accountRepo: IAccountRepository,
      ) => new AssignDeliveryUseCase(deliveryRepo, accountRepo),
      inject: [DELIVERY_REPOSITORY, ACCOUNT_REPOSITORY],
    },
    {
      provide: ListAllDeliveriesUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new ListAllDeliveriesUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: ListAssignableOrdersUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new ListAssignableOrdersUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: ListDeliveryPersonnelUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new ListDeliveryPersonnelUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: ListAssignedDeliveriesUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new ListAssignedDeliveriesUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: ListDeliveryHistoryUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new ListDeliveryHistoryUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: GetDeliveryStatsUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new GetDeliveryStatsUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: GetDeliveryDetailsUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new GetDeliveryDetailsUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
    {
      provide: UpdateDeliveryStatusUseCase,
      useFactory: (repo: IDeliveryRepository) =>
        new UpdateDeliveryStatusUseCase(repo),
      inject: [DELIVERY_REPOSITORY],
    },
  ],
})
export class DeliveryAddressModule {}
