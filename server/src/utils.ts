import crypto from 'crypto';
import type { Request } from 'express';

export function generateSessionId(): string {
  return crypto.randomBytes(9).toString('base64url');
}

export function generateRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function normalizeHeaders(
  rawHeaders: Request['headers']
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawHeaders)) {
    if (value === undefined) continue;
    result[key.toLowerCase()] = Array.isArray(value) ? value.join(', ') : value;
  }
  return result;
}

export function normalizeQuery(
  rawQuery: Request['query']
): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(rawQuery)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      result[key] = value.map((item) => String(item));
    } else if (typeof value === 'object' && value !== null) {
      result[key] = JSON.stringify(value);
    } else {
      result[key] = String(value);
    }
  }
  return result;
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  const rawIp = req.ip || req.socket.remoteAddress || 'unknown';
  return rawIp.replace(/^::ffff:/, '');
}

export function tryParseJson(rawBody: string): unknown | null {
  const trimmed = rawBody.trim();
  if (!trimmed) return null;
  if (!['{', '[', '"'].includes(trimmed[0])) {
    return null;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

export function inferEventName(
  headers: Record<string, string>,
  parsedBody: unknown | null
): string | null {
  // Check common webhook event headers first
  const headerCandidates = [
    'x-github-event',
    'x-razorpay-event',
    'x-stripe-event',
    'x-event-type',
    'x-webhook-event',
    'x-shopify-topic',
    'x-gitlab-event',
    'x-twilio-event',
  ];

  for (const key of headerCandidates) {
    const val = headers[key];
    if (val && val.trim()) {
      if (
        key === 'x-github-event' &&
        parsedBody &&
        typeof parsedBody === 'object' &&
        'action' in parsedBody &&
        typeof (parsedBody as Record<string, unknown>).action === 'string'
      ) {
        return `${val.trim()}.${(parsedBody as Record<string, unknown>).action}`;
      }
      return val.trim();
    }
  }

  // Fallback to common JSON body event fields
  if (parsedBody && typeof parsedBody === 'object' && !Array.isArray(parsedBody)) {
    const obj = parsedBody as Record<string, unknown>;
    const bodyCandidates = ['event', 'type', 'event_type', 'topic', 'action'];
    for (const key of bodyCandidates) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim().length > 0 && val.length <= 80) {
        return val.trim();
      }
    }
  }

  return null;
}

export function validateHttpUrl(value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error('Invalid target URL. Please include http:// or https://');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Target URL must use http:// or https:// protocol.');
  }
  return parsed;
}
