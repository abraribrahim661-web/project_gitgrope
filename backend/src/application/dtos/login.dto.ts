import { PublicAccountProps } from '@domain/entities/account.entity';

/**
 * Input DTO for the Login Use Case (SRS FR-02).
 * `identifier` accepts either a phone number or an email address.
 */
export interface LoginInputDto {
  identifier: string;
  password: string;
}

/**
 * Output DTO returned on successful authentication.
 * Uses `PublicAccountProps` to guarantee `passwordHash` is never exposed.
 */
export interface LoginOutputDto {
  accessToken: string;
  account: PublicAccountProps;
}
