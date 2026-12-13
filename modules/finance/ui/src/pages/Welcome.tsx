import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu, FileText, KeyRound, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { ProductPreview, Tape } from '@/components/welcome/FrameHome';
import { QuestionsSection } from '@/components/welcome/QuestionsSection';
import { EmberCore } from '@/components/motion/ember-core/EmberCore';
import { SignalField } from '@/components/motion/SignalField';
import { DataStrata } from '@/components/motion/DataStrata';
import { OrbitDock } from '@/components/motion/OrbitDock';
import { GlassButton } from '@/components/motion/GlassButton';
import { markWelcomeSeen } from '@/lib/onboarding';
import '@/styles/motion.css';

/*
 * Welcome: the landing page, in the Ember Graphite system (2026-12 redesign).
 * Hero: the ember core (the "intelligence") over a frost constellation.
 * Then the product lit by an ember and a frost glow, the data layers, the
 * agent's three steps over a constellation, trust, questions, and a close.
 */

const DOCK = [
  { id: 'product', label: 'Product', href: '#product', icon: FileText },
  { id: 'data', label: 'Data', href: '#data', icon: Layers },
  { id: 'agent', label: 'Agent', href: '#agent', icon: Sparkles },
  { id: 'trust', label: 'Trust', href: '#trust', icon: ShieldCheck },
  { id: 'faq', label: 'Questions', href: '#faq', icon: KeyRound },
];

const STEPS: [string, string, string][] = [
  ['01', 'Plan', 'You state a goal in a sentence. The agent shows its plan before it builds anything.'],
  ['02', 'Build', 'Charts, tables and notes appear live in a report. Figures come from tools, not from the model.'],
  ['03', 'Refresh', 'Reports fetch fresh data when you return, or on a schedule you set once.'],
];

const ATLAS: Record<string, [string, string][]> = {
  'Market data': [
    ['Quotes and charts', 'Live and historical prices for stocks, ETFs and indexes.'],
    ['Heatmaps and movers', 'Sector heatmaps, gainers and losers, market regime.'],
    ['Macro', 'Rates, inflation and growth series from FRED.'],
  ],
  Fundamentals: [
    ['Statements', 'Income statement, balance sheet and cash flow.'],
    ['Ratios and valuation', 'Margins, returns, multiples and DCF inputs.'],
    ['Earnings', 'Calendar, estimates against actuals, history.'],
  ],
  News: [
    ['Company news', 'Headlines tied to the tickers you follow.'],
    ['Market brief', 'A daily written summary with its sources listed.'],
    ['Annual reports', '10-K filings with direct SEC EDGAR links.'],
  ],
  Ownership: [
    ['Politicians', 'Trades disclosed by members of Congress.'],
    ['Insiders', 'Filings from company officers and directors.'],
    ['Your notes', 'What you wrote stays next to the numbers.'],
  ],
};

const TRUST: [typeof Cpu, string, string][] = [
  [Cpu, 'Local models', 'Runs with a model on your own computer by default.'],
  [KeyRound, 'Keys stay on disk', 'API keys live in your own settings file.'],
  [FileText, 'Open source', 'You can read every line that touches your data.'],
  [ShieldCheck, 'Read and build only', 'The agent cannot trade or move money.'],
];

