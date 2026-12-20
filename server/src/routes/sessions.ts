import { Router } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import {
  clearSessionRequests,
  createSession,
  deleteRequestById,
  listRequests,
} from '../db';
import { generateSessionId } from '../utils';

export function createSessionsRouter(io: SocketIOServer): Router {
  const router = Router();

  // POST /api/sessions - Generate a new unique session ID and webhook URL
  router.post('/sessions', (req, res) => {
    const id = generateSessionId();
    const session = createSession(id);
    const protocol = req.protocol;
    const host = req.get('host') || 'localhost:4000';
    const webhookPath = `/hook/${session.id}`;

    res.status(201).json({
      id: session.id,
      sessionId: session.id,
      webhookPath,
      webhookUrl: `${protocol}://${host}${webhookPath}`,
      createdAt: session.createdAt,
    });
  });

  // GET /api/sessions/:sessionId/requests - Fetch captured requests (newest first)
  router.get('/sessions/:sessionId/requests', (req, res) => {
    const { sessionId } = req.params;
    const method =
      typeof req.query.method === 'string' ? req.query.method : undefined;
    const search =
      typeof req.query.search === 'string'
        ? req.query.search
        : typeof req.query.q === 'string'
          ? req.query.q
          : undefined;

    const requests = listRequests(sessionId, { method, search });
    res.json({
      sessionId,
      count: requests.length,
      requests,
    });
  });

  // DELETE /api/sessions/:sessionId/requests - Clear all requests in a session
  router.delete('/sessions/:sessionId/requests', (req, res) => {
    const { sessionId } = req.params;
    const deleted = clearSessionRequests(sessionId);
    io.to(sessionId).emit('requests:cleared', { sessionId, deleted });
    res.json({
      cleared: true,
      sessionId,
      deleted,
    });
  });

  // DELETE /api/requests/:id - Delete a single request
  router.delete('/requests/:id', (req, res) => {
    const { id } = req.params;
    const removed = deleteRequestById(id);

    if (!removed) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }

    io.to(removed.sessionId).emit('request:deleted', {
      id: removed.id,
      sessionId: removed.sessionId,
    });

    res.json({
      deleted: true,
      id: removed.id,
      sessionId: removed.sessionId,
    });
  });

  return router;
}
