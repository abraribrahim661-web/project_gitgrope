import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccountType } from '../../domain/enums/account-type.enum';
import { RolesGuard } from './roles.guard';

function createMockContext(user?: { id: number; accountType: AccountType }): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when no roles metadata is defined', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createMockContext())).toBe(true);
  });

  it('allows access when user has an authorized role', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([AccountType.MERCHANT, AccountType.ADMIN]);
    expect(
      guard.canActivate(createMockContext({ id: 1, accountType: AccountType.MERCHANT })),
    ).toBe(true);
  });

  it('throws ForbiddenException when user has an unauthorized role', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([AccountType.MERCHANT, AccountType.DELIVERY_PERSON]);
    expect(() =>
      guard.canActivate(createMockContext({ id: 2, accountType: AccountType.CUSTOMER })),
    ).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when request has no user', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([AccountType.ADMIN]);
    expect(() => guard.canActivate(createMockContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
