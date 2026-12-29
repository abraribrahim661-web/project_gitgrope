import { API_BASE_URL } from '@/services/apiClient';
import type {
  AssignableOrder,
  DeliveryDetails,
  DeliveryPersonSummary,
  DeliveryStats,
  DeliveryStatus,
} from '../types/delivery.types';

async function parseError(response: Response, fallback: string): Promise<string> {
  const data: unknown = await response.json().catch(() => null);
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg) && msg.length > 0) return String(msg[0]);
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

export async function getMyAssignedDeliveriesApi(
  token: string,
): Promise<DeliveryDetails[]> {
  const response = await fetch(`${API_BASE_URL}/deliveries/my-assigned`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل الطلبات المسندة.'));
  }
  const data = (await response.json()) as { deliveries: DeliveryDetails[] };
  return data.deliveries;
}

export async function getMyDeliveryHistoryApi(
  token: string,
): Promise<DeliveryDetails[]> {
  const response = await fetch(`${API_BASE_URL}/deliveries/my-history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل سجل التوصيلات.'));
  }
  const data = (await response.json()) as { deliveries: DeliveryDetails[] };
  return data.deliveries;
}

export async function getMyDeliveryStatsApi(
  token: string,
): Promise<DeliveryStats> {
  const response = await fetch(`${API_BASE_URL}/deliveries/my-stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل الإحصائيات.'));
  }
  const data = (await response.json()) as { stats: DeliveryStats };
  return data.stats;
}

export async function getDeliveryDetailsApi(
  token: string,
  deliveryId: number,
): Promise<DeliveryDetails> {
  const response = await fetch(`${API_BASE_URL}/deliveries/${deliveryId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل تفاصيل التوصيل.'));
  }
  const data = (await response.json()) as { delivery: DeliveryDetails };
  return data.delivery;
}

export async function updateDeliveryStatusApi(
  token: string,
  deliveryId: number,
  status: DeliveryStatus,
): Promise<DeliveryDetails> {
  const response = await fetch(
    `${API_BASE_URL}/deliveries/${deliveryId}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    },
  );
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحديث حالة التوصيل.'));
  }
  const data = (await response.json()) as { delivery: DeliveryDetails };
  return data.delivery;
}

// --- Admin APIs ---

export async function getAssignableOrdersApi(
  token: string,
): Promise<AssignableOrder[]> {
  const response = await fetch(`${API_BASE_URL}/deliveries/assignable-orders`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل الطلبات.'));
  }
  const data = (await response.json()) as { orders: AssignableOrder[] };
  return data.orders;
}

export async function getDeliveryPersonnelApi(
  token: string,
): Promise<DeliveryPersonSummary[]> {
  const response = await fetch(`${API_BASE_URL}/deliveries/personnel`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل مندوبي التوصيل.'));
  }
  const data = (await response.json()) as {
    personnel: DeliveryPersonSummary[];
  };
  return data.personnel;
}

export async function getAllDeliveriesApi(
  token: string,
): Promise<DeliveryDetails[]> {
  const response = await fetch(`${API_BASE_URL}/deliveries`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل جميع التوصيلات.'));
  }
  const data = (await response.json()) as { deliveries: DeliveryDetails[] };
  return data.deliveries;
}

export async function assignDeliveryApi(
  token: string,
  orderId: number,
  deliveryPersonId: number,
): Promise<DeliveryDetails> {
  const response = await fetch(`${API_BASE_URL}/deliveries/assign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ orderId, deliveryPersonId }),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر إسناد الطلب للتوصيل.'));
  }
  const data = (await response.json()) as { delivery: DeliveryDetails };
  return data.delivery;
}
