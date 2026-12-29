import { Injectable } from '@nestjs/common';
import type { NotificationRepository } from '../../application/interfaces/notification.repository.interface.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerId: number, orderId: number, message: string): Promise<void> {
    await this.prisma.notification.create({
      data: {
        customerId,
        orderId,
        message,
      },
    });
  }

  async findByCustomerId(customerId: number) {
    return this.prisma.notification.findMany({
      where: { customerId },
      orderBy: { notificationDate: 'desc' },
    });
  }
}
