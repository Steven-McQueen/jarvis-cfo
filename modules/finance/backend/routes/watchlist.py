"""Watchlist endpoints (/api/watchlist/*)."""

from concurrent.futures import ThreadPoolExecutor, as_completed

import asyncio
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from database import watchlist_store
from database.db_manager import db
from middleware.supabase_auth import get_current_user_id
from services.fmp_client import fmp_client
from services.price_history_importer import compute_return_from_eod

router = APIRouter(prefix="/api/watchlist")


class WatchlistBody(BaseModel):
    tickers: List[str]


def _require_store() -> None:
    if not watchlist_store.is_db_available() or not watchlist_store.ensure_schema():
        raise HTTPException(status_code=503, detail="Watchlist storage is not available (no database)")


@router.get("")
async def get_saved_watchlist(user_id: str = Depends(get_current_user_id)):
    """The signed-in user's saved watchlist.

    ``saved`` is false when they have never saved one (the UI then seeds it).
    """
    _require_store()
    tickers = await asyncio.to_thread(watchlist_store.get_tickers, user_id)
    return {"saved": tickers is not None, "tickers": tickers or []}


@router.put("")
async def put_saved_watchlist(body: WatchlistBody, user_id: str = Depends(get_current_user_id)):
    """Replace the signed-in user's watchlist with the given ordered tickers."""
    _require_store()
    tickers = await asyncio.to_thread(watchlist_store.save_tickers, user_id, body.tickers)
    return {"saved": True, "tickers": tickers}

# In-memory cache for watchlist metrics (TTL 5 min)
_metrics_cache: dict = {}
_METRICS_TTL = 300  # seconds

def _get_cached_metrics(ticker: str) -> dict | None:
    import time
    entry = _metrics_cache.get(ticker)
    if entry and (time.time() - entry["ts"]) < _METRICS_TTL:
        return entry["data"]
    return None


def _fetch_metrics_for_ticker(ticker: str) -> dict:
    """Fetch metrics from DB first, then FMP as fallback. Cache result."""
    import time

    cached = _get_cached_metrics(ticker)
    if cached is not None:
        return cached

    stock = db.get_stock(ticker)

    def _pct(v):
        # FMP returns ratios as fractions (0.31); the page shows percent.
        return None if v is None else v * 100

    name = stock.get("name") if stock else None
    sector = stock.get("sector") if stock else None
    industry = stock.get("industry") if stock else None
    price = stock.get("price") if stock else None
    change_1d = stock.get("change_1d") if stock else None
    pe_ratio = stock.get("pe_ratio") if stock else None
    roe = stock.get("roe") if stock else None
    gross_margin = stock.get("gross_margin") if stock else None
    net_margin = stock.get("net_profit_margin") if stock else None
    beta = stock.get("beta") if stock else None
    volume = stock.get("volume") if stock else None
    market_cap = stock.get("market_cap") if stock else None
    image = None

    # Stored rows outside the S&P 500 store ratios as fractions; S&P rows use percent.
    if stock and not stock.get("is_sp500"):
        roe = _pct(roe)
        gross_margin = _pct(gross_margin)
        net_margin = _pct(net_margin)

    # Stale rows (older than a day) are not trusted for price and change.
    stale = False
    if stock:
        lu = stock.get("last_updated")
        try:
            if isinstance(lu, str):
                lu = datetime.fromisoformat(lu.replace("Z", "+00:00"))
            if lu.tzinfo is None:
                lu = lu.replace(tzinfo=timezone.utc)
            stale = (datetime.now(timezone.utc) - lu) > timedelta(days=1)
        except Exception:
            stale = True

    # Stocks outside the stored universe (e.g. ASML) have no row: take the live quote.
    if not stock or price is None or change_1d is None or stale:
        try:
            q = fmp_client.get_quote(ticker)
            if q:
                name = name or q.get("name")
                if q.get("price"):
                    stored_price = price
                    price = q.get("price")
                    change_1d = q.get("changesPercentage")
                    volume = q.get("volume") or volume
                    market_cap = q.get("marketCap") or market_cap
                    # A stale row's P/E was computed at the old price. Re-derive it
                    # from the stored EPS when there is one; otherwise earnings are
                    # unchanged, so rescale the stored P/E to the live price.
                    eps = stock.get("eps") if stock else None
                    if stale and eps and eps > 0:
                        pe_ratio = price / eps
                    elif stale and pe_ratio and stored_price:
                        pe_ratio = pe_ratio * price / stored_price
        except Exception as e:
            print(f"[WATCHLIST] quote fallback error for {ticker}: {e}")

    # Fill any still-missing ratio from FMP (three small calls, run in parallel).
    def _profile():
        return fmp_client.get_company_profile(ticker)

    def _metrics():
        return fmp_client.get_key_metrics(ticker, period="annual", limit=1)

    def _ratios():
        return fmp_client.get_ratios(ticker, period="annual", limit=1)

    need_ratios = None in (pe_ratio, gross_margin, net_margin)
    jobs = {"profile": _profile}
    if roe is None:
        jobs["metrics"] = _metrics
    if need_ratios:
        jobs["ratios"] = _ratios
    out = {}
    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = {k: ex.submit(f) for k, f in jobs.items()}
        for k, f in futs.items():
            try:
                out[k] = f.result()
            except Exception as e:
                print(f"[WATCHLIST] FMP {k} error for {ticker}: {e}")
    prof = (out.get("profile") or [None])[0] or {}
    name = name or prof.get("companyName")
    sector = sector or prof.get("sector")
    industry = industry or prof.get("industry")
    image = prof.get("image")
    beta = beta if beta is not None else prof.get("beta")
    volume = volume or prof.get("averageVolume") or prof.get("volAvg")
    market_cap = market_cap or prof.get("marketCap") or prof.get("mktCap")
    price = price if price is not None else prof.get("price")
    met = (out.get("metrics") or [None])[0] or {}
    if roe is None:
        roe = _pct(met.get("returnOnEquity"))
    rat = (out.get("ratios") or [None])[0] or {}
    if gross_margin is None:
        gross_margin = _pct(rat.get("grossProfitMargin"))
    if net_margin is None:
        net_margin = _pct(rat.get("netProfitMargin"))
    if pe_ratio is None:
        pe_ratio = rat.get("priceToEarningsRatio")

    change_1w = compute_return_from_eod(ticker, window_days=7)

    result = {
        "ticker": ticker,
        "name": name or ticker,
        "sector": sector,
        "industry": industry,
        "image": image,
        "change1D": change_1d,
        "change1W": change_1w,
        "price": price,
        "marketCap": market_cap,
        "peRatio": pe_ratio,
        "roe": roe,
        "grossMargin": gross_margin,
        "netMargin": net_margin,
        "netProfitMargin": net_margin,
        "beta": beta,
        "volume": volume,
    }

    _metrics_cache[ticker] = {"ts": time.time(), "data": result}
    return result


