import { getAccessToken } from '../utils/tokenStore';
import { API_BASE } from '@/api/types'

const API_BASE = import.meta.env.VITE_API_URL || `${API_BASE}`;

export async function fetchApi(path: string, init?: RequestInit): Promise<any> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init?.headers as Record<string, string> || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }));
    throw { status: res.status, message: err.detail || 'Request failed' };
  }
  return res.json();
}