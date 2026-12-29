import { IsEnum, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { OrderStatus } from '../../domain/enums/order-status.enum.js';
import { PaymentMethod } from '../../domain/enums/payment.enum.js';

export class CreateOrderRequestDto {
  @IsOptional()
  @IsInt({ message: 'معرف العنوان يجب أن يكون رقماً صحيحاً.' })
  @Min(1)
  addressId?: number;

  @IsOptional()
  @IsString({ message: 'عنوان التوصيل يجب أن يكون نصاً.' })
  @MinLength(5, { message: 'يرجى إدخال عنوان توصيل واضح ومفصل.' })
  addressDetails?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsEnum(PaymentMethod, { message: 'وسيلة الدفع المختارة غير مدعومة.' })
  paymentMethod: PaymentMethod;
}

export class RejectOrderRequestDto {
  @IsString({ message: 'سبب الرفض مطلوب.' })
  @MinLength(3, { message: 'يجب توضيح سبب رفض الطلب (3 أحرف على الأقل).' })
  reason: string;
}

export class CancelOrderRequestDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateOrderStatusRequestDto {
  @IsEnum(OrderStatus, { message: 'حالة الطلب المحددة غير صالحة.' })
  status: OrderStatus;
}

export class CreateAddressRequestDto {
  @IsString({ message: 'تفاصيل العنوان مطلوبة.' })
  @MinLength(5, { message: 'يرجى إدخال عنوان توصيل واضح ومفصل.' })
  addressDetails: string;
}
