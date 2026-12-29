/**
 * AccountType enum representing the supported user roles in the Mersal platform.
 * Matches `ACCOUNT.Account_Type` in 02-ERD.md and backend/prisma/schema.prisma.
 *
 * Pure Domain value object — zero dependencies on NestJS, Prisma, HTTP, or external libraries.
 */
export enum AccountType {
  CUSTOMER = 'CUSTOMER',
  MERCHANT = 'MERCHANT',
  DELIVERY_PERSON = 'DELIVERY_PERSON',
  ADMIN = 'ADMIN',
}

const VALID_ACCOUNT_TYPES = new Set<string>(Object.values(AccountType));

export function isAccountType(value: string): value is AccountType {
  return VALID_ACCOUNT_TYPES.has(value);
}
