import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import {
  ConflictDomainException,
  DomainException,
  EmptyCartException,
  EntityNotFoundException,
  ForbiddenDomainException,
  InsufficientStockException,
  InvalidOrderTransitionException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../domain/exceptions/domain.exception.js';

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;
    if (exception instanceof UnauthorizedDomainException) {
      status = HttpStatus.UNAUTHORIZED;
    } else if (exception instanceof EntityNotFoundException) {
      status = HttpStatus.NOT_FOUND;
    } else if (exception instanceof ForbiddenDomainException) {
      status = HttpStatus.FORBIDDEN;
    } else if (
      exception instanceof ConflictDomainException ||
      exception instanceof InsufficientStockException ||
      exception instanceof InvalidOrderTransitionException
    ) {
      status = HttpStatus.CONFLICT;
    } else if (
      exception instanceof EmptyCartException ||
      exception instanceof ValidationDomainException
    ) {
      status = HttpStatus.BAD_REQUEST;
    }

    response.status(status).json({
      statusCode: status,
      code: exception.code,
      message: exception.message,
    });
  }
}
