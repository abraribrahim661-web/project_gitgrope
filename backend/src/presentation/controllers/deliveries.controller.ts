import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TokenPayload } from '@application/ports/token-service.interface';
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
import { AccountType } from '@domain/value-objects/account-type.enum';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import {
  AssignDeliveryRequestDto,
  UpdateDeliveryStatusRequestDto,
} from '../dtos/delivery.dtos';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { rethrowAsHttpException } from '../utils/http-error.mapper';

/**
 * Delivery Management endpoints (FR-10).
 * Protected by JWT authentication and role-based authorization.
 */
@Controller('deliveries')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DeliveriesController {
  constructor(
    private readonly assignDelivery: AssignDeliveryUseCase,
    private readonly listAllDeliveries: ListAllDeliveriesUseCase,
    private readonly listAssignableOrders: ListAssignableOrdersUseCase,
    private readonly listDeliveryPersonnel: ListDeliveryPersonnelUseCase,
    private readonly listAssignedDeliveries: ListAssignedDeliveriesUseCase,
    private readonly listDeliveryHistory: ListDeliveryHistoryUseCase,
    private readonly getDeliveryStats: GetDeliveryStatsUseCase,
    private readonly getDeliveryDetails: GetDeliveryDetailsUseCase,
    private readonly updateDeliveryStatus: UpdateDeliveryStatusUseCase,
  ) {}

  // --- Admin endpoints ---

  @Get('assignable-orders')
  @Roles(AccountType.ADMIN)
  async getAssignableOrders() {
    try {
      const orders = await this.listAssignableOrders.execute();
      return { orders };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('personnel')
  @Roles(AccountType.ADMIN)
  async getPersonnel() {
    try {
      const personnel = await this.listDeliveryPersonnel.execute();
      return { personnel };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Post('assign')
  @Roles(AccountType.ADMIN)
  async assign(@Body() body: AssignDeliveryRequestDto) {
    try {
      const delivery = await this.assignDelivery.execute(
        body.orderId,
        body.deliveryPersonId,
      );
      return { delivery };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get()
  @Roles(AccountType.ADMIN)
  async listAll() {
    try {
      const deliveries = await this.listAllDeliveries.execute();
      return { deliveries };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Delivery Personnel endpoints ---

  @Get('my-assigned')
  @Roles(AccountType.DELIVERY_PERSON)
  async getMyAssigned(@CurrentUser() user: TokenPayload) {
    try {
      const deliveries = await this.listAssignedDeliveries.execute(user.sub);
      return { deliveries };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('my-history')
  @Roles(AccountType.DELIVERY_PERSON)
  async getMyHistory(@CurrentUser() user: TokenPayload) {
    try {
      const deliveries = await this.listDeliveryHistory.execute(user.sub);
      return { deliveries };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get('my-stats')
  @Roles(AccountType.DELIVERY_PERSON)
  async getMyStats(@CurrentUser() user: TokenPayload) {
    try {
      const stats = await this.getDeliveryStats.execute(user.sub);
      return { stats };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  // --- Shared Admin / Assigned Delivery Person endpoints ---

  @Get(':deliveryId')
  @Roles(AccountType.ADMIN, AccountType.DELIVERY_PERSON)
  async getOne(
    @Param('deliveryId', ParseIntPipe) deliveryId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      const delivery = await this.getDeliveryDetails.execute(
        deliveryId,
        user.sub,
        user.accountType,
      );
      return { delivery };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Patch(':deliveryId/status')
  @Roles(AccountType.ADMIN, AccountType.DELIVERY_PERSON)
  async updateStatus(
    @Param('deliveryId', ParseIntPipe) deliveryId: number,
    @Body() body: UpdateDeliveryStatusRequestDto,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      const delivery = await this.updateDeliveryStatus.execute({
        deliveryId,
        nextStatus: body.status,
        requesterId: user.sub,
        requesterRole: user.accountType,
      });
      return { delivery };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }
}
