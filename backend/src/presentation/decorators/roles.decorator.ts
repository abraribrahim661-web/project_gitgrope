import { SetMetadata } from '@nestjs/common';
import { AccountType } from '@domain/value-objects/account-type.enum';

export const ROLES_KEY = 'roles';

/**
 * Decorator specifying which AccountType roles are allowed to access a route.
 * Example: @Roles(AccountType.ADMIN)
 */
export const Roles = (...roles: AccountType[]) => SetMetadata(ROLES_KEY, roles);
