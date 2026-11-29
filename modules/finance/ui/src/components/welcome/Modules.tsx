import { Link } from 'react-router-dom';
import { TrendingUp, Landmark, Calculator, Code2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const MODULES = [
  { icon: TrendingUp, name: 'Investing', status: 'Live', body: 'Markets, screener, portfolio, news and the Workspace co-pilot.', to: '/' },
  { icon: Landmark, name: 'Banking', status: 'Planned', body: 'Your accounts and cash flow, handled with local models only.' },
  { icon: Calculator, name: 'Accounting', status: 'Planned', body: 'Books, receipts and reports, also local models only.' },
  { icon: Code2, name: 'Develop', status: 'Planned', body: 'Notebooks and tools to build your own analysis.' },
  { icon: Sparkles, name: 'Omniscience', status: 'Planned', body: 'One question across everything you have connected.' },
];

export function Modules() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {MODULES.map((m, i) => {
        const live = m.status === 'Live';
        const card = (
          <div className={cn('as-pop h-full rounded-2xl border p-5', live ? 'border-primary/60 bg-primary/5' : 'border-border bg-card/60')} style={{ ['--delay' as string]: `${i * 0.08}s` }}>
            <m.icon className={cn('mb-4 h-6 w-6', live ? 'text-primary' : 'text-muted-foreground')} strokeWidth={1.5} />
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-semibold text-foreground">{m.name}</span>
              <span className={cn('rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide', live ? 'border-primary/50 text-primary' : 'border-border text-muted-foreground')}>{m.status}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
          </div>
        );
        return live ? <Link key={m.name} to={m.to!} className="block">{card}</Link> : <div key={m.name}>{card}</div>;
      })}
    </div>
  );
}
