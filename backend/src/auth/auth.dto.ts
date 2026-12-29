import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(30)
  phone!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password!: string;

  @IsIn(['CUSTOMER', 'MERCHANT'])
  accountType!: 'CUSTOMER' | 'MERCHANT';

  @ValidateIf((input: RegisterDto) => input.accountType === 'CUSTOMER')
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  addressDetails!: string;
}

export class LoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(254)
  identifier!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}
