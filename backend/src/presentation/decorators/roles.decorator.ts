import { SetMetadata } from '@nestjs/common';
import type { AccountType } from '../../domain/enums/account-type.enum.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AccountType[]) => SetMetadata(ROLES_KEY, roles);
