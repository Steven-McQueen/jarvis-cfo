import { ReactNode, useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TopBar } from './TopBar';
import { SecondaryNav } from './SecondaryNav';
import { AppSidebar } from './AppSidebar';
import { Watchtower } from './Watchtower';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { JARVIS_LOCAL_MODE } from '@/config/localMode';
import { useStockDetail } from '@/contexts/StockDetailContext';
import { API_BASE_URL } from '@/config/api';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'AlphaStream',
  '/intelligence': 'Intelligence',
  '/market': 'Market',
  '/screener': 'Screener',
  '/earnings': 'Earnings',
  '/portfolio': 'Portfolio',
  '/optimizer': 'Optimizer',
  '/notebook': 'Notebook',
  '/simulation': 'Simulation',
  '/news': 'News',
  '/politicians': 'Politicians',
};

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { openStockDetail } = useStockDetail();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // /?stock=NVDA opens that stock's detail (the AlphaStream Intelligence menu
  // links its Watchlist entries this way), then drops the parameter.
  useEffect(() => {
    const ticker = new URLSearchParams(location.search).get('stock');
    if (!ticker) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/watchlist/prices?tickers=${encodeURIComponent(ticker)}`);
        const data = res.ok ? await res.json() : [];
        if (!cancelled && data[0]) openStockDetail(data[0]);
      } catch {
        /* the stock just does not open */
      } finally {
        if (!cancelled) navigate(location.pathname, { replace: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = ROUTE_TITLES[location.pathname] || 'AlphaStream';

  // Global keyboard shortcut for command palette
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setCommandPaletteOpen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Left Sidebar. Inside AlphaStream Intelligence the app's own sidebar
          already does this job, so the finance one is left out to save width. */}
      {!JARVIS_LOCAL_MODE && <AppSidebar />}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <TopBar
          title={title}
          onCommandPaletteOpen={() => setCommandPaletteOpen(true)}
        />

        {/* Secondary Navigation */}
        <SecondaryNav />

        {/* Page Content — constrained to a consistent max width (like News),
            centered. Pages that already cap at max-w-[1500px] are unaffected. */}
        <main className="flex-1 overflow-auto scrollbar-thin">
          <div className="mx-auto w-full max-w-[1500px] h-full px-6">
            {children}
          </div>
        </main>
      </div>

      {/* Right Sidebar - Watchtower */}
      <Watchtower />

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />
    </div>
  );
}
