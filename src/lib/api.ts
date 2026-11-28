import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '../data/fallbackCatalog';
import type { AdminStats, CategoryInfo, CategoryPayload, Product, SiteSettings } from '../types/product';

export const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) || '').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'banganh_admin_token';
const CACHE_PRODUCTS_KEY = 'banganh_products_cache_v3';

export class UnauthorizedError extends Error {
  constructor(message = 'Phiên đăng nhập đã hết hạn') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export interface AuthSessionInfo {
  authenticated: boolean;
  username: string;
  token?: string;
  expiresAt?: string;
  expiresInDays?: number;
}

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if ((url.startsWith('/api/') || url.startsWith('/uploads/')) && API_BASE) {
    return `${API_BASE}${url}`;
  }
  return url;
}

function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function setStoredToken(token: string) {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

export function getCachedProducts(): Product[] {
  try {
    const raw = localStorage.getItem(CACHE_PRODUCTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as Product[];
    }
  } catch {
    // ignore
  }
  return FALLBACK_PRODUCTS;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers,
  });

  if (res.status === 401) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    setStoredToken('');
    throw new UnauthorizedError(errData.error || 'Vui lòng đăng nhập');
  }
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || `Lỗi máy chủ (${res.status})`);
  }

  return (await res.json()) as T;
}

export async function fetchProducts(
  params: Record<string, string | number | boolean | undefined> = {},
  signal?: AbortSignal
): Promise<Product[]> {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) {
      search.set(k, String(v));
    }
  });
  const qs = search.toString();
  const path = `/api/products${qs ? `?${qs}` : ''}`;

  try {
    const data = await requestJson<{ products?: Product[] }>(path, { signal });
    const list = Array.isArray(data?.products) ? data.products : [];
    if (!qs && list.length > 0) {
      try {
        localStorage.setItem(CACHE_PRODUCTS_KEY, JSON.stringify(list));
      } catch {
        // ignore
      }
    }
    return list;
  } catch (err) {
    if (signal?.aborted) throw err;
    if (!params.includeHidden) {
      await new Promise((r) => setTimeout(r, 900));
      if (signal?.aborted) throw err;
      const data = await requestJson<{ products?: Product[] }>(path, { signal });
      return Array.isArray(data?.products) ? data.products : [];
    }
    throw err;
  }
}

export async function fetchProductDetail(
  idOrSlug: string,
  signal?: AbortSignal
): Promise<{ product: Product; related: Product[] }> {
  return requestJson<{ product: Product; related: Product[] }>(
    `/api/products/${encodeURIComponent(idOrSlug)}`,
    { signal }
  );
}

export async function fetchCategories(signal?: AbortSignal): Promise<CategoryInfo[]> {
  try {
    const data = await requestJson<{ categories?: CategoryInfo[] }>('/api/categories', { signal });
    const list = Array.isArray(data?.categories) ? data.categories : [];
    return list.length > 0 ? list : FALLBACK_CATEGORIES;
  } catch (err) {
    if (signal?.aborted) throw err;
    return FALLBACK_CATEGORIES;
  }
}

export async function createCategoryApi(payload: CategoryPayload): Promise<CategoryInfo> {
  const data = await requestJson<{ category: CategoryInfo }>('/api/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return data.category;
}

export async function updateCategoryApi(slug: string, payload: CategoryPayload): Promise<CategoryInfo> {
  const data = await requestJson<{ category: CategoryInfo }>(
    `/api/categories/${encodeURIComponent(slug)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  return data.category;
}

export async function deleteCategoryApi(slug: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/categories/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
  });
}

export async function fetchAuthMeApi(): Promise<AuthSessionInfo> {
  return requestJson<AuthSessionInfo>('/api/auth/me');
}

export async function loginAdminApi(
  username: string,
  password: string
): Promise<AuthSessionInfo> {
  const res = await requestJson<AuthSessionInfo>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (res.token) {
    setStoredToken(res.token);
  }
  return res;
}

export async function logoutAdminApi(): Promise<void> {
  try {
    await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setStoredToken('');
  }
}

export async function fetchAdminStats(signal?: AbortSignal): Promise<AdminStats> {
  return requestJson<AdminStats>('/api/stats', { signal });
}

export type ProductPayload = Omit<
  Product,
  'id' | 'slug' | 'rating' | 'reviewCount' | 'createdAt' | 'updatedAt'
>;

export async function createProductApi(payload: ProductPayload): Promise<Product> {
  const data = await requestJson<{ product: Product }>('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return data.product;
}

export async function updateProductApi(id: string, payload: ProductPayload): Promise<Product> {
  const data = await requestJson<{ product: Product }>(
    `/api/products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  return data.product;
}

export async function toggleProductApi(id: string): Promise<Product> {
  const data = await requestJson<{ product: Product }>(
    `/api/products/${encodeURIComponent(id)}/toggle`,
    { method: 'PATCH' }
  );
  return data.product;
}

export async function deleteProductApi(id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function bulkDeleteProductsApi(ids: string[]): Promise<number> {
  const data = await requestJson<{ ok: boolean; deleted: number }>('/api/products/bulk-delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return data.deleted;
}

export async function uploadImageApi(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  const token = getStoredToken();
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    setStoredToken('');
    throw new UnauthorizedError(data.error || 'Vui lòng đăng nhập');
  }
  if (!res.ok) {
    throw new Error(data.error || 'Tải ảnh thất bại');
  }
  return data.url as string;
}

export async function fetchSiteSettingsApi(signal?: AbortSignal): Promise<SiteSettings> {
  const data = await requestJson<{ settings: SiteSettings }>('/api/settings', { signal });
  return data.settings;
}

export async function updateSiteSettingsApi(payload: SiteSettings): Promise<SiteSettings> {
  const data = await requestJson<{ settings: SiteSettings }>('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return data.settings;
}

export async function exportProductsApi(): Promise<{
  exportedAt: string;
  total: number;
  categories?: CategoryInfo[];
  products: Product[];
  settings?: SiteSettings;
}> {
  return requestJson<{
    exportedAt: string;
    total: number;
    categories?: CategoryInfo[];
    products: Product[];
    settings?: SiteSettings;
  }>('/api/admin/export');
}

export async function importProductsApi(
  products: Product[],
  categories?: CategoryInfo[],
  settings?: SiteSettings
): Promise<{ ok: boolean; imported: number }> {
  return requestJson<{ ok: boolean; imported: number }>('/api/admin/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ products, categories, settings }),
  });
}
