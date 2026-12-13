import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { EmberCore } from '@/components/motion/ember-core/EmberCore';
import { SignalField } from '@/components/motion/SignalField';
import '@/styles/motion.css';

/**
 * The sign-in and sign-up layout (Ember Graphite): the form on a quiet graphite
 * panel on the left, the ember core over a constellation on the right. On
 * narrow screens only the form shows.
 */
export function AuthStage({
  lead,
  follow,
  intro,
  children,
  footer,
}: {
  lead: string;
  follow: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col px-8 py-8 sm:px-14">
        <Link to="/welcome" className="flex items-center gap-2.5 self-start text-foreground">
          <AlphaStreamMark className="h-5 w-5 text-brand" />
          <span className="text-[15px] font-semibold tracking-tight">AlphaStream</span>
          <span className="font-label text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Intelligence</span>
        </Link>

        <div className="flex flex-1 items-center">
          <div className="w-full max-w-[380px] py-16">
            <h1 className="-mr-24 text-[40px] font-medium leading-[1.05] tracking-[-0.03em] [text-wrap:balance]">
              <span className="block">{lead}</span>
              <span className="block text-muted-foreground">{follow}</span>
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
            <div className="mt-10">{children}</div>
            <div className="mt-8 text-sm text-muted-foreground">{footer}</div>
          </div>
        </div>

        <p className="font-label text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">
          Local first. Keys stay on this computer.
        </p>
      </div>

      <div className="as-grain relative hidden overflow-hidden border-l border-border lg:block">
        <SignalField tone="frost" opacity={0.4} density={0.75} />
        <div className="as-splash-vignette pointer-events-none absolute inset-0" />
        <div className="absolute inset-0 z-[2] flex items-center justify-center">
          <div className="aspect-square w-[min(640px,88%)]">
            <EmberCore preset="ember" size={0.72} />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-10 z-[2] text-center">
          <span className="as-eyebrow">Your research, refreshed</span>
        </div>
      </div>
    </div>
  );
}

export default AuthStage;
