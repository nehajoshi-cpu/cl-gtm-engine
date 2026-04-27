"""
store.py — CL GTM Research Engine
Lightweight JSON file store for:
  - Research snapshots (keyword trends per product/event)
  - Competitor scrape history
  - Delta tracking (what changed since last week)
"""

import json
import os
from datetime import datetime, timedelta
from typing import Optional, List
from pathlib import Path

# ─── Storage Paths ────────────────────────────────────────────────────────────
DATA_DIR = Path(__file__).parent / "data"
SNAPSHOTS_FILE = DATA_DIR / "snapshots.json"
COMPETITORS_FILE = DATA_DIR / "competitors.json"
KEYWORDS_FILE = DATA_DIR / "keyword_history.json"

def _ensure_data_dir():
    DATA_DIR.mkdir(exist_ok=True)
    for f in [SNAPSHOTS_FILE, COMPETITORS_FILE, KEYWORDS_FILE]:
        if not f.exists():
            f.write_text(json.dumps([]))

# ─── Snapshots ────────────────────────────────────────────────────────────────

def save_snapshot(snapshot: dict):
    """Save a research snapshot (product or event research result)."""
    _ensure_data_dir()
    snapshot["saved_at"] = datetime.utcnow().isoformat()

    data = _load_json(SNAPSHOTS_FILE)
    data.append(snapshot)

    # Keep last 200 snapshots only
    if len(data) > 200:
        data = data[-200:]

    _save_json(SNAPSHOTS_FILE, data)
    print(f"[Store] ✓ Snapshot saved ({snapshot.get('type', 'unknown')})")


def get_latest_snapshot(product_or_event: str, snapshot_type: str = "product") -> Optional[dict]:
    """Get the most recent snapshot for a product or event."""
    _ensure_data_dir()
    data = _load_json(SNAPSHOTS_FILE)

    matches = [
        s for s in data
        if s.get("type") == snapshot_type and
        (s.get("product") == product_or_event or s.get("event_title") == product_or_event)
    ]

    if not matches:
        return None

    # Return most recent
    return sorted(matches, key=lambda x: x.get("saved_at", ""), reverse=True)[0]


def get_snapshots_for_segment(segment: str) -> List[dict]:
    """Get all snapshots for a given segment."""
    _ensure_data_dir()
    data = _load_json(SNAPSHOTS_FILE)
    return [s for s in data if s.get("segment") == segment]


# ─── Keyword History ──────────────────────────────────────────────────────────

def save_keyword_snapshot(keyword: str, city: str, interest: int, direction: str):
    """
    Save a weekly keyword interest data point.
    Used to track trends over time (e.g. is 'CAT preparation' rising in Delhi?)
    """
    _ensure_data_dir()
    data = _load_json(KEYWORDS_FILE)

    entry = {
        "keyword": keyword,
        "city": city,
        "interest": interest,
        "direction": direction,
        "week": datetime.utcnow().strftime("%Y-W%W"),
        "saved_at": datetime.utcnow().isoformat(),
    }
    data.append(entry)

    # Keep last 1000 entries
    if len(data) > 1000:
        data = data[-1000:]

    _save_json(KEYWORDS_FILE, data)


def get_keyword_history(keyword: str, city: str, weeks: int = 8) -> List[dict]:
    """
    Get keyword interest history for the last N weeks.
    Used to show trend direction in the GTM tool's insights bar.
    """
    _ensure_data_dir()
    data = _load_json(KEYWORDS_FILE)
    cutoff = datetime.utcnow() - timedelta(weeks=weeks)

    return [
        d for d in data
        if d.get("keyword") == keyword
        and d.get("city") == city
        and datetime.fromisoformat(d.get("saved_at", "2000-01-01")) > cutoff
    ]


# ─── Competitor Data ──────────────────────────────────────────────────────────

def save_competitor_snapshot(data: dict):
    """
    Save a full competitor scrape result.
    Structure: { segment: [{ name, url, content_snapshot, offers, key_messages, scraped_at }] }
    """
    _ensure_data_dir()
    history = _load_json(COMPETITORS_FILE)

    entry = {
        "scraped_at": datetime.utcnow().isoformat(),
        "week": datetime.utcnow().strftime("%Y-W%W"),
        "data": data,
    }
    history.append(entry)

    # Keep last 52 weeks (1 year of weekly snapshots)
    if len(history) > 52:
        history = history[-52:]

    _save_json(COMPETITORS_FILE, history)
    print(f"[Store] ✓ Competitor snapshot saved")


def get_latest_competitor_data() -> dict:
    """Return the most recent competitor scrape."""
    _ensure_data_dir()
    history = _load_json(COMPETITORS_FILE)

    if not history:
        return {"note": "No competitor data yet. Run POST /competitors/refresh to scrape."}

    latest = sorted(history, key=lambda x: x.get("scraped_at", ""), reverse=True)[0]
    return {
        "scraped_at": latest["scraped_at"],
        "week": latest["week"],
        "segments": latest["data"],
    }


def get_competitor_delta(segment: str) -> dict:
    """
    Compare the last two competitor snapshots for a segment.
    Returns what changed — new offers, new messaging, new themes.
    Used to power the counter-strategy suggestions.
    """
    _ensure_data_dir()
    history = _load_json(COMPETITORS_FILE)

    if len(history) < 2:
        return {"note": "Need at least 2 snapshots to compute delta. Run refresh weekly."}

    latest = history[-1]["data"].get(segment, [])
    previous = history[-2]["data"].get(segment, [])

    deltas = []
    for curr in latest:
        name = curr.get("name")
        prev = next((p for p in previous if p.get("name") == name), None)

        if not prev:
            deltas.append({"competitor": name, "change": "new_entry", "detail": "Competitor added to tracking"})
            continue

        # Check for new offers
        curr_offers = set(curr.get("offers", []))
        prev_offers = set(prev.get("offers", []))
        new_offers = curr_offers - prev_offers
        if new_offers:
            deltas.append({"competitor": name, "change": "new_offer", "detail": list(new_offers)})

        # Check for new messages
        curr_msgs = set(curr.get("key_messages", []))
        prev_msgs = set(prev.get("key_messages", []))
        new_msgs = curr_msgs - prev_msgs
        if new_msgs:
            deltas.append({"competitor": name, "change": "new_message", "detail": list(new_msgs)})

    return {
        "segment": segment,
        "period": f"{history[-2]['week']} → {history[-1]['week']}",
        "changes": deltas,
        "total_changes": len(deltas),
    }


# ─── Load all data (for admin/debugging) ─────────────────────────────────────

def load_store() -> dict:
    _ensure_data_dir()
    return {
        "snapshots": len(_load_json(SNAPSHOTS_FILE)),
        "competitor_weeks": len(_load_json(COMPETITORS_FILE)),
        "keyword_entries": len(_load_json(KEYWORDS_FILE)),
        "data_dir": str(DATA_DIR),
    }


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _load_json(path: Path) -> list:
    try:
        return json.loads(path.read_text())
    except:
        return []

def _save_json(path: Path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False))
