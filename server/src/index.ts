import fs from 'fs';
import http from 'http';
import path from 'path';
import cors from 'cors';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { config } from './config';
import { closeDb, getDb } from './db';
import { createHookRouter } from './routes/hook';
import { createReplayRouter } from './routes/replay';
import { createSessionsRouter } from './routes/sessions';
import { createTemplatesRouter } from './routes/templates';

// Initialize SQLite database on startup
getDb();

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  },
});

app.set('trust proxy', true);

app.use(
  cors({
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  })
);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'hooklens-server',
    timestamp: new Date().toISOString(),
  });
});

// Mount raw body capture on /hook BEFORE express.json() so exact raw payload is preserved
app.use(
  '/hook',
  express.raw({
    type: '*/*',
    limit: config.maxBodySize,
  }),
  createHookRouter(io)
);

// Standard JSON parsing for REST API endpoints
app.use('/api', express.json({ limit: config.maxBodySize }));
app.use('/api', createSessionsRouter(io));
app.use('/api', createReplayRouter());
app.use('/api', createTemplatesRouter());

// Serve built frontend in production when client/dist exists
if (process.env.NODE_ENV === 'production' && fs.existsSync(config.clientDistDir)) {
  app.use(express.static(config.clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(config.clientDistDir, 'index.html'));
  });
}

// Socket.io room subscriptions per session
io.on('connection', (socket) => {
  socket.on('session:join', (sessionId: unknown) => {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return;
    // Leave any previous session rooms (keep the socket's own id room)
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        socket.leave(room);
      }
    }
    socket.join(sessionId.trim());
    socket.emit('session:joined', { sessionId: sessionId.trim() });
  });

  socket.on('session:leave', (sessionId: unknown) => {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return;
    socket.leave(sessionId.trim());
  });
});

// Graceful error handler
app.use(
  (
    err: Error & { status?: number },
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const status = err.status || 500;
    console.error('[server error]', err.message);
    res.status(status).json({
      error: status === 500 ? 'Internal server error.' : err.message,
    });
  }
);

server.listen(config.port, config.host, () => {
  console.log(
    `\x1b[36m[HookLens]\x1b[0m Server running at http://localhost:${config.port}`
  );
  console.log(`\x1b[36m[HookLens]\x1b[0m SQLite DB: ${config.dbPath}`);
  console.log(`\x1b[36m[HookLens]\x1b[0m Templates: ${config.templatesDir}`);
});

function shutdown(signal: string) {
  console.log(`\n[HookLens] Received ${signal}, shutting down gracefully...`);
  io.close(() => {
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  });
  setTimeout(() => {
    closeDb();
    process.exit(1);
  }, 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
