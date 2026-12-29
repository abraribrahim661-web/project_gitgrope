import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { OrderStatus } from '@domain/value-objects/delivery-status.enum';

/**
 * Permitted user profile updates by Admin.
 * Notice `accountType` is intentionally omitted to prevent unauthorized privilege changes.
 */
export class UpdateAdminUserRequestDto {
  @IsOptional()
  @IsString({ message: 'الاسم يجب أن يكون نصًا.' })
  @MinLength(2, { message: 'يجب أن يتكون الاسم من حرفين على الأقل.' })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString({ message: 'رقم الهاتف يجب أن يكون نصًا.' })
  @MinLength(6, { message: 'رقم الهاتف غير صالح.' })
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsEmail({}, { message: 'صيغة البريد الإلكتروني غير صحيحة.' })
  @MaxLength(150)
  email?: string | null;
}

export class UpdateAdminProductRequestDto {
  @IsOptional()
  @IsString({ message: 'اسم المنتج يجب أن يكون نصًا.' })
  @MinLength(2, { message: 'اسم المنتج قصير جدًا.' })
  @MaxLength(150)
  productName?: string;

  @IsOptional()
  @IsInt({ message: 'رقم القسم يجب أن يكون عددًا صحيحًا.' })
  @Min(1)
  categoryId?: number;

  @IsOptional()
  @IsNumber({}, { message: 'السعر يجب أن يكون رقمًا.' })
  @Min(0.01, { message: 'يجب أن يكون السعر أكبر من صفر.' })
  price?: number;

  @IsOptional()
  @IsInt({ message: 'الكمية يجب أن تكون عددًا صحيحًا.' })
  @Min(0, { message: 'الكمية لا يمكن أن تكون سالبة.' })
  availableQuantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string | null;
}

export class UpdateAdminOrderStatusRequestDto {
  @IsEnum(OrderStatus, { message: 'حالة الطلب غير صالحة.' })
  status!: OrderStatus;
}
