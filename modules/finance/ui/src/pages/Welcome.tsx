import { CSSProperties, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { ComparisonReport } from '@/components/welcome/ComparisonReport';
import { QuestionsSection } from '@/components/welcome/QuestionsSection';
import { LabBento } from '@/components/welcome/LabBento';
import { ParticleWave } from '@/components/motion/ParticleWave';
import { OrbitDock } from '@/components/motion/OrbitDock';
import { MetalButton } from '@/components/motion/MetalButton';
import { useInView } from '@/hooks/useInView';
import { markWelcomeSeen } from '@/lib/onboarding';
import '@/styles/motion.css';

/*
 * Welcome: the landing page, in the Monochrome Lab system (2026-12 redesign).
 *
 * Tweaked from two free MotionSites templates. The hero is Vesper's: a white
 * particle wave across a black page, liquid-metal pills in the header, the
 * headline at the bottom with one grey serif phrase, and three plain facts.
 * The rest follows Agentlab: a centred headline over graphite cards with line
 * diagrams. Colour appears only in data (gains and losses).
 */

const SECTIONS = [
  { id: 'product', label: 'Product', href: '#product' },
  { id: 'how', label: 'How it works', href: '#how' },
  { id: 'faq', label: 'Questions', href: '#faq' },
];

const FACTS: [string, string][] = [
  ['Runs on your computer', 'Local models through Ollama by default'],
  ['Every figure cited', 'From FMP, Yahoo Finance, FRED and SEC EDGAR'],
  ['Reads, never trades', 'The agent has no trading or payment tools'],
];

const at = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;

/**
 * A section heading: Inter, the second phrase in grey. Only the hero and the
 * closing heading set that phrase in the serif italic, so it stays an accent.
 */
function Heading({ lead, accent, serif = false, id, className }: { lead: string; accent: string; serif?: boolean; id?: string; className?: string }) {
  return (
    <h2 id={id} className={`text-[40px] font-medium leading-[1.08] tracking-[-0.04em] text-foreground [text-wrap:balance] md:text-[56px] min-[1760px]:text-[64px] ${className ?? ''}`}>
      {lead}{' '}
      {serif ? (
        <em className="font-serif text-[1.06em] font-normal italic tracking-[-0.02em] text-muted-foreground">{accent}</em>
      ) : (
        <span className="text-muted-foreground">{accent}</span>
      )}
    </h2>
  );
}

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} data-inview={seen} className={`reveal ${className ?? ''}`}>
      {children}
    </div>
  );
}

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
      {/* Hero (Vesper) */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden md:h-screen md:min-h-[760px]">
        <ParticleWave className="-z-10" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[55%] bg-gradient-to-t from-background via-background/85 to-transparent" />

        <header className="relative z-20">
          <div className="mx-auto grid h-20 max-w-[1320px] min-[1760px]:max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-8">
            <Link to="/" className="flex items-center gap-2.5 text-foreground">
              <AlphaStreamMark className="h-[22px] w-[22px] text-brand" />
              <span className="text-[16px] font-semibold tracking-[-0.02em]">AlphaStream</span>
            </Link>
            <OrbitDock items={SECTIONS} label="Sections" showIcons={false} className="orbit-dock--pills hidden md:flex" />
            <div className="flex items-center justify-end gap-2">
              <Link to="/" className="hidden px-3 py-2 text-[13.5px] text-muted-foreground transition-colors hover:text-foreground lg:inline-flex">
                Go to Investing
              </Link>
              <MetalButton finish="solid" onClick={start} className="hidden sm:inline-flex">
                Open the Workspace
              </MetalButton>
            </div>
          </div>
        </header>

        <div className="relative z-10 mt-auto pt-24 md:pt-0">
          <div className="mx-auto max-w-[1320px] min-[1760px]:max-w-[1440px] px-8 pb-12 text-center">
            <h1 className="mx-auto max-w-[16ch] text-[52px] font-medium leading-[1.1] tracking-[-0.045em] md:text-[80px] min-[1760px]:text-[96px]">
              <span className="line-rise">
                <span style={at(0.15)}>Stock research that</span>
              </span>
              <span className="line-rise">
                <span style={at(0.27)}>
                  <em className="font-serif text-[1.06em] font-normal italic tracking-[-0.02em] text-muted-foreground">keeps itself current.</em>
                </span>
              </span>
            </h1>
            <p className="fade-up mx-auto mt-7 max-w-[50ch] text-[16.5px] leading-relaxed text-muted-foreground min-[1760px]:text-[18px]" style={at(0.55)}>
              An AI agent builds your reports on your own computer, cites every figure, and refreshes them as the market moves.
            </p>
            <div className="fade-up mt-9 flex flex-wrap items-center justify-center gap-3" style={at(0.7)}>
              <MetalButton finish="solid" size="lg" onClick={start}>
                Open the Workspace
                <ArrowRight aria-hidden="true" strokeWidth={1.8} />
              </MetalButton>
              <MetalButton finish="ghost" size="lg" asChild>
                <a href="#product">See how it works</a>
              </MetalButton>
            </div>

            <dl className="fade-up mt-20 grid border-t border-foreground/[0.1] text-left sm:grid-cols-3" style={at(0.9)}>
              {FACTS.map(([title, text]) => (
                <div key={title} className="py-5 sm:px-6 sm:first:pl-0 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-foreground/[0.1]">
                  <dt className="text-[14.5px] font-medium text-foreground">{title}</dt>
                  <dd className="mt-1 text-[13.5px] text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Product */}
      <section id="product" className="scroll-mt-6 py-32">
        <div className="mx-auto max-w-[1320px] min-[1760px]:max-w-[1440px] px-8">
          <Reveal className="mx-auto max-w-[960px] text-center">
            <Heading lead="One report," accent="always current." />
            <p className="mx-auto mt-6 max-w-[52ch] text-[16.5px] leading-relaxed text-muted-foreground">
              Ask for a stock, a sector or a theme. The agent collects the data, writes the report with a source behind every figure, and keeps it current where you read it. Below, it builds an NVDA and AMD comparison as it would in the Workspace.
            </p>
          </Reveal>
          <Reveal className="mt-16">
            <div className="graphite-card p-3">
              <ComparisonReport />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works (Agentlab bento) */}
      <section id="how" className="scroll-mt-6 pb-32">
        <div className="mx-auto max-w-[1320px] min-[1760px]:max-w-[1440px] px-8">
          <Reveal className="mx-auto mb-16 max-w-[960px] text-center">
            <Heading lead="An analyst that" accent="shows its work." />
          </Reveal>
          <LabBento />
        </div>
      </section>

      {/* Questions */}
      <section id="faq" className="scroll-mt-6 border-t border-foreground/[0.07] py-32">
        <div className="mx-auto max-w-[1320px] min-[1760px]:max-w-[1440px] px-8">
          <QuestionsSection />
        </div>
      </section>

      {/* Close */}
      <section className="border-t border-foreground/[0.07] py-36">
        <Reveal className="mx-auto flex max-w-[1320px] min-[1760px]:max-w-[1440px] flex-col items-center px-8 text-center">
          <AlphaStreamMark className="h-9 w-9 text-brand" />
          <Heading lead="Start your first" accent="report." serif className="mt-8" />
          <p className="mt-5 max-w-[44ch] text-[16.5px] leading-relaxed text-muted-foreground">
            One sentence is enough. The agent plans, builds and keeps it current.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <MetalButton finish="solid" size="lg" onClick={start}>
              Open the Workspace
              <ArrowRight aria-hidden="true" strokeWidth={1.8} />
            </MetalButton>
            <MetalButton finish="ghost" size="lg" asChild>
              <Link to="/">Go to Investing</Link>
            </MetalButton>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-foreground/[0.07]">
        <div className="mx-auto flex max-w-[1320px] min-[1760px]:max-w-[1440px] flex-wrap items-center justify-between gap-4 px-8 py-8 text-[13px] text-muted-foreground">
          <span>AlphaStream Intelligence</span>
          <span>Open this page again from the book icon in the top bar.</span>
        </div>
      </footer>
    </div>
  );
}
