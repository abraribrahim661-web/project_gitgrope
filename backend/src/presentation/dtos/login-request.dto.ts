import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * HTTP request body validation DTO for POST /api/v1/auth/login.
 */
export class LoginRequestDto {
  @IsString({ message: 'رقم الهاتف أو البريد الإلكتروني يجب أن يكون نصًا.' })
  @IsNotEmpty({ message: 'يرجى إدخال رقم الهاتف أو البريد الإلكتروني.' })
  @MaxLength(150)
  identifier!: string;

  @IsString({ message: 'كلمة المرور يجب أن تكون نصًا.' })
  @IsNotEmpty({ message: 'يرجى إدخال كلمة المرور.' })
  @MaxLength(128)
  password!: string;
}
