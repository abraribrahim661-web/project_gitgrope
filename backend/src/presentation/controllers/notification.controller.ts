import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
} from '../../application/interfaces/notification.repository.interface.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.CUSTOMER)
export class NotificationController {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  @Get()
  listNotifications(@CurrentUser() user: RequestUser) {
    return this.notificationRepository.findByCustomerId(user.id);
  }
}
