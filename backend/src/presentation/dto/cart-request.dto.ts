import { IsInt, Min } from 'class-validator';

export class AddToCartRequestDto {
  @IsInt({ message: 'معرف المنتج يجب أن يكون رقماً صحيحاً.' })
  @Min(1, { message: 'معرف المنتج غير صالح.' })
  productId: number;

  @IsInt({ message: 'الكمية يجب أن تكون رقماً صحيحاً.' })
  @Min(1, { message: 'يجب أن تكون الكمية أكبر من صفر.' })
  quantity: number;
}

export class UpdateCartItemQuantityRequestDto {
  @IsInt({ message: 'الكمية يجب أن تكون رقماً صحيحاً.' })
  @Min(1, { message: 'يجب أن تكون الكمية أكبر من صفر.' })
  quantity: number;
}
