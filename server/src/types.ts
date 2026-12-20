export interface SessionRecord {
  id: string;
  createdAt: string;
}

export interface WebhookRequestRecord {
  id: string;
  sessionId: string;
  method: string;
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

export interface ReplayRequestPayload {
  targetUrl: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface ReplayResponsePayload {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  durationMs: number;
  targetUrl: string;
  method: string;
}
