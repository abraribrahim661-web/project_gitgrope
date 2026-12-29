export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');

export interface NotificationRepository {
  create(customerId: number, orderId: number, message: string): Promise<void>;
  findByCustomerId(customerId: number): Promise<Array<{
    id: number;
    customerId: number;
    orderId: number;
    message: string;
    notificationDate: Date;
    readStatus: string;
  }>>;
}
