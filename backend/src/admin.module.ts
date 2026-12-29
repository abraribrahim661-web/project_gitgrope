import { Module } from '@nestjs/common';
import {
  DeleteAdminProductUseCase,
  GetAdminDashboardStatsUseCase,
  GetAdminMerchantDetailsUseCase,
  GetAdminOrderDetailsUseCase,
  GetAdminReportsUseCase,
  GetAdminUserByIdUseCase,
  ListAdminCategoriesUseCase,
  ListAdminMerchantsUseCase,
  ListAdminOrdersUseCase,
  ListAdminProductsUseCase,
  ListAdminUsersUseCase,
  UpdateAdminOrderStatusUseCase,
  UpdateAdminProductUseCase,
  UpdateAdminUserUseCase,
} from '@application/use-cases/admin/admin.use-cases';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '@domain/repositories/admin.repository.interface';
import { PrismaAdminRepository } from '@infrastructure/repositories/prisma-admin.repository';
import { AdminController } from '@presentation/controllers/admin.controller';
import { IdentityModule } from './identity.module';

/**
 * FR-12 Module: Platform Administration & Dashboard.
 * Reuses IdentityModule guards and tokens.
 */
@Module({
  imports: [IdentityModule],
  controllers: [AdminController],
  providers: [
    { provide: ADMIN_REPOSITORY, useClass: PrismaAdminRepository },
    {
      provide: GetAdminDashboardStatsUseCase,
      useFactory: (repo: IAdminRepository) =>
        new GetAdminDashboardStatsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: ListAdminUsersUseCase,
      useFactory: (repo: IAdminRepository) => new ListAdminUsersUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: GetAdminUserByIdUseCase,
      useFactory: (repo: IAdminRepository) => new GetAdminUserByIdUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: UpdateAdminUserUseCase,
      useFactory: (repo: IAdminRepository) => new UpdateAdminUserUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: ListAdminMerchantsUseCase,
      useFactory: (repo: IAdminRepository) =>
        new ListAdminMerchantsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: GetAdminMerchantDetailsUseCase,
      useFactory: (repo: IAdminRepository) =>
        new GetAdminMerchantDetailsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: ListAdminCategoriesUseCase,
      useFactory: (repo: IAdminRepository) =>
        new ListAdminCategoriesUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: ListAdminProductsUseCase,
      useFactory: (repo: IAdminRepository) =>
        new ListAdminProductsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: UpdateAdminProductUseCase,
      useFactory: (repo: IAdminRepository) =>
        new UpdateAdminProductUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: DeleteAdminProductUseCase,
      useFactory: (repo: IAdminRepository) =>
        new DeleteAdminProductUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: ListAdminOrdersUseCase,
      useFactory: (repo: IAdminRepository) => new ListAdminOrdersUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: GetAdminOrderDetailsUseCase,
      useFactory: (repo: IAdminRepository) =>
        new GetAdminOrderDetailsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: UpdateAdminOrderStatusUseCase,
      useFactory: (repo: IAdminRepository) =>
        new UpdateAdminOrderStatusUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
    {
      provide: GetAdminReportsUseCase,
      useFactory: (repo: IAdminRepository) => new GetAdminReportsUseCase(repo),
      inject: [ADMIN_REPOSITORY],
    },
  ],
})
export class AdminModule {}
