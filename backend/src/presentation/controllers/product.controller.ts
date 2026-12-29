import { Controller, Get, Inject, Query, ValidationPipe } from '@nestjs/common';
import type { ListProductsUseCase } from '../../application/use-cases/catalog/list-products.use-case.js';
import { ProductQueryDto } from '../dto/product-query.dto.js';

const productQueryValidationPipe = new ValidationPipe({
  expectedType: ProductQueryDto,
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

export const PRODUCT_USE_CASES = {
  LIST: Symbol('LIST_PRODUCTS_USE_CASE'),
};

@Controller('products')
export class ProductController {
  constructor(
    @Inject(PRODUCT_USE_CASES.LIST)
    private readonly listProductsUseCase: ListProductsUseCase,
  ) {}

  @Get()
  listProducts(@Query(productQueryValidationPipe) query: ProductQueryDto) {
    return this.listProductsUseCase.execute(query);
  }
}
