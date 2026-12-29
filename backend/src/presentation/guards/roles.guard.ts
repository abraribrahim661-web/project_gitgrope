import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AccountType } from '../../domain/enums/account-type.enum.js';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { RequestUser } from '../decorators/current-user.decorator.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AccountType[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();
    if (!request.user) {
      throw new UnauthorizedDomainException('يرجى تسجيل الدخول للوصول إلى هذه الخدمة.');
    }

    if (!requiredRoles.includes(request.user.role)) {
      throw new ForbiddenDomainException('ليس لديك الصلاحية المناسبة لتنفيذ هذا الإجراء.');
    }

    return true;
  }
}
