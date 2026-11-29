import { useEffect, useState } from 'react';

const PROMPT = 'Compare NVDA and AMD and show me the risk';
const ROWS = [
  ['Return, 1y', '+112%', '+38%'],
  ['Volatility', '46%', '41%'],
  ['Max drawdown', '-27%', '-31%'],
];

/** Looping mock of the Workspace co-pilot building panels from one sentence. Illustrative numbers only. */
export function CopilotDemo({ active }: { active: boolean }) {
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState(0); // 0 typing, 1 thinking, 2 chart, 3 table, 4 note, 5 hold
  const [loop, setLoop] = useState(0);

  useEffect(() => {
    if (!active) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === 0) {
      if (chars < PROMPT.length) t = setTimeout(() => setChars((c) => c + 1), 38);
      else t = setTimeout(() => setPhase(1), 500);
    } else if (phase < 5) {
      t = setTimeout(() => setPhase((p) => p + 1), phase === 1 ? 1100 : 1300);
    } else {
      t = setTimeout(() => {
        setChars(0);
        setPhase(0);
        setLoop((l) => l + 1);
      }, 4200);
    }
    return () => clearTimeout(t);
  }, [active, chars, phase]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/60">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-primary" />
        Workspace
        <span className="ml-auto font-mono">co-pilot</span>
      </div>

      <div className="border-b border-border bg-background/60 px-4 py-3 font-mono text-sm">
        <span className="text-primary">&gt; </span>
        {PROMPT.slice(0, chars)}
        {phase === 0 && <span className="as-caret text-primary">|</span>}
        {phase === 1 && <span className="ml-3 text-xs text-muted-foreground">reading prices, computing risk...</span>}
      </div>

      <div key={loop} className="grid min-h-[260px] gap-3 p-4 md:grid-cols-[1.4fr_1fr]">
        {phase >= 2 && (
          <div className="as-pop rounded-xl border border-border bg-card p-3 md:row-span-2">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Price, rebased to 100</span>
              <span className="flex gap-3 text-muted-foreground">
                <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-3 bg-primary" />NVDA</span>
                <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-3 bg-[hsl(var(--accent-cyan))]" />AMD</span>
              </span>
            </div>
            <svg viewBox="0 0 300 140" className="h-auto w-full" aria-hidden="true">
              {[35, 70, 105].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="hsl(var(--border))" strokeWidth="1" strokeDasharray="2 6" />)}
              <path pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '1.4s' }} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                d="M0 120 L25 112 L50 116 L75 98 L100 102 L125 80 L150 84 L175 60 L200 64 L225 40 L250 44 L275 22 L300 12" />
              <path pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '1.4s', ['--delay' as string]: '0.15s' }} fill="none" stroke="hsl(var(--accent-cyan))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                d="M0 120 L25 118 L50 112 L75 114 L100 106 L125 100 L150 104 L175 92 L200 88 L225 80 L250 82 L275 70 L300 64" />
            </svg>
          </div>
        )}
        {phase >= 3 && (
          <div className="as-pop rounded-xl border border-border bg-card p-3 text-xs">
            <div className="mb-2 font-semibold text-foreground">Key numbers</div>
            <table className="w-full">
              <thead><tr className="text-muted-foreground"><th className="text-left font-normal" /><th className="text-right font-normal">NVDA</th><th className="text-right font-normal">AMD</th></tr></thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={r[0]} className="as-fade border-t border-border/60" style={{ ['--delay' as string]: `${i * 0.18}s` }}>
                    <td className="py-1.5 text-muted-foreground">{r[0]}</td>
                    <td className="py-1.5 text-right tabular-nums">{r[1]}</td>
                    <td className="py-1.5 text-right tabular-nums">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {phase >= 4 && (
          <div className="as-pop rounded-xl border border-border bg-card p-3 text-xs md:col-span-2">
            <div className="mb-2 flex items-center justify-between font-semibold text-foreground">
              Risk read
              <span className="rounded-full border border-primary/40 px-2 py-0.5 font-normal text-primary">sources: price feed, 1y</span>
            </div>
            <div className="flex items-end gap-1.5" aria-hidden="true">
              {[30, 52, 40, 70, 48, 82, 58, 44, 66, 38, 74, 50].map((h, i) => (
                <div key={i} className="as-bar w-full rounded-sm bg-primary/70" style={{ height: `${h * 0.55}px`, ['--delay' as string]: `${i * 0.05}s` }} />
              ))}
            </div>
            <p className="mt-2 text-muted-foreground">NVDA earned more but swung harder. Both draw down hard in sell-offs. Panels stay in your Workspace.</p>
          </div>
        )}
      </div>
      <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">Illustration with sample numbers. In the app every figure comes from a tool and shows its source.</p>
    </div>
  );
}
