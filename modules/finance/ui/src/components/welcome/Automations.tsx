import { useEffect, useState } from 'react';
import { BellRing, Newspaper, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { time: '07:30', icon: Newspaper, title: 'Morning brief', body: 'Overnight moves, your holdings and the day\'s earnings, written up before you wake.' },
  { time: 'Live', icon: BellRing, title: 'Price and risk alerts', body: 'Tell the co-pilot what matters once. It watches and speaks up when a line is crossed.' },
  { time: 'On send', icon: Send, title: 'Delivered where you are', body: 'Briefs and alerts can arrive in the app or on Telegram, locked to you only.' },
];

export function Automations({ active }: { active: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setI((x) => (x + 1) % ITEMS.length), 2800);
    return () => clearInterval(t);
  }, [active]);

  return (
    <div className="relative grid gap-4 md:grid-cols-3">
      <div className="pointer-events-none absolute left-6 right-6 top-[30px] hidden h-px bg-border md:block" aria-hidden="true">
        <div className="h-full bg-primary transition-all duration-700" style={{ width: `${(i / (ITEMS.length - 1)) * 100}%` }} />
      </div>
      {ITEMS.map((it, idx) => (
        <div key={it.title} className={cn('relative rounded-2xl border p-5 transition-all duration-500', idx === i ? 'border-primary bg-primary/5 -translate-y-1' : 'border-border bg-card/60')}>
          <div className={cn('mb-4 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 bg-background', idx <= i ? 'border-primary' : 'border-border')}>
            <span className={cn('h-1.5 w-1.5 rounded-full', idx <= i ? 'bg-primary' : 'bg-border')} />
          </div>
          <div className="mb-2 flex items-center gap-2">
            <it.icon className={cn('h-5 w-5', idx === i ? 'text-primary' : 'text-muted-foreground')} strokeWidth={1.5} />
            <span className="font-semibold text-foreground">{it.title}</span>
            <span className="ml-auto font-mono text-xs text-muted-foreground">{it.time}</span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">{it.body}</p>
        </div>
      ))}
    </div>
  );
}
