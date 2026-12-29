import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  AccountNotFoundException,
  DuplicateAccountException,
  InvalidCredentialsException,
  InvalidRefreshTokenException,
} from '../../domain/exceptions/auth.exceptions';

@Catch(
  InvalidCredentialsException,
  DuplicateAccountException,
  AccountNotFoundException,
  InvalidRefreshTokenException,
)
export class AuthExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;
    let message = exception.message;

    if (exception instanceof InvalidCredentialsException) {
      status = HttpStatus.UNAUTHORIZED;
      message = 'بيانات تسجيل الدخول غير صحيحة';
    } else if (exception instanceof InvalidRefreshTokenException) {
      status = HttpStatus.UNAUTHORIZED;
      message = 'الجلسة منتهية أو غير صالحة، يرجى تسجيل الدخول مجدداً';
    } else if (exception instanceof DuplicateAccountException) {
      status = HttpStatus.CONFLICT;
      message = exception.message.includes('phone')
        ? 'يوجد حساب مسجل بنفس رقم الهاتف'
        : 'يوجد حساب مسجل بنفس البريد الإلكتروني';
    } else if (exception instanceof AccountNotFoundException) {
      status = HttpStatus.NOT_FOUND;
      message = 'الحساب غير موجود';
    }

    response.status(status).json({
      statusCode: status,
      error: exception.name,
      message,
    });
  }
}
