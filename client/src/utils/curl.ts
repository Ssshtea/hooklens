import { API_BASE_URL } from '../api';
import type { WebhookRequest } from '../types';

const SKIP_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'accept-encoding',
  'transfer-encoding',
]);

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export function buildCurlCommand(req: WebhookRequest): string {
  const url = `${API_BASE_URL}${req.path}`;
  const lines: string[] = [`curl -X ${req.method} ${shellQuote(url)}`];

  for (const [key, value] of Object.entries(req.headers)) {
    if (SKIP_HEADERS.has(key.toLowerCase())) continue;
    lines.push(`  -H ${shellQuote(`${key}: ${value}`)}`);
  }

  if (req.rawBody && req.method !== 'GET' && req.method !== 'HEAD') {
    const body =
      req.parsedBody !== null
        ? JSON.stringify(req.parsedBody)
        : req.rawBody;
    lines.push(`  -d ${shellQuote(body)}`);
  }

  return lines.join(' \\\n');
}
