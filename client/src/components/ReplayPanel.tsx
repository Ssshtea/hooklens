import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { replayRequest } from '../api';
import type { ReplayResult, WebhookRequest } from '../types';
import { JsonViewer } from './JsonViewer';
import { KeyValueTable } from './KeyValueTable';

const DEFAULT_TARGET_URL = 'http://localhost:3000/api/webhook';
const METHODS = ['POST', 'GET', 'PUT', 'PATCH', 'DELETE'];

function buildInitialHeaders(req: WebhookRequest): string {
  const cleaned: Record<string, string> = {};
  const skip = new Set([
    'host',
    'content-length',
    'connection',
    'accept-encoding',
    'transfer-encoding',
  ]);
  for (const [k, v] of Object.entries(req.headers)) {
    if (skip.has(k.toLowerCase())) continue;
    cleaned[k] = v;
  }
  return JSON.stringify(cleaned, null, 2);
}

function buildInitialBody(req: WebhookRequest): string {
  if (req.parsedBody !== null) {
    return JSON.stringify(req.parsedBody, null, 2);
  }
  return req.rawBody || '';
}

interface ReplayPanelProps {
  request: WebhookRequest;
  activeWebhookUrl: string | null;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ReplayPanel({ request, activeWebhookUrl, onNotify }: ReplayPanelProps) {
  const [targetUrl, setTargetUrl] = useState(DEFAULT_TARGET_URL);
  const [method, setMethod] = useState(request.method || 'POST');
  const [headersText, setHeadersText] = useState(() => buildInitialHeaders(request));
  const [bodyText, setBodyText] = useState(() => buildInitialBody(request));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReplayResult | null>(null);
  const [responseTab, setResponseTab] = useState<'body' | 'headers'>('body');

  useEffect(() => {
    setMethod(request.method || 'POST');
    setHeadersText(buildInitialHeaders(request));
    setBodyText(buildInitialBody(request));
    setError(null);
    setResult(null);
  }, [request]);

  const parsedResponseBody = useMemo(() => {
    if (!result?.body) return null;
    try {
      return JSON.parse(result.body) as unknown;
    } catch {
      return null;
    }
  }, [result]);

  const handleReset = () => {
    setMethod(request.method || 'POST');
    setHeadersText(buildInitialHeaders(request));
    setBodyText(buildInitialBody(request));
    setError(null);
    onNotify('info', 'Reset replay payload to captured request');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!targetUrl.trim()) {
      setError('Please enter a target URL.');
      return;
    }

    let parsedHeaders: Record<string, string> = {};
    if (headersText.trim()) {
      try {
        const raw = JSON.parse(headersText) as unknown;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          throw new Error('Headers must be a JSON object.');
        }
        for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
          parsedHeaders[k] = String(v);
        }
      } catch (err) {
        setError(
          `Invalid headers JSON: ${err instanceof Error ? err.message : 'Check syntax'}`
        );
        return;
      }
    }

    setSending(true);
    try {
      const response = await replayRequest(request.id, {
        targetUrl: targetUrl.trim(),
        method,
        headers: parsedHeaders,
        body: method !== 'GET' && method !== 'HEAD' ? bodyText : undefined,
      });
      setResult(response);
      setResponseTab('body');
      onNotify(
        response.ok ? 'success' : 'info',
        `Replay responded ${response.status} ${response.statusText}`,
        `${response.durationMs} ms · ${response.method} ${response.targetUrl}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Replay request failed.';
      setError(msg);
      setResult(null);
      onNotify('error', 'Replay failed', msg);
    } finally {
      setSending(false);
    }
  };

  const statusColor = !result
    ? ''
    : result.status >= 200 && result.status < 300
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : result.status >= 300 && result.status < 400
        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
        : result.status >= 400 && result.status < 500
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSend}
        className="rounded-xl border border-white/10 bg-[#111115] p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="replay-target-url"
            className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
          >
            Target Endpoint
          </label>
          <div className="flex items-center gap-2">
            {activeWebhookUrl && (
              <button
                type="button"
                onClick={() => setTargetUrl(activeWebhookUrl)}
                className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                Loopback to this session
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="h-10 px-3 rounded-lg border border-white/10 bg-[#0A0A0C] font-mono text-[12.5px] font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/40 shrink-0"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            id="replay-target-url"
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="http://localhost:3000/api/webhook"
            className="flex-1 h-10 px-3 rounded-lg border border-white/10 bg-[#0A0A0C] font-mono text-[12.5px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/20 min-w-0"
          />

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#05110B] text-[12.5px] font-semibold transition-colors disabled:opacity-60 shrink-0"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Replay
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Headers (JSON)
            </label>
            <textarea
              value={headersText}
              onChange={(e) => setHeadersText(e.target.value)}
              rows={9}
              spellCheck={false}
              className="w-full p-3 rounded-lg border border-white/10 bg-[#0A0A0C] font-mono text-[12px] leading-5 text-zinc-200 focus:outline-none focus:border-emerald-500/40 resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Body {method === 'GET' || method === 'HEAD' ? '(ignored for GET/HEAD)' : '(raw / JSON)'}
            </label>
            <textarea
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              disabled={method === 'GET' || method === 'HEAD'}
              rows={9}
              spellCheck={false}
              placeholder='{"event": "test"}'
              className="w-full p-3 rounded-lg border border-white/10 bg-[#0A0A0C] font-mono text-[12px] leading-5 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/40 resize-y disabled:opacity-40"
            />
          </div>
        </div>
      </form>

      {/* Error banner */}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-start gap-2.5 animate-fade-in">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-rose-200">Replay request failed</p>
            <p className="text-[12px] font-mono text-rose-300/90 mt-0.5 break-all">{error}</p>
          </div>
        </div>
      )}

      {/* Live Response Viewer */}
      {result && (
        <div className="rounded-xl border border-white/10 bg-[#111115] overflow-hidden animate-fade-in">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 bg-[#14141A]">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Response
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border font-mono text-[11.5px] font-semibold ${statusColor}`}
              >
                {result.status} {result.statusText || ''}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-white/10 bg-[#0A0A0C] font-mono text-[11px] text-zinc-300">
                <Clock className="h-3 w-3 text-zinc-500" />
                {result.durationMs} ms
              </span>
            </div>

            <div className="flex items-center rounded-lg border border-white/10 bg-[#0A0A0C] p-0.5">
              <button
                type="button"
                onClick={() => setResponseTab('body')}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                  responseTab === 'body'
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Body
              </button>
              <button
                type="button"
                onClick={() => setResponseTab('headers')}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                  responseTab === 'headers'
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Headers ({Object.keys(result.headers).length})
              </button>
            </div>
          </div>

          <div className="p-4">
            {responseTab === 'body' ? (
              <JsonViewer
                rawBody={result.body}
                parsedBody={parsedResponseBody}
                title="Response Body"
                compact
                onCopy={(msg) => onNotify('success', msg)}
              />
            ) : (
              <KeyValueTable
                data={result.headers}
                emptyLabel="No response headers returned."
                onCopy={(msg) => onNotify('success', msg)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
