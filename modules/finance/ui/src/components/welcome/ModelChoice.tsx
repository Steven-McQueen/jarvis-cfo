import { useState } from 'react';
import { Cpu, Cloud, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const OPTIONS = [
  {
    id: 'local',
    icon: Cpu,
    title: 'Local model',
    tag: 'Default',
    body: 'Runs on your computer through Ollama. Free, works offline, and your data never leaves the machine. Best for banking and accounting.',
    privacy: 100,
    speed: 'Slower on small laptops',
    cost: 'Free',
  },
  {
    id: 'cloud',
    icon: Cloud,
    title: 'Cloud model',
    tag: 'You opt in',
    body: 'Use a stronger model such as Claude with your own API key from Settings. Used only when you select it, and the app says so before it sends anything.',
    privacy: 35,
    speed: 'Fast and strong on hard tasks',
    cost: 'Pay per use to the provider',
  },
] as const;

export function ModelChoice() {
  const [sel, setSel] = useState<'local' | 'cloud'>('local');
  const cur = OPTIONS.find((o) => o.id === sel)!;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
      <div className="space-y-3">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setSel(o.id)}
            aria-pressed={sel === o.id}
            className={cn('flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all', sel === o.id ? 'border-primary bg-primary/5' : 'border-border bg-card/60 hover:border-primary/40')}
          >
            <o.icon className={cn('h-6 w-6', sel === o.id ? 'text-primary' : 'text-muted-foreground')} strokeWidth={1.5} />
            <span className="flex-1">
              <span className="block font-semibold text-foreground">{o.title}</span>
              <span className="text-xs text-muted-foreground">{o.tag}</span>
            </span>
            <span className={cn('h-3 w-3 rounded-full border-2', sel === o.id ? 'border-primary bg-primary' : 'border-border')} />
          </button>
        ))}
        <p className="px-1 text-sm text-muted-foreground">Switch any time in Settings. The choice applies everywhere in the app, including the Workspace co-pilot.</p>
      </div>

      <div key={sel} className="as-fade rounded-2xl border border-border bg-card/60 p-6" style={{ ['--delay' as string]: '0s' }}>
        <p className="text-sm leading-relaxed text-foreground">{cur.body}</p>
        <div className="mt-6">
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.5} />
            Privacy: how much stays on your machine
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-700 ease-out" style={{ width: `${cur.privacy}%` }} />
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-xs text-muted-foreground">Speed</dt><dd className="text-foreground">{cur.speed}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Cost</dt><dd className="text-foreground">{cur.cost}</dd></div>
        </dl>
      </div>
    </div>
  );
}
