import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface NodeDef { id: string; x: number; y: number; w: number; h: number; label: string; sub: string }
interface EdgeDef { id: string; d: string; dashed?: boolean }

const NODES: NodeDef[] = [
  { id: 'you', x: 20, y: 180, w: 150, h: 70, label: 'You', sub: 'Ask in plain words' },
  { id: 'copilot', x: 240, y: 180, w: 170, h: 70, label: 'Co-pilot', sub: 'Plans the work' },
  { id: 'local', x: 490, y: 70, w: 180, h: 70, label: 'Local model', sub: 'On this computer' },
  { id: 'cloud', x: 490, y: 290, w: 180, h: 70, label: 'Cloud model', sub: 'Only if you pick it' },
  { id: 'tools', x: 750, y: 180, w: 190, h: 70, label: 'Tools and modules', sub: 'Data, charts, math' },
];

const EDGES: EdgeDef[] = [
  { id: 'e-you-copilot', d: 'M170 215 H240' },
  { id: 'e-copilot-local', d: 'M410 205 C450 205 450 105 490 105' },
  { id: 'e-copilot-cloud', d: 'M410 225 C450 225 450 325 490 325', dashed: true },
  { id: 'e-local-tools', d: 'M670 105 C710 105 710 205 750 205' },
  { id: 'e-cloud-tools', d: 'M670 325 C710 325 710 225 750 225', dashed: true },
  { id: 'e-return', d: 'M845 250 V395 H95 V250' },
];

const PACKETS: Record<string, string> = {
  'e-you-copilot': 'question',
  'e-copilot-local': 'plan',
  'e-local-tools': 'get_prices',
  'e-return': 'result',
};

const TRACE: string[][] = [
  ['> Compare NVDA and AMD and show me the risk', 'planner: 6 tools needed, no cloud'],
  ['model: local, qwen3.5:2b', 'cloud model: off. Nothing leaves this computer'],
  ['get_prices NVDA, AMD 1y        ok   212 ms', 'get_earnings NVDA, AMD        ok   140 ms', 'compute_risk                   ok    38 ms'],
  ['panel added: NVDA price, candlestick', 'panel added: NVDA vs AMD comparison', 'answer written with 4 sources'],
];

const STEPS = [
  {
    title: 'You ask',
    body: 'Type a question or a task in the Workspace, like "compare NVDA and AMD and show me the risk".',
    nodes: ['you', 'copilot'],
    edges: ['e-you-copilot'],
  },
  {
    title: 'You choose the brain',
    body: 'A model running on your own computer is the default. A cloud model is used only when you pick one and add your key.',
    nodes: ['copilot', 'local', 'cloud'],
    edges: ['e-copilot-local', 'e-copilot-cloud'],
  },
  {
    title: 'Tools do the work',
    body: 'The model does not guess numbers. It calls tools that read real prices, filings and your own data, and it shows what it used.',
    nodes: ['local', 'cloud', 'tools'],
    edges: ['e-local-tools', 'e-cloud-tools'],
  },
  {
    title: 'The result lands in your Workspace',
    body: 'Charts, tables and notes appear as panels you can move, edit and keep. Nothing leaves your machine on the way.',
    nodes: ['tools', 'you'],
    edges: ['e-return'],
  },
];

