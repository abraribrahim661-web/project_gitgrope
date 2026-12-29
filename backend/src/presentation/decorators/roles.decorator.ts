import { SetMetadata } from '@nestjs/common';
import { AccountType } from '../../domain/enums/account-type.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AccountType[]) => SetMetadata(ROLES_KEY, roles);
