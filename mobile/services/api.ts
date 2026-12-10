import { createUploadTask, FileSystemUploadType } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { tokenStorage } from './storage';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export type User = {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  timezone: string;
  notificationsEnabled: boolean;
  createdAt: string;
};

export type Category = {
  id: string;
  userId: string | null;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  createdAt: string;
};

export type ImportantDate = { label: string; date: string | null };
export type FieldConfidence = Record<string, number | null>;

export type DocumentSummary = {
  id: string;
  title: string;
  documentType: string | null;
  categoryId: string | null;
  categoryName: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  issueDate: string | null;
  expiryDate: string | null;
  issuingAuthority: string | null;
  ownerName: string | null;
  processingStatus: 'uploaded' | 'processing' | 'completed' | 'failed';
  extractionConfirmed: boolean;
  createdAt: string;
};

export type DocumentDetail = DocumentSummary & {
  userId: string;
  storageKey: string;
  referenceNumber: string | null;
  extractedText: string | null;
  description: string | null;
  aiSummary: string | null;
  keyInformation: string[];
  importantDates: ImportantDate[];
  confidence: FieldConfidence | null;
  notes: string | null;
  processingError: string | null;
  updatedAt: string;
};

export type Reminder = {
  id: string;
  documentId: string;
  documentTitle: string;
  reminderDate: string;
  reminderType: string;
  status: 'pending' | 'sent' | 'cancelled';
  sentAt: string | null;
  expiryDate: string | null;
};

export type AppNotification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

export type AiConversation = {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
};

export type AiMessage = {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  documentReferences: string[];
  createdAt: string;
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
};

let onUnauthorizedHandler: (() => void) | null = null;
export function setOnUnauthorized(handler: () => void) {
  onUnauthorizedHandler = handler;
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) return null;
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        await tokenStorage.clearSession();
        onUnauthorizedHandler?.();
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      await tokenStorage.saveSession(data.accessToken, data.refreshToken);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      error?: { code?: string; message?: string; details?: unknown };
    };
    return new ApiError(
      res.status,
      body.error?.code ?? 'API_ERROR',
      body.error?.message ?? `Request failed (${res.status})`,
      body.error?.details,
    );
  } catch {
    return new ApiError(res.status, 'API_ERROR', `Request failed (${res.status})`);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean; retryOn401?: boolean } = {},
): Promise<T> {
  const { auth = true, retryOn401 = true, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string> | undefined),
  };
  if (rest.body && !(rest.body instanceof FormData) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = await tokenStorage.getAccessToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown network error';
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      `Could not reach ${API_BASE_URL} (${detail}). Check your API URL and server status.`,
    );
  }

  if (res.status === 401 && auth && retryOn401) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return request<T>(path, { ...options, retryOn401: false });
    }
    throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

async function uploadSingleNative<T>(
  path: string,
  fieldName: string,
  input: { uri: string; name: string; type: string; title?: string; categoryId?: string | null },
  onProgress?: (progress: number) => void,
  canRetry = true,
): Promise<T> {
  const token = await tokenStorage.getAccessToken();
  const parameters: Record<string, string> = {};
  if (input.title) parameters.title = input.title;
  if (input.categoryId) parameters.categoryId = input.categoryId;

  const task = createUploadTask(
    `${API_BASE_URL}${path}`,
    input.uri,
    {
      httpMethod: 'POST',
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName,
      mimeType: input.type,
      parameters,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
    (data) => {
      if (data.totalBytesExpectedToSend > 0 && onProgress) {
        onProgress(Math.min(1, data.totalBytesSent / data.totalBytesExpectedToSend));
      }
    },
  );

  const result = await task.uploadAsync();
  if (!result) {
    throw new ApiError(0, 'UPLOAD_CANCELLED', 'Upload was cancelled');
  }

  if (result.status === 401 && canRetry) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return uploadSingleNative<T>(path, fieldName, input, onProgress, false);
    }
    throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
  }

  if (result.status === 413) {
    throw new ApiError(413, 'FILE_TOO_LARGE', 'File is too large for server upload (max 4 MB).');
  }

  if (result.status < 200 || result.status >= 300) {
    try {
      const body = JSON.parse(result.body) as {
        error?: { code?: string; message?: string; details?: unknown };
      };
      throw new ApiError(
        result.status,
        body.error?.code ?? 'UPLOAD_FAILED',
        body.error?.message ?? `Upload failed (${result.status})`,
        body.error?.details,
      );
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(result.status, 'UPLOAD_FAILED', `Upload failed (${result.status})`);
    }
  }

  onProgress?.(1);
  return JSON.parse(result.body) as T;
}

