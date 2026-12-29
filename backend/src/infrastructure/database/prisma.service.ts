import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * PrismaService wraps PrismaClient for NestJS dependency injection.
 * During the Foundation Phase, connection is lazy so the application can boot
 * even before PostgreSQL credentials/migrations are provisioned locally.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
    } catch (error) {
      this.logger.warn(`Error disconnecting PrismaClient: ${String(error)}`);
    }
  }
}
