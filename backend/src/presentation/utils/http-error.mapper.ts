import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '@application/errors/app-errors';

export function rethrowAsHttpException(error: unknown): never {
  if (error instanceof NotFoundError) {
    throw new NotFoundException(error.message);
  }
  if (error instanceof ForbiddenError) {
    throw new ForbiddenException(error.message);
  }
  if (error instanceof ConflictError) {
    throw new ConflictException(error.message);
  }
  if (error instanceof BadRequestError) {
    throw new BadRequestException(error.message);
  }
  throw error;
}