function uploadMultiNative<T>(
  path: string,
  formData: FormData,
  onProgress?: (progress: number) => void,
  canRetry = true,
): Promise<T> {
  return new Promise((resolve, reject) => {
    void (async () => {
      const token = await tokenStorage.getAccessToken();
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}${path}`);
      xhr.timeout = 60_000;
      xhr.setRequestHeader('Accept', 'application/json');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.min(1, event.loaded / event.total));
        }
      };
      xhr.onload = async () => {
        if (xhr.status === 401 && canRetry) {
          const nextToken = await refreshAccessToken();
          if (nextToken) {
            uploadMultiNative<T>(path, formData, onProgress, false).then(resolve, reject);
            return;
          }
          reject(new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.'));
          return;
        }
        if (xhr.status === 413) {
          reject(new ApiError(413, 'FILE_TOO_LARGE', 'Scanned pages exceed 4 MB limit.'));
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(1);
          resolve(JSON.parse(xhr.responseText) as T);
          return;
        }
        try {
          const body = JSON.parse(xhr.responseText) as { error?: { code?: string; message?: string } };
          reject(
            new ApiError(
              xhr.status,
              body.error?.code ?? 'UPLOAD_FAILED',
              body.error?.message ?? `Upload failed (${xhr.status})`,
            ),
          );
        } catch {
          reject(new ApiError(xhr.status, 'UPLOAD_FAILED', `Upload failed (${xhr.status})`));
        }
      };
      xhr.ontimeout = () => reject(new ApiError(408, 'TIMEOUT', 'Upload timed out.'));
      xhr.onerror = () => reject(new ApiError(0, 'NETWORK_ERROR', 'Could not reach server.'));
      xhr.send(formData);
    })();
  });
}

async function uploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress?: (progress: number) => void,
  canRetry = true,
): Promise<T> {
  onProgress?.(0.15);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tick = setInterval(() => {
    onProgress?.(0.65);
  }, 450);

  try {
    const token = await tokenStorage.getAccessToken();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const fetchPromise = fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new ApiError(408, 'TIMEOUT', 'Upload timed out. Check your connection and server.')),
        60_000,
      );
    });

    const res = await Promise.race([fetchPromise, timeoutPromise]);

    if (res.status === 401 && canRetry) {
      const nextToken = await refreshAccessToken();
      if (nextToken) {
        return uploadWithProgress<T>(path, formData, onProgress, false);
      }
      throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }

    if (!res.ok) {
      throw await parseError(res);
    }

    onProgress?.(1);
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const detail = err instanceof Error ? err.message : 'Unknown network error';
    console.warn('[uploadWithProgress]', API_BASE_URL + path, detail);
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      `Could not reach ${API_BASE_URL} (${detail}). Check your Wi-Fi and server.`,
    );
  } finally {
    if (timer) clearTimeout(timer);
    clearInterval(tick);
  }
}

async function appendMultipartAsset(form: FormData, field: string, input: { uri: string; name: string; type: string }) {
  if (Platform.OS === 'web') {
    const response = await fetch(input.uri);
    if (!response.ok) throw new Error('Could not read the selected file');
    const blob = await response.blob();
    form.append(field, new File([blob], input.name, { type: input.type }), input.name);
    return;
  }
  form.append(field, { uri: input.uri, name: input.name, type: input.type } as unknown as Blob);
}

export const api = {
  auth: {
    register(body: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
      timezone?: string;
    }) {
      return request<AuthResponse>('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: JSON.stringify(body),
      });
    },
    login(body: { email: string; password: string }) {
      return request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: JSON.stringify(body),
      });
    },
    logout(refreshToken: string) {
      return request<void>('/api/auth/logout', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ refreshToken }),
      });
    },
    me() {
      return request<{ user: User }>('/api/auth/me');
    },
    forgotPassword(email: string) {
      return request<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ email }),
      });
    },
    resetPassword(body: { token: string; password: string; confirmPassword: string }) {
      return request<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        auth: false,
        body: JSON.stringify(body),
      });
    },
  },
  users: {
    updateProfile(body: {
      fullName?: string;
      timezone?: string;
      notificationsEnabled?: boolean;
      avatarUrl?: string | null;
    }) {
      return request<{ user: User }>('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    changePassword(body: { currentPassword: string; newPassword: string; confirmPassword: string }) {
      return request<{ message: string }>('/api/users/password', {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    storageUsage() {
      return request<{ documents: number; bytes: number }>('/api/users/storage');
    },
    deleteAccount(password: string) {
      return request<void>('/api/users/account', {
        method: 'DELETE',
        body: JSON.stringify({ password }),
      });
    },
  },
  categories: {
    list() {
      return request<{ data: Category[] }>('/api/categories');
    },
    create(body: { name: string; icon?: string; color?: string }) {
      return request<{ category: Category }>('/api/categories', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    update(id: string, body: { name?: string; icon?: string; color?: string }) {
      return request<{ category: Category }>(`/api/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    remove(id: string) {
      return request<void>(`/api/categories/${id}`, { method: 'DELETE' });
    },
  },
  documents: {
    stats() {
      return request<{ total: number; expiringSoon: number; expired: number }>('/api/documents/stats');
    },
    list(params: {
      q?: string;
      categoryId?: string;
      expiryStatus?: 'expired' | 'expiring_soon' | 'valid' | 'any';
      page?: number;
      pageSize?: number;
    } = {}) {
      const search = new URLSearchParams();
      if (params.q) search.set('q', params.q);
      if (params.categoryId) search.set('categoryId', params.categoryId);
      if (params.expiryStatus) search.set('expiryStatus', params.expiryStatus);
      if (params.page) search.set('page', String(params.page));
      if (params.pageSize) search.set('pageSize', String(params.pageSize));
      const qs = search.toString();
      return request<{ data: DocumentSummary[]; page: number; pageSize: number; total: number }>(
        `/api/documents${qs ? `?${qs}` : ''}`,
      );
    },
    get(id: string) {
      return request<{ document: DocumentDetail }>(`/api/documents/${id}`);
    },
    downloadUrl(id: string) {
      return request<{ url: string; expiresAt: string; fileName: string; mimeType: string }>(
        `/api/documents/${id}/download`,
      );
    },
    async upload(
      input: { uri: string; name: string; type: string; title?: string; categoryId?: string | null },
      onProgress?: (progress: number) => void,
    ) {
      if (Platform.OS !== 'web') {
        return uploadSingleNative<{ document: DocumentDetail }>('/api/documents/upload', 'file', input, onProgress);
      }
      const form = new FormData();
      await appendMultipartAsset(form, 'file', input);
      if (input.title) form.append('title', input.title);
      if (input.categoryId) form.append('categoryId', input.categoryId);
      return uploadWithProgress<{ document: DocumentDetail }>('/api/documents/upload', form, onProgress);
    },
    async scan(
      input: {
        pages: Array<{ uri: string; name: string; type: string }>;
        title?: string;
        categoryId?: string | null;
      },
      onProgress?: (progress: number) => void,
    ) {
      if (Platform.OS !== 'web' && input.pages.length === 1) {
        return uploadSingleNative<{ document: DocumentDetail }>(
          '/api/documents/scan',
          'pages',
          {
            uri: input.pages[0].uri,
            name: input.pages[0].name,
            type: input.pages[0].type,
            title: input.title,
            categoryId: input.categoryId,
          },
          onProgress,
        );
      }
      const form = new FormData();
      for (const page of input.pages) {
        await appendMultipartAsset(form, 'pages', page);
      }
      if (input.title) form.append('title', input.title);
      if (input.categoryId) form.append('categoryId', input.categoryId);
      if (Platform.OS !== 'web') {
        return uploadMultiNative<{ document: DocumentDetail }>('/api/documents/scan', form, onProgress);
      }
      return uploadWithProgress<{ document: DocumentDetail }>('/api/documents/scan', form, onProgress);
    },
    update(
      id: string,
      body: Partial<{
        title: string;
        documentType: string | null;
        categoryId: string | null;
        issueDate: string | null;
        expiryDate: string | null;
        issuingAuthority: string | null;
        ownerName: string | null;
        referenceNumber: string | null;
        notes: string | null;
        description: string | null;
        confirmExtraction: boolean;
      }>,
    ) {
      return request<{ document: DocumentDetail }>(`/api/documents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    remove(id: string) {
      return request<void>(`/api/documents/${id}`, { method: 'DELETE' });
    },
    process(id: string) {
      return request<{ document: DocumentDetail }>(`/api/documents/${id}/process`, { method: 'POST' });
    },
    retry(id: string) {
      return request<{ status: 'processing' }>(`/api/documents/${id}/retry`, { method: 'POST' });
    },
    regenerateSummary(id: string) {
      return request<{ summary: string }>(`/api/documents/${id}/summary`, { method: 'POST' });
    },
  },
  ai: {
    search(query: string, page = 1, pageSize = 20) {
      return request<{
        intent: Record<string, unknown> | null;
        fallback: boolean;
        data: DocumentSummary[];
        page: number;
        pageSize: number;
        total: number;
      }>('/api/ai/search', {
        method: 'POST',
        body: JSON.stringify({ query, page, pageSize }),
      });
    },
    chat(message: string, conversationId?: string) {
      return request<{ conversationId: string; message: AiMessage }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message, conversationId }),
      });
    },
    conversations() {
      return request<{ data: AiConversation[] }>('/api/ai/conversations');
    },
    messages(conversationId: string) {
      return request<{ conversation: AiConversation; messages: AiMessage[] }>(
        `/api/ai/conversations/${conversationId}/messages`,
      );
    },
  },
  reminders: {
    list(upcomingOnly = true) {
      return request<{ data: Reminder[] }>(`/api/reminders?upcoming=${upcomingOnly ? 'true' : 'false'}`);
    },
    createPresets(documentId: string, presets: Array<'30_days' | '15_days' | '7_days' | '1_day' | 'on_date'>) {
      return request<{ data: Reminder[] }>('/api/reminders', {
        method: 'POST',
        body: JSON.stringify({ documentId, presets }),
      });
    },
    createCustom(documentId: string, reminderDate: string) {
      return request<{ data: Reminder[] }>('/api/reminders', {
        method: 'POST',
        body: JSON.stringify({ documentId, reminderDate }),
      });
    },
    update(id: string, reminderDate: string) {
      return request<{ reminder: Reminder }>(`/api/reminders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ reminderDate }),
      });
    },
    remove(id: string) {
      return request<void>(`/api/reminders/${id}`, { method: 'DELETE' });
    },
  },
  notifications: {
    list() {
      return request<{ data: AppNotification[] }>('/api/notifications');
    },
    markRead(id: string) {
      return request<{ notification: AppNotification }>(`/api/notifications/${id}/read`, { method: 'PATCH' });
    },
    registerDeviceToken(expoPushToken: string, deviceType?: string) {
      return request<{ registered: boolean }>('/api/notifications/device-token', {
        method: 'POST',
        body: JSON.stringify({ expoPushToken, deviceType }),
      });
    },
  },
};
