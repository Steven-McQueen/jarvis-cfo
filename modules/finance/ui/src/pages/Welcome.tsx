import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Lock, HardDrive, Eye } from 'lucide-react';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { HowItWorks } from '@/components/welcome/HowItWorks';
import { CopilotDemo } from '@/components/welcome/CopilotDemo';
import { ModelChoice } from '@/components/welcome/ModelChoice';
import { Automations } from '@/components/welcome/Automations';
import { Modules } from '@/components/welcome/Modules';
import { useInView } from '@/hooks/useInView';
import { markWelcomeSeen } from '@/lib/onboarding';
import '@/styles/onboarding.css';

function Section({ id, kicker, title, lead, children }: { id: string; kicker: string; title: string; lead: string; children: (seen: boolean) => React.ReactNode }) {
  const [ref, seen] = useInView<HTMLElement>(0.2);
  return (
    <section id={id} ref={ref} data-pending={!seen} className="as-reveal mx-auto w-full max-w-6xl px-6 py-20">
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-primary">{kicker}</p>
      <h2 className="max-w-3xl text-3xl leading-tight text-foreground sm:text-4xl" style={{ fontFamily: 'var(--font-page-heading)' }}>{title}</h2>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">{lead}</p>
      <div className="mt-10">{children(seen)}</div>
    </section>
  );
}

const PRINCIPLES = [
  { icon: HardDrive, title: 'Local first', body: 'Your data and models live on your computer. Cloud is something you switch on, never the default.' },
  { icon: Eye, title: 'Numbers with sources', body: 'Figures come from tools, not from a model\'s memory, and each result shows where it came from.' },
  { icon: Lock, title: 'You stay in control', body: 'The co-pilot can read and build. It cannot trade or move money, and you can undo what it adds.' },
];

export default function Welcome() {
  const navigate = useNavigate();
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
    <div className="h-screen overflow-y-auto scroll-smooth bg-background text-foreground">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-background/80 px-6 py-3 backdrop-blur">
        <AlphaStreamMark className="h-6 w-6 text-primary" />
        <span className="text-sm font-semibold">AlphaStream <span className="text-primary">Intelligence</span></span>
        <nav className="ml-auto hidden gap-6 text-sm text-muted-foreground md:flex">
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#copilot" className="hover:text-foreground">Co-pilot</a>
          <a href="#models" className="hover:text-foreground">Models</a>
          <a href="#automations" className="hover:text-foreground">Automations</a>
          <a href="#modules" className="hover:text-foreground">Modules</a>
        </nav>
        <button type="button" onClick={start} className="ml-auto rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground md:ml-4">Skip</button>
      </header>

      {/* Hero */}
      <div className="relative flex min-h-[calc(100vh-57px)] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <div className="as-grid-bg absolute inset-0" />
        <div className="as-glow absolute left-1/2 top-1/3 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2" />
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] w-full text-primary" aria-hidden="true">
          <defs>
            <linearGradient id="as-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.18" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="as-fade" style={{ ['--delay' as string]: '1.6s' }} fill="url(#as-area)" d="M0 330 L100 300 L200 315 L300 260 L400 275 L500 215 L600 235 L700 170 L800 190 L900 120 L1000 140 L1100 70 L1200 40 V400 H0 Z" />
          <path pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '2.6s', ['--delay' as string]: '0.3s' }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" d="M0 330 L100 300 L200 315 L300 260 L400 275 L500 215 L600 235 L700 170 L800 190 L900 120 L1000 140 L1100 70 L1200 40" />
        </svg>

        <div className="relative max-w-3xl">
          <div className="as-rise mx-auto mb-8 h-16 w-16 text-primary" style={{ ['--delay' as string]: '0.1s' }}><AlphaStreamMark className="h-full w-full as-float" /></div>
          <h1 className="as-rise text-4xl leading-[1.1] sm:text-6xl" style={{ fontFamily: 'var(--font-page-heading)', ['--delay' as string]: '0.25s' }}>
            Your AI finance team, <span className="text-primary">running on your own machine.</span>
          </h1>
          <p className="as-rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground" style={{ ['--delay' as string]: '0.45s' }}>
            Ask in plain words. A co-pilot reads real market data, builds charts and reports in your Workspace, and keeps your data local unless you choose otherwise.
          </p>
          <div className="as-rise mt-10 flex flex-wrap items-center justify-center gap-3" style={{ ['--delay' as string]: '0.65s' }}>
            <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.03]">
              Open the Workspace <ArrowRight className="h-4 w-4" />
            </button>
            <a href="#how" className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 text-sm text-foreground hover:bg-muted">
              See how it works <ChevronDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      <Section id="how" kicker="How it works" title="One question in, a finished piece of work out." lead="Four steps happen behind every answer. Press a step to follow it, or let it play.">
        {(seen) => <HowItWorks active={seen} />}
      </Section>

      <Section id="copilot" kicker="Workspace co-pilot" title="Describe it. The Workspace builds it." lead="The Workspace is a canvas of panels. Tell the co-pilot what you want to see and it creates the charts, tables and notes for you. You can still move and edit everything by hand.">
        {(seen) => <CopilotDemo active={seen} />}
      </Section>

      <Section id="models" kicker="Model choice" title="You pick the brain." lead="Everything works with a model on your own computer. When a task needs more power, you can choose a cloud model deliberately.">
        {() => <ModelChoice />}
      </Section>

      <Section id="automations" kicker="Automations" title="Let it work while you are away." lead="Set a routine once. The co-pilot runs it on schedule and tells you only what matters.">
        {(seen) => <Automations active={seen} />}
      </Section>

      <Section id="modules" kicker="Modules" title="One platform, growing by module." lead="Investing is ready today. Banking and Accounting are next, and they will work with local models only.">
        {(seen) => (seen ? <Modules /> : <div className="h-40" />)}
      </Section>

      <Section id="principles" kicker="Our rules" title="Built to be trusted with your money questions." lead="Three rules the whole platform follows.">
        {() => (
          <div className="grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="rounded-2xl border border-border bg-card/60 p-6">
                <p.icon className="mb-4 h-6 w-6 text-primary" strokeWidth={1.5} />
                <h3 className="font-semibold text-foreground">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <section className="relative overflow-hidden border-t border-border px-6 py-24 text-center">
        <div className="as-glow absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl" style={{ fontFamily: 'var(--font-page-heading)' }}>Ready when you are.</h2>
          <p className="mt-3 text-muted-foreground">You can reopen this tour any time from the sidebar.</p>
          <button type="button" onClick={start} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.03]">
            Start with the Workspace <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-6 text-xs text-muted-foreground"><Link to="/" onClick={() => markWelcomeSeen()} className="underline-offset-4 hover:underline">or go to Investing</Link></p>
        </div>
      </section>
    </div>
  );
}
