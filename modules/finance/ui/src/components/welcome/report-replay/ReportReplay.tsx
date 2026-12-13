/*
 * ReportReplay: the Workspace building a report, replayed on the welcome page.
 *
 * It is an extract of the real page (pages/Workspace.tsx) with the same parts
 * in the same places: Reports and Agents on the left; the report in the middle
 * with its byline, serif title and properties; the quote box, the agent's plan,
 * its activity and the sections on the right; the composer with its model
 * picker at the bottom. The modules are the Workspace's own kinds (note,
 * chart, key numbers, table) in the app's own markup, and the price chart is
 * the app's price chart module in its Statistics view.
 *
 * The run follows the agent's real routine on a goal page: plan first, the
 * short answer, then the evidence with captions and sources, then suggested
 * next steps and the review bar (Keep or Undo all). Three days later the page
 * is opened again and the agent adds "Since you last looked" at the top; the
 * charts, tiles and table update with the new days.
 *
 * It plays like a video once in view and stays live: pause, jump to a step or
 * a section, switch the chart range, hover any chart, click a source to see
 * which modules used it, pick a model. Reduced motion shows the finished
 * report. Sample data, said so under the replay. Colours and type are
 * index.css tokens; the --chat-* family is the Workspace's own.
 */
import { CSSProperties, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Check, ChevronDown, Pause, Play, Plus, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { cn } from '@/lib/utils';
import { WELCOME_MODELS } from '../welcomeModels';
import { DrawdownChart, MarginChart, ReturnChart, RevenueChart, VolatilityChart } from './ReplayCharts';
import { FUNDAMENTALS, QUARTERS, SERIES, TICKERS, chg, closes, money, returnSeries, riskStats } from './replayData';
import { ACTIVITY, ARRIVING_MS, GOAL, NEXT_STEPS, PHASES, PLAN, REFRESH_PLAN, REPORT_NAME, SECTIONS, SOURCES, T } from './replayScript';
import '@/styles/motion.css';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** Steps a progress value so a memoised chart only redraws when it visibly moves. */
const step = (p: number, n = 48) => Math.round(clamp(p) * n) / n;

/* ── Playhead ── */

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

/** A clock in milliseconds that plays, pauses and seeks; it re-renders at about 30 frames a second. */
function usePlayhead(total: number) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let painted = 0;
    const tick = (now: number) => {
      tRef.current = Math.min(total, tRef.current + Math.min(64, now - last));
      last = now;
      const finished = tRef.current >= total;
      if (now - painted > 32 || finished) {
        painted = now;
        setT(tRef.current);
      }
      if (finished) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  const seek = useCallback(
    (ms: number) => {
      tRef.current = clamp(ms, 0, total);
      setT(tRef.current);
    },
    [total],
  );
  const play = useCallback(() => {
    if (tRef.current >= total) seek(0);
    setPlaying(true);
  }, [seek, total]);
  const pause = useCallback(() => setPlaying(false), []);
  return { t, playing, play, pause, seek };
}

/* ── Pieces of the Workspace, in its own markup ── */

const FAINT = 'text-[var(--chat-faint)]';
const MUTED = 'text-[var(--chat-muted)]';
const TEXT = 'text-[var(--chat-text)]';
const ENTER = 'replay-in';
const delay = (ms: number) => ({ animationDelay: `${ms}ms` }) as CSSProperties;

/** One module, framed as PanelFrame frames it: a serif title, hover actions, then the body. */
function Module({
  id,
  title,
  symbol,
  arriving,
  marked,
  bare,
  className,
  children,
}: {
  id: string;
  title: string;
  symbol?: string;
  arriving: boolean;
  marked: boolean;
  /** Modules that draw their own card (notes, key numbers, the charts here). */
  bare?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section data-replay-id={id} className={cn(ENTER, 'group min-w-0', className)}>
      <header className="relative mb-2 flex h-7 items-center gap-2 px-1">
        <h3 className={cn('min-w-0 truncate font-serif text-[1rem] font-medium', TEXT)}>{title}</h3>
        {symbol && <span className={cn('shrink-0 text-[0.7rem]', FAINT)}>{symbol}</span>}
        {/* The module's actions show on hover, as in the app; here they are a picture of them */}
        <div className="pointer-events-none absolute right-0 top-0 hidden h-7 items-center gap-1 bg-background pl-2 opacity-0 transition-opacity group-hover:opacity-100 sm:flex" aria-hidden="true">
          {['Explain', 'Dig deeper', 'Change'].map((b) => (
            <span key={b} className="chat-suggest-row rounded-full px-2.5 py-0.5 text-[0.72rem]">
              {b}
            </span>
          ))}
        </div>
      </header>
      <div
        className={cn('min-w-0 rounded-xl transition-[outline-color]', !bare && 'border border-[var(--chat-border)] bg-[var(--chat-surface)]')}
        // The agent's accent marks a module as it arrives, or the modules a source fed: --chat-accent
        style={{ outline: arriving || marked ? '1.5px solid var(--chat-accent)' : '1.5px solid transparent', outlineOffset: 3 }}
      >
        {children}
      </div>
    </section>
  );
}

/** The sources line under a note: chips, as NotePanel draws them, that point at the modules they fed. */
function SourceChips({ names, picked, onPick }: { names: string[]; picked: string | null; onPick: (name: string) => void }) {
  const detail = picked && names.includes(picked) ? SOURCES[picked]?.detail : null;
  return (
    <div className="mt-2">
      <p className={cn('flex flex-wrap items-center gap-1.5 text-[0.7rem]', FAINT)}>
        Sources:
        {names.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPick(n)}
            aria-pressed={picked === n}
            className={cn(
              'rounded border px-1.5 transition-colors hover:text-[var(--chat-text)]',
              picked === n ? 'border-[var(--chat-accent)] text-[var(--chat-text)]' : 'border-[var(--chat-border)]',
            )}
          >
            {n}
          </button>
        ))}
      </p>
      {detail && <p className={cn(ENTER, 'mt-1.5 text-[0.75rem]', MUTED)}>{detail}. The modules that use it are outlined.</p>}
    </div>
  );
}

