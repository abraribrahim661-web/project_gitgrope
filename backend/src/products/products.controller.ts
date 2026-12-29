import { AccountType } from '@prisma/client';
import { Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import * as ProductDto from './product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll(@Query('search') search?: string, @Query('categoryId') categoryId?: string) {
    return this.products.findAll(search, categoryId ? Number(categoryId) : undefined);
  }

  @Get('categories')
  findCategories() {
    return this.products.findCategories();
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  mine(@CurrentUser() user: AuthUser) {
    this.requireMerchant(user);
    return this.products.findByMerchant(user.id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.products.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@CurrentUser() user: AuthUser, @Body() body: ProductDto.CreateProductDto) {
    this.requireMerchant(user);
    return this.products.create(user.id, body);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  update(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() body: ProductDto.UpdateProductDto) {
    this.requireMerchant(user);
    return this.products.update(user.id, id, body);
  }

  @Patch(':id/deactivate')
  @UseGuards(AuthGuard)
  deactivate(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    this.requireMerchant(user);
    return this.products.deactivate(user.id, id);
  }

  private requireMerchant(user: AuthUser) {
    if (user.role !== AccountType.MERCHANT) {
      throw new ForbiddenException('Merchant account required');
    }
  }
}
