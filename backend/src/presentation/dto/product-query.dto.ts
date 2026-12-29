import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ProductQueryDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'عبارة البحث يجب أن تكون نصاً.' })
  @MaxLength(100, { message: 'عبارة البحث طويلة جداً.' })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'معرف التصنيف يجب أن يكون رقماً صحيحاً.' })
  @Min(1, { message: 'معرف التصنيف غير صالح.' })
  categoryId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'معرف التاجر يجب أن يكون رقماً صحيحاً.' })
  @Min(1, { message: 'معرف التاجر غير صالح.' })
  merchantId?: number;
}
