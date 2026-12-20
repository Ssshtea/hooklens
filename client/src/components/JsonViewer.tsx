import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Code2, Copy, ListTree } from 'lucide-react';
import { copyToClipboard } from '../utils/format';

interface JsonNodeProps {
  name?: string;
  value: unknown;
  depth: number;
  isLast: boolean;
  defaultExpandDepth: number;
  expandSignal: number;
}

function JsonNode({
  name,
  value,
  depth,
  isLast,
  defaultExpandDepth,
  expandSignal,
}: JsonNodeProps) {
  const isObject = value !== null && typeof value === 'object' && !Array.isArray(value);
  const isArray = Array.isArray(value);
  const isExpandable = isObject || isArray;

  const entries = useMemo<[string, unknown][]>(() => {
    if (isArray) return value.map((item, idx) => [String(idx), item]);
    if (isObject) return Object.entries(value as Record<string, unknown>);
    return [];
  }, [isArray, isObject, value]);

  const initialOpen = depth < defaultExpandDepth;
  const [expanded, setExpanded] = useState(initialOpen);
  const [seenSignal, setSeenSignal] = useState(expandSignal);

  if (seenSignal !== expandSignal) {
    setSeenSignal(expandSignal);
    setExpanded(expandSignal > 0);
  }

  const comma = isLast ? '' : ',';
  const keyPrefix =
    name !== undefined ? (
      <>
        <span className="text-sky-300">&quot;{name}&quot;</span>
        <span className="text-zinc-500">: </span>
      </>
    ) : null;

  if (!isExpandable) {
    let rendered: React.ReactNode;
    if (typeof value === 'string') {
      rendered = <span className="text-emerald-300 break-all">&quot;{value}&quot;</span>;
    } else if (typeof value === 'number') {
      rendered = <span className="text-amber-300">{String(value)}</span>;
    } else if (typeof value === 'boolean') {
      rendered = <span className="text-violet-300">{String(value)}</span>;
    } else if (value === null) {
      rendered = <span className="text-rose-400 italic">null</span>;
    } else {
      rendered = <span className="text-zinc-300">{String(value)}</span>;
    }

    return (
      <div className="leading-6 hover:bg-white/[0.025] rounded px-1 -mx-1">
        {keyPrefix}
        {rendered}
        <span className="text-zinc-500">{comma}</span>
      </div>
    );
  }

  const openBracket = isArray ? '[' : '{';
  const closeBracket = isArray ? ']' : '}';
  const countLabel = isArray ? `${entries.length} items` : `${entries.length} keys`;

  if (entries.length === 0) {
    return (
      <div className="leading-6 hover:bg-white/[0.025] rounded px-1 -mx-1">
        {keyPrefix}
        <span className="text-zinc-400">
          {openBracket}
          {closeBracket}
        </span>
        <span className="text-zinc-500">{comma}</span>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full text-left flex items-start leading-6 hover:bg-white/[0.03] rounded px-1 -mx-1 group transition-colors"
      >
        <span className="inline-flex items-center justify-center w-4 h-6 -ml-4 mr-0.5 text-zinc-500 group-hover:text-zinc-300 shrink-0">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </span>
        <span>
          {keyPrefix}
          <span className="text-zinc-400">{openBracket}</span>
          {!expanded && (
            <>
              <span className="mx-1.5 px-1.5 py-0.5 rounded bg-white/[0.06] text-[10.5px] text-zinc-400 font-sans">
                {countLabel}
              </span>
              <span className="text-zinc-400">{closeBracket}</span>
              <span className="text-zinc-500">{comma}</span>
            </>
          )}
        </span>
      </button>

      {expanded && (
        <>
          <div className="ml-5 pl-3 border-l border-white/[0.07]">
            {entries.map(([key, child], idx) => (
              <JsonNode
                key={key}
                name={isArray ? undefined : key}
                value={child}
                depth={depth + 1}
                isLast={idx === entries.length - 1}
                defaultExpandDepth={defaultExpandDepth}
                expandSignal={expandSignal}
              />
            ))}
          </div>
          <div className="leading-6">
            <span className="text-zinc-400">{closeBracket}</span>
            <span className="text-zinc-500">{comma}</span>
          </div>
        </>
      )}
    </div>
  );
}

interface JsonViewerProps {
  rawBody: string;
  parsedBody: unknown | null;
  onCopy?: (label: string) => void;
  title?: string;
  compact?: boolean;
}

export function JsonViewer({
  rawBody,
  parsedBody,
  onCopy,
  title = 'Payload Body',
  compact = false,
}: JsonViewerProps) {
  const [mode, setMode] = useState<'tree' | 'raw'>(parsedBody !== null ? 'tree' : 'raw');
  const [copied, setCopied] = useState(false);
  const [expandSignal, setExpandSignal] = useState(0);

  const hasJson = parsedBody !== null;
  const formattedText = useMemo(() => {
    if (hasJson) return JSON.stringify(parsedBody, null, 2);
    return rawBody;
  }, [hasJson, parsedBody, rawBody]);

  const effectiveMode = hasJson ? mode : 'raw';

  const handleCopy = async () => {
    const ok = await copyToClipboard(formattedText || rawBody);
    if (ok) {
      setCopied(true);
      onCopy?.('Body copied to clipboard');
      setTimeout(() => setCopied(false), 1600);
    }
  };

  if (!rawBody && parsedBody === null) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#111115] p-6 text-center">
        <p className="text-sm text-zinc-400">No request body was sent with this request.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#0D0D11] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/[0.08] bg-[#111115]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 truncate">
            {title}
          </span>
          {hasJson && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
              JSON
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasJson && effectiveMode === 'tree' && (
            <div className="hidden sm:flex items-center gap-0.5 mr-1">
              <button
                type="button"
                onClick={() => setExpandSignal((s) => (s > 0 ? s + 1 : 1))}
                className="px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-white/[0.05] transition-colors"
              >
                Expand
              </button>
              <button
                type="button"
                onClick={() => setExpandSignal((s) => (s < 0 ? s - 1 : -1))}
                className="px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-white/[0.05] transition-colors"
              >
                Collapse
              </button>
            </div>
          )}

          {hasJson && (
            <div className="flex items-center rounded-lg border border-white/10 bg-[#0A0A0C] p-0.5">
              <button
                type="button"
                onClick={() => setMode('tree')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                  effectiveMode === 'tree'
                    ? 'bg-white/10 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <ListTree className="h-3 w-3" />
                Tree
              </button>
              <button
                type="button"
                onClick={() => setMode('raw')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                  effectiveMode === 'raw'
                    ? 'bg-white/10 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Code2 className="h-3 w-3" />
                Raw
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-[11px] text-zinc-300 hover:text-white transition-colors"
          >
            {copied ? (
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
      </div>

      <div
        className={`overflow-auto font-mono text-[12.5px] ${
          compact ? 'p-3 max-h-[340px]' : 'p-4 pl-7'
        }`}
      >
        {effectiveMode === 'tree' && hasJson ? (
          <JsonNode
            value={parsedBody}
            depth={0}
            isLast={true}
            defaultExpandDepth={4}
            expandSignal={expandSignal}
          />
        ) : (
          <pre className="whitespace-pre-wrap break-all leading-6 text-zinc-200">
            {formattedText}
          </pre>
        )}
      </div>
    </div>
  );
}
