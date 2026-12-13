/*
 * LabBento: the "how it works" section of the welcome page. Four graphite
 * cards: a wide one with the agent's loop, two halves (sources, model choice)
 * and a mirrored wide one with the data layers. Each card holds a white line
 * diagram on a fine grid that draws itself once when it scrolls into view.
 *
 * Jarvis CFO: tweaked from the bento of the free MotionSites "Agentlab"
 * (atlas-lab) template: same card build (graphite gradient, 6% hairline, soft
 * light top left), same rhythm, our own diagrams and copy. Colours come from
 * index.css tokens through the .graphite-* and .line-diagram rules in motion.css.
 */
import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import { DataStrata } from '@/components/motion/DataStrata';
import { WELCOME_MODELS } from './welcomeModels';
import { useInView } from '@/hooks/useInView';
import { cn } from '@/lib/utils';
import '@/styles/motion.css';

const delay = (s: number) => ({ '--draw-delay': `${s}s` }) as CSSProperties;
const stagger = (i: number) => ({ '--i': i }) as CSSProperties;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/* ── Diagrams ── */

const LOOP = 'M 280 52 L 420 150 L 280 248 L 140 150 Z';

/** Plan, build, cite, refresh: four stations on a loop, a light travelling round it. */
function AgentLoop() {
  const reduced = useReducedMotion();
  // x, y of the station; the label sits beside it, toward the outside.
  const stations: [number, number, string, string, 'start' | 'end'][] = [
    [280, 52, 'Plan', 'states the steps', 'start'],
    [420, 150, 'Build', 'adds charts and tables', 'start'],
    [280, 248, 'Cite', 'links every figure', 'start'],
    [140, 150, 'Refresh', 'fetches new data', 'end'],
  ];
  return (
    <svg viewBox="0 0 560 300" className="line-diagram" role="img" aria-label="The agent's loop: plan, build, cite, refresh">
      <path d={LOOP} pathLength={1} data-draw fill="none" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1" />
      <path d="M 210 101 L 350 199 M 350 101 L 210 199" pathLength={1} data-draw style={delay(0.3)} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="2 4" />
      <rect x="225" y="132" width="110" height="36" rx="6" data-fade style={delay(0.5)} fill="hsl(var(--graphite-hi))" stroke="currentColor" strokeOpacity="0.28" />
      <text x="280" y="155" textAnchor="middle" data-fade style={delay(0.6)} className="fill-current text-[13px] font-medium">
        Your goal
      </text>
      {stations.map(([x, y, label, note, anchor], i) => {
        const tx = anchor === 'start' ? x + 16 : x - 16;
        return (
          <g key={label} data-fade style={delay(0.5 + i * 0.12)}>
            <circle cx={x} cy={y} r="5" fill="hsl(var(--graphite-lo))" stroke="currentColor" strokeWidth="1.2" />
            <text x={tx} y={y - 3} textAnchor={anchor} className="fill-current text-[14px] font-medium">
              {label}
            </text>
            <text x={tx} y={y + 14} textAnchor={anchor} className="fill-current text-[11.5px]" fillOpacity="0.5">
              {note}
            </text>
          </g>
        );
      })}
      {!reduced && (
        <circle r="3" className="fill-current">
          <animateMotion dur="9s" repeatCount="indefinite" path={LOOP} />
        </circle>
      )}
    </svg>
  );
}

