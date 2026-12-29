import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  const prisma = {
    notification: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };
  const service = new NotificationsService(prisma as never);

  beforeEach(() => jest.clearAllMocks());

  it('only lists notifications addressed to the authenticated account', async () => {
    prisma.notification.findMany.mockResolvedValue([]);

    await service.findForAccount(42);

    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { recipientId: 42 }, take: 50 }),
    );
  });

  it('marks a notification read only when the account owns it', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 1 });
    prisma.notification.findUnique.mockResolvedValue({ id: 8, recipientId: 42, readStatus: true });

    await service.markRead(42, 8);

    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: 8, recipientId: 42 },
      data: { readStatus: true },
    });
  });

  it('does not disclose or update another account notification', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.markRead(42, 8)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.notification.findUnique).not.toHaveBeenCalled();
  });
});
