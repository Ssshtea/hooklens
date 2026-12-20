import path from 'path';

const projectRoot = path.resolve(__dirname, '..', '..');

export const config = {
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || '0.0.0.0',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  dbPath: process.env.DB_PATH
    ? path.resolve(process.env.DB_PATH)
    : path.join(projectRoot, 'data', 'hooklens.db'),
  templatesDir: process.env.TEMPLATES_DIR
    ? path.resolve(process.env.TEMPLATES_DIR)
    : path.join(projectRoot, 'templates'),
  clientDistDir: path.join(projectRoot, 'client', 'dist'),
  maxBodySize: '5mb',
  replayTimeoutMs: Number(process.env.REPLAY_TIMEOUT_MS) || 15_000,
};
