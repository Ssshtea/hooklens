import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { config } from './config';
import type { SessionRecord, WebhookRequestRecord } from './types';

interface RawRequestRow {
  id: string;
  session_id: string;
  method: string;
  path: string;
  headers: string;
  query: string;
  raw_body: string;
  parsed_body: string | null;
  ip: string;
  content_type: string;
  size_bytes: number;
  event_name: string | null;
  created_at: string;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  const db = new Database(config.dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      headers TEXT NOT NULL,
      query TEXT NOT NULL,
      raw_body TEXT NOT NULL,
      parsed_body TEXT,
      ip TEXT NOT NULL,
      content_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      event_name TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_requests_session_created
      ON requests(session_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_requests_method
      ON requests(session_id, method);
  `);

  dbInstance = db;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function mapRow(row: RawRequestRow): WebhookRequestRecord {
  let headers: Record<string, string> = {};
  let query: Record<string, string | string[]> = {};
  let parsedBody: unknown | null = null;

  try {
    headers = JSON.parse(row.headers) as Record<string, string>;
  } catch {
    headers = {};
  }

  try {
    query = JSON.parse(row.query) as Record<string, string | string[]>;
  } catch {
    query = {};
  }

  if (row.parsed_body !== null) {
    try {
      parsedBody = JSON.parse(row.parsed_body) as unknown;
    } catch {
      parsedBody = null;
    }
  }

  return {
    id: row.id,
    sessionId: row.session_id,
    method: row.method,
    path: row.path,
    headers,
    query,
    rawBody: row.raw_body,
    parsedBody,
    ip: row.ip,
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    eventName: row.event_name,
    createdAt: row.created_at,
  };
}

export function createSession(id: string): SessionRecord {
  const db = getDb();
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT OR IGNORE INTO sessions (id, created_at) VALUES (?, ?)'
  ).run(id, createdAt);
  const row = db
    .prepare('SELECT id, created_at FROM sessions WHERE id = ?')
    .get(id) as { id: string; created_at: string };
  return { id: row.id, createdAt: row.created_at };
}

export function ensureSession(id: string): void {
  createSession(id);
}

export function saveRequest(record: WebhookRequestRecord): WebhookRequestRecord {
  const db = getDb();
  ensureSession(record.sessionId);

  db.prepare(
    `INSERT INTO requests (
      id, session_id, method, path, headers, query,
      raw_body, parsed_body, ip, content_type, size_bytes, event_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.sessionId,
    record.method.toUpperCase(),
    record.path,
    JSON.stringify(record.headers),
    JSON.stringify(record.query),
    record.rawBody,
    record.parsedBody !== null ? JSON.stringify(record.parsedBody) : null,
    record.ip,
    record.contentType,
    record.sizeBytes,
    record.eventName,
    record.createdAt
  );

  return record;
}

export function listRequests(
  sessionId: string,
  options: { method?: string; search?: string } = {}
): WebhookRequestRecord[] {
  const db = getDb();
  const clauses: string[] = ['session_id = ?'];
  const params: Array<string> = [sessionId];

  if (options.method && options.method.toUpperCase() !== 'ALL') {
    clauses.push('method = ?');
    params.push(options.method.toUpperCase());
  }

  if (options.search && options.search.trim().length > 0) {
    const like = `%${options.search.trim()}%`;
    clauses.push(
      '(method LIKE ? OR path LIKE ? OR raw_body LIKE ? OR headers LIKE ? OR query LIKE ? OR COALESCE(event_name, \'\') LIKE ? OR ip LIKE ?)'
    );
    params.push(like, like, like, like, like, like, like);
  }

  const sql = `
    SELECT * FROM requests
    WHERE ${clauses.join(' AND ')}
    ORDER BY created_at DESC, rowid DESC
  `;

  const rows = db.prepare(sql).all(...params) as RawRequestRow[];
  return rows.map(mapRow);
}

export function getRequestById(id: string): WebhookRequestRecord | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM requests WHERE id = ?')
    .get(id) as RawRequestRow | undefined;
  return row ? mapRow(row) : null;
}

export function clearSessionRequests(sessionId: string): number {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM requests WHERE session_id = ?')
    .run(sessionId);
  return result.changes;
}

export function deleteRequestById(id: string): WebhookRequestRecord | null {
  const db = getDb();
  const existing = getRequestById(id);
  if (!existing) return null;
  db.prepare('DELETE FROM requests WHERE id = ?').run(id);
  return existing;
}
