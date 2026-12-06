import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { Link } from 'react-router-dom';
import { useMarket } from '@/contexts/MarketContext';
import { cn } from '@/lib/utils';
import { Command, Hexagon } from 'lucide-react';
import { UserMenu } from './UserMenu';
import { InlineTicker } from './InlineTicker';

interface TopBarProps {
  title: string;
  onCommandPaletteOpen?: () => void;
}

export function TopBar({ title, onCommandPaletteOpen }: TopBarProps) {
  const { isMarketOpen, regime, marketState } = useMarket();

  return (
    <header className="flex items-center justify-between h-12 px-4 border-b border-border bg-background">
      <div className="flex items-center gap-4 flex-shrink-0">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 text-foreground mr-2">
          <div className="flex h-8 w-8 items-center justify-center">
            <AlphaStreamMark className="h-4 w-4 text-primary" />
          </div>
          <span className="vt-sub text-[0.95rem]">
            AlphaStream Intelligence
          </span>
        </Link>

        {marketState.status && (
          <span className="text-xs text-muted-foreground">
            Market <span className={cn('ml-1', isMarketOpen ? 'text-positive' : 'text-[var(--color-ink-2)]')}>{marketState.status}</span>
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          Regime{' '}
          <span
            className={cn(
              'ml-1',
              regime === 'Risk-On' && 'text-positive',
              regime === 'Risk-Off' && 'text-negative',
              regime === 'Neutral' && 'text-warning',
            )}
          >
            {regime}
          </span>
        </span>
      </div>

      <InlineTicker />

      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          onClick={onCommandPaletteOpen}
          className="flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground hover:text-foreground rounded-md border border-border hover:bg-accent transition-colors"
        >
          <Command className="h-3 w-3" />
          <span>K</span>
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
