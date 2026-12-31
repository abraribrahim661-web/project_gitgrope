import { OrderTracking } from '../../domain/entities/order-tracking.entity';
import { Payment } from '../../domain/entities/payment.entity';
import { AccountType } from '../../domain/enums/account-type.enum';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import {
  DuplicateTransactionRefException,
  InvalidOrderTransitionException,
  OrderCancelledException,
  PaymentAccessDeniedException,
  PaymentAlreadyCompletedException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import { SandboxDigitalWalletAdapter } from '../../infrastructure/payment-providers/sandbox-wallet.adapter';
import {
  OrderTrackingRepository,
  UpdateOrderStatusData,
} from '../interfaces/order-tracking-repository.interface';
import {
  CreatePaymentData,
  PaymentRepository,
  UpdatePaymentResultData,
} from '../interfaces/payment-repository.interface';
import { GetOrderPaymentUseCase } from './get-order-payment.use-case';
import { GetOrderTrackingUseCase } from './get-order-tracking.use-case';
import { InitiatePaymentUseCase } from './initiate-payment.use-case';
import { UpdateOrderStatusUseCase } from './update-order-status.use-case';
import { VerifyPaymentUseCase } from './verify-payment.use-case';

class InMemoryPaymentRepository implements PaymentRepository {
  public payments: Payment[] = [];
  private nextId = 1;

  async create(data: CreatePaymentData): Promise<Payment> {
    if (this.payments.some((p) => p.transactionRef === data.transactionRef)) {
      throw new DuplicateTransactionRefException();
    }
    const payment = new Payment({
      id: this.nextId++,
      orderId: data.orderId,
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      walletPhone: data.walletPhone,
      transactionRef: data.transactionRef,
      paymentStatus: data.paymentStatus,
      providerMessage: data.providerMessage,
      verifiedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.payments.push(payment);
    return payment;
  }

  async findById(id: number): Promise<Payment | null> {
    return this.payments.find((p) => p.id === id) ?? null;
  }

  async findByTransactionRef(transactionRef: string): Promise<Payment | null> {
    return this.payments.find((p) => p.transactionRef === transactionRef) ?? null;
  }

  async findByOrderId(orderId: number): Promise<Payment[]> {
    return this.payments.filter((p) => p.orderId === orderId);
  }

  async updateResult(id: number, data: UpdatePaymentResultData): Promise<Payment> {
    const idx = this.payments.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Payment not found');
    const existing = this.payments[idx];
    const updated = new Payment({
      ...existing,
      paymentStatus: data.paymentStatus,
      providerMessage: data.providerMessage,
      verifiedAt: data.verifiedAt,
      updatedAt: new Date(),
    });
    this.payments[idx] = updated;
    return updated;
  }
}

class InMemoryOrderRepository implements OrderTrackingRepository {
  public orders: OrderTracking[] = [];

  constructor(private readonly paymentRepo: InMemoryPaymentRepository) {}

  private hydrate(order: OrderTracking): OrderTracking {
    return new OrderTracking({
      ...order,
      payments: this.paymentRepo.payments.filter((p) => p.orderId === order.id),
    });
  }

  async findById(orderId: number): Promise<OrderTracking | null> {
    const order = this.orders.find((o) => o.id === orderId);
    return order ? this.hydrate(order) : null;
  }

  async findForAccount(
    accountId: number,
    accountType: AccountType,
    statusFilter?: OrderStatus,
  ): Promise<OrderTracking[]> {
    return this.orders
      .filter((o) => {
        if (statusFilter && o.orderStatus !== statusFilter) return false;
        if (accountType === AccountType.ADMIN) return true;
        if (accountType === AccountType.CUSTOMER) return o.customerId === accountId;
        if (accountType === AccountType.MERCHANT) return o.merchantId === accountId;
        return o.deliveryPersonId === accountId;
      })
      .map((o) => this.hydrate(o));
  }

  async updateStatusWithHistory(data: UpdateOrderStatusData): Promise<OrderTracking> {
    const idx = this.orders.findIndex((o) => o.id === data.orderId);
    const current = this.orders[idx];
    if (!current || current.orderStatus !== data.expectedCurrentStatus) {
      throw new InvalidOrderTransitionException('Concurrent status conflict');
    }
    const updated = new OrderTracking({
      ...current,
      orderStatus: data.nextStatus,
      rejectionReason:
        data.nextStatus === OrderStatus.CANCELLED
          ? data.rejectionReason
          : current.rejectionReason,
      updatedAt: new Date(),
      statusHistory: [
        ...current.statusHistory,
        {
          id: current.statusHistory.length + 1,
          status: data.nextStatus,
          note: data.note,
          changedByName: 'Tester',
          createdAt: new Date(),
        },
      ],
    });
    this.orders[idx] = updated;
    return this.hydrate(updated);
  }
}

function makeOrder(overrides: Partial<OrderTracking> = {}): OrderTracking {
  return new OrderTracking({
    id: 1,
    orderNumber: 'ORD-1001',
    customerId: 10,
    merchantId: 20,
    deliveryPersonId: 30,
    customer: { id: 10, name: 'عميل', phone: '770000004' },
    merchant: { id: 20, name: 'متجر', phone: '770000002' },
    deliveryPerson: { id: 30, name: 'مندوب', phone: '770000003' },
    addressDetails: 'صنعاء - حي الدائري',
    district: 'صنعاء - حي الدائري',
    orderDate: new Date(),
    orderStatus: OrderStatus.PENDING_REVIEW,
    orderTotal: 9700,
    deliveryFee: 0,
    rejectionReason: null,
    updatedAt: new Date(),
    items: [
      {
        id: 1,
        productName: 'أرز بسمتي',
        categoryName: 'الحبوب',
        unitSpec: '5 كجم',
        quantity: 1,
        unitPrice: 9700,
      },
    ],
    payments: [],
    statusHistory: [],
    ...overrides,
  });
}

describe('Payment & Order Tracking Use Cases', () => {
  let paymentRepo: InMemoryPaymentRepository;
  let orderRepo: InMemoryOrderRepository;
  let provider: SandboxDigitalWalletAdapter;
  let initiatePayment: InitiatePaymentUseCase;
  let verifyPayment: VerifyPaymentUseCase;
  let getOrderPayment: GetOrderPaymentUseCase;
  let getOrderTracking: GetOrderTrackingUseCase;
  let updateOrderStatus: UpdateOrderStatusUseCase;

  beforeEach(() => {
    paymentRepo = new InMemoryPaymentRepository();
    orderRepo = new InMemoryOrderRepository(paymentRepo);
    provider = new SandboxDigitalWalletAdapter();
    initiatePayment = new InitiatePaymentUseCase(orderRepo, paymentRepo, provider);
    verifyPayment = new VerifyPaymentUseCase(orderRepo, paymentRepo, provider);
    getOrderPayment = new GetOrderPaymentUseCase(orderRepo, provider);
    getOrderTracking = new GetOrderTrackingUseCase(orderRepo);
    updateOrderStatus = new UpdateOrderStatusUseCase(orderRepo);
  });

  it('initiates and verifies a successful Jeeb payment using server order total', async () => {
    orderRepo.orders.push(makeOrder());

    const initiated = await initiatePayment.execute({
      orderId: 1,
      paymentMethod: PaymentMethod.JEEB,
      walletPhone: '777 890 123',
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });

    expect(initiated.paymentStatus).toBe(PaymentStatus.PENDING);
    expect(initiated.amount).toBe(9700);
    expect(initiated.walletPhone).toBe('777890123');

    const verified = await verifyPayment.execute({
      transactionRef: initiated.transactionRef,
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });

    expect(verified.paymentStatus).toBe(PaymentStatus.SUCCESS);
    expect(verified.verifiedAt).not.toBeNull();

    const summary = await getOrderPayment.execute(1, 10, AccountType.CUSTOMER);
    expect(summary.isPaid).toBe(true);

    // Paying again is blocked with PaymentAlreadyCompletedException
    await expect(
      initiatePayment.execute({
        orderId: 1,
        paymentMethod: PaymentMethod.JEEB,
        walletPhone: '777890123',
        actorId: 10,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(PaymentAlreadyCompletedException);
  });

  it('marks payment FAILED when provider rejects (wallet ending in 000) and allows retry', async () => {
    orderRepo.orders.push(makeOrder());

    const initiated = await initiatePayment.execute({
      orderId: 1,
      paymentMethod: PaymentMethod.JEEB,
      walletPhone: '777890000',
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });

    const failed = await verifyPayment.execute({
      transactionRef: initiated.transactionRef,
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });
    expect(failed.paymentStatus).toBe(PaymentStatus.FAILED);
    expect(failed.verifiedAt).toBeNull();

    // Order is still NOT paid, so merchant cannot accept it (FR-09)
    await expect(
      updateOrderStatus.execute({
        orderId: 1,
        nextStatus: OrderStatus.ACCEPTED,
        actorId: 20,
        actorRole: AccountType.MERCHANT,
      }),
    ).rejects.toThrow(InvalidOrderTransitionException);
  });

  it('rejects duplicate custom transactionRef with DuplicateTransactionRefException', async () => {
    orderRepo.orders.push(makeOrder());

    await initiatePayment.execute({
      orderId: 1,
      paymentMethod: PaymentMethod.JEEB,
      walletPhone: '777890123',
      transactionRef: 'JEP-CUSTOM-01',
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });

    await expect(
      initiatePayment.execute({
        orderId: 1,
        paymentMethod: PaymentMethod.JEEB,
        walletPhone: '777890123',
        transactionRef: 'JEP-CUSTOM-01',
        actorId: 10,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(DuplicateTransactionRefException);
  });

  it('blocks payment on cancelled order and blocks other customers', async () => {
    orderRepo.orders.push(makeOrder({ orderStatus: OrderStatus.CANCELLED }));

    await expect(
      initiatePayment.execute({
        orderId: 1,
        paymentMethod: PaymentMethod.JEEB,
        walletPhone: '777890123',
        actorId: 99,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(PaymentAccessDeniedException);

    await expect(
      initiatePayment.execute({
        orderId: 1,
        paymentMethod: PaymentMethod.JEEB,
        walletPhone: '777890123',
        actorId: 10,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(OrderCancelledException);
  });

  it('enforces full 6-status lifecycle transitions and role permissions', async () => {
    orderRepo.orders.push(makeOrder());

    const init = await initiatePayment.execute({
      orderId: 1,
      paymentMethod: PaymentMethod.JEEB,
      walletPhone: '777890123',
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });
    await verifyPayment.execute({
      transactionRef: init.transactionRef,
      actorId: 10,
      actorRole: AccountType.CUSTOMER,
    });

    // Customer cannot accept order
    await expect(
      updateOrderStatus.execute({
        orderId: 1,
        nextStatus: OrderStatus.ACCEPTED,
        actorId: 10,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(PaymentAccessDeniedException);

    // Merchant cannot skip directly to PREPARING
    await expect(
      updateOrderStatus.execute({
        orderId: 1,
        nextStatus: OrderStatus.PREPARING,
        actorId: 20,
        actorRole: AccountType.MERCHANT,
      }),
    ).rejects.toThrow(InvalidOrderTransitionException);

    // Valid progression: ACCEPTED -> PREPARING -> OUT_FOR_DELIVERY -> DELIVERED
    await updateOrderStatus.execute({
      orderId: 1,
      nextStatus: OrderStatus.ACCEPTED,
      actorId: 20,
      actorRole: AccountType.MERCHANT,
    });
    await updateOrderStatus.execute({
      orderId: 1,
      nextStatus: OrderStatus.PREPARING,
      actorId: 20,
      actorRole: AccountType.MERCHANT,
    });
    await updateOrderStatus.execute({
      orderId: 1,
      nextStatus: OrderStatus.OUT_FOR_DELIVERY,
      actorId: 30,
      actorRole: AccountType.DELIVERY_PERSON,
    });

    // Customer can no longer cancel once OUT_FOR_DELIVERY
    await expect(
      updateOrderStatus.execute({
        orderId: 1,
        nextStatus: OrderStatus.CANCELLED,
        actorId: 10,
        actorRole: AccountType.CUSTOMER,
      }),
    ).rejects.toThrow(PaymentAccessDeniedException);

    const delivered = await updateOrderStatus.execute({
      orderId: 1,
      nextStatus: OrderStatus.DELIVERED,
      actorId: 30,
      actorRole: AccountType.DELIVERY_PERSON,
    });
    expect(delivered.orderStatus).toBe(OrderStatus.DELIVERED);
    expect(delivered.statusHistory).toHaveLength(4);

    // Terminal order cannot be cancelled
    await expect(
      updateOrderStatus.execute({
        orderId: 1,
        nextStatus: OrderStatus.CANCELLED,
        actorId: 1,
        actorRole: AccountType.ADMIN,
      }),
    ).rejects.toThrow(InvalidOrderTransitionException);

    const tracking = await getOrderTracking.execute(1, 10, AccountType.CUSTOMER);
    expect(tracking.allowedNextStatuses).toEqual([]);
  });
});
