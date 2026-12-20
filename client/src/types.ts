export type HttpMethod = 'POST' | 'GET' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | string;

export interface SessionInfo {
  id: string;
  sessionId: string;
  webhookPath: string;
  webhookUrl: string;
  createdAt: string;
}

export interface WebhookRequest {
  id: string;
  sessionId: string;
  method: HttpMethod;
  path: string;
  headers: Record<string, string>;
  query: Record<string, string | string[]>;
  rawBody: string;
  parsedBody: unknown | null;
  ip: string;
  contentType: string;
  sizeBytes: number;
  eventName: string | null;
  createdAt: string;
}

export interface WebhookTemplate {
  id: string;
  filename: string;
  name: string;
  provider: string;
  event: string;
  description: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

export interface ReplayResult {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  durationMs: number;
  targetUrl: string;
  method: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export type SocketStatus = 'connected' | 'connecting' | 'disconnected';
export type InspectorTab = 'body' | 'headers' | 'query' | 'replay';