@router.get("/prices")
def get_watchlist_prices(tickers: str):
    """Return current price, metrics, and 1W return for provided tickers (CSV).

    Uses concurrent fetching for all tickers in parallel for fast response.
    """
    try:
        if not tickers:
            return []
        ticker_list = [t.strip().upper() for t in tickers.split(",") if t.strip()]

        # Fetch all tickers concurrently
        results = []
        with ThreadPoolExecutor(max_workers=max(1, min(len(ticker_list), 8))) as executor:
            future_to_ticker = {
                executor.submit(_fetch_metrics_for_ticker, t): t
                for t in ticker_list
            }
            for future in as_completed(future_to_ticker):
                try:
                    results.append(future.result())
                except Exception as e:
                    t = future_to_ticker[future]
                    print(f"[WATCHLIST] Error fetching {t}: {e}")
                    results.append({"ticker": t, "name": t, "error": True})

        # Preserve original order
        order = {t: i for i, t in enumerate(ticker_list)}
        results.sort(key=lambda r: order.get(r["ticker"], 999))

        return results
    except Exception as exc:
        print(f"Error in get_watchlist_prices: {exc}")
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/search")
def search_watchlist_symbols(q: str, limit: int = 10):
    """Find any listed stock (not only the S&P 500) to add to the watchlist."""
    q = q.strip()
    if not q:
        return []
    found: list = []
    try:
        for r in db.search_symbols(q, limit=limit):
            found.append({"ticker": r.get("ticker"), "name": r.get("name")})
    except Exception as e:
        print(f"[WATCHLIST] symbol search error: {e}")
    if len(found) < limit:
        try:
            seen = {f["ticker"] for f in found}
            for r in fmp_client.search_symbol(q, limit=limit):
                sym = r.get("symbol")
                if sym and sym not in seen:
                    found.append({"ticker": sym, "name": r.get("name")})
        except Exception as e:
            print(f"[WATCHLIST] FMP search error: {e}")
    return found[:limit]
