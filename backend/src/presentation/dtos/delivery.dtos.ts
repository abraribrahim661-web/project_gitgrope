import { IsEnum, IsInt, Min } from 'class-validator';
import { DeliveryStatus } from '@domain/value-objects/delivery-status.enum';

export class AssignDeliveryRequestDto {
  @IsInt({ message: 'رقم الطلب يجب أن يكون عددًا صحيحًا.' })
  @Min(1, { message: 'رقم الطلب غير صالح.' })
  orderId!: number;

  @IsInt({ message: 'رقم مسؤول التوصيل يجب أن يكون عددًا صحيحًا.' })
  @Min(1, { message: 'رقم مسؤول التوصيل غير صالح.' })
  deliveryPersonId!: number;
}

export class UpdateDeliveryStatusRequestDto {
  @IsEnum(DeliveryStatus, { message: 'حالة التوصيل غير صالحة.' })
  status!: DeliveryStatus;
}
