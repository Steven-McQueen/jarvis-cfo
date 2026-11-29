import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Lock, HardDrive, Eye } from 'lucide-react';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { HeroStream } from '@/components/welcome/HeroStream';
import { TiltPreview } from '@/components/welcome/TiltPreview';
import { HowItWorks } from '@/components/welcome/HowItWorks';
import { CopilotDemo } from '@/components/welcome/CopilotDemo';
import { ModelChoice } from '@/components/welcome/ModelChoice';
import { Automations } from '@/components/welcome/Automations';
import { Modules } from '@/components/welcome/Modules';
import { useInView } from '@/hooks/useInView';
import { markWelcomeSeen } from '@/lib/onboarding';
import '@/styles/onboarding.css';

function Section({ id, index, kicker, title, lead, children }: { id: string; index: string; kicker: string; title: string; lead: string; children: (seen: boolean) => React.ReactNode }) {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  return (
    <section id={id} ref={ref} data-pending={!seen} className="as-reveal border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[280px_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-dim">
            <span className="tabular-nums">{index}</span>
            <span className="mx-2 text-border">/</span>
            {kicker}
          </p>
          <h2 className="font-page-heading mt-4 text-[28px] font-semibold leading-[1.15] text-foreground">{title}</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{lead}</p>
        </div>
        <div className="min-w-0">{children(seen)}</div>
      </div>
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
    <div className="h-screen overflow-y-auto scroll-smooth bg-background text-foreground antialiased">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-3.5">
          <AlphaStreamMark className="h-5 w-5 text-primary" />
          <span className="font-page-heading text-[15px] font-semibold tracking-tight">AlphaStream Intelligence</span>
          <nav className="ml-auto hidden items-center gap-7 text-[13px] text-muted-foreground md:flex">
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#copilot" className="transition-colors hover:text-foreground">Co-pilot</a>
            <a href="#models" className="transition-colors hover:text-foreground">Models</a>
            <a href="#automations" className="transition-colors hover:text-foreground">Automations</a>
            <a href="#modules" className="transition-colors hover:text-foreground">Modules</a>
          </nav>
          <button type="button" onClick={start} className="ml-auto rounded-lg px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:ml-2">Skip tour</button>
        </div>
      </header>

      {/* Masthead */}
      <div className="relative overflow-hidden">
        <HeroStream />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
        <div className="pointer-events-none absolute -bottom-6 left-1/2 w-full -translate-x-1/2 select-none whitespace-nowrap text-center text-[11.5vw] font-semibold leading-none tracking-[0.08em] as-ghost" style={{ fontFamily: 'var(--font-page-heading)' }} aria-hidden="true">ALPHASTREAM</div>
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-[900px] w-[1500px] -translate-x-1/2 rounded-[50%] border-t border-primary/30" style={{ boxShadow: '0 -40px 120px -40px hsl(var(--primary) / 0.28)' }} aria-hidden="true" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-24 sm:pt-32 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="as-rise text-xs font-semibold uppercase tracking-[0.14em] text-dim" style={{ ['--delay' as string]: '0.05s' }}>Welcome</p>
            <h1 className="as-rise font-page-heading mt-5 text-[44px] font-semibold leading-[1.05] tracking-tight text-foreground sm:text-[58px]" style={{ ['--delay' as string]: '0.15s' }}>
              Research that stays on your machine.
            </h1>
            <p className="as-rise mt-6 max-w-xl text-base leading-relaxed text-muted-foreground" style={{ ['--delay' as string]: '0.3s' }}>
              AlphaStream pairs a market terminal with a co-pilot that reads real data, builds your analysis in the Workspace and shows its sources. Local models by default. Nothing leaves your computer unless you say so.
            </p>
            <div className="as-rise mt-9 flex flex-wrap items-center gap-3" style={{ ['--delay' as string]: '0.45s' }}>
              <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90">
                Open the Workspace <ArrowRight className="h-4 w-4" />
              </button>
              <a href="#how" className="inline-flex items-center gap-2 rounded-lg border border-border bg-background/40 px-5 py-2.5 text-sm text-foreground backdrop-blur transition-colors hover:bg-muted">
                How it works <ChevronDown className="h-4 w-4" />
              </a>
            </div>
          </div>
          <TiltPreview />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6">
        <dl className="grid border-b border-border sm:grid-cols-3 sm:divide-x sm:divide-border">
          {[
            ['Local first', 'Models and data run on this computer by default.'],
            ['Sourced numbers', 'Every figure comes from a tool and shows where.'],
            ['Read and build only', 'The co-pilot cannot trade or move money.'],
          ].map(([t, d]) => (
            <div key={t} className="py-6 sm:px-6 sm:first:pl-0">
              <dt className="text-sm font-semibold text-foreground">{t}</dt>
              <dd className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{d}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Section id="how" index="01" kicker="How it works" title="One question in, a finished piece of work out." lead="Four steps happen behind every answer. Press a step to follow it, or let it play.">
        {(seen) => <HowItWorks active={seen} />}
      </Section>

      <Section id="copilot" index="02" kicker="Workspace co-pilot" title="Describe it. The Workspace builds it." lead="The Workspace is a canvas of panels. Tell the co-pilot what you want to see and it creates the charts, tables and notes for you. You can still move and edit everything by hand.">
        {(seen) => <CopilotDemo active={seen} />}
      </Section>

      <Section id="models" index="03" kicker="Model choice" title="You pick the brain." lead="Everything works with a model on your own computer. When a task needs more power, you can choose a cloud model deliberately.">
        {() => <ModelChoice />}
      </Section>

      <Section id="automations" index="04" kicker="Automations" title="Let it work while you are away." lead="Set a routine once. The co-pilot runs it on schedule and tells you only what matters.">
        {(seen) => <Automations active={seen} />}
      </Section>

      <Section id="modules" index="05" kicker="Modules" title="One platform, growing by module." lead="Investing is ready today. Banking and Accounting are next, and they will work with local models only.">
        {(seen) => (seen ? <Modules /> : <div className="h-40" />)}
      </Section>

      <Section id="principles" index="06" kicker="Our rules" title="Built to be trusted with your money questions." lead="Three rules the whole platform follows.">
        {() => (
          <div className="grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="rounded-lg border border-border bg-card p-6">
                <p.icon className="mb-4 h-5 w-5 text-foreground" strokeWidth={1.5} />
                <h3 className="font-semibold text-foreground">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <section className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-24 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-page-heading text-[34px] font-semibold leading-tight">Ready when you are.</h2>
            <p className="mt-3 text-sm text-muted-foreground">You can reopen this tour any time from the sidebar.</p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Go to Investing</Link>
            <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90">
              Open the Workspace <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
