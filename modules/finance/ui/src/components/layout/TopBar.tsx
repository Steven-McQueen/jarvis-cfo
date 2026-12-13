import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { Link } from 'react-router-dom';
import { useMarket } from '@/contexts/MarketContext';
import { cn } from '@/lib/utils';
import { BookOpen, Command } from 'lucide-react';
import { UserMenu } from './UserMenu';
import { InlineTicker } from './InlineTicker';

interface TopBarProps {
  title: string;
  onCommandPaletteOpen?: () => void;
}

/** A small mono status chip with a dot: market state and regime. */
function StatusChip({ label, value, tone }: { label: string; value: string; tone: 'positive' | 'negative' | 'warning' | 'muted' }) {
  return (
    <span className="inline-flex h-6 items-center gap-2 rounded-md border border-border bg-card/60 px-2 font-label text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          tone === 'positive' && 'bg-positive',
          tone === 'negative' && 'bg-negative',
          tone === 'warning' && 'bg-warning',
          tone === 'muted' && 'bg-muted-foreground/60',
        )}
      />
      <span>{label}</span>
      <span className="text-foreground/90">{value}</span>
    </span>
  );
}

export function TopBar({ onCommandPaletteOpen }: TopBarProps) {
  const { isMarketOpen, regime, marketState } = useMarket();
  const regimeTone = regime === 'Risk-On' ? 'positive' : regime === 'Risk-Off' ? 'negative' : 'warning';

  return (
    <header className="flex h-12 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="flex flex-shrink-0 items-center gap-4">
        {/* Brand */}
        <Link to="/" className="mr-1 flex items-center gap-2.5 text-foreground">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-border bg-card">
            <AlphaStreamMark className="h-4 w-4 text-brand" />
          </span>
          <span className="text-[14px] font-semibold tracking-tight">AlphaStream</span>
          <span className="hidden font-label text-[10px] uppercase tracking-[0.18em] text-muted-foreground xl:inline">Intelligence</span>
        </Link>

        <StatusChip label="Market" value={marketState.status} tone={isMarketOpen ? 'positive' : 'muted'} />
        <span className="hidden lg:inline-flex">
          <StatusChip label="Regime" value={regime} tone={regimeTone} />
        </span>
      </div>

      <InlineTicker />

      <div className="flex flex-shrink-0 items-center gap-2">
        <Link
          to="/welcome"
          title="How it works"
          aria-label="How it works"
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
        </Link>
        <button
          onClick={onCommandPaletteOpen}
          className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2 font-label text-[10.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Command className="h-3 w-3" />
          <span>K</span>
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
