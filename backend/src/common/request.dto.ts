import { DeliveryStatus, OrderStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class AddCartItemDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  productId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity?: number;
}

export class SetCartQuantityDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity!: number;
}

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  addressId!: number;
}

export class PaymentDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  orderId!: number;

  @IsString()
  @IsIn(['CASH_ON_DELIVERY'])
  method!: 'CASH_ON_DELIVERY';
}

export class AssignDeliveryDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  orderId!: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  deliveryPersonId!: number;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectionReason?: string;
}

export class UpdateDeliveryStatusDto {
  @IsEnum(DeliveryStatus)
  status!: DeliveryStatus;
}
