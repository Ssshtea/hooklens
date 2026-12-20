import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../utils/format';

interface KeyValueTableProps {
  data: Record<string, string | string[]>;
  emptyLabel: string;
  onCopy?: (message: string) => void;
}

export function KeyValueTable({ data, emptyLabel, onCopy }: KeyValueTableProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const entries = Object.entries(data).sort(([a], [b]) => a.localeCompare(b));

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      onCopy?.(`Copied "${key}" value`);
      setTimeout(() => setCopiedKey(null), 1400);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#111115] p-6 text-center">
        <p className="text-sm text-zinc-400">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#0D0D11] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#111115]">
              <th className="py-2 px-3.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400 w-[34%]">
                Key
              </th>
              <th className="py-2 px-3.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                Value
              </th>
              <th className="py-2 px-2 w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {entries.map(([key, rawValue]) => {
              const value = Array.isArray(rawValue) ? rawValue.join(', ') : rawValue;
              const isCopied = copiedKey === key;
              return (
                <tr
                  key={key}
                  className="group hover:bg-white/[0.025] transition-colors align-top"
                >
                  <td className="py-2.5 px-3.5 font-mono text-[12px] text-sky-300 break-all">
                    {key}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono text-[12px] text-zinc-200 break-all">
                    {value || <span className="text-zinc-600 italic">(empty)</span>}
                  </td>
                  <td className="py-2 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(key, value)}
                      title={`Copy ${key}`}
                      className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
