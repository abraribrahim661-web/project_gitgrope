import { IsString, MinLength } from 'class-validator';

export class LoginRequestDto {
  @IsString()
  @MinLength(3, { message: 'أدخل رقم الهاتف أو البريد الإلكتروني' })
  identifier: string;

  @IsString()
  @MinLength(1, { message: 'أدخل كلمة المرور' })
  password: string;
}
