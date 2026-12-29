import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TokenPayload } from '@application/ports/token-service.interface';
import {
  CreateAddressUseCase,
  DeleteAddressUseCase,
  GetAddressByIdUseCase,
  ListCustomerAddressesUseCase,
  UpdateAddressUseCase,
} from '@application/use-cases/addresses/address.use-cases';
import { AccountType } from '@domain/value-objects/account-type.enum';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import {
  CreateAddressRequestDto,
  UpdateAddressRequestDto,
} from '../dtos/address.dtos';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { rethrowAsHttpException } from '../utils/http-error.mapper';

/**
 * Customer Address Management endpoints (FR-10).
 * Restricted strictly to CUSTOMER accounts; ownership enforced in use cases.
 */
@Controller('addresses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.CUSTOMER)
export class AddressesController {
  constructor(
    private readonly listAddresses: ListCustomerAddressesUseCase,
    private readonly getAddressById: GetAddressByIdUseCase,
    private readonly createAddress: CreateAddressUseCase,
    private readonly updateAddress: UpdateAddressUseCase,
    private readonly deleteAddress: DeleteAddressUseCase,
  ) {}

  @Get()
  async list(@CurrentUser() user: TokenPayload) {
    try {
      const addresses = await this.listAddresses.execute(user.sub);
      return { addresses };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Get(':addressId')
  async getOne(
    @Param('addressId', ParseIntPipe) addressId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      const address = await this.getAddressById.execute(addressId, user.sub);
      return { address };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Post()
  async create(
    @Body() body: CreateAddressRequestDto,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      const address = await this.createAddress.execute(
        user.sub,
        body.addressDetails,
      );
      return { address };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Patch(':addressId')
  async update(
    @Param('addressId', ParseIntPipe) addressId: number,
    @Body() body: UpdateAddressRequestDto,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      const address = await this.updateAddress.execute(
        addressId,
        user.sub,
        body.addressDetails,
      );
      return { address };
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }

  @Delete(':addressId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('addressId', ParseIntPipe) addressId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    try {
      await this.deleteAddress.execute(addressId, user.sub);
    } catch (error) {
      rethrowAsHttpException(error);
    }
  }
}