export default function Welcome() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<keyof typeof ATLAS>('Market data');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Welcome | AlphaStream Intelligence';
    markWelcomeSeen(); // the tour auto-opens only on the first visit
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const start = () => {
    markWelcomeSeen();
    navigate('/workspace');
  };

  return (
    <div className="h-screen overflow-y-auto scroll-smooth bg-background text-foreground antialiased">
      {/* Header: wordmark, the orbit dock, actions */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
          <Link to="/" className="flex items-center gap-2.5 text-foreground">
            <AlphaStreamMark className="h-5 w-5 text-brand" />
            <span className="text-[15px] font-semibold tracking-tight">AlphaStream</span>
            <span className="hidden font-label text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:inline">Intelligence</span>
          </Link>
          <OrbitDock items={DOCK} label="Sections" className="hidden md:flex" />
          <div className="flex items-center justify-end gap-2">
            <Link to="/" className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground lg:inline-flex">
              Go to Investing
            </Link>
            <GlassButton finish="ember" onClick={start}>
              Open the Workspace
            </GlassButton>
          </div>
        </div>
      </header>

      <Tape />

      {/* Hero */}
      <section className="as-grain relative overflow-hidden">
        <SignalField tone="frost" opacity={0.42} density={0.8} />
        <div className="as-splash-vignette pointer-events-none absolute inset-0" />
        <div className="relative z-[2] mx-auto grid min-h-[calc(100vh-108px)] max-w-[1280px] items-center gap-6 px-6 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="max-w-[600px]">
            <span className="as-eyebrow">Local AI research terminal</span>
            <h1 className="mt-7 text-[52px] font-medium leading-[1.02] tracking-[-0.035em] md:text-[72px]">
              Research that <span className="font-serif font-normal italic tracking-[-0.02em]">keeps itself</span> up to date.
            </h1>
            <p className="mt-7 max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground">
              An AI agent builds your stock reports on your own computer, shows where every figure came from, and refreshes them as the market moves.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <GlassButton finish="ember" size="lg" onClick={start}>
                Start a report
                <ArrowRight aria-hidden="true" strokeWidth={1.8} />
              </GlassButton>
              <GlassButton finish="glass" size="lg" asChild>
                <a href="#product">See how it works</a>
              </GlassButton>
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            <EmberCore preset="ember" size={0.74} />
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center font-label text-[10px] uppercase tracking-[0.24em] text-muted-foreground/70">
              The core: your models, your data
            </p>
          </div>
        </div>
      </section>

      {/* Product, lit by two glows */}
      <section id="product" className="relative scroll-mt-20 border-t border-border/60 py-28">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
            <div>
              <span className="as-eyebrow">The product</span>
              <h2 className="mt-6 text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]">
                <span className="block">One report.</span>
                <span className="block text-muted-foreground">Always current.</span>
              </h2>
            </div>
            <p className="max-w-[48ch] text-[16px] leading-relaxed text-muted-foreground md:justify-self-end">
              Ask for a stock, a sector or a theme. The agent collects the data, builds the report and keeps it current, in the same place you read it.
            </p>
          </div>
          <div className="relative mt-14">
            <div aria-hidden="true" className="as-glow-ember pointer-events-none absolute -left-16 -top-6 h-[85%] w-[50%]" />
            <div aria-hidden="true" className="as-glow-frost pointer-events-none absolute -right-16 top-16 h-[85%] w-[50%]" />
            <div className="relative rounded-2xl border border-border bg-card/80 p-2 shadow-[0_30px_80px_hsl(var(--shadow-deep)/0.55)] backdrop-blur">
              <ProductPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Data layers */}
      <section id="data" className="scroll-mt-20 border-t border-border/60 py-28">
        <div className="mx-auto grid max-w-[1280px] gap-14 px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
          <div>
            <span className="as-eyebrow">The data</span>
            <h2 className="mt-6 text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]">
              <span className="block">Every layer,</span>
              <span className="block text-muted-foreground">one page.</span>
            </h2>
            <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-muted-foreground">
              Prices, fundamentals, news, filings and your own notes stack under every report. The agent reads all of them, and so can you.
            </p>
            <div className="mt-10 flex flex-wrap gap-1.5" role="tablist" aria-label="Data categories">
              {(Object.keys(ATLAS) as (keyof typeof ATLAS)[]).map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={`rounded-lg border px-3.5 py-1.5 font-label text-[10.5px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                    tab === k
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <dl className="mt-6 border-t border-border">
              {ATLAS[tab].map(([t, d]) => (
                <div key={t} className="grid grid-cols-[minmax(0,180px)_1fr] gap-4 border-b border-border py-4">
                  <dt className="text-[15px] text-foreground">{t}</dt>
                  <dd className="text-[14px] leading-relaxed text-muted-foreground">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative h-[460px] rounded-2xl border border-border bg-card/40">
            <DataStrata layers={['Report', 'Your notes', 'News', 'Filings', 'Fundamentals', 'Prices']} />
          </div>
        </div>
      </section>

      {/* The agent, over a constellation */}
      <section id="agent" className="relative scroll-mt-20 overflow-hidden border-t border-border/60 py-28">
        <SignalField tone="ember" opacity={0.28} density={0.6} reach={1.1} />
        <div className="as-splash-vignette pointer-events-none absolute inset-0" />
        <div className="relative z-[2] mx-auto max-w-[1280px] px-6">
          <span className="as-eyebrow">The agent</span>
          <h2 className="mt-6 max-w-[18ch] text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]">
            Plan. Build. <span className="font-serif font-normal italic">Refresh.</span>
          </h2>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
            {STEPS.map(([n, title, text]) => (
              <li key={n} className="bg-background/85 p-8 backdrop-blur">
                <span className="font-label text-[11px] tracking-[0.16em] text-ember">{n}</span>
                <h3 className="mt-10 text-[22px] font-medium tracking-[-0.01em]">{title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust */}
      <section id="trust" className="scroll-mt-20 border-t border-border/60 py-28">
        <div className="mx-auto max-w-[1280px] px-6">
          <span className="as-eyebrow">Trust</span>
          <h2 className="mt-6 text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]">
            <span className="block">Local first.</span>
            <span className="block text-muted-foreground">Your data stays home.</span>
          </h2>
          <dl className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map(([Icon, t, d]) => (
              <div key={t} className="bg-background p-7">
                <Icon aria-hidden="true" strokeWidth={1.4} className="h-5 w-5 text-ember" />
                <dt className="mt-8 text-[15px] font-medium">{t}</dt>
                <dd className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Questions */}
      <section id="faq" className="scroll-mt-20 border-t border-border/60 py-28">
        <div className="mx-auto max-w-[1280px] px-6">
          <QuestionsSection />
        </div>
      </section>

      {/* Close */}
      <section className="relative overflow-hidden border-t border-border/60 py-32">
        <div aria-hidden="true" className="as-glow-ember pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-[2] mx-auto flex max-w-[1280px] flex-col items-center px-6 text-center">
          <AlphaStreamMark className="h-9 w-9 text-brand" />
          <h2 className="mt-8 text-[44px] font-medium leading-[1.04] tracking-[-0.03em] md:text-[60px]">
            Start your first <span className="font-serif font-normal italic">report.</span>
          </h2>
          <p className="mt-5 max-w-[44ch] text-[16px] leading-relaxed text-muted-foreground">
            One sentence is enough. The agent plans, builds and keeps it current.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <GlassButton finish="ember" size="lg" onClick={start}>
              Open the Workspace
              <ArrowRight aria-hidden="true" strokeWidth={1.8} />
            </GlassButton>
            <GlassButton finish="glass" size="lg" asChild>
              <Link to="/">Go to Investing</Link>
            </GlassButton>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-8 font-label text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
          <span>AlphaStream Intelligence</span>
          <span>Open this page again from the book icon in the top bar</span>
        </div>
      </footer>
    </div>
  );
}
