import { Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.types';
import { AccountType } from '@prisma/client';
import * as RequestDto from '../common/request.dto';

@Controller('cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    this.requireCustomer(user);
    return this.cart.getCart(user.id);
  }

  @Post('items')
  add(@CurrentUser() user: AuthUser, @Body() body: RequestDto.AddCartItemDto) {
    this.requireCustomer(user);
    return this.cart.addItem(user.id, Number(body.productId), body.quantity ?? 1);
  }

  @Patch('items/:itemId')
  setQuantity(@CurrentUser() user: AuthUser, @Param('itemId', ParseIntPipe) itemId: number, @Body() body: RequestDto.SetCartQuantityDto) {
    this.requireCustomer(user);
    return this.cart.setQuantity(user.id, itemId, Number(body.quantity));
  }

  @Delete('items/:itemId')
  remove(@CurrentUser() user: AuthUser, @Param('itemId', ParseIntPipe) itemId: number) {
    this.requireCustomer(user);
    return this.cart.removeItem(user.id, itemId);
  }

  private requireCustomer(user: AuthUser) {
    if (user.role !== AccountType.CUSTOMER) {
      throw new ForbiddenException('Customer account required');
    }
  }
}
