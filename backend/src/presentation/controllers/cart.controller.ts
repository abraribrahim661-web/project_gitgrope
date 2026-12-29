import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AddToCartUseCase } from '../../application/use-cases/cart/add-to-cart.use-case.js';
import type { ClearCartUseCase } from '../../application/use-cases/cart/clear-cart.use-case.js';
import type { GetCartUseCase } from '../../application/use-cases/cart/get-cart.use-case.js';
import type { RemoveCartItemUseCase } from '../../application/use-cases/cart/remove-cart-item.use-case.js';
import type { UpdateCartItemQuantityUseCase } from '../../application/use-cases/cart/update-cart-item-quantity.use-case.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import {
  AddToCartRequestDto,
  UpdateCartItemQuantityRequestDto,
} from '../dto/cart-request.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

export const CART_USE_CASES = {
  GET: Symbol('GET_CART_USE_CASE'),
  ADD: Symbol('ADD_TO_CART_USE_CASE'),
  UPDATE_QUANTITY: Symbol('UPDATE_CART_ITEM_QUANTITY_USE_CASE'),
  REMOVE_ITEM: Symbol('REMOVE_CART_ITEM_USE_CASE'),
  CLEAR: Symbol('CLEAR_CART_USE_CASE'),
};

@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.CUSTOMER)
export class CartController {
  constructor(
    @Inject(CART_USE_CASES.GET) private readonly getCartUseCase: GetCartUseCase,
    @Inject(CART_USE_CASES.ADD) private readonly addToCartUseCase: AddToCartUseCase,
    @Inject(CART_USE_CASES.UPDATE_QUANTITY)
    private readonly updateQuantityUseCase: UpdateCartItemQuantityUseCase,
    @Inject(CART_USE_CASES.REMOVE_ITEM)
    private readonly removeItemUseCase: RemoveCartItemUseCase,
    @Inject(CART_USE_CASES.CLEAR) private readonly clearCartUseCase: ClearCartUseCase,
  ) {}

  @Get()
  getCart(@CurrentUser() user: RequestUser) {
    return this.getCartUseCase.execute(user.id);
  }

  @Post('items')
  addItem(@CurrentUser() user: RequestUser, @Body() body: AddToCartRequestDto) {
    return this.addToCartUseCase.execute({
      customerId: user.id,
      productId: body.productId,
      quantity: body.quantity,
    });
  }

  @Patch('items/:itemId')
  updateQuantity(
    @CurrentUser() user: RequestUser,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() body: UpdateCartItemQuantityRequestDto,
  ) {
    return this.updateQuantityUseCase.execute({
      customerId: user.id,
      cartItemId: itemId,
      quantity: body.quantity,
    });
  }

  @Delete('items/:itemId')
  removeItem(
    @CurrentUser() user: RequestUser,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    return this.removeItemUseCase.execute({
      customerId: user.id,
      cartItemId: itemId,
    });
  }

  @Delete()
  clearCart(@CurrentUser() user: RequestUser) {
    return this.clearCartUseCase.execute(user.id);
  }
}
