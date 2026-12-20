import { useState } from 'react';
import { Check, Copy, Loader2, Send, Terminal, Webhook } from 'lucide-react';
import type { WebhookTemplate } from '../types';
import { copyToClipboard } from '../utils/format';

interface EmptyStateProps {
  webhookUrl: string | null;
  firstTemplate: WebhookTemplate | null;
  sending: boolean;
  onSendTest: (template: WebhookTemplate) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string) => void;
}

export function EmptyState({
  webhookUrl,
  firstTemplate,
  sending,
  onSendTest,
  onNotify,
}: EmptyStateProps) {
  const [copiedCurl, setCopiedCurl] = useState(false);

  const curlSnippet = webhookUrl
    ? `curl -X POST "${webhookUrl}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"event":"payment.succeeded","amount":4900}'`
    : '';

  const handleCopyCurl = async () => {
    if (!curlSnippet) return;
    const ok = await copyToClipboard(curlSnippet);
    if (ok) {
      setCopiedCurl(true);
      onNotify('success', 'Copied sample cURL command');
      setTimeout(() => setCopiedCurl(false), 1600);
    }
  };

  return (
    <section className="h-full hooklens-grid-bg flex items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="mx-auto h-14 w-14 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 flex items-center justify-center shadow-lg shadow-emerald-950/50">
          <Webhook className="h-7 w-7 text-emerald-400" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
            Ready to inspect webhooks
          </h1>
          <p className="text-[13.5px] text-zinc-400 leading-relaxed">
            Point any webhook provider (Razorpay, Stripe, GitHub, or your local app) at your
            unique endpoint below. Requests stream in live over WebSocket.
          </p>
        </div>

        {webhookUrl && (
          <div className="rounded-xl border border-white/10 bg-[#111115] text-left overflow-hidden shadow-xl shadow-black/40">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.08] bg-[#14141A]">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                Quick cURL Test
              </span>
              <button
                type="button"
                onClick={handleCopyCurl}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition-colors"
              >
                {copiedCurl ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 font-mono text-[11.5px] leading-5 text-emerald-300/90 overflow-x-auto">
              {curlSnippet}
            </pre>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          {firstTemplate && (
            <button
              type="button"
              onClick={() => onSendTest(firstTemplate)}
              disabled={sending || !webhookUrl}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#05110B] text-[13px] font-semibold transition-colors shadow-lg shadow-emerald-950/60 disabled:opacity-50"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Fire {firstTemplate.provider} Test Webhook
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
