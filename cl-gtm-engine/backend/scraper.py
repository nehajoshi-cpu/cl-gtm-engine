"""
scraper.py — CL GTM Research Engine
Scrapes Career Launcher product/event pages and competitor social pages.

Libraries used:
  - requests + BeautifulSoup for HTML scraping
  - aiohttp for async fetching
"""

import asyncio
import aiohttp
import requests
from bs4 import BeautifulSoup
from typing import Optional
import re
import json
from datetime import datetime

# ─── Headers to avoid bot blocking ───────────────────────────────────────────
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}

# ─── CL Product Pages ─────────────────────────────────────────────────────────

# Map product names to their known URLs on CL's website
PRODUCT_URL_MAP = {
    "VARC1000 by Gejo": "https://www.careerlauncher.com/cat-mba/varc1000/",
    "BLACKI Batch": "https://www.careerlauncher.com/cat-mba/blacki-batch/",
    "CAT Online Coaching 2026": "https://www.careerlauncher.com/cat-mba/online-classes/",
    "CAT Night Classes": "https://www.careerlauncher.com/cat-mba/online-classes/",
    "MBA Online Classes 2026": "https://www.careerlauncher.com/cat-mba/mba-online-classes/",
    "CAT Crash Course 2025": "https://www.careerlauncher.com/cat-mba/online-crash-course/",
    "MBA Self-Paced Programs": "https://www.careerlauncher.com/cat-mba/self-paced-courses/",
    "CAT Test Series": "https://www.careerlauncher.com/cat-mba/",
    "CLAT 2026 Plus Online": "https://www.careerlauncher.com/clat/",
    "LAW 2026 Premium Online": "https://www.careerlauncher.com/clat/",
    "CLAT 2026 Retakers Program": "https://www.careerlauncher.com/clat/",
    "LAW 2026 Retakers Program": "https://www.careerlauncher.com/clat/",
    "LST Plus (Classroom)": "https://www.careerlauncher.com/clat/",
    "LST Express Online": "https://www.careerlauncher.com/clat/",
    "CLAT 2026 Test Series": "https://www.careerlauncher.com/clat/test-series/",
    "LAW 2026 Test Series": "https://www.careerlauncher.com/clat/",
    "LR Nuggets for CLAT & AILET": "https://www.careerlauncher.com/clat/",
    "CUET 2026 Online": "https://www.careerlauncher.com/cuet/online-classes/",
    "Boards + CUET 2026 Online": "https://www.careerlauncher.com/cuet/online-classes/",
    "CUET 2026 Crash Course": "https://www.careerlauncher.com/cuet/express-online/",
    "CUET Self-Paced Program 2026": "https://www.careerlauncher.com/cuet/self-paced-program/",
    "CUET 2026 Test Series": "https://www.careerlauncher.com/cuet/test-series/",
    "IPM/BBA 2026 Online Coaching": "https://www.careerlauncher.com/ipm/",
    "IPM Classroom Coaching 2026": "https://www.careerlauncher.com/ipm/classroom/",
    "IPMAT Test Series": "https://www.careerlauncher.com/ipm/",
}

async def scrape_cl_product(product: str, segment_url: str, segment: str) -> dict:
    """
    Scrape Career Launcher's product page for a given product.
    Returns structured data: title, features, pricing, highlights, raw text.
    """
    url = PRODUCT_URL_MAP.get(product, segment_url)
    print(f"[Scraper] Fetching CL page: {url}")

    try:
        async with aiohttp.ClientSession(headers=HEADERS) as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=15)) as resp:
                if resp.status != 200:
                    print(f"[Scraper] HTTP {resp.status} for {url}")
                    return _empty_cl_data(product)
                html = await resp.text()

        soup = BeautifulSoup(html, "html.parser")

        # Remove nav, footer, scripts
        for tag in soup(["nav", "footer", "script", "style", "header"]):
            tag.decompose()

        data = {
            "source_url": url,
            "product": product,
            "page_title": _get_title(soup),
            "key_features": _extract_features(soup),
            "pricing": _extract_pricing(soup, html),
            "highlights": _extract_highlights(soup),
            "exam_dates": _extract_exam_dates(soup, html),
            "testimonials": _extract_testimonials(soup),
            "raw_text": _get_clean_text(soup)[:3000],  # cap at 3000 chars
            "scraped_at": datetime.utcnow().isoformat(),
        }
        print(f"[Scraper] ✓ Got {len(data['raw_text'])} chars from {url}")
        return data

    except Exception as e:
        print(f"[Scraper] Error scraping {url}: {e}")
        return _empty_cl_data(product)


