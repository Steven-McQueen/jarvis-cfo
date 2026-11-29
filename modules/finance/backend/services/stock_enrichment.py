"""Fill the fundamentals and period returns that the stored stock row lacks.

FMP's /stable/quote no longer carries P/E or EPS, and the quote importers
write 0 as a placeholder for the 1W/1M/YTD/1Y changes. Every quote refresh
upserts the whole row, so those placeholders keep coming back whatever
database is behind it. This module fills the gaps on the way out of
/api/stock/{ticker}: ratios and profile from FMP, returns from the EOD
history the chart already caches. Results are kept in memory for a while.
"""

import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from typing import Dict, List, Optional

from services.fmp_client import fmp_client
from services.price_history_importer import get_or_fetch_eod

_TTL_SECONDS = 15 * 60
_cache: Dict[str, Dict] = {}

# Trading days back for each period change.
_WINDOWS = {"change1W": 5, "change1M": 21, "change1Y": 252}

_RETURN_FIELDS = ("change1W", "change1M", "changeYTD", "change1Y")
_FUNDAMENTAL_FIELDS = ("peRatio", "eps", "dividendYield", "beta", "grossMargin", "netProfitMargin", "roe")


def _missing(value) -> bool:
    return value is None or value == 0


def _first(rows) -> dict:
    return rows[0] if isinstance(rows, list) and rows and isinstance(rows[0], dict) else {}


def _pct(value) -> Optional[float]:
    """FMP gives ratios as fractions (0.31); the detail endpoint shows percent."""
    return None if value is None else value * 100


def _returns(symbol: str) -> Dict[str, Optional[float]]:
    bars: List[dict] = get_or_fetch_eod(symbol)
    closes = [(str(b.get("bar_time") or "")[:10], b.get("close")) for b in bars if b.get("close")]
    out: Dict[str, Optional[float]] = {}
    if len(closes) < 2:
        return out
    last = closes[-1][1]

    def change(start) -> Optional[float]:
        return ((last - start) / start) * 100.0 if start else None

    for field, n in _WINDOWS.items():
        if len(closes) > n:
            out[field] = change(closes[-1 - n][1])
    year_start = f"{date.today().year}-01-01"
    prior = [c for d, c in closes if d and d < year_start]
    if prior:
        out["changeYTD"] = change(prior[-1])
    return out


def _fundamentals(symbol: str) -> Dict[str, Optional[float]]:
    with ThreadPoolExecutor(max_workers=3) as ex:
        ratios_f = ex.submit(fmp_client.get_ratios, symbol, "annual", 1)
        metrics_f = ex.submit(fmp_client.get_key_metrics, symbol, "annual", 1)
        profile_f = ex.submit(fmp_client.get_company_profile, symbol)
        ratios, metrics, profile = (_first(f.result()) for f in (ratios_f, metrics_f, profile_f))
    return {
        "peRatio": ratios.get("priceToEarningsRatio"),
        "eps": ratios.get("netIncomePerShare"),
        "dividendYield": _pct(ratios.get("dividendYield")),
        "grossMargin": _pct(ratios.get("grossProfitMargin")),
        "netProfitMargin": _pct(ratios.get("netProfitMargin")),
        "roe": _pct(metrics.get("returnOnEquity")),
        "beta": profile.get("beta"),
    }


def _lookup(symbol: str) -> Dict[str, Optional[float]]:
    hit = _cache.get(symbol)
    if hit and time.time() - hit["ts"] < _TTL_SECONDS:
        return hit["data"]
    data: Dict[str, Optional[float]] = {}
    try:
        data.update(_fundamentals(symbol))
    except Exception as e:
        print(f"[STOCK] Fundamentals lookup failed for {symbol}: {e}")
    try:
        data.update(_returns(symbol))
    except Exception as e:
        print(f"[STOCK] Return calculation failed for {symbol}: {e}")
    _cache[symbol] = {"ts": time.time(), "data": data}
    return data


def enrich_detail(detail: dict) -> dict:
    """Fill missing or placeholder fields of a stock_to_detail() response in place."""
    fields = _RETURN_FIELDS + _FUNDAMENTAL_FIELDS
    if not any(_missing(detail.get(f)) for f in fields):
        return detail
    extra = _lookup(detail["ticker"])
    for f in fields:
        if _missing(detail.get(f)) and extra.get(f) is not None:
            detail[f] = extra[f]

    # The live price can make an annual P/E stale; prefer price / EPS when both exist.
    price, eps = detail.get("price"), detail.get("eps")
    if price and eps and eps > 0 and _missing(detail.get("peRatio")):
        detail["peRatio"] = price / eps
    if price and _missing(detail.get("eps")) and detail.get("peRatio"):
        detail["eps"] = price / detail["peRatio"]
    return detail
