import { supabase } from './supabase';
import type { Todo } from '../types/todo';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const TODOS_ENDPOINT = `${API_BASE_URL}/api/v1/todos`;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.access_token}`,
  };
}

async function parseErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed (${response.status})`;
  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as {
        message?: string;
        detail?: string;
        error?: string;
      };
      return data.message || data.detail || data.error || fallback;
    }
    const text = await response.text();
    return text.trim() || fallback;
  } catch {
    return fallback;
  }
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(url, {
    ...init,
    headers: {
      ...headers,
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const todoApi = {
  getAll(): Promise<Todo[]> {
    return request<Todo[]>(TODOS_ENDPOINT, {
      method: 'GET',
    });
  },

  create(title: string): Promise<Todo> {
    return request<Todo>(TODOS_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  update(id: string, updates: { isCompleted?: boolean; title?: string }): Promise<Todo> {
    return request<Todo>(`${TODOS_ENDPOINT}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  delete(id: string): Promise<void> {
    return request<void>(`${TODOS_ENDPOINT}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
