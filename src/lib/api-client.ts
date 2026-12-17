import type {
  ClientModel,
  ExpensePaymentModel,
  LogisticItemModel,
  PaginatedResult,
  WorkOrderModel,
} from '@/server/domain/models';

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  redirectOnUnauthorized = true,
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (response.status === 401) {
    if (redirectOnUnauthorized && typeof window !== 'undefined') {
      if (!window.location.pathname.startsWith('/login')) {
        // Hard redirect clears client state cleanly when the session expires outside React components.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = `${window.location.origin}/login`;
      }
    }
    const errPayload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new ApiClientError(401, errPayload?.message ?? 'Sesión expirada');
  }

  const data = (await response.json().catch(() => null)) as
    | (T & { message?: string })
    | null;

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      data?.message ?? 'Error al comunicarse con el servidor',
    );
  }

  return data as T;
}

export interface MutationResult {
  affectedRows: number;
  insertId?: number;
}

export interface ClientFormPayload {
  id?: number | null;
  name: string;
  tel: string;
  tel2: string;
  mail: string;
  mail2: string;
  direction: string;
  location: string;
}

export interface WorkOrderFormPayload {
  id?: number | null;
  client_id: number;
  admission_date: string | null;
  equipment_id: number;
  brand: string | null;
  model: string | null;
  serial_number?: string | null;
  approximate_amount: string | null;
  failure: string | null;
  last_status: number;
  last_observation: string | null;
  deliver_date: string | null;
  warranty: string | null;
  final_amount: number | null;
  is_pickup: boolean;
  picked_up?: boolean;
  is_delivery: boolean;
  delivered?: boolean;
}

export const apiClient = {
  auth: {
    verify: () =>
      requestJson<{ code: number; message: string }>('/api/user/verify', { method: 'GET' }, false),
    login: (username: string, password: string) =>
      requestJson<{ code: number; message: string; token: string }>(
        '/api/user/login',
        {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        },
        false,
      ),
    logout: () =>
      requestJson<{ code: number; message: string }>('/api/user/logout', { method: 'POST' }, false),
  },

  clients: {
    getAll: (page: number, limit: number) =>
      requestJson<PaginatedResult<ClientModel>>(
        `/api/client/all?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      ),
    getFiltered: (name: string, page: number, limit: number) => {
      const encodedName = encodeURIComponent(name.trim() === '' ? 'null' : name.trim());
      return requestJson<PaginatedResult<ClientModel>>(
        `/api/client/filtered/${encodedName}?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      );
    },
    getById: (id: number) => requestJson<ClientModel[]>(`/api/client/${id}`),
    create: (client: ClientFormPayload) =>
      requestJson<MutationResult>('/api/client/new', {
        method: 'POST',
        body: JSON.stringify({ client }),
      }),
    update: (client: ClientFormPayload) =>
      requestJson<MutationResult>('/api/client/update', {
        method: 'PUT',
        body: JSON.stringify({ client }),
      }),
    delete: (id: number) =>
      requestJson<MutationResult>(`/api/client/delete/${id}`, { method: 'DELETE' }),
  },

  workOrders: {
    getAll: (page: number, limit: number) =>
      requestJson<PaginatedResult<WorkOrderModel>>(
        `/api/wo/all?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      ),
    getFiltered: (lastStatus: number, brand: string, page: number, limit: number) => {
      const encodedBrand = encodeURIComponent(brand.trim() === '' ? 'null' : brand.trim());
      return requestJson<PaginatedResult<WorkOrderModel>>(
        `/api/wo/filtered/${lastStatus}/${encodedBrand}?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      );
    },
    getById: (id: number) => requestJson<{ result: WorkOrderModel[] }>(`/api/wo/${id}`),
    getByClient: (clientId: number) =>
      requestJson<{ result: WorkOrderModel[] }>(`/api/wo/client_id/${clientId}`),
    create: (wo: WorkOrderFormPayload, dateChange: string | null) =>
      requestJson<MutationResult>('/api/wo/new', {
        method: 'POST',
        body: JSON.stringify({ wo, date_change: dateChange }),
      }),
    update: (wo: WorkOrderFormPayload, dateChange: string | null) =>
      requestJson<MutationResult>('/api/wo/change', {
        method: 'PUT',
        body: JSON.stringify({ wo, date_change: dateChange }),
      }),
    delete: (id: number) =>
      requestJson<MutationResult>(`/api/wo/delete/${id}`, { method: 'DELETE' }),
    getLogistics: (sqlDate: string) =>
      requestJson<LogisticItemModel[]>(
        `/api/wo/logistic?date=${encodeURIComponent(sqlDate)}`,
      ),
    getTotalMount: (year: number) =>
      requestJson<Array<{ total_mount: number }>>(`/api/wo/total_mount/${year}`),
    getTotalMountMonth: (month: number, year: number) =>
      requestJson<Array<{ total_mount_month: number }>>(
        `/api/wo/total_mount_month/${month}/${year}`,
      ),
    getListMovements: (month: number, year: number, page: number, limit: number) =>
      requestJson<PaginatedResult<WorkOrderModel>>(
        `/api/wo/list_movements/${month}/${year}?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      ),
  },

  expenses: {
    getAll: (page: number, limit: number) =>
      requestJson<PaginatedResult<ExpensePaymentModel>>(
        `/api/expense-payments/all?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      ),
    create: (ep: { description: string; date: string; amount: number; order: string | null }) =>
      requestJson<MutationResult>('/api/expense-payments/new', {
        method: 'POST',
        body: JSON.stringify({ ep }),
      }),
    delete: (id: number) =>
      requestJson<MutationResult>(`/api/expense-payments/delete/${id}`, { method: 'DELETE' }),
  },
};
