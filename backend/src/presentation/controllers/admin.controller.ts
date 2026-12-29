import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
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
  AccountType,
  isAccountType,
} from '@domain/value-objects/account-type.enum';
import { Roles } from '../decorators/roles.decorator';
import {
  UpdateAdminOrderStatusRequestDto,
  UpdateAdminProductRequestDto,
  UpdateAdminUserRequestDto,
} from '../dtos/admin.dtos';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { rethrowAsHttpException } from '../utils/http-error.mapper';

function parseOptionalDate(raw?: string): Date | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`صيغة التاريخ غير صالحة: ${raw}`);
  }
  return parsed;
}

function parseOptionalInt(raw?: string): number | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) {
    throw new BadRequestException(`قيمة المعرف غير صالحة: ${raw}`);
  }
  return n;
}

/**
 * FR-12 Platform Administration Controller.
 * All endpoints strictly require JWT authentication and ADMIN role.
 */
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.ADMIN)
export class AdminController {
  constructor(
    private readonly getDashboardStats: GetAdminDashboardStatsUseCase,
    private readonly listUsers: ListAdminUsersUseCase,
    private readonly getUserById: GetAdminUserByIdUseCase,
    private readonly updateUser: UpdateAdminUserUseCase,
    private readonly listMerchants: ListAdminMerchantsUseCase,
    private readonly getMerchantDetails: GetAdminMerchantDetailsUseCase,
    private readonly listCategories: ListAdminCategoriesUseCase,
    private readonly listProducts: ListAdminProductsUseCase,
    private readonly updateProduct: UpdateAdminProductUseCase,
    private readonly deleteProduct: DeleteAdminProductUseCase,
    private readonly listOrders: ListAdminOrdersUseCase,
    private readonly getOrderDetails: GetAdminOrderDetailsUseCase,
    private readonly updateOrderStatus: UpdateAdminOrderStatusUseCase,
    private readonly getReports: GetAdminReportsUseCase,
  ) {}

  @Get('dashboard')
  async dashboard() {
    try {
      const stats = await this.getDashboardStats.execute();
      return { stats };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Users ---

  @Get('users')
  async getUsers(
    @Query('search') search?: string,
    @Query('accountType') accountType?: string,
  ) {
    try {
      let roleFilter: AccountType | undefined;
      if (accountType && accountType.trim() !== '') {
        if (!isAccountType(accountType)) {
          throw new BadRequestException('نوع الحساب غير صالح.');
        }
        roleFilter = accountType;
      }
      const users = await this.listUsers.execute({
        search,
        accountType: roleFilter,
      });
      return { users };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('users/:accountId')
  async getUser(@Param('accountId', ParseIntPipe) accountId: number) {
    try {
      const user = await this.getUserById.execute(accountId);
      return { user };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Patch('users/:accountId')
  async patchUser(
    @Param('accountId', ParseIntPipe) accountId: number,
    @Body() body: UpdateAdminUserRequestDto,
  ) {
    try {
      const user = await this.updateUser.execute(accountId, body);
      return { user };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Merchants ---

  @Get('merchants')
  async getMerchants(@Query('search') search?: string) {
    try {
      const merchants = await this.listMerchants.execute(search);
      return { merchants };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('merchants/:merchantId')
  async getMerchant(@Param('merchantId', ParseIntPipe) merchantId: number) {
    try {
      const merchant = await this.getMerchantDetails.execute(merchantId);
      return { merchant };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Products & Categories ---

  @Get('categories')
  async getCategories() {
    try {
      const categories = await this.listCategories.execute();
      return { categories };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('products')
  async getProducts(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('merchantId') merchantId?: string,
  ) {
    try {
      const products = await this.listProducts.execute({
        search,
        categoryId: parseOptionalInt(categoryId),
        merchantId: parseOptionalInt(merchantId),
      });
      return { products };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Patch('products/:productId')
  async patchProduct(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: UpdateAdminProductRequestDto,
  ) {
    try {
      const product = await this.updateProduct.execute(productId, body);
      return { product };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeProduct(@Param('productId', ParseIntPipe) productId: number) {
    try {
      await this.deleteProduct.execute(productId);
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Orders ---

  @Get('orders')
  async getOrders(
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    try {
      const orders = await this.listOrders.execute({ search, status });
      return { orders };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('orders/:orderId')
  async getOrder(@Param('orderId', ParseIntPipe) orderId: number) {
    try {
      const order = await this.getOrderDetails.execute(orderId);
      return { order };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Patch('orders/:orderId/status')
  async patchOrderStatus(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() body: UpdateAdminOrderStatusRequestDto,
  ) {
    try {
      const order = await this.updateOrderStatus.execute(orderId, body.status);
      return { order };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Reports ---

  @Get('reports')
  async reports(@Query('from') from?: string, @Query('to') to?: string) {
    try {
      const report = await this.getReports.execute({
        from: parseOptionalDate(from),
        to: parseOptionalDate(to),
      });
      return { report };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }
}
