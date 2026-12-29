import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  findForAccount(recipientId: number) {
    return this.prisma.notification.findMany({
      where: { recipientId },
      include: { order: { select: { id: true, orderNumber: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(recipientId: number, notificationId: number) {
    const updated = await this.prisma.notification.updateMany({
      where: { id: notificationId, recipientId },
      data: { readStatus: true },
    });
    if (updated.count !== 1) throw new NotFoundException('الإشعار غير موجود');
    return this.prisma.notification.findUnique({ where: { id: notificationId } });
  }
}
