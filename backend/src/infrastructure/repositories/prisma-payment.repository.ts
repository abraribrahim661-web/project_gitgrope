import { Injectable } from '@nestjs/common';
import {
  Payment as PrismaPayment,
  PaymentMethod as PrismaPaymentMethod,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import {
  CreatePaymentData,
  PaymentRepository,
  UpdatePaymentResultData,
} from '../../application/interfaces/payment-repository.interface';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreatePaymentData): Promise<Payment> {
    const record = await this.prisma.payment.create({
      data: {
        orderId: data.orderId,
        amount: data.amount,
        paymentMethod: data.paymentMethod as PrismaPaymentMethod,
        walletPhone: data.walletPhone,
        transactionRef: data.transactionRef,
        paymentStatus: data.paymentStatus as PrismaPaymentStatus,
        providerMessage: data.providerMessage,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: number): Promise<Payment | null> {
    const record = await this.prisma.payment.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByTransactionRef(transactionRef: string): Promise<Payment | null> {
    const record = await this.prisma.payment.findUnique({
      where: { transactionRef },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByOrderId(orderId: number): Promise<Payment[]> {
    const records = await this.prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((r) => this.toDomain(r));
  }

  async updateResult(
    id: number,
    data: UpdatePaymentResultData,
  ): Promise<Payment> {
    const record = await this.prisma.payment.update({
      where: { id },
      data: {
        paymentStatus: data.paymentStatus as PrismaPaymentStatus,
        providerMessage: data.providerMessage,
        verifiedAt: data.verifiedAt,
      },
    });
    return this.toDomain(record);
  }

  private toDomain(record: PrismaPayment): Payment {
    return new Payment({
      id: record.id,
      orderId: record.orderId,
      amount: Number(record.amount),
      paymentMethod: record.paymentMethod as PaymentMethod,
      walletPhone: record.walletPhone,
      transactionRef: record.transactionRef,
      paymentStatus: record.paymentStatus as PaymentStatus,
      providerMessage: record.providerMessage,
      verifiedAt: record.verifiedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
