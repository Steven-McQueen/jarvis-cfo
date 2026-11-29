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
  const FONT = 'Inter, sans-serif';

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <svg viewBox="0 0 960 420" className="h-auto w-full" role="img" aria-label="Diagram: you ask the co-pilot, it picks a local or cloud model, tools do the work, and the result lands in your Workspace.">
          {EDGES.map((e) => {
            const on = cur.edges.includes(e.id);
            return (
              <g key={e.id}>
                <path
                  d={e.d}
                  fill="none"
                  strokeWidth={1.25}
                  stroke={on ? 'hsl(var(--foreground) / 0.85)' : 'hsl(var(--border))'}
                  strokeDasharray={e.dashed ? '3 5' : undefined}
                  style={{ transition: 'stroke 0.5s' }}
                />
                {on && (
                  <circle key={`${step}-${e.id}`} r={3.5} fill="hsl(var(--primary))">
                    <animateMotion dur="1.8s" repeatCount="indefinite" path={e.d} />
                  </circle>
                )}
              </g>
            );
          })}
          {NODES.map((n) => {
            const on = cur.nodes.includes(n.id);
            return (
              <g key={n.id} style={{ transition: 'opacity 0.5s' }} opacity={on ? 1 : 0.5}>
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} fill="hsl(var(--background))" stroke={on ? 'hsl(var(--foreground) / 0.6)' : 'hsl(var(--border))'} strokeWidth={1} style={{ transition: 'stroke 0.5s' }} />
                {on && <circle cx={n.x + 16} cy={n.y + 16} r={2.5} fill="hsl(var(--primary))" />}
                <text x={n.x + n.w / 2} y={n.y + 33} textAnchor="middle" fontSize={15} fontWeight={600} fill="hsl(var(--foreground))" fontFamily={FONT}>{n.label}</text>
                <text x={n.x + n.w / 2} y={n.y + 52} textAnchor="middle" fontSize={11.5} fill="hsl(var(--muted-foreground))" fontFamily={FONT}>{n.sub}</text>
              </g>
            );
          })}
          <text x={470} y={412} textAnchor="middle" fontSize={11} letterSpacing="0.08em" fill="hsl(var(--muted-foreground))" fontFamily={FONT} opacity={step === 3 ? 1 : 0.45}>
            RESULT RETURNS TO YOUR WORKSPACE
          </text>
        </svg>
      </div>

      <ol className="divide-y divide-border border-y border-border">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative">
            <button
              type="button"
              onClick={() => {
                setStep(i);
                setPaused(true);
              }}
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
              <span key={`bar-${step}`} className="absolute -bottom-px left-0 h-px bg-foreground/70" style={{ animation: 'as-bar-x 3.8s linear forwards' }} />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
