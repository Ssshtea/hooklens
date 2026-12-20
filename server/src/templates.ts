import fs from 'fs';
import path from 'path';
import { config } from './config';
import type { WebhookTemplate } from './types';

function formatTitle(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function loadTemplates(): WebhookTemplate[] {
  if (!fs.existsSync(config.templatesDir)) {
    return [];
  }

  const files = fs
    .readdirSync(config.templatesDir)
    .filter((file) => file.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const templates: WebhookTemplate[] = [];

  for (const filename of files) {
    const filePath = path.join(config.templatesDir, filename);
    const id = path.basename(filename, '.json');

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const raw = JSON.parse(content) as Record<string, unknown>;

      const headers: Record<string, string> = {};
      if (raw.headers && typeof raw.headers === 'object' && !Array.isArray(raw.headers)) {
        for (const [k, v] of Object.entries(raw.headers as Record<string, unknown>)) {
          headers[k] = String(v);
        }
      }
      if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/json';
      }

      const template: WebhookTemplate = {
        id,
        filename,
        name: typeof raw.name === 'string' ? raw.name : formatTitle(id),
        provider: typeof raw.provider === 'string' ? raw.provider : formatTitle(id),
        event: typeof raw.event === 'string' ? raw.event : 'webhook.event',
        description:
          typeof raw.description === 'string'
            ? raw.description
            : `Mock webhook payload from templates/${filename}.`,
        method: typeof raw.method === 'string' ? raw.method.toUpperCase() : 'POST',
        headers,
        body: 'body' in raw ? raw.body : raw,
      };

      templates.push(template);
    } catch (err) {
      console.warn(
        `[templates] Skipping invalid template file "${filename}":`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return templates;
}
