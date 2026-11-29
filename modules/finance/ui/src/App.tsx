import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useCallback, useState } from "react";
import { SplashScreen } from "@/components/brand/SplashScreen";
import Welcome from "./pages/Welcome";
import { hasSeenWelcome, splashShownThisSession } from "@/lib/onboarding";
import { PortfolioProvider } from "@/contexts/PortfolioContext";
import { MarketProvider } from "@/contexts/MarketContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import FinanceHome from "./pages/FinanceHome";
import Screener from "./pages/Screener";
import WatchlistPage from "./pages/WatchlistPage";
import Portfolio from "./pages/Portfolio";
import Holdings from "./pages/Holdings";
import Market from "./pages/Market";
import IndexDetail from "./pages/IndexDetail";
import Intelligence from "./pages/Intelligence";
import Earnings from "./pages/Earnings";
import Optimizer from "./pages/Optimizer";
import Notebook from "./pages/Notebook";
import Simulation from "./pages/Simulation";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import News from "./pages/News";
import Workspace from "./pages/Workspace";
import Politicians from "./pages/Politicians";
import NotFound from "./pages/NotFound";
import { WatchlistProvider } from "./contexts/WatchlistContext";
import { StockDetailProvider, useStockDetail } from "./contexts/StockDetailContext";
import { ChatHistoryProvider } from "./contexts/ChatHistoryContext";
import { StockDetailSheet } from "./components/screener/StockDetailSheet";

// Live data freshness is driven by per-query refetchInterval polling, so focus
// refetches only add redundant request bursts; the 30s default staleTime dedupes
// refetches when components remount without making polled data any staler.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

// First run: after the splash, send a person who has never seen the tour to /welcome.
function FirstRunGate({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  if (pathname === "/" && !hasSeenWelcome()) {
    return <Navigate to="/welcome" replace />;
  }
  return <>{children}</>;
}

const App = () => {
  const [splash, setSplash] = useState(!splashShownThisSession());
  const endSplash = useCallback(() => setSplash(false), []);
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter
        basename={import.meta.env.BASE_URL.replace(/\/$/, "")}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <PortfolioProvider>
            <MarketProvider>
              <WatchlistProvider>
                <ChatHistoryProvider>
                <StockDetailProvider>
              <Toaster />
              <Sonner />
              <FirstRunGate>
              <Routes>
                <Route path="/welcome" element={<Welcome />} />
                {/* Public routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                
                {/* Protected routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <FinanceHome />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/finance"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <FinanceHome />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/workspace"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Workspace />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/news"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <News />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/politicians"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Politicians />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                    <Route
                      path="/screener"
                      element={
                        <ProtectedRoute>
                          <AppLayout>
                            <Screener />
                          </AppLayout>
                        </ProtectedRoute>
                      }
                    />
                <Route
                  path="/earnings"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Earnings />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/watchlist"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                            <WatchlistPage />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/portfolio"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Portfolio />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/holdings"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Holdings />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/market"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Market />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/market/:symbol"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <IndexDetail />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/intelligence"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Intelligence />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/optimizer"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Optimizer />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notebook"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Notebook />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/simulation"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Simulation />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Settings />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              </FirstRunGate>
                  <StockDetailPortal />
                  {splash && <SplashScreen onDone={endSplash} />}
                </StockDetailProvider>
                </ChatHistoryProvider>
              </WatchlistProvider>
            </MarketProvider>
          </PortfolioProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

function StockDetailPortal() {
  const { selectedStock, selectedIndex, closeStockDetail } = useStockDetail();
  if (!selectedStock && !selectedIndex) return null;
  return (
    <StockDetailSheet
      stock={selectedStock}
      index={selectedIndex}
      open={!!selectedStock || !!selectedIndex}
      onOpenChange={(open) => {
        if (!open) closeStockDetail();
      }}
    />
  );
}

export default App;
