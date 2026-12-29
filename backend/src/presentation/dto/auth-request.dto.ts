import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { AccountType } from '../../domain/enums/account-type.enum.js';

export class RegisterRequestDto {
  @IsString({ message: 'الاسم مطلوب.' })
  @MinLength(2, { message: 'يجب أن لا يقل الاسم عن حرفين.' })
  name: string;

  @IsString({ message: 'رقم الهاتف مطلوب.' })
  @MinLength(6, { message: 'يرجى إدخال رقم هاتف صحيح.' })
  phone: string;

  @IsOptional()
  @IsEmail({}, { message: 'صيغة البريد الإلكتروني غير صحيحة.' })
  email?: string;

  @IsString({ message: 'كلمة المرور مطلوبة.' })
  @MinLength(6, { message: 'يجب أن لا تقل كلمة المرور عن 6 أحرف.' })
  password: string;

  @IsOptional()
  @IsIn([AccountType.CUSTOMER, AccountType.MERCHANT], {
    message: 'نوع الحساب يجب أن يكون عميلاً (CUSTOMER) أو تاجراً (MERCHANT).',
  })
  accountType?: AccountType;
}

export class LoginRequestDto {
  @IsString({ message: 'رقم الهاتف أو البريد الإلكتروني مطلوب.' })
  @MinLength(3, { message: 'يرجى إدخال رقم الهاتف أو البريد الإلكتروني.' })
  identifier: string;

  @IsString({ message: 'كلمة المرور مطلوبة.' })
  @MinLength(1, { message: 'يرجى إدخال كلمة المرور.' })
  password: string;
}

export class UpdateProfileRequestDto {
  @IsString({ message: 'الاسم مطلوب.' })
  @MinLength(2, { message: 'يجب أن لا يقل الاسم عن حرفين.' })
  name: string;

  @IsOptional()
  @IsEmail({}, { message: 'صيغة البريد الإلكتروني غير صحيحة.' })
  email?: string | null;
}

export class ChangePasswordRequestDto {
  @IsString({ message: 'كلمة المرور الحالية مطلوبة.' })
  @MinLength(1, { message: 'يرجى إدخال كلمة المرور الحالية.' })
  currentPassword: string;

  @IsString({ message: 'كلمة المرور الجديدة مطلوبة.' })
  @MinLength(6, { message: 'يجب أن لا تقل كلمة المرور الجديدة عن 6 أحرف.' })
  newPassword: string;
}
