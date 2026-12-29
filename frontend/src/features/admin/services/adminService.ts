import { API_BASE_URL } from '@/services/apiClient';
import type {
  AdminCategoryOption,
  AdminDashboardStats,
  AdminMerchantDetails,
  AdminMerchantSummary,
  AdminOrderDetails,
  AdminOrderSummary,
  AdminProductSummary,
  AdminReportsData,
  AdminUserSummary,
} from '../types/admin.types';

async function parseError(res: Response, fallback: string): Promise<string> {
  const data: unknown = await res.json().catch(() => null);
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg) && msg.length > 0) return String(msg[0]);
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

function authHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

export async function getDashboardStatsApi(
  token: string,
): Promise<AdminDashboardStats> {
  const res = await fetch(`${API_BASE_URL}/admin/dashboard`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل إحصائيات لوحة التحكم.'));
  return ((await res.json()) as { stats: AdminDashboardStats }).stats;
}

export async function listAdminUsersApi(
  token: string,
  params: { search?: string; accountType?: string } = {},
): Promise<AdminUserSummary[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.accountType) qs.set('accountType', params.accountType);
  const res = await fetch(`${API_BASE_URL}/admin/users?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل المستخدمين.'));
  return ((await res.json()) as { users: AdminUserSummary[] }).users;
}

export async function updateAdminUserApi(
  token: string,
  accountId: number,
  body: { name?: string; phone?: string; email?: string | null },
): Promise<AdminUserSummary> {
  const res = await fetch(`${API_BASE_URL}/admin/users/${accountId}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحديث بيانات المستخدم.'));
  return ((await res.json()) as { user: AdminUserSummary }).user;
}

export async function listAdminMerchantsApi(
  token: string,
  search?: string,
): Promise<AdminMerchantSummary[]> {
  const qs = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  const res = await fetch(`${API_BASE_URL}/admin/merchants${qs}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل التجار.'));
  return ((await res.json()) as { merchants: AdminMerchantSummary[] }).merchants;
}

export async function getAdminMerchantDetailsApi(
  token: string,
  merchantId: number,
): Promise<AdminMerchantDetails> {
  const res = await fetch(`${API_BASE_URL}/admin/merchants/${merchantId}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل تفاصيل التاجر.'));
  return ((await res.json()) as { merchant: AdminMerchantDetails }).merchant;
}

export async function listAdminCategoriesApi(
  token: string,
): Promise<AdminCategoryOption[]> {
  const res = await fetch(`${API_BASE_URL}/admin/categories`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل الأقسام.'));
  return ((await res.json()) as { categories: AdminCategoryOption[] }).categories;
}

export async function listAdminProductsApi(
  token: string,
  params: { search?: string; categoryId?: number; merchantId?: number } = {},
): Promise<AdminProductSummary[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.categoryId) qs.set('categoryId', String(params.categoryId));
  if (params.merchantId) qs.set('merchantId', String(params.merchantId));
  const res = await fetch(`${API_BASE_URL}/admin/products?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل المنتجات.'));
  return ((await res.json()) as { products: AdminProductSummary[] }).products;
}

export async function updateAdminProductApi(
  token: string,
  productId: number,
  body: {
    productName?: string;
    categoryId?: number;
    price?: number;
    availableQuantity?: number;
  },
): Promise<AdminProductSummary> {
  const res = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحديث المنتج.'));
  return ((await res.json()) as { product: AdminProductSummary }).product;
}

export async function deleteAdminProductApi(
  token: string,
  productId: number,
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر حذف المنتج.'));
}

export async function listAdminOrdersApi(
  token: string,
  params: { search?: string; status?: string } = {},
): Promise<AdminOrderSummary[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status) qs.set('status', params.status);
  const res = await fetch(`${API_BASE_URL}/admin/orders?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل الطلبات.'));
  return ((await res.json()) as { orders: AdminOrderSummary[] }).orders;
}

export async function getAdminOrderDetailsApi(
  token: string,
  orderId: number,
): Promise<AdminOrderDetails> {
  const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل تفاصيل الطلب.'));
  return ((await res.json()) as { order: AdminOrderDetails }).order;
}

export async function updateAdminOrderStatusApi(
  token: string,
  orderId: number,
  status: string,
): Promise<AdminOrderDetails> {
  const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحديث حالة الطلب.'));
  return ((await res.json()) as { order: AdminOrderDetails }).order;
}

export async function getAdminReportsApi(
  token: string,
  params: { from?: string; to?: string } = {},
): Promise<AdminReportsData> {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const res = await fetch(`${API_BASE_URL}/admin/reports?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error(await parseError(res, 'تعذر تحميل التقارير.'));
  return ((await res.json()) as { report: AdminReportsData }).report;
}
