import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import {
  AccountNotFoundException,
  DuplicateAccountException,
  InvalidCredentialsException,
  InvalidRefreshTokenException,
} from '../../domain/exceptions/auth.exceptions';
import { AuthExceptionFilter } from './auth-exception.filter';

function createMockHost() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AuthExceptionFilter', () => {
  const filter = new AuthExceptionFilter();

  it('maps InvalidCredentialsException to 401 with generic Arabic message', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new InvalidCredentialsException(), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, message: 'بيانات تسجيل الدخول غير صحيحة' }),
    );
  });

  it('maps InvalidRefreshTokenException to 401', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new InvalidRefreshTokenException(), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401 }),
    );
  });

  it('maps DuplicateAccountException to 409 for phone and email', () => {
    const phoneMock = createMockHost();
    filter.catch(new DuplicateAccountException('phone'), phoneMock.host);
    expect(phoneMock.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(phoneMock.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'يوجد حساب مسجل بنفس رقم الهاتف' }),
    );

    const emailMock = createMockHost();
    filter.catch(new DuplicateAccountException('email'), emailMock.host);
    expect(emailMock.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(emailMock.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'يوجد حساب مسجل بنفس البريد الإلكتروني' }),
    );
  });

  it('maps AccountNotFoundException to 404', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new AccountNotFoundException(), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, message: 'الحساب غير موجود' }),
    );
  });
});
