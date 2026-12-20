import type { WebhookRequest } from '../types';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatRelativeTime(isoDate: string, nowMs = Date.now()): string {
  const ts = new Date(isoDate).getTime();
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));

  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatExactTime(isoDate: string): string {
  const d = new Date(isoDate);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function getRequestPreview(req: WebhookRequest): string {
  if (req.eventName) return req.eventName;

  if (req.parsedBody && typeof req.parsedBody === 'object') {
    const obj = req.parsedBody as Record<string, unknown>;
    const previewKey = ['event', 'type', 'action', 'topic', 'message', 'status', 'id'].find(
      (k) => typeof obj[k] === 'string' && String(obj[k]).trim().length > 0
    );
    if (previewKey) return `${previewKey}: ${String(obj[previewKey])}`;
    const keys = Object.keys(obj);
    if (keys.length > 0) return `{ ${keys.slice(0, 3).join(', ')}${keys.length > 3 ? ', …' : ''} }`;
  }

  if (req.rawBody.trim()) {
    return req.rawBody.trim().replace(/\s+/g, ' ').slice(0, 60);
  }

  const queryKeys = Object.keys(req.query);
  if (queryKeys.length > 0) {
    return `?${queryKeys.slice(0, 3).join('&')}`;
  }

  return '(empty body)';
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
