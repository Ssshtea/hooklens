import { Router } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { saveRequest } from '../db';
import {
  extractClientIp,
  generateRequestId,
  inferEventName,
  normalizeHeaders,
  normalizeQuery,
  tryParseJson,
} from '../utils';
import type { WebhookRequestRecord } from '../types';

export function createHookRouter(io: SocketIOServer): Router {
  const router = Router();

  // ALL /hook/:sessionId - Capture any incoming webhook HTTP request
  router.all('/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    const id = generateRequestId();
    const headers = normalizeHeaders(req.headers);
    const query = normalizeQuery(req.query);

    let rawBody = '';
    if (Buffer.isBuffer(req.body)) {
      rawBody = req.body.toString('utf8');
    } else if (typeof req.body === 'string') {
      rawBody = req.body;
    } else if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      rawBody = JSON.stringify(req.body);
    }

    const parsedBody = tryParseJson(rawBody);
    const contentType = headers['content-type'] || 'none';
    const sizeBytes = Buffer.byteLength(rawBody, 'utf8');
    const ip = extractClientIp(req);
    const eventName = inferEventName(headers, parsedBody);

    const record: WebhookRequestRecord = {
      id,
      sessionId,
      method: req.method.toUpperCase(),
      path: req.originalUrl || `/hook/${sessionId}`,
      headers,
      query,
      rawBody,
      parsedBody,
      ip,
      contentType,
      sizeBytes,
      eventName,
      createdAt: new Date().toISOString(),
    };

    saveRequest(record);
    io.to(sessionId).emit('webhook:received', record);

    res.status(200).json({
      received: true,
      id,
      sessionId,
    });
  });

  return router;
}
