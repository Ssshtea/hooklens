import type { HttpMethod } from '../types';

const METHOD_STYLES: Record<string, string> = {
  POST: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  GET: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
  PUT: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  PATCH: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
  HEAD: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/25',
  OPTIONS: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
};

interface MethodBadgeProps {
  method: HttpMethod;
  size?: 'xs' | 'sm';
}

export function MethodBadge({ method, size = 'xs' }: MethodBadgeProps) {
  const upper = method.toUpperCase();
  const colorClass =
    METHOD_STYLES[upper] || 'bg-zinc-500/15 text-zinc-300 border-zinc-500/25';

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px] min-w-[56px]'
      : 'px-1.5 py-[2px] text-[10px] min-w-[48px]';

  return (
    <span
      className={`inline-flex items-center justify-center rounded border font-mono font-semibold uppercase tracking-wide shrink-0 ${sizeClass} ${colorClass}`}
    >
      {upper}
    </span>
  );
}
