import { useEffect, useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

function Card({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-lg border border-border bg-card">
      <div className="flex h-52 items-center justify-center border-b border-border bg-background/40 px-4">{children}</div>
      <div className="p-5">
        <h3 className="font-semibold text-foreground">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function LocalFirst() {
  return (
    <svg viewBox="0 0 240 130" className="w-full" aria-hidden="true">
      <rect x="10" y="12" width="132" height="106" rx="8" fill="none" stroke="hsl(var(--foreground) / 0.5)" strokeWidth="1" strokeDasharray="3 4" />
      <text x="20" y="28" fontSize="8" fill="hsl(var(--muted-foreground))" letterSpacing="1.2">THIS COMPUTER</text>
      <rect x="22" y="44" width="44" height="22" rx="4" fill="none" stroke="hsl(var(--border))" />
      <text x="44" y="58" fontSize="8" textAnchor="middle" fill="hsl(var(--foreground))">Data</text>
      <rect x="22" y="76" width="44" height="22" rx="4" fill="none" stroke="hsl(var(--border))" />
      <text x="44" y="90" fontSize="8" textAnchor="middle" fill="hsl(var(--foreground))">Model</text>
      <path d="M66 55 H96 M66 87 H96" stroke="hsl(var(--border))" />
      <circle cx="106" cy="71" r="14" fill="none" stroke="hsl(var(--primary) / 0.8)" strokeWidth="1.2" />
      <circle cx="106" cy="71" r="4" fill="hsl(var(--primary))" />
      <path d="M96 71 H92" stroke="hsl(var(--border))" />
      {/* outside cloud */}
      <path d="M176 78 a12 12 0 0 1 4 -23 a16 16 0 0 1 30 4 a10 10 0 0 1 -2 19 z" fill="none" stroke="hsl(var(--border))" />
      <text x="194" y="94" fontSize="8" textAnchor="middle" fill="hsl(var(--dim, var(--muted-foreground)))">Cloud, off</text>
      {/* packets that reach the boundary and bounce back */}
      <g className="as-bounce" style={{ ['--d' as string]: '0s' }}>
        <rect x="108" y="66" width="10" height="10" rx="2" fill="hsl(var(--foreground) / 0.8)" />
      </g>
      <g className="as-bounce" style={{ ['--d' as string]: '1.4s' }}>
        <rect x="108" y="66" width="10" height="10" rx="2" fill="hsl(var(--foreground) / 0.5)" />
      </g>
      <g className="as-block">
        <path d="M146 62 l8 18 M154 62 l-8 18" stroke="hsl(var(--negative))" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Sourced() {
  return (
    <div className="w-full max-w-[220px]">
      <div className="as-cycle">
        <p className="font-mono text-[26px] font-semibold tabular-nums text-foreground">158.44</p>
        <svg className="block h-8 w-full" viewBox="0 0 220 32" fill="none" aria-hidden="true">
          <path className="as-leader" d="M40 0 V16 H110 V32" stroke="hsl(var(--foreground) / 0.5)" strokeWidth="1" />
        </svg>
        <div className="as-chip ml-[70px] inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-[11px]">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span className="font-mono text-foreground">get_prices</span>
          <span className="text-dim">NVDA, close</span>
        </div>
      </div>
      <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-dim">Every figure traces to a tool</p>
    </div>
  );
}

const ACTIONS = [
  { label: 'Read data', ok: true },
  { label: 'Draw charts', ok: true },
  { label: 'Build panels', ok: true },
  { label: 'Place trades', ok: false },
  { label: 'Move money', ok: false },
];

function Control() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % (ACTIONS.length + 2)), 900);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="w-full max-w-[220px] space-y-1">
      {ACTIONS.map((a, k) => {
        const on = i > k;
        return (
          <div
            key={a.label}
            className={cn(
              'flex items-center gap-2 rounded-md border px-2.5 py-1 text-[12px] transition-all duration-500',
              on ? (a.ok ? 'border-foreground/40 bg-card text-foreground' : 'border-border text-dim') : 'border-border text-muted-foreground',
              on && !a.ok && 'as-shake',
            )}
          >
            <span className="flex h-4 w-4 items-center justify-center">
              {on && a.ok && <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2} />}
              {on && !a.ok && <Lock className="h-3 w-3" strokeWidth={1.8} />}
            </span>
            <span className={cn(on && !a.ok && 'line-through decoration-foreground/30')}>{a.label}</span>
            {on && !a.ok && <span className="ml-auto text-[10px] uppercase tracking-wider">Locked</span>}
          </div>
        );
      })}
    </div>
  );
}

export function Principles() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card title="Local first" body="Your data and models live on your computer. Cloud is something you switch on, never the default.">
        <LocalFirst />
      </Card>
      <Card title="Numbers with sources" body="Figures come from tools, not from a model's memory, and each result shows where it came from.">
        <Sourced />
      </Card>
      <Card title="You stay in control" body="The co-pilot can read and build. It cannot trade or move money, and you can undo what it adds.">
        <Control />
      </Card>
    </div>
  );
}
