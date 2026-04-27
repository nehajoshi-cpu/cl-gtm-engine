"""
trends.py — CL GTM Research Engine
Google Trends integration using pytrends (unofficial Google Trends API).

pytrends docs: https://github.com/GeneralMills/pytrends
"""

from pytrends.request import TrendReq
from typing import List, Optional
import time

# ─── Pytrends client ─────────────────────────────────────────────────────────
# hl = host language, tz = timezone offset (330 = IST)
def _get_client() -> TrendReq:
    return TrendReq(hl="en-IN", tz=330, timeout=(10, 25), retries=2, backoff_factor=0.5)


def get_keyword_trends(keywords: List[str], geo: str = "IN", timeframe: str = "today 3-m") -> dict:
    """
    Get Google Trends interest over time for a list of keywords.

    Args:
        keywords: List of search terms (max 5 for Google Trends)
        geo: Geographic region code e.g. "IN", "IN-DL", "IN-MH"
        timeframe: Google Trends timeframe string e.g. "today 3-m", "today 1-m", "today 12-m"

    Returns:
        {
          "keywords": [...],          # keywords that had data
          "interest": {               # avg interest score per keyword (0-100)
            "CAT preparation": 87,
            ...
          },
          "trend_direction": {        # "rising", "stable", or "declining"
            "CAT preparation": "rising",
            ...
          },
          "geo": "IN-DL",
          "timeframe": "today 3-m"
        }
    """
    # Google Trends max is 5 keywords
    kws = keywords[:5]

    try:
        pytrends = _get_client()
        pytrends.build_payload(kws, cat=0, timeframe=timeframe, geo=geo, gprop="")

        df = pytrends.interest_over_time()

        if df.empty:
            print(f"[Trends] No data for {kws} in {geo}")
            return _empty_trends(kws, geo, timeframe)

        # Drop the isPartial column if present
        if "isPartial" in df.columns:
            df = df.drop(columns=["isPartial"])

        interest = {}
        trend_direction = {}
        active_keywords = []

        for kw in kws:
            if kw in df.columns:
                series = df[kw]
                avg = int(series.mean())
                if avg > 0:
                    active_keywords.append(kw)
                    interest[kw] = avg
                    # Determine trend direction: compare last 25% vs first 25%
                    n = len(series)
                    quarter = max(1, n // 4)
                    early_avg = series.iloc[:quarter].mean()
                    recent_avg = series.iloc[-quarter:].mean()
                    if recent_avg > early_avg * 1.1:
                        trend_direction[kw] = "rising"
                    elif recent_avg < early_avg * 0.9:
                        trend_direction[kw] = "declining"
                    else:
                        trend_direction[kw] = "stable"

        print(f"[Trends] ✓ Got interest data for {len(active_keywords)} keywords in {geo}")
        return {
            "keywords": active_keywords,
            "interest": interest,
            "trend_direction": trend_direction,
            "geo": geo,
            "timeframe": timeframe,
        }

    except Exception as e:
        print(f"[Trends] Error: {e}")
        return _empty_trends(kws, geo, timeframe)


def get_related_queries(keyword: str, geo: str = "IN") -> dict:
    """
    Get related and rising search queries for a keyword.

    Returns:
        {
          "top": [{"query": "...", "value": 100}, ...],    # top related queries
          "rising": [{"query": "...", "value": "Breakout"}, ...]  # rising queries
        }
    """
    try:
        pytrends = _get_client()
        pytrends.build_payload([keyword], cat=0, timeframe="today 3-m", geo=geo, gprop="")

        related = pytrends.related_queries()

        top = []
        rising = []

        if keyword in related:
            kw_data = related[keyword]

            if kw_data.get("top") is not None and not kw_data["top"].empty:
                for _, row in kw_data["top"].head(6).iterrows():
                    top.append({"query": row["query"], "value": int(row["value"])})

            if kw_data.get("rising") is not None and not kw_data["rising"].empty:
                for _, row in kw_data["rising"].head(6).iterrows():
                    value = row["value"]
                    rising.append({
                        "query": row["query"],
                        "value": str(value) if isinstance(value, str) else int(value)
                    })

        print(f"[Trends] ✓ Related queries: {len(top)} top, {len(rising)} rising for '{keyword}' in {geo}")
        return {"top": top, "rising": rising}

    except Exception as e:
        print(f"[Trends] Related queries error: {e}")
        return {"top": [], "rising": []}


def get_interest_by_region(keyword: str, geo: str = "IN") -> dict:
    """
    Get interest by sub-region (state/city level within India).
    Useful for identifying which cities are most interested in a product.

    Returns:
        {
          "regions": [{"name": "Delhi", "value": 100}, ...]
        }
    """
    try:
        pytrends = _get_client()
        pytrends.build_payload([keyword], cat=0, timeframe="today 3-m", geo=geo, gprop="")

        df = pytrends.interest_by_region(resolution="REGION", inc_low_vol=True, inc_geo_code=False)

        if df.empty:
            return {"regions": []}

        df = df.sort_values(keyword, ascending=False).head(10)
        regions = [{"name": idx, "value": int(row[keyword])} for idx, row in df.iterrows() if row[keyword] > 0]

        print(f"[Trends] ✓ Regional interest: {len(regions)} regions for '{keyword}'")
        return {"regions": regions}

    except Exception as e:
        print(f"[Trends] Regional error: {e}")
        return {"regions": []}


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _empty_trends(keywords: List[str], geo: str, timeframe: str) -> dict:
    return {
        "keywords": keywords,
        "interest": {kw: 0 for kw in keywords},
        "trend_direction": {kw: "unknown" for kw in keywords},
        "geo": geo,
        "timeframe": timeframe,
        "note": "No trend data available — using keywords without trend scores",
    }
