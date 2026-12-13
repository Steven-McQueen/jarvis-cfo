import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { ParticleWave } from '@/components/motion/ParticleWave';
import '@/styles/motion.css';

/**
 * The sign-in and sign-up layout (Monochrome Lab): the form on the left, the
 * welcome page's particle wave on a black panel on the right, with one line
 * of copy under it. On narrow screens only the form shows.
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
          <span className="text-[15px] font-semibold tracking-[-0.02em]">AlphaStream</span>
        </Link>

        <div className="flex flex-1 items-center">
          <div className="w-full max-w-[380px] py-16">
            <h1 className="-mr-20 text-[40px] font-medium leading-[1.08] tracking-[-0.04em] [text-wrap:balance]">
              <span className="block">{lead}</span>
              <span className="block text-muted-foreground">{follow}</span>
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
            <div className="mt-10">{children}</div>
            <div className="mt-8 text-sm text-muted-foreground">{footer}</div>
          </div>
        </div>

        <p className="text-[12.5px] text-muted-foreground/70">Local first. Keys stay on this computer.</p>
      </div>

      <div className="relative isolate hidden overflow-hidden border-l border-foreground/[0.07] lg:block">
        <ParticleWave className="-z-10" density={80000} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-background to-transparent" />
        <p className="absolute inset-x-0 bottom-12 text-center text-[28px] font-medium tracking-[-0.03em]">
          Your research, <em className="font-serif font-normal italic text-muted-foreground">refreshed.</em>
        </p>
      </div>
    </div>
  );
}

export default AuthStage;