/** Four sources run into one report; each line ends on a cited figure. */
function SourceLines() {
  const sources = ['Financial Modeling Prep', 'Yahoo Finance', 'FRED', 'SEC EDGAR'];
  return (
    <svg viewBox="0 0 440 240" className="line-diagram" role="img" aria-label="Four data sources feed one report">
      {sources.map((name, i) => {
        const y = 42 + i * 52;
        return (
          <g key={name}>
            <rect x="16" y={y - 15} width="168" height="30" rx="6" data-fade style={delay(0.1 + i * 0.08)} fill="hsl(var(--graphite-hi))" stroke="currentColor" strokeOpacity="0.2" />
            <text x="30" y={y + 4} data-fade style={delay(0.15 + i * 0.08)} className="fill-current text-[11px]" fillOpacity="0.82">
              {name}
            </text>
            <path
              d={`M 184 ${y} C 240 ${y}, 250 ${70 + i * 34}, 296 ${70 + i * 34}`}
              pathLength={1}
              data-draw
              style={delay(0.2 + i * 0.1)}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.36"
            />
            <circle cx="296" cy={70 + i * 34} r="2.5" data-fade style={delay(0.8 + i * 0.1)} className="fill-current" />
          </g>
        );
      })}
      <rect x="296" y="36" width="128" height="168" rx="8" pathLength={1} data-draw style={delay(0.1)} fill="none" stroke="currentColor" strokeOpacity="0.5" />
      <text x="312" y="58" data-fade style={delay(0.7)} className="fill-current text-[12px] font-medium">
        Report
      </text>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} data-fade style={delay(0.9 + i * 0.08)}>
          <line x1="306" x2={392 - (i % 2) * 22} y1={70 + i * 34} y2={70 + i * 34} stroke="currentColor" strokeOpacity="0.18" strokeWidth="5" strokeLinecap="round" />
          <text x={400 - (i % 2) * 22} y={74 + i * 34} className="fill-current text-[9.5px]" fillOpacity="0.55">
            [{i + 1}]
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The model picker: the same provider logos as the app's composer; pick one for this report. */
function ModelPick() {
  const [picked, setPicked] = useState('local');
  const chosen = WELCOME_MODELS.find((m) => m.id === picked) ?? WELCOME_MODELS[0];
  return (
    <div className="flex h-full flex-col justify-center gap-2 p-4 sm:p-6">
      <div role="radiogroup" aria-label="Model for this report" className="grid grid-cols-2 gap-2">
        {WELCOME_MODELS.map(({ id, name, note, Icon }, i) => {
          const on = id === picked;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(id)}
              className={cn(
                'reveal flex min-w-0 items-center gap-2.5 rounded-md border px-2.5 py-2.5 text-left transition-colors sm:gap-3 sm:px-3',
                on ? 'border-foreground/30 bg-foreground/[0.06]' : 'border-foreground/[0.07] hover:border-foreground/20',
              )}
              style={stagger(i + 1)}
            >
              <Icon className={cn('h-4 w-4 flex-none', on ? 'text-foreground' : 'text-muted-foreground')} />
              <span className="min-w-0">
                <span className={cn('block truncate text-[13px]', on ? 'text-foreground' : 'text-foreground/70')}>{name}</span>
                <span className="block truncate text-[11.5px] text-muted-foreground">{note}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="reveal mt-1 flex h-9 items-center justify-center rounded-md metal-button--solid text-[12.5px] font-medium" style={stagger(7)}>
        Use {chosen.id === 'local' ? 'the local model' : chosen.name} for this report
      </div>
    </div>
  );
}

/* ── Cards ── */

interface CardCopy {
  title: string;
  text: string;
  points: string[];
  /** Number the points when they are a sequence. */
  ordered?: boolean;
}

function Copy({ title, text, points, ordered }: CardCopy) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <div className="flex flex-col justify-center">
      <h3 className="text-[24px] font-medium leading-tight tracking-[-0.02em] text-foreground">{title}</h3>
      <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-muted-foreground">{text}</p>
      <List className="mt-7 border-t border-foreground/[0.07]">
        {points.map((p, i) => (
          <li key={p} className="flex gap-4 border-b border-foreground/[0.07] py-3 text-[14px] text-foreground/80">
            {ordered && <span className="w-4 flex-none tabular-nums text-muted-foreground">{i + 1}</span>}
            <span>{p}</span>
          </li>
        ))}
      </List>
    </div>
  );
}

function Card({ children, className, index }: { children: ReactNode; className?: string; index: number }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} data-inview={seen} className={cn('graphite-card reveal p-3', className)} style={stagger(index)}>
      {children}
    </div>
  );
}

export function LabBento() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card index={0} className="grid gap-8 md:col-span-2 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:pr-10">
        <div className="graphite-panel aspect-[56/30]">
          <AgentLoop />
        </div>
        <Copy
          title="It shows the plan, then builds."
          text="State a goal in one sentence. The agent writes its steps first and works through them on the page while you watch."
          points={['Plans the report before it fetches anything', 'Adds charts, tables and notes as it goes', 'Refreshes the page when you come back']}
          ordered
        />
      </Card>

      <Card index={1} className="flex flex-col gap-6">
        <div className="graphite-panel aspect-[44/24]">
          <SourceLines />
        </div>
        <div className="px-4 pb-4">
          <h3 className="text-[20px] font-medium tracking-[-0.02em]">Every figure has a source.</h3>
          <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
            Numbers come from tool calls, not from the model. Each one links back to where it was read.
          </p>
        </div>
      </Card>

      <Card index={2} className="flex flex-col gap-6">
        <div className="graphite-panel md:aspect-[44/24]">
          <ModelPick />
        </div>
        <div className="px-4 pb-4">
          <h3 className="text-[20px] font-medium tracking-[-0.02em]">You choose the model.</h3>
          <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
            A local model by default. A cloud model only when you pick one, for that task alone.
          </p>
        </div>
      </Card>

      <Card index={3} className="grid gap-8 md:col-span-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:pl-10">
        <Copy
          title="Every layer under one report."
          text="Prices, fundamentals, news, filings and your own notes sit under each page. The agent reads all of them, and so can you."
          points={['Quotes, statements and ratios', 'News, earnings and annual reports', 'Your notes, next to the numbers']}
        />
        <div className="graphite-panel order-first aspect-[52/30] md:order-none">
          <DataStrata layers={['Report', 'Your notes', 'News', 'Filings', 'Fundamentals', 'Prices']} />
        </div>
      </Card>
    </div>
  );
}

export default LabBento;
