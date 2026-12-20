import { useState } from 'react';
import {
  ArrowLeft,
  Braces,
  Check,
  Clock,
  Download,
  Globe,
  HardDrive,
  List,
  Play,
  SearchCode,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { InspectorTab, WebhookRequest } from '../types';
import { buildCurlCommand } from '../utils/curl';
import {
  copyToClipboard,
  downloadJson,
  formatBytes,
  formatExactTime,
} from '../utils/format';
import { JsonViewer } from './JsonViewer';
import { KeyValueTable } from './KeyValueTable';
import { MethodBadge } from './MethodBadge';
import { ReplayPanel } from './ReplayPanel';

interface RequestInspectorProps {
  request: WebhookRequest;
  activeTab: InspectorTab;
  activeWebhookUrl: string | null;
  onTabChange: (tab: InspectorTab) => void;
  onDelete: (id: string) => void;
  onBackMobile: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function RequestInspector({
  request,
  activeTab,
  activeWebhookUrl,
  onTabChange,
  onDelete,
  onBackMobile,
  onNotify,
}: RequestInspectorProps) {
  const [curlCopied, setCurlCopied] = useState(false);

  const headerCount = Object.keys(request.headers).length;
  const queryCount = Object.keys(request.query).length;

  const handleCopyCurl = async () => {
    const cmd = buildCurlCommand(request);
    const ok = await copyToClipboard(cmd);
    if (ok) {
      setCurlCopied(true);
      onNotify('success', 'Copied as cURL command');
      setTimeout(() => setCurlCopied(false), 1600);
    }
  };

  const handleExport = () => {
    downloadJson(`hooklens-${request.id}.json`, request);
    onNotify('success', 'Exported request as JSON', `hooklens-${request.id}.json`);
  };

  const tabs: Array<{
    id: InspectorTab;
    label: string;
    icon: typeof Braces;
    count?: number;
  }> = [
    { id: 'body', label: 'Body', icon: Braces },
    { id: 'headers', label: 'Headers', icon: List, count: headerCount },
    { id: 'query', label: 'Query Params', icon: SearchCode, count: queryCount },
    { id: 'replay', label: 'Replay', icon: Play },
  ];

  return (
    <section className="flex flex-col h-full bg-[#0A0A0C] min-w-0 overflow-hidden">
      {/* Top request metadata bar */}
      <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-white/[0.08] bg-[#0D0D11] shrink-0 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBackMobile}
              className="md:hidden p-1.5 -ml-1.5 rounded-lg border border-white/10 bg-[#111115] text-zinc-300 hover:text-white shrink-0"
              aria-label="Back to request list"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <MethodBadge method={request.method} size="sm" />
            <h2
              className="font-mono text-[13.5px] sm:text-[14.5px] font-medium text-zinc-100 truncate"
              title={request.path}
            >
              {request.path}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleCopyCurl}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/10 bg-[#141419] hover:bg-white/[0.08] text-[11.5px] font-medium text-zinc-200 transition-colors"
            >
              {curlCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                  Copy as cURL
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/10 bg-[#141419] hover:bg-white/[0.08] text-[11.5px] font-medium text-zinc-200 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-zinc-400" />
              Export JSON
            </button>

            <button
              type="button"
              onClick={() => onDelete(request.id)}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/10 bg-[#141419] hover:bg-rose-500/15 hover:border-rose-500/30 hover:text-rose-300 text-[11.5px] font-medium text-zinc-400 transition-colors"
              title="Delete this request"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          </div>
        </div>

        {/* Metadata chips */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-zinc-400 font-mono">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            {formatExactTime(request.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-zinc-500" />
            {request.ip}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-zinc-500" />
            {formatBytes(request.sizeBytes)}
          </span>
          {request.eventName && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px]">
              {request.eventName}
            </span>
          )}
        </div>
      </div>

      {/* Tab switcher */}
      <div className="px-4 sm:px-5 border-b border-white/[0.08] bg-[#0D0D11] flex items-center gap-1 overflow-x-auto shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                active ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-emerald-400' : ''}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-[1px] rounded-full text-[10px] font-mono ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-white/[0.06] text-zinc-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-emerald-400 rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active tab body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'body' && (
          <JsonViewer
            rawBody={request.rawBody}
            parsedBody={request.parsedBody}
            onCopy={(msg) => onNotify('success', msg)}
          />
        )}

        {activeTab === 'headers' && (
          <KeyValueTable
            data={request.headers}
            emptyLabel="No headers captured for this request."
            onCopy={(msg) => onNotify('success', msg)}
          />
        )}

        {activeTab === 'query' && (
          <KeyValueTable
            data={request.query}
            emptyLabel="No query parameters were included in the URL."
            onCopy={(msg) => onNotify('success', msg)}
          />
        )}

        {activeTab === 'replay' && (
          <ReplayPanel
            request={request}
            activeWebhookUrl={activeWebhookUrl}
            onNotify={onNotify}
          />
        )}
      </div>
    </section>
  );
}
