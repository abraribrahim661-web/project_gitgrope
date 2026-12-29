import { API_BASE_URL } from '@/services/apiClient';
import type { CustomerAddress } from '../types/address.types';

async function parseError(response: Response, fallback: string): Promise<string> {
  const data: unknown = await response.json().catch(() => null);
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg) && msg.length > 0) return String(msg[0]);
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

export async function listAddressesApi(
  token: string,
): Promise<CustomerAddress[]> {
  const response = await fetch(`${API_BASE_URL}/addresses`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحميل العناوين.'));
  }
  const data = (await response.json()) as { addresses: CustomerAddress[] };
  return data.addresses;
}

export async function createAddressApi(
  token: string,
  addressDetails: string,
): Promise<CustomerAddress> {
  const response = await fetch(`${API_BASE_URL}/addresses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ addressDetails }),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر إضافة العنوان.'));
  }
  const data = (await response.json()) as { address: CustomerAddress };
  return data.address;
}

export async function updateAddressApi(
  token: string,
  addressId: number,
  addressDetails: string,
): Promise<CustomerAddress> {
  const response = await fetch(`${API_BASE_URL}/addresses/${addressId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ addressDetails }),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر تحديث العنوان.'));
  }
  const data = (await response.json()) as { address: CustomerAddress };
  return data.address;
}

export async function deleteAddressApi(
  token: string,
  addressId: number,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/addresses/${addressId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseError(response, 'تعذر حذف العنوان.'));
  }
}
