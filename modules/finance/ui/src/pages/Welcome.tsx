import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { Btn, Label, ProductPreview, Tape, line } from '@/components/welcome/FrameHome';
import { markWelcomeSeen } from '@/lib/onboarding';

// Jarvis CFO: layout and feel follow the FMP home page (hairline-framed single column,
// numbered rows, label + serif heading + muted text). Spec: docs/design/ui-cloner/04-final-prompt.md

const STEPS: [string, string, string[]][] = [
  ['01', 'Plan', ['You state a goal in a sentence.', 'The agent shows its plan before it builds.']],
  ['02', 'Build', ['Charts, tables and notes appear live in a report.', 'Every figure comes from a tool and shows its source.']],
  ['03', 'Refresh', ['Reports keep themselves up to date.', 'You see what changed since you last looked.']],
];

const ATLAS: Record<string, [string, string][]> = {
  'Market data': [['Quotes and charts', 'Live and historical prices for stocks, ETFs, indexes, crypto and forex.'], ['Heatmaps and movers', 'Sector heatmaps, top gainers and losers, market regime.'], ['Macro', 'Rates, inflation and growth series from FRED.']],
  Fundamentals: [['Financial statements', 'Income statement, balance sheet and cash flow, annual and quarterly.'], ['Ratios and valuation', 'Margins, returns, multiples and DCF inputs.'], ['Earnings', 'Calendar, estimates versus actuals, call transcripts.']],
  News: [['Company news', 'Headlines tied to the tickers you follow.'], ['Market brief', 'A daily written summary with its sources listed.'], ['Calendar', 'Earnings, dividends and economic releases.']],
  Ownership: [['Politicians', 'Trades disclosed by members of Congress.'], ['Insiders', 'Filings from company officers and directors.'], ['Institutions', 'Large holder positions and changes.']],
};

const DOORS: [string, string, string][] = [
  ['(01)', 'Look it up', 'Open any ticker and read price, fundamentals and news in one place instead of five.'],
  ['(02)', 'Ask it', 'Describe what you want to see. The agent builds the report and cites the data behind it.'],
  ['(03)', 'Let it run', 'Set a routine once. It runs on schedule and tells you only what changed.'],
];