async def scrape_cl_event(event_title: str, search_internet: bool = True) -> dict:
    """
    Search for a CL event by title. Tries CL's website first, then Google if needed.
    """
    print(f"[Scraper] Searching for event: {event_title}")
    results = {
        "event_title": event_title,
        "description": "",
        "registration_url": "",
        "past_editions": "",
        "key_facts": [],
        "raw_text": "",
        "scraped_at": datetime.utcnow().isoformat(),
    }

    if not search_internet:
        return results

    try:
        # Search Google for the event
        search_url = f"https://www.google.com/search?q={event_title.replace(' ', '+')}+Career+Launcher+site:careerlauncher.com"
        async with aiohttp.ClientSession(headers=HEADERS) as session:
            async with session.get(search_url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                html = await resp.text()

        soup = BeautifulSoup(html, "html.parser")

        # Extract result snippets
        snippets = []
        for el in soup.select(".VwiC3b, .st, .aCOpRe"):
            text = el.get_text(strip=True)
            if text and len(text) > 30:
                snippets.append(text)

        # Extract any CL URLs found
        cl_urls = []
        for a in soup.find_all("a", href=True):
            href = a["href"]
            if "careerlauncher.com" in href and "url?q=" in href:
                clean = href.split("url?q=")[1].split("&")[0]
                cl_urls.append(clean)

        results["key_facts"] = snippets[:6]
        results["raw_text"] = " ".join(snippets)[:2000]

        # If we found a CL page, scrape it directly
        if cl_urls:
            results["registration_url"] = cl_urls[0]
            page_data = await _fetch_page(cl_urls[0])
            if page_data:
                results["description"] = page_data[:500]
                results["raw_text"] = page_data[:2000]

        print(f"[Scraper] ✓ Event search returned {len(snippets)} snippets")
        return results

    except Exception as e:
        print(f"[Scraper] Event search error: {e}")
        return results


# ─── Competitor Scraping ──────────────────────────────────────────────────────

COMPETITORS = {
    "MBA / CAT": [
        {"name": "MBA Wallah", "url": "https://www.youtube.com/@MBAWallah", "type": "youtube"},
        {"name": "Unacademy CAT", "url": "https://unacademy.com/goal/cat/CATGM", "type": "web"},
        {"name": "2IIM CAT", "url": "https://www.2iim.com/", "type": "web"},
        {"name": "MBA-Rodha", "url": "https://www.youtube.com/@MBARodha", "type": "youtube"},
    ],
    "CLAT / Law": [
        {"name": "Law Wallah", "url": "https://www.youtube.com/@LawWallah", "type": "youtube"},
        {"name": "Legal Edge", "url": "https://legaledge.in/", "type": "web"},
        {"name": "Law Prep Tutorial", "url": "https://www.lawpreptutorial.com/", "type": "web"},
    ],
    "CUET": [
        {"name": "CUET Wallah", "url": "https://www.youtube.com/@CUETWallah", "type": "youtube"},
        {"name": "SuperGrads CUET", "url": "https://supergrads.in/cuet", "type": "web"},
    ],
    "IPM / BBA": [
        {"name": "IPMAT Wallah", "url": "https://www.youtube.com/@IPMATWallah", "type": "youtube"},
        {"name": "SuperGrads IPMAT", "url": "https://supergrads.in/ipmat", "type": "web"},
        {"name": "AfterBoards", "url": "https://afterboards.com/", "type": "web"},
    ],
}

async def scrape_competitors() -> dict:
    """
    Scrape all competitor pages. Returns structured data per segment.
    Saves to the data store.
    """
    from store import save_competitor_snapshot

    all_results = {}
    print(f"[Scraper] Starting competitor scrape for {sum(len(v) for v in COMPETITORS.values())} competitors")

    for segment, comps in COMPETITORS.items():
        segment_results = []
        for comp in comps:
            try:
                print(f"[Scraper] Scraping competitor: {comp['name']}")
                page_text = await _fetch_page(comp["url"])
                segment_results.append({
                    "name": comp["name"],
                    "url": comp["url"],
                    "type": comp["type"],
                    "content_snapshot": page_text[:1500] if page_text else "",
                    "scraped_at": datetime.utcnow().isoformat(),
                    "offers": _extract_offers(page_text or ""),
                    "key_messages": _extract_key_messages(page_text or ""),
                })
                await asyncio.sleep(1.5)  # polite delay between requests
            except Exception as e:
                print(f"[Scraper] Error scraping {comp['name']}: {e}")
                segment_results.append({
                    "name": comp["name"],
                    "url": comp["url"],
                    "error": str(e),
                    "scraped_at": datetime.utcnow().isoformat(),
                })

        all_results[segment] = segment_results

    save_competitor_snapshot(all_results)
    print(f"[Scraper] ✓ Competitor scrape complete")
    return all_results


# ─── Helpers ─────────────────────────────────────────────────────────────────

async def _fetch_page(url: str) -> Optional[str]:
    """Fetch a page and return clean text."""
    try:
        async with aiohttp.ClientSession(headers=HEADERS) as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=12)) as resp:
                if resp.status != 200:
                    return None
                html = await resp.text()
        soup = BeautifulSoup(html, "html.parser")
        for tag in soup(["nav", "footer", "script", "style"]):
            tag.decompose()
        return _get_clean_text(soup)[:2000]
    except:
        return None

