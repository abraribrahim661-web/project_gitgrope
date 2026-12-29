import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { normalizePhone } from '../../domain/utils/identifier-normalizer';

export class InitiatePaymentRequestDto {
  @IsInt({ message: 'رقم الطلب يجب أن يكون عدداً صحيحاً' })
  @IsPositive()
  orderId: number;

  @IsEnum(PaymentMethod, {
    message: 'وسيلة الدفع المختارة غير مدعومة (المحافظ الرقمية فقط)',
  })
  paymentMethod: PaymentMethod;

  @Transform(({ value }) => (typeof value === 'string' ? normalizePhone(value) : value))
  @IsString()
  @Matches(/^\+?[0-9]{9,15}$/, {
    message: 'رقم المحفظة غير صحيح (9 إلى 15 رقماً)',
  })
  walletPhone: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsString()
  @MaxLength(64)
  transactionRef?: string;
}

export class VerifyPaymentRequestDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3, { message: 'أدخل الرقم المرجعي للمعاملة' })
  @MaxLength(64)
  transactionRef: string;
}

export class UpdateOrderStatusRequestDto {
  @IsEnum(OrderStatus, { message: 'حالة الطلب المطلوبة غير معتمدة' })
  status: OrderStatus;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsString()
  @MaxLength(250)
  note?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsString()
  @MaxLength(250)
  rejectionReason?: string;
}

export class CancelOrderRequestDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsString()
  @MaxLength(250)
  reason?: string;
}