/** A toggle as the page's properties use it (WorkspaceRail's Toggle). */
function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn('-ml-3 flex w-full max-w-[22rem] items-center justify-between gap-2 rounded-lg px-3 py-1 text-left text-[0.75rem] hover:bg-[var(--chat-surface-up)]', MUTED)}
    >
      <span>{label}</span>
      <span className="relative h-4 w-7 shrink-0 rounded-full border border-[var(--chat-border)]" style={{ background: on ? 'var(--chat-text)' : 'transparent' }}>
        <span
          className="absolute top-[1px] h-3 w-3 rounded-full transition-[left] duration-150"
          style={{ left: on ? 13 : 1, background: on ? 'var(--chat-bg)' : 'var(--chat-faint)' }}
        />
      </span>
    </button>
  );
}

function PlanIcon({ state, n }: { state: 'done' | 'running' | 'pending'; n: number }) {
  if (state === 'done') return <Check className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', MUTED)} />;
  if (state === 'running')
    return (
      <span
        className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.5px] motion-reduce:animate-none"
        style={{ borderColor: 'var(--chat-accent)', borderTopColor: 'transparent' }}
      />
    );
  return (
    <span className={cn('mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-[var(--chat-border-h)] text-[0.55rem] tabular-nums', FAINT)}>{n}</span>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const pts = data.map((c, i) => `${((i / (data.length - 1)) * 300).toFixed(1)},${(4 + (1 - (c - lo) / (hi - lo)) * 56).toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 300 64" preserveAspectRatio="none" className="h-14 w-full" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--chat-text)" strokeOpacity="0.8" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ── The replay ── */

export function ReportReplay() {
  const reduced = useReducedMotion();
  const { t, playing, play, pause, seek } = usePlayhead(T.end);
  const rootRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const autoPaused = useRef(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const [source, setSource] = useState<string | null>(null);
  const [keepUpToDate, setKeepUpToDate] = useState(true);
  const [autopilot, setAutopilot] = useState(false);
  const [reviewClosed, setReviewClosed] = useState(false);
  const [handled, setHandled] = useState<Record<string, 'added' | 'dismissed'>>({});
  const [modelId, setModelId] = useState('local');
  const [modelOpen, setModelOpen] = useState(false);
  const [quoteRange, setQuoteRange] = useState<'1M' | '6M' | '1Y'>('1Y');
  const [paired, setPaired] = useState(true);

  // Reduced motion: show the finished report; the step buttons still move through it.
  useEffect(() => {
    if (reduced) seek(T.done + 1);
  }, [reduced, seek]);

  // Play once the replay is mostly in view; pause while it is off screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!started.current) {
            started.current = true;
            play();
          } else if (autoPaused.current) {
            autoPaused.current = false;
            play();
          }
        } else if (playingRef.current) {
          autoPaused.current = true;
          pause();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, play, pause]);

  // Half-width modules share a row when the page column is wide enough, as WorkspaceGrid does.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPaired(e.contentRect.width >= 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, [t >= T.risk]); // eslint-disable-line react-hooks/exhaustive-deps

  // A picked source stays outlined for a few seconds.
  useEffect(() => {
    if (!source) return;
    const id = window.setTimeout(() => setSource(null), 4500);
    return () => window.clearTimeout(id);
  }, [source]);

  // The model menu closes on any click outside it.
  useEffect(() => {
    if (!modelOpen) return;
    const close = () => setModelOpen(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [modelOpen]);

  const at = (ms: number) => t >= ms;
  const prog = (a: number, b: number) => clamp((t - a) / (b - a));
  const refreshed = at(T.since);
  const checking = at(T.later) && !at(T.sinceDone);
  const building = at(T.send) && !at(T.done);
  const busy = building || checking;

  // Numbers, before and after the refresh.
  const base = useMemo(() => ({ NVDA: riskStats('NVDA', false), AMD: riskStats('AMD', false) }), []);
  const now = useMemo(() => ({ NVDA: riskStats('NVDA', refreshed), AMD: riskStats('AMD', refreshed) }), [refreshed]);
  const threeMonths = useMemo(() => returnSeries('3M', false).at(-1)!, []);
  const sinceMove = useMemo(
    () =>
      Object.fromEntries(
        TICKERS.map((k) => {
          const c = closes(k, true);
          return [k, (c[c.length - 1] / c[c.length - 4] - 1) * 100];
        }),
      ) as Record<'NVDA' | 'AMD', number>,
    [],
  );

  // The short answer, written from the numbers; it streams in.
  const answerRuns = useMemo(() => {
    const r = (v: number) => Math.round(Math.abs(v));
    return [
      { b: true, s: `NVIDIA returned ${r(base.NVDA.ret)}% over the year, against ${r(base.AMD.ret)}% for AMD,` },
      {
        b: false,
        s:
          ` but it took more risk to get there. Its swings were wider (${r(base.NVDA.vol)}% annualised volatility against ${r(base.AMD.vol)}%) and its deepest fall from a high was larger (${r(base.NVDA.maxDrawdown)}% against ${r(base.AMD.maxDrawdown)}%). ` +
          `Per unit of risk the two are close, ${base.NVDA.perRisk.toFixed(1)} against ${base.AMD.perRisk.toFixed(1)}, and over the last three months the order flipped: AMD is ${threeMonths.AMD >= 0 ? 'up' : 'down'} ${r(threeMonths.AMD)}% while NVDA is ${threeMonths.NVDA >= 0 ? 'up' : 'down'} ${r(threeMonths.NVDA)}%.`,
      },
    ];
  }, [base, threeMonths]);
  const answerLen = answerRuns.reduce((n, x) => n + x.s.length, 0);
  let budget = Math.round(answerLen * prog(T.answer, T.answerEnd));
  const answer = answerRuns.map((run, i) => {
    const s = run.s.slice(0, Math.max(0, budget));
    budget -= run.s.length;
    return run.b ? (
      <strong key={i} className="chat-md-strong">
        {s}
      </strong>
    ) : (
      <span key={i}>{s}</span>
    );
  });
  const streaming = at(T.answer) && !at(T.answerEnd);

  // Plan, as the rail shows it: the build plan, then the refresh plan.
  const plan = at(T.later) ? REFRESH_PLAN : PLAN;
  const planEnd = at(T.later) ? T.sinceDone : T.done;
  const planState = (i: number): 'done' | 'running' | 'pending' => {
    const end = i < plan.length - 1 ? plan[i + 1].start : planEnd;
    return t >= end ? 'done' : t >= plan[i].start ? 'running' : 'pending';
  };
  const planDone = plan.filter((_, i) => planState(i) === 'done').length;
  const runningStep = plan.find((_, i) => planState(i) === 'running');

  // Modules: when each arrives, and which ones a picked source fed.
  const arrivedAt: Record<string, number> = {
    since: T.since,
    ...Object.fromEntries(SECTIONS.map((s) => [s.id, s.at])),
  };
  const arriving = (id: string) => playing && t >= arrivedAt[id] && t < arrivedAt[id] + ARRIVING_MS;
  const marked = (id: string) => !!source && !!SOURCES[source]?.modules.includes(id);
  const frame = (id: string) => ({ id, arriving: arriving(id), marked: marked(id) });
  const pickSource = (n: string) => {
    pause();
    setSource((s) => (s === n ? null : n));
  };

  // Follow the agent as it builds: bring each new module into view.
  const latest = at(T.done) ? 'top' : ([...SECTIONS].reverse().find((s) => at(s.at))?.id ?? 'top');
  useEffect(() => {
    const doc = docRef.current;
    if (!doc || !playing) return;
    if (latest === 'top' || !at(T.answer)) {
      doc.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = doc.querySelector<HTMLElement>(`[data-replay-id="${latest}"]`);
    if (el) doc.scrollTo({ top: Math.max(0, el.offsetTop - 24), behavior: 'smooth' });
  }, [latest, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const jumpTo = (id: string) => {
    pause();
    const doc = docRef.current;
    const el = doc?.querySelector<HTMLElement>(`[data-replay-id="${id}"]`);
    if (doc && el) doc.scrollTo({ top: Math.max(0, el.offsetTop - 16), behavior: reduced ? 'auto' : 'smooth' });
  };

  const typed = GOAL.slice(0, Math.round(GOAL.length * prog(T.typeStart, T.typeEnd)));
  const model = WELCOME_MODELS.find((m) => m.id === modelId) ?? WELCOME_MODELS[0];
  const byline = busy
    ? checking
      ? 'The research agent is checking what changed'
      : 'The research agent is writing this report'
    : `Written by the research agent, updated ${refreshed ? 'just now' : at(T.done) ? 'just now' : ''}`.trim();
  const activity = ACTIVITY.filter((a) => at(a.at)).reverse();
  const sections = [...(refreshed ? [{ id: 'since', label: 'Since you last looked', at: T.since }] : []), ...SECTIONS.filter((s) => at(s.at))];
  const phaseIndex = PHASES.reduce((k, p, i) => (t >= p.at ? i : k), 0);
  const quoteCloses = closes('NVDA', refreshed).slice(-{ '1M': 22, '6M': 126, '1Y': 252 }[quoteRange] - 1);
  const quoteChange = (quoteCloses[quoteCloses.length - 1] / quoteCloses[0] - 1) * 100;
  const showReview = at(T.done) && !at(T.later) && !reviewClosed;
  const tile = 'text-xl font-semibold tabular-nums';
  // The risk measures, for the phone layout of the risk tiles
  const riskRows: [string, (k: (typeof TICKERS)[number]) => { text: string; tone: string }][] = [
    ['Return', (k) => ({ text: chg(now[k].ret), tone: now[k].ret >= 0 ? 'text-positive' : 'text-negative' })],
    ['Volatility', (k) => ({ text: `${now[k].vol.toFixed(1)}%`, tone: TEXT })],
    ['Deepest fall', (k) => ({ text: `${now[k].maxDrawdown.toFixed(1)}%`, tone: 'text-negative' })],
    ['Return per risk', (k) => ({ text: now[k].perRisk.toFixed(1), tone: TEXT })],
  ];

  return (
    <div ref={rootRef}>
      <p className="sr-only">
        A replay of the Workspace. A question is typed: compare NVDA and AMD over the last year and show the risk. The research
        agent writes a plan, then builds the report: a short answer, a return chart with both stocks rebased to zero, risk numbers
        with drawdown and volatility charts, a valuation table, revenue and gross margin by quarter, and what to watch, each with
        its sources. Three days later it adds what changed. Sample data.
      </p>
      <div className="graphite-card p-2">
        <div className="overflow-hidden rounded-[10px] border border-foreground/[0.07] bg-background text-left">
          {/* The app bar */}
          <div className="flex h-11 items-center gap-4 border-b border-foreground/[0.07] px-4" aria-hidden="true">
            <span className="flex items-center gap-2 text-[13px] font-semibold tracking-[-0.02em] text-foreground">
              <AlphaStreamMark className="h-4 w-4 text-brand" />
              AlphaStream
            </span>
            <span className="orbit-dock orbit-dock--app pointer-events-none hidden h-8 items-center sm:flex">
              {['Overview', 'Workspace', 'News', 'Intelligence', 'Screener', 'Earnings', 'Watchlist'].map((l) => (
                <span key={l} aria-current={l === 'Workspace' ? 'page' : undefined} className="orbit-dock__item orbit-dock__link !h-6 !text-[11.5px]">
                  {l}
                </span>
              ))}
            </span>
          </div>
          {/* Breadcrumb and page tools (WorkspaceTabs) */}
          <div className="flex h-10 items-center justify-between border-b border-foreground/[0.07] px-5 text-[0.8125rem]" aria-hidden="true">
            <span className="text-muted-foreground">
              Reports / <span className="text-foreground">{at(T.send) ? REPORT_NAME : 'New page'}</span>
            </span>
            <span className="hidden items-center gap-1 text-muted-foreground sm:flex">
              <Plus className="mx-1 h-4 w-4" />
              <span className="mx-1 h-4 w-px bg-border" />
              <Undo2 className={cn('mx-1 h-4 w-4', !at(T.answer) && 'opacity-40')} />
              <Redo2 className="mx-1 h-4 w-4 opacity-40" />
              <span className="mx-1 h-4 w-px bg-border" />
              <span className="px-2">Export PDF</span>
            </span>
          </div>

          <div className="flex h-[640px] min-[1760px]:h-[720px]">
            {/* Left: reports, agents, data (WorkspaceHistory) */}
            <aside className="hidden w-[13rem] flex-none flex-col border-r border-foreground/[0.07] min-[1600px]:flex" aria-hidden="true">
              <div className="px-2 pb-1 pt-3">
                <span className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium', MUTED)}>
                  <Plus className="h-4 w-4" /> New research
                </span>
              </div>
              <p className={cn('px-5 pb-1.5 pt-3 text-[0.75rem]', FAINT)}>Reports</p>
              <div className="space-y-0.5 px-2">
                {at(T.send) && (
                  <div className="rounded-lg bg-[var(--chat-surface-up)] px-3 py-2">
                    <p className={cn('truncate text-[0.8125rem]', TEXT)}>{GOAL}</p>
                    <p className={cn('text-[0.7rem]', FAINT)}>{busy ? 'Agent working' : 'Agent report, just now'}</p>
                  </div>
                )}
                {['Semiconductor watch', 'Rates and banks'].map((r) => (
                  <div key={r} className="rounded-lg px-3 py-2">
                    <p className={cn('truncate text-[0.8125rem]', MUTED)}>{r}</p>
                    <p className={cn('text-[0.7rem]', FAINT)}>Agent report, 2 days ago</p>
                  </div>
                ))}
              </div>
              <div className="mt-auto px-2 pb-4">
                <p className={cn('px-3 pb-1.5 pt-3 text-[0.75rem]', FAINT)}>Agents</p>
                <div className={cn('flex items-center justify-between rounded-lg px-3 py-1.5 text-[0.8125rem]', MUTED)}>
                  Research agent
                  <span className="text-[0.75rem]" style={{ color: busy ? 'var(--chat-accent)' : 'var(--chat-faint)' }}>
                    {busy ? 'Working' : 'Ready'}
                  </span>
                </div>
                <p className={cn('px-3 pb-1.5 pt-3 text-[0.75rem]', FAINT)}>Data</p>
                {['Portfolio', 'Watchlist', 'Screener', 'Markets'].map((d) => (
                  <span key={d} className={cn('block rounded-lg px-3 py-1.5 text-[0.8125rem]', MUTED)}>
                    {d}
                  </span>
                ))}
              </div>
            </aside>

            {/* The report */}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="relative min-h-0 flex-1">
                <div ref={docRef} className="scrollbar-slim relative h-full overflow-y-auto">
                  <div className="mx-auto w-full max-w-[52rem] px-6 pb-14 pt-8 sm:px-8">
                    {!at(T.send) ? (
                      <div className="flex flex-col items-center pt-[72px] text-center">
                        <h3 className="font-serif text-[1.7rem] leading-tight text-foreground">What do you want to understand?</h3>
                        <p className={cn('mt-2 max-w-[34rem] text-[0.875rem]', MUTED)}>
                          Ask a question below. The AI plans the page, pulls the data and builds the charts, tables and write-up here while you
                          watch. You can change or undo anything it does.
                        </p>
                        <div className="mt-6 flex max-w-[40rem] flex-wrap justify-center gap-2" aria-hidden="true">
                          {['Is NVDA still worth owning at this price?', 'Compare the big cloud companies on growth and margins', 'What moved the market this week, and why?'].map((g) => (
                            <span key={g} className="chat-suggest-row rounded-full px-3 py-1.5 text-[0.8125rem]">
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* PageHeading */}
                        <p className="text-[0.8125rem]" style={{ color: busy ? 'var(--chat-accent)' : 'var(--chat-faint)' }}>
                          {byline}
                        </p>
                        {at(T.title) && <h2 className={cn(ENTER, 'mt-2 font-serif text-[1.9rem] leading-[1.15] tracking-[-0.015em] text-foreground')}>{GOAL}</h2>}
                        {at(T.props) && (
                          <dl className={cn(ENTER, 'mt-5 grid grid-cols-[8.5rem_1fr] border-y border-[var(--chat-border)] py-2 text-[0.875rem] sm:grid-cols-[9.5rem_1fr]')}>
                            <dt className={cn('py-1', FAINT)}>Tickers</dt>
                            <dd className={cn('py-1', TEXT)}>NVDA, AMD</dd>
                            <dt className={cn('py-1', FAINT)}>Last checked</dt>
                            <dd className={cn('flex flex-wrap items-center gap-x-4 py-1', TEXT)}>
                              <span>{refreshed ? 'just now' : at(T.later) ? 'Friday, 09:43' : at(T.done) ? 'just now' : 'Not yet'}</span>
                              <span className={MUTED}>Check now</span>
                            </dd>
                            <dt className={cn('py-1', FAINT)}>Keep up to date</dt>
                            <dd>
                              <Toggle label={keepUpToDate ? 'On, checks when you open the report' : 'Off'} on={keepUpToDate} onChange={setKeepUpToDate} />
                            </dd>
                            <dt className={cn('py-1', FAINT)}>Act without asking</dt>
                            <dd>
                              <Toggle label={autopilot ? 'On, takes up to 3 suggested steps' : 'Off, waits for you'} on={autopilot} onChange={setAutopilot} />
                            </dd>
                          </dl>
                        )}

                        {/* AiReviewBar */}
                        {showReview && (
                          <div className={cn(ENTER, 'mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--chat-border)] bg-[var(--chat-surface-up)] px-4 py-2.5 text-[0.8125rem]', TEXT)} role="status">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--chat-accent)' }} />
                            <span>The AI made 9 changes to this page.</span>
                            <div className="ml-auto flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  pause();
                                  seek(T.send);
                                }}
                                className="chat-suggest-row rounded-lg px-3 py-1 text-xs"
                              >
                                Undo all
                              </button>
                              <button
                                type="button"
                                onClick={() => setReviewClosed(true)}
                                className="rounded-lg px-3 py-1 text-xs font-medium"
                                style={{ background: 'var(--chat-text)', color: 'var(--chat-bg)' }}
                              >
                                Keep
                              </button>
                            </div>
                          </div>
                        )}

                        {/* The modules (WorkspaceGrid) */}
                        <div ref={gridRef} className={cn('mt-8 grid gap-x-5 gap-y-8', paired ? 'grid-cols-2' : 'grid-cols-1')}>
                          {refreshed && (
                            <Module {...frame('since')} title="Since you last looked" bare className="col-span-full">
                              <div className={cn('rounded-xl border border-[var(--chat-border)] bg-[var(--chat-surface)] px-4 py-3 text-[0.9rem]', TEXT)}>
                                <ul className="chat-md-ul">
                                  <li className="chat-md-li">
                                    <span className={sinceMove.NVDA >= 0 ? 'text-positive' : 'text-negative'}>NVDA {chg(sinceMove.NVDA)}</span> and{' '}
                                    <span className={sinceMove.AMD >= 0 ? 'text-positive' : 'text-negative'}>AMD {chg(sinceMove.AMD)}</span> since Friday, in a
                                    sector-wide sell-off.
                                  </li>
                                  <li className="chat-md-li">
                                    NVDA is now {Math.abs(now.NVDA.maxDrawdown).toFixed(1)}% below its high, its deepest fall of the year. The risk numbers and the
                                    drawdown chart are updated.
                                  </li>
                                  <li className="chat-md-li">The answer still holds. No new filings or estimate changes.</li>
                                </ul>
                                <SourceChips names={['Daily prices']} picked={source} onPick={pickSource} />
                              </div>
                            </Module>
                          )}

                          {at(T.answer) && (
                            <Module {...frame('answer')} title="The short answer" bare className="col-span-full">
                              <div className={cn('px-1 py-1 text-[0.9rem]', TEXT)}>
                                <p className="chat-md-p">
                                  {answer}
                                  {streaming && <span className="replay-caret ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-foreground" />}
                                </p>
                                {at(T.answerEnd) && <SourceChips names={['Daily prices', 'FMP ratios']} picked={source} onPick={pickSource} />}
                              </div>
                            </Module>
                          )}

                          {at(T.ret) && (
                            <Module {...frame('ret')} title="Return over the last year" symbol="NVDA, AMD" bare className="col-span-full">
                              {at(T.ret + 600) ? (
                                <ReturnChart refreshed={refreshed} />
                              ) : (
                                // The module loads its data first, as in the app
                                <div className={cn('flex h-[200px] items-center justify-center rounded-xl border border-border bg-card text-sm', FAINT)}>Loading data...</div>
                              )}
                              <p className={cn('mt-2 px-1 text-[0.75rem]', MUTED)}>Switch the range, hover a day, zoom in, or draw on it.</p>
                            </Module>
                          )}

                          {at(T.risk) && (
                            <Module {...frame('risk')} title="Risk over the year" bare className="col-span-full">
                              {/* MetricTiles, one row per ticker; on a phone, one row per measure */}
                              <div className="px-1 pb-2 pt-1">
                                <div className={cn(ENTER, 'grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-4 gap-y-2.5 sm:hidden')}>
                                  <span />
                                  {TICKERS.map((k) => (
                                    <p key={k} className={cn('flex items-center justify-end gap-1.5 text-[0.8125rem] font-medium', TEXT)}>
                                      <i className="h-1.5 w-1.5 rounded-full" style={{ background: SERIES[k] }} />
                                      {k}
                                    </p>
                                  ))}
                                  {riskRows.map(([label, cell]) => (
                                    <div key={label} className="contents">
                                      <p className={cn('whitespace-nowrap text-[0.8125rem]', MUTED)}>{label}</p>
                                      {TICKERS.map((k) => (
                                        <p key={k} className={cn('text-right text-base font-semibold tabular-nums', cell(k).tone)}>
                                          {cell(k).text}
                                        </p>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                                <div className="hidden grid-cols-[4rem_repeat(4,minmax(0,1fr))] gap-x-6 gap-y-3 sm:grid">
                                  <span />
                                  {['Return', 'Volatility', 'Deepest fall', 'Return per risk'].map((h) => (
                                    <p key={h} className={cn('text-[0.75rem]', FAINT)}>
                                      {h}
                                    </p>
                                  ))}
                                  {TICKERS.map((k, i) => (
                                    <div key={k} className={cn(ENTER, 'contents')} style={delay(i * 120)}>
                                      <p className={cn('flex items-center gap-1.5 self-center text-[0.8125rem] font-medium', TEXT)}>
                                        <i className="h-1.5 w-1.5 rounded-full" style={{ background: SERIES[k] }} />
                                        {k}
                                      </p>
                                      <p key={`r${refreshed}`} className={cn(tile, now[k].ret >= 0 ? 'text-positive' : 'text-negative')}>
                                        {chg(now[k].ret)}
                                      </p>
                                      <p className={cn(tile, TEXT)}>{now[k].vol.toFixed(1)}%</p>
                                      <p key={`d${refreshed}`} className={cn(tile, 'text-negative', refreshed && ENTER)}>
                                        {now[k].maxDrawdown.toFixed(1)}%
                                      </p>
                                      <p className={cn(tile, TEXT)}>{now[k].perRisk.toFixed(1)}</p>
                                    </div>
                                  ))}
                                </div>
                                <p className={cn('mt-3 text-[0.75rem]', MUTED)}>
                                  Daily returns over 252 trading days. Volatility is annualised; return per risk is return divided by volatility.
                                </p>
                              </div>
                            </Module>
                          )}

                          {at(T.riskCharts) && (
                            <Module {...frame('drawdown')} title="Drawdown from peak" bare className={paired ? '' : 'col-span-full'}>
                              <DrawdownChart progress={step(prog(T.riskCharts, T.riskEnd))} refreshed={refreshed} />
                            </Module>
                          )}
                          {at(T.riskCharts + 250) && (
                            <Module {...frame('volatility')} title="Volatility, 21-day" bare className={paired ? '' : 'col-span-full'}>
                              <VolatilityChart progress={step(prog(T.riskCharts + 250, T.riskEnd + 250))} refreshed={refreshed} />
                            </Module>
                          )}

                          {at(T.table) && (
                            <Module {...frame('table')} title="Valuation, growth and margins" className="col-span-full">
                              {/* GeneratedTable */}
                              <div className="overflow-x-auto px-4 pb-3 pt-2">
                                <table className="w-full min-w-[34rem] text-[0.8125rem]">
                                  <thead>
                                    <tr className={cn('text-[0.7rem]', FAINT)}>
                                      {['Ticker', 'Price', '1Y', 'Market cap', 'P/E', 'Gross margin', 'Net margin', 'ROE'].map((h, i) => (
                                        <th key={h} className={cn('whitespace-nowrap py-2 font-medium', i === 0 ? 'pr-3 text-left' : 'pl-3 text-right')}>
                                          {h}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {TICKERS.map((k, i) =>
                                      at(T.table + 250 + i * 250) ? (
                                        <tr key={k} className={cn(ENTER, 'border-t border-[var(--chat-border)]')}>
                                          <td className={cn('py-2 pr-3 text-left font-medium', TEXT)}>{k}</td>
                                          {[
                                            now[k].last.toFixed(2),
                                            chg(now[k].ret),
                                            money(FUNDAMENTALS[k].marketCap * (now[k].last / base[k].last)),
                                            FUNDAMENTALS[k].pe.toFixed(1),
                                            `${FUNDAMENTALS[k].grossMargin.toFixed(1)}%`,
                                            `${FUNDAMENTALS[k].netMargin.toFixed(1)}%`,
                                            `${FUNDAMENTALS[k].roe.toFixed(1)}%`,
                                          ].map((v, c) => (
                                            <td
                                              key={c}
                                              className={cn(
                                                'whitespace-nowrap py-2 pl-3 text-right tabular-nums',
                                                c === 1 ? (now[k].ret >= 0 ? 'text-positive' : 'text-negative') : MUTED,
                                              )}
                                            >
                                              {v}
                                            </td>
                                          ))}
                                        </tr>
                                      ) : null,
                                    )}
                                  </tbody>
                                </table>
                                <p className={cn('mt-2 text-[0.75rem] leading-relaxed', MUTED)}>
                                  NVDA earns far more of each sales dollar; AMD trades at a slightly lower multiple.
                                </p>
                              </div>
                            </Module>
                          )}

                          {at(T.quarters) && (
                            <Module {...frame('revenue')} title="Revenue by quarter" bare className={paired ? '' : 'col-span-full'}>
                              <RevenueChart progress={step(prog(T.quarters, T.quartersEnd), 30)} />
                            </Module>
                          )}
                          {at(T.quarters + 250) && (
                            <Module {...frame('margin')} title="Gross margin by quarter" bare className={paired ? '' : 'col-span-full'}>
                              <MarginChart progress={step(prog(T.quarters + 250, T.quartersEnd + 250), 30)} />
                            </Module>
                          )}

                          {at(T.watch) && (
                            <Module {...frame('watch')} title="What to watch" bare className="col-span-full">
                              <div className={cn('px-1 py-1 text-[0.9rem]', TEXT)}>
                                <ul className="chat-md-ul">
                                  {[
                                    `NVDA's lead rests on data-centre demand: revenue grew from $${QUARTERS[0].NVDA.rev.toFixed(1)}B to $${QUARTERS[3].NVDA.rev.toFixed(1)}B in four quarters, and next quarter's estimate is $${QUARTERS[4].NVDA.rev.toFixed(1)}B.`,
                                    `Gross margin is easing at NVDA (${QUARTERS[0].NVDA.gm}% to ${QUARTERS[3].NVDA.gm}%) while AMD's edges up (${QUARTERS[0].AMD.gm}% to ${QUARTERS[3].AMD.gm}%).`,
                                    `At ${FUNDAMENTALS.NVDA.pe} times earnings against ${FUNDAMENTALS.AMD.pe}, NVDA leaves less room for a miss, and its deeper drawdowns say the same.`,
                                  ].map((s, i) =>
                                    at(T.watch + i * 300) ? (
                                      <li key={i} className={cn(ENTER, 'chat-md-li')}>
                                        {s}
                                      </li>
                                    ) : null,
                                  )}
                                </ul>
                                {at(T.watchEnd) && <SourceChips names={['SEC 10-Q', 'Analyst estimates', 'FMP ratios']} picked={source} onPick={pickSource} />}
                              </div>
                            </Module>
                          )}
                        </div>

                        {/* BuildingCard */}
                        {busy && (
                          <div className="mt-8 rounded-xl border border-[var(--chat-border)] px-4 py-4" role="presentation">
                            <p className={cn('text-[0.75rem]', FAINT)}>Working</p>
                            <p className={cn('mt-1 text-[0.8125rem]', MUTED)}>{runningStep?.text ?? 'Thinking'}...</p>
                            <div className="replay-pulse mt-3 h-2 w-2/3 rounded bg-[var(--chat-surface-up)]" />
                            <div className="replay-pulse mt-2 h-2 w-2/5 rounded bg-[var(--chat-surface-up)]" />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* The cut to three days later */}
                {at(T.later) && !at(T.laterEnd) && (
                  <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background/75 backdrop-blur-[2px]">
                    <div className="replay-in text-center">
                      <p className="font-serif text-[1.7rem] leading-tight text-foreground">Wednesday, three days later</p>
                      <p className={cn('mt-1 text-[0.875rem]', MUTED)}>You open the report again. The agent checks what changed first.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* WorkspaceComposer */}
              <div className="flex-none px-4 pb-4 pt-2 sm:px-6">
                <div className="chat-composer relative mx-auto flex max-w-[52rem] flex-col gap-2.5 px-4 pb-2.5 pt-3.5">
                  <p className="min-h-[1.5rem] text-[0.9375rem] leading-relaxed" aria-hidden="true">
                    {at(T.typeStart) && !at(T.send) ? (
                      <>
                        <span className={TEXT}>{typed}</span>
                        <span className="replay-caret ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground" />
                      </>
                    ) : (
                      <span className={FAINT}>Type a ticker or a module, or ask the AI to build or explain something</span>
                    )}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <div className="chat-model-trigger flex items-center rounded-full p-0.5" aria-hidden="true">
                        {['Ask', 'Guide', 'Build'].map((m) => (
                          <span
                            key={m}
                            className={cn('rounded-full px-2.5 py-0.5 text-[0.7rem]', m === 'Build' ? 'bg-[var(--chat-surface-up)] text-[var(--chat-text)]' : FAINT)}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                      {/* ModelSelector: the same provider logos as the app */}
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={cn('chat-model-label shrink-0 text-[0.7rem] uppercase tracking-wider', FAINT)}>Model</span>
                        <div className="relative" onPointerDown={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setModelOpen((o) => !o)}
                            aria-haspopup="menu"
                            aria-expanded={modelOpen}
                            aria-label={`Model: ${model.chip}. Choose another`}
                            className="chat-model-trigger flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.7rem]"
                          >
                            <model.Icon className={cn('h-3.5 w-3.5', MUTED)} />
                            <span className={cn('truncate', TEXT)}>{model.chip}</span>
                            <ChevronDown className={cn('h-3 w-3 shrink-0', FAINT)} />
                          </button>
                          {modelOpen && (
                            <div role="menu" className="chat-model-menu absolute bottom-full left-0 z-20 mb-2 w-[14rem] rounded-xl p-1">
                              {WELCOME_MODELS.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={m.id === modelId}
                                  onClick={() => {
                                    setModelId(m.id);
                                    setModelOpen(false);
                                  }}
                                  className={cn(
                                    'chat-model-menu-item flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem]',
                                    m.id === modelId && 'chat-model-menu-item-active',
                                  )}
                                >
                                  <m.Icon className={cn('h-4 w-4 shrink-0', MUTED)} />
                                  <span className="flex-1 truncate">{m.name}</span>
                                  <span className={cn('text-[0.7rem]', FAINT)}>{m.id === 'local' ? 'Local' : 'Cloud'}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform', at(T.typeEnd) && !at(T.send + 250) && 'scale-110')}
                      style={{ background: 'var(--chat-send)', color: 'var(--chat-send-fg)' }}
                      aria-hidden="true"
                    >
                      <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: quote, research agent, sections (WorkspaceRail) */}
            <aside className="scrollbar-slim hidden w-[17.5rem] flex-none flex-col overflow-y-auto border-l border-foreground/[0.07] px-3 pb-6 pt-4 lg:flex">
              {/* StockBox */}
              <section aria-label="NVDA quote" className="rounded-xl border border-[var(--chat-border)] px-4 pb-3 pt-4">
                {at(T.quote) ? (
                  <div className={ENTER}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className={cn('text-[0.9rem] font-medium', TEXT)}>NVDA</span>
                      <span className={cn('truncate text-[0.8125rem]', FAINT)}>NVIDIA Corporation</span>
                    </div>
                    <p key={String(refreshed)} className={cn('mt-1 text-[1.75rem] leading-tight tabular-nums', TEXT, refreshed && ENTER)}>
                      {quoteCloses[quoteCloses.length - 1].toFixed(2)}
                    </p>
                    <p className={cn('text-[0.8125rem] tabular-nums', quoteChange >= 0 ? 'text-positive' : 'text-negative')}>
                      {chg(quoteChange)} over {quoteRange}
                    </p>
                    <div className="mt-3 flex gap-1" role="group" aria-label="Range">
                      {(['1M', '6M', '1Y'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          aria-pressed={quoteRange === r}
                          onClick={() => setQuoteRange(r)}
                          className={cn('rounded-md px-2 py-0.5 text-[0.72rem]', quoteRange === r ? 'bg-[var(--chat-surface-up)] text-[var(--chat-text)]' : FAINT)}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2">
                      <Sparkline data={quoteCloses} />
                    </div>
                    <dl className="mt-2 text-[0.8125rem]">
                      {[
                        ['P/E', FUNDAMENTALS.NVDA.pe.toFixed(1)],
                        ['Gross margin', `${FUNDAMENTALS.NVDA.grossMargin}%`],
                        ['Market cap', money(FUNDAMENTALS.NVDA.marketCap * (now.NVDA.last / base.NVDA.last))],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 border-t border-[var(--chat-border)] py-1.5">
                          <dt className={FAINT}>{k}</dt>
                          <dd className={cn('tabular-nums', TEXT)}>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : (
                  <div aria-hidden="true">
                    <div className="h-3 w-16 rounded bg-[var(--chat-surface-up)]" />
                    <div className="mt-3 h-6 w-24 rounded bg-[var(--chat-surface-up)]" />
                    <div className="mt-4 h-14 w-full rounded bg-[var(--chat-surface-up)]/60" />
                  </div>
                )}
              </section>

              {/* Research agent: status, plan, suggestions, activity */}
              <section aria-label="Research agent">
                <p className={cn('px-3 pt-5 text-[0.8125rem] font-medium', TEXT)}>Research agent</p>
                <p className="px-3 pt-1 text-[0.8125rem] leading-snug" style={{ color: busy ? 'var(--chat-accent)' : 'var(--chat-muted)' }}>
                  {!at(T.send)
                    ? 'Ready. Ask a question to start a report.'
                    : busy
                      ? `${runningStep?.text ?? 'Planning'}...`
                      : 'Keeping this report up to date. It checks the data when you open the page.'}
                </p>
                {at(T.send + 200) && (
                  <div className={cn(ENTER, 'pt-4')}>
                    <p className={cn('px-3 pb-1.5 text-[0.75rem]', FAINT)}>
                      Plan, {planDone} of {plan.length} done
                    </p>
                    <ol className="space-y-1.5 px-3">
                      {plan.map((s, i) => {
                        const st = planState(i);
                        return (
                          <li key={s.text} className="flex items-start gap-2 text-[0.78rem] leading-snug">
                            <PlanIcon state={st} n={i + 1} />
                            <span className={st === 'running' ? TEXT : MUTED}>{s.text}</span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
                {at(T.done) &&
                  !at(T.later) &&
                  NEXT_STEPS.filter((s) => handled[s.label] !== 'dismissed').map((s, i) => (
                    <div key={s.label} className={cn(ENTER, 'px-3 pt-4')} style={delay(i * 120)}>
                      {i === 0 && <p className={cn('text-[0.75rem]', FAINT)}>Suggested</p>}
                      <p className={cn('mt-1.5 text-[0.8125rem] leading-snug', TEXT)}>{s.label}</p>
                      {handled[s.label] === 'added' ? (
                        <p className={cn('mt-1.5 text-[0.75rem]', FAINT)}>Added. In the app the agent starts on it now.</p>
                      ) : (
                        <div className="mt-1.5 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHandled((h) => ({ ...h, [s.label]: 'added' }))}
                            className={cn('rounded-md border border-[var(--chat-border-h)] px-2.5 py-1 text-[0.75rem] transition-colors hover:bg-[var(--chat-surface-up)]', TEXT)}
                          >
                            Add it
                          </button>
                          <button
                            type="button"
                            onClick={() => setHandled((h) => ({ ...h, [s.label]: 'dismissed' }))}
                            className={cn('rounded-md px-2.5 py-1 text-[0.75rem] transition-colors hover:text-[var(--chat-text)]', MUTED)}
                          >
                            Not now
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                {activity.length > 0 && (
                  <ol className="ml-4 mt-5 border-l border-[var(--chat-border-h)] pl-4" aria-label="What the agent did">
                    {activity.slice(0, 5).map((e) => (
                      <li key={e.text + e.at} className={cn(ENTER, 'relative pb-3')}>
                        <span
                          className="absolute -left-[20.5px] top-[5px] h-[7px] w-[7px] rounded-full border"
                          style={{ borderColor: 'var(--chat-border-h)', background: e.request ? 'var(--chat-text)' : 'var(--chat-bg)' }}
                        />
                        <time className={cn('block text-[0.72rem] tabular-nums', FAINT)}>{e.time}</time>
                        <p className={cn('text-[0.8125rem] leading-snug', TEXT)}>{e.text}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              {/* Sections */}
              {sections.length > 0 && (
                <section aria-label="Sections" className="pt-3">
                  <p className={cn('px-3 pb-1.5 text-[0.75rem]', FAINT)}>Sections</p>
                  <ol className="space-y-0.5">
                    {sections.map((s, i) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => jumpTo(s.id)}
                          className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[0.8125rem] transition-colors hover:bg-[var(--chat-surface-up)] hover:text-[var(--chat-text)]', MUTED)}
                        >
                          <span className={cn('w-4 shrink-0 text-[0.7rem] tabular-nums', FAINT)}>{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate">{s.label}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </aside>
          </div>
        </div>
      </div>

      {/* Controls: play or pause, jump to a step, progress */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={playing ? pause : play}
          aria-label={playing ? 'Pause the replay' : t >= T.end ? 'Replay' : 'Play the replay'}
          className="metal-button metal-button--ghost metal-button--md metal-shine !h-9 !w-9 !px-0"
        >
          {playing ? <Pause aria-hidden="true" /> : t >= T.end ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        {PHASES.map((p, i) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setReviewClosed(false);
              seek(p.at);
              if (!reduced) play();
            }}
            aria-current={i === phaseIndex ? 'step' : undefined}
            className={cn(
              'h-9 rounded-md border px-3.5 text-[13px] transition-colors',
              i === phaseIndex
                ? 'border-foreground/30 bg-foreground/[0.08] text-foreground'
                : 'border-foreground/[0.08] text-muted-foreground hover:border-foreground/20 hover:text-foreground',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="mx-auto mt-4 h-px max-w-[440px] bg-foreground/10" aria-hidden="true">
        <div className="h-px bg-foreground/70" style={{ width: `${(t / T.end) * 100}%` }} />
      </div>
      <p className="mt-4 text-center text-[12.5px] text-muted-foreground">Sample report. The figures are illustrative, not live market data.</p>
    </div>
  );
}

export default ReportReplay;