const TRUST: [string, string][] = [
  ['Local models', 'Runs with a model on your own computer by default.'],
  ['Keys stay on disk', 'API keys live in your own settings file.'],
  ['Open source', 'You can read every line that touches your data.'],
  ['Read and build only', 'The agent cannot trade or move money.'],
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
    <div className="h-screen overflow-y-auto bg-background text-foreground antialiased">
      <header className="sticky top-0 z-20 px-4 pt-3">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-4 rounded-lg bg-card px-4">
          <AlphaStreamMark className="h-5 w-5 text-brand" />
          <span className="text-[15px] font-semibold tracking-tight">AlphaStream Intelligence</span>
          <nav className="ml-6 hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#how" className="transition-colors duration-150 hover:text-foreground">How it works</a>
            <a href="#data" className="transition-colors duration-150 hover:text-foreground">Data</a>
            <a href="#trust" className="transition-colors duration-150 hover:text-foreground">Trust</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/" className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground">Go to Investing</Link>
            <Btn onClick={start}>Open the Workspace</Btn>
          </div>
        </div>
      </header>

      <Tape />

      <main className={`mx-auto max-w-[1360px] border-x-[0.8px] ${line}`}>
        {/* The Wire Hero */}
        <section className="px-6 pb-[93px] pt-16">
          <div className="flex flex-col items-center">
            <div className={`flex h-[88px] w-[88px] items-center justify-center rounded-xl border-[0.8px] ${line} bg-card`}>
              <AlphaStreamMark className="h-10 w-10 text-brand" />
            </div>
            <div className={`h-[120px] w-px bg-foreground/[0.16]`} aria-hidden="true" />
          </div>
          <div className={`grid gap-10 border-[0.8px] ${line} px-6 py-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-end`}>
            <div>
              <h1 className="font-page-heading text-[48px] font-medium leading-[1.1] md:text-[64px] md:leading-[72px]">Research that keeps itself up to date.</h1>
              <span className={`mt-6 inline-block rounded-full border-[0.8px] ${line} px-3 py-0.5 text-xs`}>Scroll</span>
            </div>
            <div>
              <p className="text-xl leading-7 text-muted-foreground">An AI agent builds your stock reports on your own computer, shows its sources, and refreshes them as the market moves.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Btn onClick={start}>Start a report</Btn>
                <Btn variant="outline" href="#how">See how it works</Btn>
              </div>
            </div>
          </div>
        </section>

        {/* The Challenge Grid */}
        <section className={`grid border-t-[0.8px] ${line} md:grid-cols-2`}>
          <div className={`grid grid-cols-2 border-b-[0.8px] ${line} md:border-b-0 md:border-r-[0.8px]`}>
            {['Prices', 'Filings', 'News', 'Earnings calls', 'Notes', 'AI chats'].map((t, i) => (
              <div key={t} className={`flex min-h-[107px] items-end px-6 py-5 text-sm text-muted-foreground ${i % 2 === 0 ? `border-r-[0.8px] ${line}` : ''} ${i < 4 ? `border-b-[0.8px] ${line}` : ''}`}>{t}</div>
            ))}
          </div>
          <div className="px-6 py-[93px] md:px-12">
            <Label>The problem</Label>
            <h2 className="font-page-heading mt-4 text-[32px] font-medium leading-[48px]">Financial research lives in a dozen tabs.</h2>
            <p className="mt-3 max-w-md text-lg leading-7 text-muted-foreground">Prices, filings, notes and AI chats, spread across tools that rarely agree.</p>
          </div>
        </section>

        {/* The Product Panel */}
        <section id="how" className="px-6 py-[93px]">
          <div className="rounded-xl bg-card p-[21px]">
            <div className="flex flex-col gap-[27px]">
              <Label>How it works</Label>
              <div className="grid gap-6 md:grid-cols-2 md:items-end">
                <h2 className="font-page-heading text-[32px] font-medium leading-[48px]">A report that writes itself.</h2>
                <p className="text-base leading-6 text-muted-foreground">Ask for a stock, a sector or a theme. The agent collects the data, builds the report and keeps it current, in the same place you read it.</p>
              </div>
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* The Numbered Ledger */}
        <section className={`grid gap-10 border-t-[0.8px] ${line} px-6 py-[93px] md:grid-cols-[286px_1fr]`}>
          <div>
            <Label>How it runs</Label>
            <h2 className="font-page-heading mt-4 text-[32px] font-medium leading-[48px]">Plan. Build. Refresh.</h2>
          </div>
          <ol>
            {STEPS.map(([n, title, items]) => (
              <li key={n} className={`grid gap-4 border-t-[0.8px] ${line} py-8 first:border-t-0 first:pt-0 md:grid-cols-[64px_1fr]`}>
                <span className="text-sm tabular-nums text-muted-foreground">{n}</span>
                <div>
                  <h3 className="text-xl font-medium leading-6">{title}</h3>
                  <ul className="mt-3 space-y-1 text-base leading-6 text-muted-foreground">
                    {items.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* The Dataset Atlas */}
        <section id="data" className={`border-t-[0.8px] ${line} py-[133px]`}>
          <div className="px-6">
            <Label>The data</Label>
            <h2 className="font-page-heading mt-4 text-[32px] font-medium leading-[48px]">Everything the agent can read.</h2>
            <p className="mt-3 text-lg text-muted-foreground">Explore by category.</p>
          </div>
          <div className={`mt-10 flex gap-1 overflow-x-auto border-b-[0.8px] ${line} px-6`} role="tablist">
            {(Object.keys(ATLAS) as (keyof typeof ATLAS)[]).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`-mb-px whitespace-nowrap px-5 py-2.5 transition-colors duration-150 ${tab === k ? 'border-b-2 border-primary text-base font-semibold' : 'text-sm text-muted-foreground hover:text-foreground'}`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="grid gap-4 px-6 pt-8 md:grid-cols-3">
            {ATLAS[tab].map(([t, d]) => (
              <div key={t} className={`rounded-lg border-[0.8px] ${line} p-6`}>
                <h3 className="text-[28px] font-medium leading-8">{t}</h3>
                <p className="mt-3 text-base leading-6 text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The Three Doors */}
        <section className={`border-t-[0.8px] ${line} px-6 py-[93px]`}>
          <h2 className="font-page-heading text-[32px] font-medium leading-[48px]">Look it up. Ask it. Let it run.</h2>
          <div className="mt-10 grid gap-[27px] md:grid-cols-3">
            {DOORS.map(([n, t, d]) => (
              <div key={n}>
                <p className="text-sm tabular-nums text-muted-foreground">{n}</p>
                <h3 className="mt-2 text-xl font-semibold leading-6">{t}</h3>
                <p className="mt-2 text-base leading-6 text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The Trust Strip */}
        <section id="trust" className={`border-t-[0.8px] ${line} py-[93px]`}>
          <h2 className="px-6 text-xl font-medium">Local first. Your data stays on your machine.</h2>
          <dl className={`mt-8 grid border-y-[0.8px] ${line} sm:grid-cols-2 lg:grid-cols-4 lg:divide-x-[0.8px] lg:divide-foreground/[0.16]`}>
            {TRUST.map(([t, d]) => (
              <div key={t} className="px-6 py-6">
                <dt className="text-sm font-semibold">{t}</dt>
                <dd className="mt-1 text-sm leading-5 text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* The Closing Frame */}
        <section className="px-6 pb-16">
          <div className={`flex flex-col items-start gap-5 border-[0.8px] border-border p-[27px]`}>
            <h2 className="font-page-heading text-[32px] font-medium leading-[48px]">Build on a foundation you can trust.</h2>
            <Btn onClick={start}>Start a report</Btn>
          </div>
        </section>
      </main>

      <footer className={`mx-auto max-w-[1360px] border-t-[0.8px] ${line} px-6 py-10 text-sm text-muted-foreground`}>
        AlphaStream Intelligence. You can reopen this page any time from the sidebar.
      </footer>
    </div>
  );
}
