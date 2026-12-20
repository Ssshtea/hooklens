import { Router } from 'express';
import { performance } from 'perf_hooks';
import { config } from '../config';
import { getRequestById } from '../db';
import { validateHttpUrl } from '../utils';
import type { ReplayRequestPayload, ReplayResponsePayload } from '../types';

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'accept-encoding',
]);

export function createReplayRouter(): Router {
  const router = Router();

  // POST /api/requests/:id/replay - Forward a captured request to a target URL
  router.post('/requests/:id/replay', async (req, res) => {
    const { id } = req.params;
    const stored = getRequestById(id);

    if (!stored) {
      res.status(404).json({ error: 'Captured request not found.' });
      return;
    }

    const payload = (req.body || {}) as Partial<ReplayRequestPayload>;
    if (!payload.targetUrl || typeof payload.targetUrl !== 'string') {
      res.status(400).json({ error: 'targetUrl is required.' });
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = validateHttpUrl(payload.targetUrl.trim());
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid target URL.',
      });
      return;
    }

    const method = (payload.method || stored.method || 'POST').toUpperCase();
    const incomingHeaders =
      payload.headers && typeof payload.headers === 'object' && !Array.isArray(payload.headers)
        ? payload.headers
        : stored.headers;

    const forwardHeaders: Record<string, string> = {};
    for (const [key, value] of Object.entries(incomingHeaders)) {
      if (value === undefined || value === null) continue;
      const lower = key.toLowerCase();
      if (HOP_BY_HOP_HEADERS.has(lower)) continue;
      forwardHeaders[key] = String(value);
    }

    const hasBodyMethod = method !== 'GET' && method !== 'HEAD';
    let requestBody: string | undefined;

    if (hasBodyMethod) {
      if (payload.body !== undefined) {
        requestBody =
          typeof payload.body === 'string'
            ? payload.body
            : JSON.stringify(payload.body);
      } else {
        requestBody = stored.rawBody || undefined;
      }

      if (
        requestBody &&
        !Object.keys(forwardHeaders).some((k) => k.toLowerCase() === 'content-type')
      ) {
        forwardHeaders['Content-Type'] = 'application/json';
      }
    }

    forwardHeaders['X-HookLens-Replay'] = 'true';
    forwardHeaders['X-HookLens-Request-Id'] = stored.id;

    const startTime = performance.now();

    try {
      const response = await fetch(parsedUrl.toString(), {
        method,
        headers: forwardHeaders,
        body: hasBodyMethod ? requestBody : undefined,
        signal: AbortSignal.timeout(config.replayTimeoutMs),
        redirect: 'follow',
      });

      const responseBody = await response.text();
      const durationMs = Math.round(performance.now() - startTime);

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const result: ReplayResponsePayload = {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body: responseBody,
        durationMs,
        targetUrl: parsedUrl.toString(),
        method,
      };

      res.json(result);
    } catch (err) {
      const durationMs = Math.round(performance.now() - startTime);
      const message =
        err instanceof Error
          ? err.name === 'TimeoutError'
            ? `Request timed out after ${config.replayTimeoutMs}ms`
            : err.cause && typeof err.cause === 'object' && 'message' in err.cause
              ? `${err.message}: ${String((err.cause as { message: unknown }).message)}`
              : err.message
          : 'Failed to forward request.';

      res.status(502).json({
        error: message,
        durationMs,
        targetUrl: parsedUrl.toString(),
        method,
      });
    }
  });

  return router;
}
