"""
CL GTM Engine — FastAPI Backend
Sprint 2: Research Engine

Endpoints:
  POST /research/product   → scrape CL page + pull Google Trends for a product
  POST /research/event     → scrape CL + internet for event details + trends
  GET  /competitors        → latest competitor snapshot from store
  POST /competitors/refresh → trigger fresh competitor scrape (run weekly)
  GET  /health             → health check
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncio
import os

from scraper import scrape_cl_product, scrape_cl_event, scrape_competitors
from trends import get_keyword_trends, get_related_queries
from store import load_store, save_snapshot, get_latest_competitor_data

app = FastAPI(title="CL GTM Research Engine", version="2.0.0")

# Allow the React app from Netlify + local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://*.netlify.app",   # all Netlify preview deploys
        os.getenv("FRONTEND_URL", ""),  # set your exact Netlify URL in Railway env vars
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Request Models ───────────────────────────────────────────────────────────

class ProductResearchRequest(BaseModel):
    segment: str                  # e.g. "MBA / CAT"
    product: str                  # e.g. "VARC1000 by Gejo"
    segment_url: str              # e.g. "https://careerlauncher.com/cat-mba"
    city: str                     # e.g. "Delhi / NCR"
    campaign_type: str            # e.g. "Awareness"

class EventResearchRequest(BaseModel):
    event_type: str               # e.g. "workshop"
    event_title: str              # e.g. "Race to 99"
    event_date: Optional[str]     # e.g. "2026-05-10"
    event_desc: Optional[str]
    target_audience: Optional[str]
    city: str
    search_internet: bool = True

# ─── Health Check ─────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "version": "2.0.0"}

# ─── Product Research ─────────────────────────────────────────────────────────

@app.post("/research/product")
async def research_product(req: ProductResearchRequest):
    """
    1. Scrape CL product page for real content
    2. Pull Google Trends for product keywords in target city
    3. Pull related/rising queries
    4. Return everything as structured research context for Claude
    """
    try:
        # Step 1: Scrape CL pages
        cl_data = await scrape_cl_product(req.product, req.segment_url, req.segment)

        # Step 2: Build keyword list from product name + segment
        base_keywords = build_product_keywords(req.product, req.segment)

        # Step 3: Google Trends
        geo_code = city_to_geo(req.city)
        trends_data = get_keyword_trends(base_keywords, geo=geo_code, timeframe="today 3-m")
        related = get_related_queries(base_keywords[0], geo=geo_code)

        # Step 4: Save snapshot to store
        snapshot = {
            "type": "product",
            "product": req.product,
            "segment": req.segment,
            "city": req.city,
            "cl_data": cl_data,
            "trends": trends_data,
            "related_queries": related,
        }
        save_snapshot(snapshot)

        return {
            "success": True,
            "research": {
                "cl_content": cl_data,
                "keyword_trends": trends_data,
                "related_queries": related,
                "top_keywords": extract_top_keywords(trends_data, related),
                "geo": req.city,
                "geo_code": geo_code,
                "research_summary": build_research_summary(cl_data, trends_data, related, req.product, req.city),
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Research failed: {str(e)}")


# ─── Event Research ───────────────────────────────────────────────────────────

@app.post("/research/event")
async def research_event(req: EventResearchRequest):
    """
    1. Scrape CL + internet for event details (if search_internet=True)
    2. Pull Google Trends for event-related keywords
    3. Return structured research for Claude
    """
    try:
        # Step 1: Scrape event details
        event_data = await scrape_cl_event(
            req.event_title,
            search_internet=req.search_internet
        )

        # Step 2: Keywords
        base_keywords = build_event_keywords(req.event_title, req.event_type)
        geo_code = city_to_geo(req.city)
        trends_data = get_keyword_trends(base_keywords, geo=geo_code, timeframe="today 1-m")
        related = get_related_queries(base_keywords[0], geo=geo_code)

        snapshot = {
            "type": "event",
            "event_title": req.event_title,
            "city": req.city,
            "event_data": event_data,
            "trends": trends_data,
            "related_queries": related,
        }
        save_snapshot(snapshot)

        return {
            "success": True,
            "research": {
                "event_content": event_data,
                "keyword_trends": trends_data,
                "related_queries": related,
                "top_keywords": extract_top_keywords(trends_data, related),
                "geo": req.city,
                "geo_code": geo_code,
                "research_summary": build_event_summary(event_data, trends_data, req.event_title, req.city),
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Event research failed: {str(e)}")


# ─── Competitor Data ──────────────────────────────────────────────────────────

@app.get("/competitors")
def get_competitors():
    """Return the latest stored competitor snapshot."""
    data = get_latest_competitor_data()
    return {"success": True, "competitors": data}


@app.post("/competitors/refresh")
async def refresh_competitors():
    """
    Trigger a fresh competitor scrape across all segments.
    Run this weekly (can be scheduled with cron or a task queue).
    """
    try:
        results = await scrape_competitors()
        return {"success": True, "message": f"Scraped {len(results)} competitors", "data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Competitor scrape failed: {str(e)}")


# ─── Helpers ─────────────────────────────────────────────────────────────────

CITY_GEO_MAP = {
    "Delhi / NCR": "IN-DL",
    "Mumbai": "IN-MH",
    "Bangalore": "IN-KA",
    "Chennai": "IN-TN",
    "Pune": "IN-MH",
    "Hyderabad": "IN-TG",
    "Kolkata": "IN-WB",
    "All India": "IN",
}

def city_to_geo(city: str) -> str:
    return CITY_GEO_MAP.get(city, "IN")

def build_product_keywords(product: str, segment: str) -> List[str]:
    """Build a keyword list from product name and segment."""
    segment_keywords = {
        "MBA / CAT": ["CAT preparation", "MBA coaching", "CAT 2026"],
        "CLAT / Law": ["CLAT preparation", "law entrance coaching", "CLAT 2026"],
        "CUET": ["CUET preparation", "CUET coaching", "CUET 2026"],
        "IPM / BBA": ["IPMAT preparation", "IPM coaching", "BBA entrance"],
    }
    base = segment_keywords.get(segment, ["Career Launcher"])
    # Add product-specific keyword
    product_kw = product.replace(" by ", " ").replace(" Online", "").strip()
    return [product_kw] + base[:2]

def build_event_keywords(title: str, event_type: str) -> List[str]:
    type_keywords = {
        "workshop": ["CAT workshop", "MBA strategy session"],
        "webinar": ["CAT webinar", "free MBA webinar"],
        "cdc_mocks": ["CAT mock test", "CDC mock test series"],
        "scholarship": ["CAT scholarship test", "free coaching scholarship"],
    }
    base = type_keywords.get(event_type, ["Career Launcher event"])
    return [title] + base[:2]

def extract_top_keywords(trends_data: dict, related: dict) -> List[str]:
    """Pull the top trending keywords from trends + related queries."""
    keywords = []
    # Top from trends
    if trends_data.get("keywords"):
        keywords.extend(trends_data["keywords"][:3])
    # Top rising from related
    if related.get("rising"):
        keywords.extend([q["query"] for q in related["rising"][:3]])
    return list(dict.fromkeys(keywords))[:6]  # dedupe, max 6

def build_research_summary(cl_data, trends, related, product, city) -> str:
    """Build a plain-text research context string to inject into Claude prompt."""
    lines = [f"=== RESEARCH CONTEXT FOR: {product} in {city} ===\n"]

    if cl_data.get("page_title"):
        lines.append(f"CL PAGE TITLE: {cl_data['page_title']}")
    if cl_data.get("key_features"):
        lines.append(f"KEY FEATURES: {'; '.join(cl_data['key_features'][:5])}")
    if cl_data.get("pricing"):
        lines.append(f"PRICING: {cl_data['pricing']}")
    if cl_data.get("highlights"):
        lines.append(f"HIGHLIGHTS: {'; '.join(cl_data['highlights'][:4])}")

    if trends.get("keywords"):
        lines.append(f"\nTRENDING KEYWORDS (Google Trends, {city}): {', '.join(trends['keywords'][:4])}")
    if related.get("top"):
        lines.append(f"TOP RELATED SEARCHES: {', '.join([q['query'] for q in related['top'][:4]])}")
    if related.get("rising"):
        lines.append(f"RISING SEARCHES: {', '.join([q['query'] for q in related['rising'][:4]])}")

    lines.append("\nINSTRUCTION: Use the above real data to inform every post. Reference actual features, pricing, and trending search terms naturally in the content.")
    return "\n".join(lines)

def build_event_summary(event_data, trends, title, city) -> str:
    lines = [f"=== EVENT RESEARCH CONTEXT: {title} in {city} ===\n"]
    if event_data.get("description"):
        lines.append(f"WHAT WE FOUND: {event_data['description']}")
    if event_data.get("registration_url"):
        lines.append(f"REGISTRATION LINK: {event_data['registration_url']}")
    if event_data.get("past_editions"):
        lines.append(f"PAST EDITIONS: {event_data['past_editions']}")
    if event_data.get("key_facts"):
        lines.append(f"KEY FACTS: {'; '.join(event_data['key_facts'][:4])}")
    if trends.get("keywords"):
        lines.append(f"\nTRENDING KEYWORDS: {', '.join(trends['keywords'][:4])}")
    lines.append("\nINSTRUCTION: Use the above facts to make event content specific and accurate. Include registration links where appropriate.")
    return "\n".join(lines)
