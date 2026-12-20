import type {
  ReplayResult,
  SessionInfo,
  WebhookRequest,
  WebhookTemplate,
} from './types';

// Direct backend URL used for building the shareable external Webhook URL pill.
// REST requests use relative paths (proxied by Vite in dev, same-origin in prod).
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000' : window.location.origin)
).replace(/\/+$/, '');

export function getPublicWebhookUrl(sessionId: string): string {
  return `${API_BASE_URL}/hook/${sessionId}`;
}

async function handleJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // non-json response
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data as T;
}

export async function createSession(): Promise<SessionInfo> {
  const res = await fetch('/api/sessions', { method: 'POST' });
  const data = await handleJson<SessionInfo>(res);
  return {
    ...data,
    webhookUrl: getPublicWebhookUrl(data.sessionId || data.id),
  };
}

export async function fetchSessionRequests(
  sessionId: string,
  filters: { method?: string; search?: string } = {}
): Promise<WebhookRequest[]> {
  const params = new URLSearchParams();
  if (filters.method && filters.method !== 'ALL') {
    params.set('method', filters.method);
  }
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  const qs = params.toString();
  const res = await fetch(
    `/api/sessions/${encodeURIComponent(sessionId)}/requests${qs ? `?${qs}` : ''}`
  );
  const data = await handleJson<{ requests: WebhookRequest[] }>(res);
  return data.requests;
}

export async function clearSessionRequests(sessionId: string): Promise<{ deleted: number }> {
  const res = await fetch(
    `/api/sessions/${encodeURIComponent(sessionId)}/requests`,
    { method: 'DELETE' }
  );
  return handleJson<{ deleted: number }>(res);
}

export async function deleteRequest(id: string): Promise<void> {
  const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await handleJson<{ deleted: boolean }>(res);
}

export async function fetchTemplates(): Promise<WebhookTemplate[]> {
  const res = await fetch('/api/templates');
  const data = await handleJson<{ templates: WebhookTemplate[] }>(res);
  return data.templates;
}

export async function sendTemplateWebhook(
  sessionId: string,
  template: WebhookTemplate
): Promise<{ received: boolean; id: string; sessionId: string }> {
  const method = template.method || 'POST';
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const headers: Record<string, string> = { ...template.headers };

  if (hasBody && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`/hook/${encodeURIComponent(sessionId)}`, {
    method,
    headers,
    body: hasBody ? JSON.stringify(template.body, null, 2) : undefined,
  });

  return handleJson<{ received: boolean; id: string; sessionId: string }>(res);
}

export async function replayRequest(
  id: string,
  payload: {
    targetUrl: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }
): Promise<ReplayResult> {
  const res = await fetch(`/api/requests/${encodeURIComponent(id)}/replay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<ReplayResult>(res);
}
