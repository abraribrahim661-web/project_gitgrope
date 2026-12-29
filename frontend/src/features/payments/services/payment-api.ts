import { apiRequest } from '../../../services/api/api-client';
import type { RequestOptions } from '../../../services/api/api-client';
import type {
  InitiatePaymentPayload,
  OrderPaymentSummary,
  PaymentMethodInfo,
  PaymentView,
} from '../types/payment.types';

export type AuthorizedRequestFn = <T>(
  path: string,
  options?: Omit<RequestOptions, 'token'>,
) => Promise<T>;

export function fetchPaymentMethods(): Promise<PaymentMethodInfo[]> {
  return apiRequest<PaymentMethodInfo[]>('/payments/methods', { method: 'GET' });
}

export function fetchOrderPayments(
  authorizedRequest: AuthorizedRequestFn,
  orderId: number,
): Promise<OrderPaymentSummary> {
  return authorizedRequest<OrderPaymentSummary>(`/payments/orders/${orderId}`, {
    method: 'GET',
  });
}

export function initiateDigitalWalletPayment(
  authorizedRequest: AuthorizedRequestFn,
  payload: InitiatePaymentPayload,
): Promise<PaymentView> {
  return authorizedRequest<PaymentView>('/payments/initiate', {
    method: 'POST',
    body: payload,
  });
}

export function verifyDigitalWalletPayment(
  authorizedRequest: AuthorizedRequestFn,
  transactionRef: string,
): Promise<PaymentView> {
  return authorizedRequest<PaymentView>('/payments/verify', {
    method: 'POST',
    body: { transactionRef },
  });
}