def _get_title(soup) -> str:
    title = soup.find("title")
    h1 = soup.find("h1")
    return (title.get_text(strip=True) if title else "") or (h1.get_text(strip=True) if h1 else "")

def _get_clean_text(soup) -> str:
    text = soup.get_text(separator=" ", strip=True)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def _extract_features(soup) -> list:
    """Extract bullet-point features from the page."""
    features = []
    for li in soup.find_all("li"):
        text = li.get_text(strip=True)
        if 20 < len(text) < 200 and not any(skip in text.lower() for skip in ["cookie", "privacy", "login", "sign up"]):
            features.append(text)
    return features[:8]

def _extract_pricing(soup, html: str) -> str:
    """Try to find pricing mentions."""
    # Look for rupee symbol patterns
    price_patterns = re.findall(r'(?:Rs\.?|₹|INR)\s*[\d,]+', html)
    if price_patterns:
        return " | ".join(list(dict.fromkeys(price_patterns))[:4])
    return ""

def _extract_highlights(soup) -> list:
    """Extract h2/h3 headings as highlights."""
    highlights = []
    for tag in soup.find_all(["h2", "h3"]):
        text = tag.get_text(strip=True)
        if 10 < len(text) < 150:
            highlights.append(text)
    return highlights[:6]

def _extract_exam_dates(soup, html: str) -> list:
    """Find mentions of exam dates."""
    date_patterns = re.findall(
        r'(?:CAT|CLAT|CUET|IPMAT|AILET)\s+\d{4}[^\.\n]{0,60}(?:November|December|May|June|July|August|2025|2026)',
        html, re.IGNORECASE
    )
    return list(dict.fromkeys(date_patterns))[:3]

def _extract_testimonials(soup) -> list:
    """Extract student testimonial snippets."""
    testimonials = []
    # Look for blockquotes or common testimonial class patterns
    for el in soup.find_all(["blockquote", "q"]):
        text = el.get_text(strip=True)
        if 30 < len(text) < 300:
            testimonials.append(text)
    return testimonials[:3]

def _extract_offers(text: str) -> list:
    """Find discount/offer mentions in competitor pages."""
    offers = re.findall(
        r'(?:free|discount|off|scholarship|₹[\d,]+|Rs\.?\s*[\d,]+)[^\.\n]{0,80}',
        text, re.IGNORECASE
    )
    return list(dict.fromkeys(offers))[:4]

def _extract_key_messages(text: str) -> list:
    """Extract key marketing messages from competitor pages."""
    # Look for short punchy sentences (likely headlines/taglines)
    sentences = re.split(r'[.!?]', text)
    messages = []
    for s in sentences:
        s = s.strip()
        if 15 < len(s) < 100 and any(word in s.lower() for word in ["best", "top", "rank", "crack", "success", "result", "free", "expert"]):
            messages.append(s)
    return messages[:5]

def _empty_cl_data(product: str) -> dict:
    return {
        "source_url": "",
        "product": product,
        "page_title": product,
        "key_features": [],
        "pricing": "",
        "highlights": [],
        "exam_dates": [],
        "testimonials": [],
        "raw_text": "",
        "scraped_at": datetime.utcnow().isoformat(),
        "error": "Could not scrape page",
    }
