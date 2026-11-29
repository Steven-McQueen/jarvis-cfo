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
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 3800);
    return () => clearInterval(t);
  }, [active, paused]);

  const cur = STEPS[step];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-6">
        <svg viewBox="0 0 960 420" className="h-auto w-full" role="img" aria-label="Diagram: you ask the co-pilot, it picks a local or cloud model, tools do the work, and the result lands in your Workspace.">
          {EDGES.map((e) => {
            const on = cur.edges.includes(e.id);
            return (
              <g key={e.id}>
                <path
                  id={e.id}
                  d={e.d}
                  fill="none"
                  strokeWidth={on ? 2 : 1.25}
                  stroke={on ? 'hsl(var(--primary))' : 'hsl(var(--border))'}
                  strokeDasharray={on ? undefined : '4 8'}
                  className={cn(on && !e.dashed && 'transition-all')}
                  style={{ transition: 'stroke 0.4s, stroke-width 0.4s' }}
                />
                {on && (
                  <circle key={`${step}-${e.id}`} r={5} fill="hsl(var(--primary))">
                    <animateMotion dur="1.6s" repeatCount="indefinite" path={e.d} />
                  </circle>
                )}
              </g>
            );
          })}
          {NODES.map((n) => {
            const on = cur.nodes.includes(n.id);
            return (
              <g key={n.id} style={{ transition: 'opacity 0.4s' }} opacity={on ? 1 : 0.55}>
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx={14}
                  fill="hsl(var(--card))"
                  stroke={on ? 'hsl(var(--primary))' : 'hsl(var(--border))'}
                  strokeWidth={on ? 2 : 1}
                  style={{ transition: 'stroke 0.4s' }}
                />
                <text x={n.x + n.w / 2} y={n.y + 32} textAnchor="middle" fontSize={17} fontWeight={600} fill="hsl(var(--foreground))" fontFamily="Inter, sans-serif">{n.label}</text>
                <text x={n.x + n.w / 2} y={n.y + 52} textAnchor="middle" fontSize={12} fill="hsl(var(--muted-foreground))" fontFamily="Inter, sans-serif">{n.sub}</text>
              </g>
            );
          })}
          <text x={470} y={412} textAnchor="middle" fontSize={12} fill="hsl(var(--muted-foreground))" fontFamily="Inter, sans-serif" opacity={step === 3 ? 1 : 0.5}>
            result returns to your Workspace
          </text>
        </svg>
      </div>

      <div className="flex flex-col">
        <ol className="space-y-2">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => {
                  setStep(i);
                  setPaused(true);
                }}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                  i === step ? 'border-primary/60 bg-primary/5' : 'border-transparent hover:bg-muted/50',
                )}
              >
                <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold', i === step ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground')}>
                  {i + 1}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-foreground">{s.title}</span>
                  {i === step && <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{s.body}</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
          <div key={`${step}-${paused}`} className="h-full origin-left bg-primary" style={paused ? { width: '100%' } : undefined}>
            {!paused && <div className="h-full bg-primary" style={{ animation: 'as-bar-x 3.8s linear forwards' }} />}
          </div>
        </div>
      </div>
    </div>
  );
}
