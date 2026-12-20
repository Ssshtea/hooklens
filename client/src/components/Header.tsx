import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Plus,
  Send,
  Trash2,
  Webhook,
} from 'lucide-react';
import type { SocketStatus, WebhookTemplate } from '../types';
import { copyToClipboard } from '../utils/format';

interface HeaderProps {
  webhookUrl: string | null;
  socketStatus: SocketStatus;
  templates: WebhookTemplate[];
  sendingTemplateId: string | null;
  requestCount: number;
  onCopyUrl: () => void;
  onNewSession: () => void;
  onSendTemplate: (template: WebhookTemplate) => void;
  onClearAll: () => void;
  creatingSession: boolean;
  clearing: boolean;
}

export function Header({
  webhookUrl,
  socketStatus,
  templates,
  sendingTemplateId,
  requestCount,
  onCopyUrl,
  onNewSession,
  onSendTemplate,
  onClearAll,
  creatingSession,
  clearing,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleCopy = async () => {
    if (!webhookUrl) return;
    const ok = await copyToClipboard(webhookUrl);
    if (ok) {
      setCopied(true);
      onCopyUrl();
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const statusMeta =
    socketStatus === 'connected'
      ? {
          label: 'Live',
          dot: 'bg-emerald-400',
          ping: 'bg-emerald-400',
          pill: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
        }
      : socketStatus === 'connecting'
        ? {
            label: 'Connecting',
            dot: 'bg-amber-400',
            ping: 'bg-amber-400',
            pill: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
          }
        : {
            label: 'Disconnected',
            dot: 'bg-rose-400',
            ping: '',
            pill: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
          };

  return (
    <header className="shrink-0 border-b border-white/10 bg-[#0D0D11]/95 backdrop-blur-md z-30">
      <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand + Live indicator */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500/25 via-emerald-500/10 to-cyan-500/15 border border-emerald-400/30 flex items-center justify-center shadow-inner shadow-emerald-400/20">
              <Webhook className="h-4 w-4 text-emerald-400" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-zinc-100 hidden sm:inline">
              Hook<span className="text-emerald-400">Lens</span>
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium ${statusMeta.pill}`}
          >
            <span className="relative flex h-2 w-2">
              {statusMeta.ping && (
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${statusMeta.ping}`}
                />
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${statusMeta.dot}`} />
            </span>
            <span className="hidden sm:inline">{statusMeta.label}</span>
          </span>
        </div>

        {/* Active Webhook URL pill */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-xl">
          <div className="flex items-center min-w-0 flex-1 h-9 rounded-lg border border-white/10 bg-[#111115] pl-3 pr-1 gap-2 focus-within:border-emerald-500/40 transition-colors">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 shrink-0 hidden md:inline">
              POST
            </span>
            <span
              className="font-mono text-[12px] text-zinc-200 truncate flex-1 select-all"
              title={webhookUrl || 'Initializing session...'}
            >
              {webhookUrl || 'Initializing session…'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!webhookUrl}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11.5px] font-medium text-zinc-100 transition-colors disabled:opacity-40 shrink-0"
              title="Copy webhook URL"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-zinc-300" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onNewSession}
            disabled={creatingSession}
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-white/10 bg-[#111115] hover:bg-white/[0.06] text-[12px] font-medium text-zinc-300 hover:text-white transition-colors shrink-0 disabled:opacity-50"
            title="Create a new webhook session"
          >
            {creatingSession ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span className="hidden lg:inline">New Session</span>
          </button>
        </div>

        {/* Actions: Send Test Webhook dropdown + Clear All */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              disabled={!webhookUrl || templates.length === 0}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#05110B] text-[12px] font-semibold transition-colors shadow-sm shadow-emerald-950/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendingTemplateId ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">Send Test Webhook</span>
              <span className="md:hidden hidden sm:inline">Test</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/10 bg-[#141419] shadow-2xl shadow-black/70 overflow-hidden animate-fade-in z-50">
                <div className="px-3.5 py-2.5 border-b border-white/[0.07] bg-[#111115]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Mock Templates (/templates)
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Fire a realistic webhook payload into your active session
                  </p>
                </div>
                <div className="p-1.5 max-h-80 overflow-y-auto">
                  {templates.map((tpl) => {
                    const isSending = sendingTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSendTemplate(tpl);
                        }}
                        disabled={Boolean(sendingTemplateId)}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-white/[0.06] transition-colors flex items-start gap-2.5 group disabled:opacity-50"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[12.5px] font-medium text-zinc-100 group-hover:text-white truncate">
                              {tpl.name}
                            </span>
                            <span className="px-1.5 py-[1px] rounded bg-white/[0.06] border border-white/[0.08] text-[9.5px] font-mono text-zinc-300 shrink-0">
                              {tpl.provider}
                            </span>
                          </div>
                          <p className="font-mono text-[10.5px] text-emerald-400/90 mt-0.5 truncate">
                            {tpl.method} · {tpl.event}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">
                            {tpl.description}
                          </p>
                        </div>
                        {isSending && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400 shrink-0 mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClearAll}
            disabled={requestCount === 0 || clearing}
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-white/10 bg-[#111115] hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-300 text-[12px] font-medium text-zinc-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Clear all requests in this session"
          >
            {clearing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">Clear All</span>
          </button>
        </div>
      </div>
    </header>
  );
}
