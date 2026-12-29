import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common';
import type { CreateAddressUseCase } from '../../application/use-cases/addresses/create-address.use-case.js';
import type { GetCustomerAddressesUseCase } from '../../application/use-cases/addresses/get-customer-addresses.use-case.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CreateAddressRequestDto } from '../dto/order-request.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

export const ADDRESS_USE_CASES = {
  LIST: Symbol('GET_CUSTOMER_ADDRESSES_USE_CASE'),
  CREATE: Symbol('CREATE_ADDRESS_USE_CASE'),
};

@Controller('addresses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.CUSTOMER)
export class AddressController {
  constructor(
    @Inject(ADDRESS_USE_CASES.LIST)
    private readonly getCustomerAddressesUseCase: GetCustomerAddressesUseCase,
    @Inject(ADDRESS_USE_CASES.CREATE)
    private readonly createAddressUseCase: CreateAddressUseCase,
  ) {}

  @Get()
  listAddresses(@CurrentUser() user: RequestUser) {
    return this.getCustomerAddressesUseCase.execute(user.id);
  }

  @Post()
  createAddress(@CurrentUser() user: RequestUser, @Body() body: CreateAddressRequestDto) {
    return this.createAddressUseCase.execute(user.id, body.addressDetails);
  }
}