export function HowItWorks({ active }: { active: boolean }) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!active || paused) return;
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 4600);
    return () => clearInterval(t);
  }, [active, paused]);

  const cur = STEPS[step];
  const FONT = 'Inter, sans-serif';

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="as-grid-bg pointer-events-none absolute inset-0 opacity-40" />
        <svg viewBox="0 0 960 430" className="relative h-auto w-full" role="img" aria-label="Diagram: you ask the co-pilot, it picks a local or cloud model, tools do the work, and the result lands in your Workspace.">
          <defs>
            <linearGradient id="hw-flow" x1="0" x2="1">
              <stop offset="0" stopColor="hsl(var(--foreground))" stopOpacity="0.1" />
              <stop offset="0.5" stopColor="hsl(var(--foreground))" stopOpacity="0.9" />
              <stop offset="1" stopColor="hsl(var(--foreground))" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {EDGES.map((e) => {
            const on = cur.edges.includes(e.id);
            const label = PACKETS[e.id];
            return (
              <g key={e.id}>
                <path d={e.d} fill="none" strokeWidth={1} stroke="hsl(var(--border))" strokeDasharray={e.dashed ? '3 5' : undefined} />
                {on && <path key={`f-${step}-${e.id}`} d={e.d} fill="none" strokeWidth={1.6} stroke="hsl(var(--foreground) / 0.55)" className={e.dashed ? undefined : 'as-flow-line'} strokeDasharray={e.dashed ? '2 7' : '6 8'} />}
                {on && label && !e.dashed && [0, 0.9].map((off) => (
                  <g key={`${step}-${e.id}-${off}`}>
                    <rect x={-(label.length * 3.1 + 7)} y={-9} width={label.length * 6.2 + 14} height={18} rx={9} fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.45)" />
                    <circle cx={-(label.length * 3.1 + 7) + 9} cy={0} r={2.2} fill="hsl(var(--primary))" />
                    <text x={2} y={3.6} textAnchor="middle" fontSize="10" fill="hsl(var(--foreground))" fontFamily={FONT}>{label}</text>
                    <animateMotion dur="2.2s" begin={`${off}s`} repeatCount="indefinite" path={e.d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.2 1" />
                  </g>
                ))}
              </g>
            );
          })}

          {/* Cloud gate: closed by default */}
          <g transform="translate(450 276)" opacity={cur.edges.includes('e-copilot-cloud') ? 1 : 0.35} style={{ transition: 'opacity 0.5s' }}>
            <circle r="13" fill="hsl(var(--background))" stroke="hsl(var(--border))" />
            <rect x="-4.5" y="-1.5" width="9" height="7" rx="1.5" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
            <path d="M-2.8 -1.5v-2.2a2.8 2.8 0 0 1 5.6 0v2.2" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          </g>

          {NODES.map((n) => {
            const on = cur.nodes.includes(n.id);
            return (
              <g key={n.id} style={{ transition: 'opacity 0.5s' }} opacity={on ? 1 : 0.45}>
                {on && <rect key={`p-${step}-${n.id}`} x={n.x} y={n.y} width={n.w} height={n.h} rx={9} fill="none" stroke="hsl(var(--foreground) / 0.5)" className="as-node-pulse" />}
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={9} fill="hsl(var(--background))" stroke={on ? 'hsl(var(--foreground) / 0.6)' : 'hsl(var(--border))'} style={{ transition: 'stroke 0.5s' }} />
                {on && <circle cx={n.x + 14} cy={n.y + 14} r={2.5} fill="hsl(var(--primary))" />}
                <text x={n.x + n.w / 2} y={n.y + 33} textAnchor="middle" fontSize="15" fontWeight="600" fill="hsl(var(--foreground))" fontFamily={FONT}>{n.label}</text>
                <text x={n.x + n.w / 2} y={n.y + 52} textAnchor="middle" fontSize="11.5" fill="hsl(var(--muted-foreground))" fontFamily={FONT}>{n.sub}</text>
              </g>
            );
          })}

          {/* Panels assemble into the Workspace on the last step */}
          {step === 3 && (
            <g key="mosaic" transform="translate(30 268)">
              {[[0, 0, 56, 34], [62, 0, 44, 34], [0, 40, 36, 24], [42, 40, 64, 24]].map(([x, y, w, h], i) => (
                <rect key={i} x={x} y={y} width={w} height={h} rx={4} fill="hsl(var(--card))" stroke="hsl(var(--foreground) / 0.45)" className="as-pop" style={{ ['--delay' as string]: `${0.7 + i * 0.22}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />
              ))}
            </g>
          )}
          <text x={470} y={420} textAnchor="middle" fontSize="11" letterSpacing="0.08em" fill="hsl(var(--muted-foreground))" fontFamily={FONT} opacity={step === 3 ? 1 : 0.4} style={{ transition: 'opacity 0.5s' }}>
            RESULT RETURNS TO YOUR WORKSPACE
          </text>
        </svg>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <ol className="divide-y divide-border border-y border-border">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <button
                type="button"
                onClick={() => { setStep(i); setPaused(true); }}
                aria-current={i === step}
                className="grid w-full grid-cols-[40px_1fr] gap-2 py-4 text-left"
              >
                <span className={cn('text-xs font-semibold tabular-nums transition-colors', i === step ? 'text-foreground' : 'text-dim')}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className={cn('block text-sm font-semibold transition-colors', i === step ? 'text-foreground' : 'text-muted-foreground')}>{s.title}</span>
                  {i === step && <span className="as-fade mt-1.5 block max-w-xl text-sm leading-relaxed text-muted-foreground">{s.body}</span>}
                </span>
              </button>
              {i === step && !paused && (
                <span key={`bar-${step}`} className="absolute -bottom-px left-0 h-px bg-foreground/70" style={{ animation: 'as-bar-x 4.6s linear forwards' }} />
              )}
            </li>
          ))}
        </ol>

        <div className="overflow-hidden rounded-lg border border-border bg-background">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[11px] text-dim">
            <span className="flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /></span>
            Live trace
            <span className="ml-auto tabular-nums">step {step + 1} of {STEPS.length}</span>
          </div>
          <div key={step} className="min-h-[124px] space-y-1.5 p-3 font-mono text-[11.5px] leading-relaxed">
            {TRACE[step].map((l, i) => (
              <div key={l} className="as-rise flex gap-2 whitespace-pre text-muted-foreground" style={{ ['--delay' as string]: `${i * 0.55}s` }}>
                <span className="text-dim">{String(i + 1).padStart(2, '0')}</span>
                <span className={i === 0 && step === 0 ? 'text-foreground' : undefined}>{l}</span>
              </div>
            ))}
            <span className="as-caret text-muted-foreground">_</span>
          </div>
        </div>
      </div>
    </div>
  );
}
