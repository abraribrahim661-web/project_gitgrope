import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAddressRequestDto {
  @IsString({ message: 'تفاصيل العنوان يجب أن تكون نصًا.' })
  @IsNotEmpty({ message: 'يرجى إدخال تفاصيل العنوان.' })
  @MinLength(5, { message: 'يجب أن يحتوي تفاصيل العنوان على 5 أحرف على الأقل.' })
  @MaxLength(500, { message: 'تفاصيل العنوان طويلة جدًا (الحد الأقصى 500 حرف).' })
  addressDetails!: string;
}

export class UpdateAddressRequestDto extends CreateAddressRequestDto {}
