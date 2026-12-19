#!/usr/bin/env python3
"""
JalalOnChain hourly data sync.

Runs inside GitHub Actions (real internet access, no external secrets needed
for git itself — GitHub provides GITHUB_TOKEN automatically). Responsibilities:

1. Pull crypto news, hack alerts and government/regulatory enforcement actions
   from RSS feeds and a couple of best-effort scrapes, de-duplicate with
   stable content-hash IDs, and write data/news.json.
2. Pull new token launches that crossed a market-cap threshold, Solana first
   (pump.fun plus other launchpads found through DexScreener), with checks
   on pair age, liquidity and market cap, and write data/launches.json.
3. Pull a live top-N coin price snapshot from CoinGecko for the homepage
   price ticker, and write data/prices.json.
4. Pull newly-listed DeFi protocols/entities (by TVL) from DefiLlama, and
   write data/defi.json.
5. Pull large ($100K+) Hyperliquid perp positions and recent large trades for
   the current top accounts on Hyperliquid's own public leaderboard/info API
   (not any third-party wallet-tracking product), and write
   data/hyperliquid.json.
6. Advance the daily knowledge briefing from a pre-written rotating pool.

Every step is defensive: a failing data source is skipped, never fatal —
the workflow should always leave the repo in a valid, up-to-date state.

Note on IDs: every item's id is derived from a stable content hash
(hashlib.md5), never Python's built-in hash(), which is randomized per
process (PYTHONHASHSEED) and would make "already seen" de-duplication fail
across separate runs — that was the cause of the duplicate/tripled entries
seen in earlier versions of this script.
"""

import hashlib
import json
import os
import re
import sys
import time
import traceback
from datetime import datetime, timezone, timedelta
from urllib.parse import urlencode, quote

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
KNOWLEDGE_PATH = os.path.join(DATA_DIR, "knowledge.json")
POOL_PATH = os.path.join(DATA_DIR, "knowledge-pool.json")
STATE_PATH = os.path.join(DATA_DIR, "knowledge-state.json")
NEWS_PATH = os.path.join(DATA_DIR, "news.json")
LAUNCHES_PATH = os.path.join(DATA_DIR, "launches.json")
PRICES_PATH = os.path.join(DATA_DIR, "prices.json")
DEFI_PATH = os.path.join(DATA_DIR, "defi.json")
HYPERLIQUID_PATH = os.path.join(DATA_DIR, "hyperliquid.json")
SENTIMENT_PATH = os.path.join(DATA_DIR, "sentiment.json")
DOMINANCE_PATH = os.path.join(DATA_DIR, "dominance.json")
LEARN_DIR = os.path.join(ROOT, "learn")
SITEMAP_PATH = os.path.join(ROOT, "sitemap.xml")
SITE_URL = "https://jalalonchain.com"

MAX_KNOWLEDGE = 120
UA = "Mozilla/5.0 (compatible; JalalOnChainBot/1.0; +https://github.com/JalalOnChain/jalalonchain)"

STALE_DATE_RE = re.compile(r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}\b", re.I)
AMOUNT_RE = re.compile(r"\$\s?([\d,]+(?:\.\d+)?)\s?(million|billion|m|b|k|thousand)?", re.I)


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_json(path, default):
    try:
        with open(path, "r") as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path, obj):
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")


def stable_id(prefix, *parts):
    """Deterministic short id from stable content — safe across separate
    process runs, unlike Python's randomized built-in hash()."""
    raw = "|".join(str(p) for p in parts).encode("utf-8")
    return prefix + "-" + hashlib.md5(raw).hexdigest()[:12]


def chain_label(c):
    return CHAIN_LABELS.get(c, c.capitalize() if c else "Unknown")


CHAIN_LABELS = {
    "solana": "Solana", "ethereum": "Ethereum", "bsc": "BNB Chain", "base": "Base",
    "robinhood": "Robinhood Chain", "polygon": "Polygon", "arbitrum": "Arbitrum",
    "avalanche": "Avalanche", "blast": "Blast", "sui": "Sui", "ton": "TON",
    "tron": "Tron", "optimism": "Optimism",
}

# --- News & enforcement ------------------------------------------------
# Twitter/X isn't pulled live here: X's API no longer allows free automated
# reading of tweets, and scraping it without login is against their ToS and
# unreliable — so real-time hack/investigator accounts are hand-curated in
# data/twitter-watch.json instead of synced.
#
# CoinDesk and The Block were dropped (too high-frequency/generic), and the
# blockchain-intel firm blogs (Chainalysis, TRM Labs, Merkle Science,
# Elliptic) were dropped per request — their posts were stale/not needed.
# REMOVED_NEWS_SOURCES actively purges any of those already sitting in the
# saved data file, not just future fetches, so old items from them disappear
# on the next sync too. Decrypt fills the coin-specific/market-news slot —
# moderate frequency, and it covers non-crypto tech stories too (it's a
# broader tech-and-crypto outlet), so filter=True keeps only the
# crypto/blockchain-relevant articles from it.
#
# Enforcement coverage beyond the U.S.: OFSI (UK Treasury's sanctions arm),
# the NCA (UK's national law-enforcement agency), the FCA (UK financial
# regulator), Europol (EU-wide seizures/takedowns) and the DFSA (Dubai's
# financial regulator) all publish real RSS/Atom feeds and are filtered the
# same way as DOJ/SEC (title+description checked against CRYPTO_KEYWORDS,
# since most of what these agencies publish isn't crypto-related). OFSI's
# feed is Atom, not RSS, hence "format": "atom" below. Checked but not wired
# in — no clean feed exists, only ad-hoc HTML scraping like OFAC below would
# work: UAE's own sanctions body (EOCN, blocked by robots.txt), FinCEN (RSS
# feed no longer live), Interpol (no official feed), and IRS-CI (crypto-heavy
# seizure press releases, but only monthly HTML listing pages).
MAX_NEWS = 150
MAX_PER_SOURCE_PER_RUN = 4  # anti-spam cap: at most this many new items per source per sync
NEWS_RSS_SOURCES = [
    {"url": "https://www.justice.gov/news/rss?type=press_release&m=1", "source": "U.S. Dept. of Justice", "category": "enforcement", "filter": True},
    {"url": "https://www.sec.gov/enforcement-litigation/litigation-releases/rss", "source": "U.S. SEC Litigation", "category": "enforcement", "filter": True},
    {"url": "https://www.gov.uk/search/news-and-communications.atom?organisations%5B%5D=office-of-financial-sanctions-implementation", "source": "OFSI (UK Treasury)", "category": "enforcement", "filter": True, "format": "atom"},
    {"url": "https://nationalcrimeagency.gov.uk/news?format=feed&type=rss", "source": "UK National Crime Agency", "category": "enforcement", "filter": True},
    {"url": "https://www.fca.org.uk/news/rss.xml", "source": "UK FCA", "category": "enforcement", "filter": True},
    {"url": "https://www.europol.europa.eu/cms/api/rss/news", "source": "Europol", "category": "enforcement", "filter": True},
    {"url": "https://www.dfsa.ae/rss", "source": "DFSA (Dubai)", "category": "enforcement", "filter": True},
    {"url": "https://decrypt.co/feed", "source": "Decrypt", "category": "market-news", "filter": True},
]
REMOVED_NEWS_SOURCES = {"Chainalysis", "TRM Labs", "Merkle Science", "Elliptic", "The Block", "CoinDesk"}
OFAC_URL = "https://ofac.treasury.gov/recent-actions"
CRYPTO_KEYWORDS = [
    "crypto", "cryptocurrency", "bitcoin", "ether", "ethereum", "blockchain",
    "digital asset", "digital currency", "virtual currency", "virtual asset",
    "stablecoin", "defi", "nft", "token", "wallet", "smart contract", "web3",
    "coin offering", "usdt", "usdc", "binance", "coinbase", "solana",
    "hyperliquid", "mining", "exchange hack", "seized", "seizure",
]
MONTHS_RE = r"(January|February|March|April|May|June|July|August|September|October|November|December)"


def is_crypto_relevant(text):
    low = (text or "").lower()
    return any(k in low for k in CRYPTO_KEYWORDS)


TITLE_NORM_RE = re.compile(r"[^a-z0-9]+")


def news_dedupe_key(item):
    """Content-based key (source + normalized title), independent of id.

    Older data written before ids were made deterministic can contain the
    same headline stored multiple times under different ids — this key
    lets a single pass collapse those regardless of when they were saved.
    """
    title_norm = TITLE_NORM_RE.sub(" ", (item.get("title") or "").lower()).strip()[:140]
    return (item.get("source") or "", title_norm)


def dedupe_news(items):
    seen = set()
    out = []
    for it in items:
        key = news_dedupe_key(it)
        if key in seen:
            continue
        seen.add(key)
        out.append(it)
    return out


def strip_html(s):
    try:
        from bs4 import BeautifulSoup
        return BeautifulSoup(s or "", "html.parser").get_text(" ").strip()
    except Exception:
        return re.sub(r"<[^>]+>", " ", s or "").strip()


def parse_rss_date(s):
    try:
        from email.utils import parsedate_to_datetime
        dt = parsedate_to_datetime(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return None


def parse_iso_date(s):
    """Atom feeds (e.g. gov.uk's) use ISO 8601 dates instead of RSS's RFC 822."""
    try:
        dt = datetime.fromisoformat((s or "").strip().replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return None


ATOM_NS = "{http://www.w3.org/2005/Atom}"


def fetch_atom(url):
    out = []
    try:
        import xml.etree.ElementTree as ET
        r = requests.get(url, timeout=20, headers={
            "User-Agent": UA, "Accept": "application/atom+xml, application/xml, text/xml",
        })
        root = ET.fromstring(r.content)
        for entry in root.iter(f"{ATOM_NS}entry"):
            def get(tag):
                el = entry.find(f"{ATOM_NS}{tag}")
                return el.text if el is not None and el.text else ""
            title = get("title").strip()
            if not title:
                continue
            link_el = entry.find(f"{ATOM_NS}link")
            link = (link_el.get("href") or "").strip() if link_el is not None else ""
            published = (get("published") or get("updated")).strip()
            desc = strip_html(get("summary") or get("content"))[:400]
            out.append({"title": title, "link": link, "pubDate": published, "description": desc})
    except Exception:
        traceback.print_exc()
    return out


def fetch_rss(url):
    import xml.etree.ElementTree as ET
    out = []
    try:
        r = requests.get(url, timeout=20, headers={
            "User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml",
        })
        root = ET.fromstring(r.content)
        for item in root.iter("item"):
            def get(tag):
                el = item.find(tag)
                return el.text if el is not None and el.text else ""
            title = get("title").strip()
            link = get("link").strip()
            pub = get("pubDate").strip()
            desc = strip_html(get("description"))[:400]
            if not title:
                continue
            out.append({"title": title, "link": link, "pubDate": pub, "description": desc})
    except Exception:
        traceback.print_exc()
    return out


OFAC_MAX_DAYS_CHECKED = 6  # cap on per-day detail-page fetches per sync run



# ofac.treasury.gov appears to be pickier than DOJ/SEC/etc about non-browser
# traffic — using a real browser UA here (instead of the shared bot UA every
# other source uses fine) to rule that out as the reason OFAC has produced
# zero items so far.
OFAC_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
           "(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36")


def scrape_ofac(existing_ids):
    entries = []
    try:
        from bs4 import BeautifulSoup
        r = requests.get(OFAC_URL, timeout=20, headers={"User-Agent": OFAC_UA, "Accept": "text/html"})
        print(f"ofac: listing fetch status={r.status_code}, {len(r.text)} bytes")
        soup = BeautifulSoup(r.text, "html.parser")
        text = soup.get_text("\n")
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        date_re = re.compile(r"^" + MONTHS_RE + r"\s+\d{1,2},\s*\d{4}$")
        i = 0
        while i < len(lines):
            if date_re.match(lines[i]):
                date_str = lines[i]
                title = lines[i + 1] if i + 1 < len(lines) else ""
                if title and not date_re.match(title):
                    entries.append({"date": date_str, "title": title})
                i += 2
            else:
                i += 1
        print(f"ofac: {len(entries)} dated entries parsed from listing page")
    except Exception:
        traceback.print_exc()

    # OFAC's own RSS feed was retired in Feb 2025, so this listing page (bare
    # date + headline, no body text) is all we get without visiting each
    # action. Checking the headline alone misses most real crypto-relevant
    # actions: designation titles almost never say "crypto" even when the
    # body lists dozens of "Digital Currency Address" wallet entries. Each
    # date's own detail page (ofac.treasury.gov/recent-actions/<YYYYMMDD>)
    # bundles every action announced that day, so group by date and check the
    # full page text instead of just the headline.
    by_date = {}
    order = []
    for entry in entries[:20]:
        d = entry["date"]
        if d not in by_date:
            by_date[d] = []
            order.append(d)
        by_date[d].append(entry["title"])

    items = []
    checked = 0
    for date_str in order:
        titles = by_date[date_str]
        try:
            dt = datetime.strptime(date_str, "%B %d, %Y").replace(tzinfo=timezone.utc)
            iso = dt.strftime("%Y-%m-%dT%H:%M:%SZ")
            slug = dt.strftime("%Y%m%d")
        except Exception:
            iso = now_iso()
            slug = None

        uid = stable_id("ofac", date_str, titles[0][:100])
        if uid in existing_ids:
            continue  # already have this date on file; no need to re-fetch it
        if checked >= OFAC_MAX_DAYS_CHECKED:
            continue  # cap detail-page fetches per run; catches up over later syncs
        checked += 1

        detail_url = f"{OFAC_URL}/{slug}" if slug else OFAC_URL
        body_text = ""
        if slug:
            try:
                dr = requests.get(detail_url, timeout=20, headers={"User-Agent": OFAC_UA, "Accept": "text/html"})
                print(f"ofac: detail fetch for {date_str} status={dr.status_code}, {len(dr.text)} bytes")
                from bs4 import BeautifulSoup as _BS
                body_text = _BS(dr.text, "html.parser").get_text(" ")
            except Exception:
                traceback.print_exc()
            time.sleep(0.2)

        relevant = is_crypto_relevant(body_text) if body_text else any(is_crypto_relevant(t) for t in titles)
        print(f"ofac: {date_str} relevant={relevant}")
        # Every OFAC action gets kept now (not just crypto-relevant ones) so the
        # dedicated OFAC tab is a complete feed of OFAC's actions. Crypto-relevant
        # ones are ALSO tagged "enforcement" so they keep showing in the
        # crypto-focused Enforcement Alerts tab; non-crypto ones only show in
        # the OFAC tab, since Enforcement Alerts is meant to stay crypto-only.
        display_title = titles[0] if len(titles) == 1 else f"{titles[0]} (+{len(titles) - 1} more that day)"
        summary = re.sub(r"\s+", " ", body_text).strip()[:280] if body_text else "Sanctions action listed on OFAC's recent actions page."
        items.append({
            "id": uid, "title": display_title, "source": "OFAC (U.S. Treasury)",
            "category": "enforcement" if relevant else "ofac", "link": detail_url, "publishedAt": iso,
            "fetchedAt": now_iso(), "summary": summary,
        })
        if len(items) >= MAX_PER_SOURCE_PER_RUN:
            break
    return items


BLOCKBEATS_URL = "https://api.theblockbeats.news/v2/rss/newsflash"


def parse_blockbeats_date(s):
    d = parse_rss_date(s)
    if d:
        return d
    try:
        dt = datetime.strptime((s or "").strip(), "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return None


def fetch_blockbeats_news(existing_ids):
    """BlockBeats' public newsflash feed, English. Their own docs describe this
    endpoint as RSS/XML selected via a "language" header, but the same URL has
    also been observed returning a JSON envelope instead — this sandbox can't
    reach the host directly to confirm which one GitHub's runner will actually
    see, so both response shapes are handled defensively. A parsing miss here
    just means 0 BlockBeats items for this run, not a broken sync — every other
    source is untouched either way."""
    entries = []
    try:
        r = requests.get(BLOCKBEATS_URL, timeout=20, headers={
            "User-Agent": UA, "language": "en",
            "Accept": "application/rss+xml, application/xml, text/xml, application/json",
        })
        ctype = (r.headers.get("content-type") or "").lower()
        if "json" in ctype:
            data = r.json()
            rows = data.get("data") if isinstance(data, dict) else data
            if isinstance(rows, dict):
                rows = rows.get("list") or rows.get("items") or []
            for row in (rows or []):
                if not isinstance(row, dict):
                    continue
                title = (row.get("title") or "").strip()
                if not title:
                    continue
                entries.append({
                    "title": title,
                    "link": row.get("link") or row.get("url") or "",
                    "pubDate": row.get("create_time") or row.get("pub_time") or row.get("published_at") or "",
                    "description": strip_html(row.get("content") or row.get("description") or "")[:400],
                })
        else:
            import xml.etree.ElementTree as ET
            root = ET.fromstring(r.content)
            for item in root.iter("item"):
                def get(tag):
                    el = item.find(tag)
                    return el.text if el is not None and el.text else ""
                title = get("title").strip()
                if not title:
                    continue
                entries.append({
                    "title": title, "link": get("link").strip(),
                    "pubDate": get("pubDate").strip(),
                    "description": strip_html(get("description"))[:400],
                })
    except Exception:
        traceback.print_exc()

    items = []
    for e in entries:
        uid = stable_id("news", "BlockBeats", e["title"][:120])
        if uid in existing_ids:
            continue
        items.append({
            "id": uid, "title": e["title"], "source": "BlockBeats",
            "category": "market-news", "link": e["link"],
            "publishedAt": parse_blockbeats_date(e["pubDate"]) or now_iso(),
            "fetchedAt": now_iso(), "summary": e["description"][:280],
        })
        if len(items) >= MAX_PER_SOURCE_PER_RUN:
            break
    return items


def sync_news():
    current = load_json(NEWS_PATH, {"updatedAt": None, "items": []})
    items = current.get("items", [])
    # Actively purge any already-saved items from sources we no longer want,
    # not just skip fetching new ones from them.
    purged = len(items)
    items = [n for n in items if n.get("source") not in REMOVED_NEWS_SOURCES]
    purged -= len(items)
    if purged:
        print(f"news: purged {purged} item(s) from removed sources")
    existing_ids = {n.get("id") for n in items}
    new_items = []

    for cfg in NEWS_RSS_SOURCES:
        is_atom = cfg.get("format") == "atom"
        try:
            entries = fetch_atom(cfg["url"]) if is_atom else fetch_rss(cfg["url"])
        except Exception:
            traceback.print_exc()
            entries = []
        added_for_source = 0
        for e in entries:
            if added_for_source >= MAX_PER_SOURCE_PER_RUN:
                break
            haystack = e["title"] + " " + e["description"]
            if cfg.get("filter") and not is_crypto_relevant(haystack):
                continue
            uid = stable_id("news", cfg["source"], e["title"][:120])
            if uid in existing_ids or uid in {n["id"] for n in new_items}:
                continue
            published = parse_iso_date(e["pubDate"]) if is_atom else parse_rss_date(e["pubDate"])
            new_items.append({
                "id": uid, "title": e["title"], "source": cfg["source"],
                "category": cfg["category"], "link": e["link"],
                "publishedAt": published or now_iso(),
                "fetchedAt": now_iso(), "summary": e["description"][:280],
            })
            added_for_source += 1
        time.sleep(0.3)

    try:
        new_items += fetch_blockbeats_news(existing_ids | {n["id"] for n in new_items})
    except Exception:
        traceback.print_exc()

    try:
        new_items += scrape_ofac(existing_ids | {n["id"] for n in new_items})
    except Exception:
        traceback.print_exc()

    items = new_items + items
    items.sort(key=lambda n: n.get("publishedAt") or n.get("fetchedAt") or "", reverse=True)
    before = len(items)
    items = dedupe_news(items)
    items = items[:MAX_NEWS]
    save_json(NEWS_PATH, {"updatedAt": now_iso(), "items": items})
    print(f"news: {len(new_items)} new, {before - len(items)} duplicate(s) collapsed, {len(items)} total")


# --- New token launches ($1M+ market cap, Solana first) ------------------
# Note: crossing $1M once doesn't mean staying there — pump.fun tokens in
# particular routinely crash back to near-zero within hours. sync_launches()
# refreshes (or drops) every already-saved item every run, in addition to
# discovering new ones.
#
# Data-quality rules (added Oct 2026 after Robinhood Chain tokenized-stock
# listings showed market caps in the trillions):
#   * Robinhood Chain is excluded entirely.
#   * A DexScreener token only counts if its first trading pair is at most
#     LAUNCH_MAX_AGE_DAYS old, so old tokens that just refreshed their
#     DexScreener profile don't show up as "new".
#   * Its biggest pool needs at least LAUNCH_MIN_LIQ_USD of liquidity, and the
#     market cap can't be more than LAUNCH_MAX_MC_TO_LIQ times that liquidity.
#   * Anything above LAUNCH_MAX_MC_USD is treated as bad data and skipped.
#   * Solana fills most of the list; other chains are capped at
#     LAUNCH_NON_SOLANA_MAX combined.
MAX_LAUNCHES = 80
LAUNCH_MIN_USD = 1_000_000
LAUNCH_MAX_AGE_DAYS = 30
DELIST_BELOW_USD = 300_000   # confirmed current cap below this -> drop it (well under the $1M entry bar, so it doesn't flicker in/out right at the boundary)
LAUNCH_STALE_MAX_DAYS = 14   # hard cap for items we couldn't actively re-confirm
LAUNCH_MIN_LIQ_USD = 50_000
LAUNCH_MAX_MC_TO_LIQ = 100
LAUNCH_MAX_MC_USD = 5_000_000_000
LAUNCH_NON_SOLANA_MAX = 10
LAUNCH_EXCLUDED_CHAINS = {"robinhood"}
PUMPFUN_URL = "https://frontend-api-v3.pump.fun/coins?offset=0&limit=50&sort=market_cap&order=DESC&includeNsfw=false"
PUMPFUN_COIN_URL = "https://frontend-api-v3.pump.fun/coins/{mint}"
# DexScreener feeds of recently promoted tokens. Each entry carries chainId +
# tokenAddress; market cap, liquidity and pair age come from the pairs lookup.
DEXSCREENER_FEED_URLS = [
    "https://api.dexscreener.com/token-profiles/latest/v1",
    "https://api.dexscreener.com/token-boosts/latest/v1",
    "https://api.dexscreener.com/token-boosts/top/v1",
]
DEXSCREENER_PAIR_URL = "https://api.dexscreener.com/tokens/v1/{chain}/{addresses}"


def _is_excluded_launch(it):
    return (it.get("chainId") or "") in LAUNCH_EXCLUDED_CHAINS or it.get("chain") == "Robinhood Chain"


def _solana_launchpad(addr):
    """pump.fun and bonk.fun mint vanity addresses ending in 'pump' / 'bonk',
    which is the most reliable way to tell the launchpad apart without an
    extra API call per token."""
    a = addr or ""
    if a.endswith("pump"):
        return "pump.fun"
    if a.endswith("bonk"):
        return "bonk.fun"
    return None


def _launch_platform(chain, addr):
    if chain == "solana":
        pad = _solana_launchpad(addr)
        return "Solana · " + pad if pad else "Solana"
    return chain_label(chain)


def _age_ok(created_iso):
    if not created_iso:
        return True  # unknown age — the staleness cutoff handles these
    cutoff = (datetime.now(timezone.utc) - timedelta(days=LAUNCH_MAX_AGE_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return created_iso >= cutoff


def _summarize_pairs(pairs):
    """DexScreener returns one row per trading pair, so a token can appear
    several times. Collapse them per token: market cap and liquidity from its
    deepest pool, age from its oldest pool."""
    by_token = {}
    for pr in pairs:
        try:
            base = pr.get("baseToken") or {}
            addr = base.get("address") or ""
            if not addr:
                continue
            liq = float((pr.get("liquidity") or {}).get("usd") or 0)
            mc = float(pr.get("marketCap") or pr.get("fdv") or 0)
            created = pr.get("pairCreatedAt")
            key = addr.lower()
            t = by_token.get(key)
            if t is None:
                t = by_token[key] = {"address": addr, "name": base.get("name") or base.get("symbol") or "Unknown",
                                     "symbol": base.get("symbol") or "", "chain": pr.get("chainId") or "",
                                     "liq": -1, "mc": 0, "url": "", "created_ms": None}
            if liq > t["liq"]:
                t["liq"], t["mc"], t["url"] = liq, mc, pr.get("url") or t["url"]
            if created and (t["created_ms"] is None or int(created) < t["created_ms"]):
                t["created_ms"] = int(created)
        except Exception:
            continue
    for t in by_token.values():
        t["createdAt"] = (datetime.fromtimestamp(t["created_ms"] / 1000, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                          if t["created_ms"] else None)
    return by_token


def _numbers_trustworthy(mc, liq):
    """True when a DexScreener market cap looks real: enough liquidity behind
    it, a sane cap-to-liquidity ratio, and not absurdly large for a new token."""
    if mc <= 0 or mc > LAUNCH_MAX_MC_USD:
        return False
    if liq < LAUNCH_MIN_LIQ_USD:
        return False
    return mc <= liq * LAUNCH_MAX_MC_TO_LIQ


def refresh_pumpfun_items(items):
    """Re-check each saved pump.fun token's current market cap. Confirmed
    crashes (or a 404 — the coin's gone) get dropped; a request that just
    fails (timeout, etc) leaves the old record untouched rather than guessing."""
    kept = []
    dropped = 0
    for it in items:
        mint = it.get("address")
        if not mint:
            kept.append(it)
            continue
        try:
            r = requests.get(PUMPFUN_COIN_URL.format(mint=mint), timeout=15, headers={"User-Agent": UA})
            if r.status_code == 404:
                dropped += 1
                time.sleep(0.1)
                continue
            data = r.json()
            mc = float(data.get("usd_market_cap") or data.get("market_cap_usd") or 0)
            if mc <= 0:
                kept.append(it)  # couldn't confirm a live figure — keep the old value
            elif mc < DELIST_BELOW_USD or mc > LAUNCH_MAX_MC_USD:
                dropped += 1
            else:
                it = dict(it)
                it["marketCapUsd"] = round(mc, 2)
                it["chainId"] = "solana"
                it["platform"] = "Solana · pump.fun"
                it["fetchedAt"] = now_iso()
                kept.append(it)
        except Exception:
            kept.append(it)
        time.sleep(0.1)
    if dropped:
        print(f"launches: {dropped} pump.fun token(s) dropped (crashed or implausible cap)")
    return kept


def _fetch_pairs(chain, addrs):
    """Yields DexScreener pair rows for up to 30 addresses per request.
    Addresses are sent exactly as stored: Solana addresses are case-sensitive."""
    for i in range(0, len(addrs), 30):
        batch = addrs[i:i + 30]
        url = DEXSCREENER_PAIR_URL.format(chain=chain, addresses=",".join(batch))
        try:
            r = requests.get(url, timeout=20, headers={"User-Agent": UA})
            pairs = r.json()
            if isinstance(pairs, list):
                yield pairs
        except Exception:
            pass
        time.sleep(0.25)


def refresh_dexscreener_items(items):
    """Re-check each saved DexScreener-sourced token, batched by chain.
    Confirmed crashes, untrustworthy numbers and tokens that are no longer new
    get dropped; anything DexScreener didn't answer for this run keeps its
    last-known record — the staleness cutoff clears it out eventually."""
    by_chain = {}
    kept = []
    for it in items:
        chain, addr = it.get("chainId"), it.get("address")
        if chain and addr:
            by_chain.setdefault(chain, {})[addr.lower()] = it
        else:
            kept.append(it)  # no chainId on record (older item) — can't batch-refresh this one

    dropped = 0
    for chain, by_addr in by_chain.items():
        confirmed = set()
        for pairs in _fetch_pairs(chain, [it["address"] for it in by_addr.values()]):
            for key, t in _summarize_pairs(pairs).items():
                if key not in by_addr or key in confirmed:
                    continue
                confirmed.add(key)
                created = t["createdAt"] or by_addr[key].get("createdAt")
                if t["mc"] < DELIST_BELOW_USD or not _numbers_trustworthy(t["mc"], t["liq"]) or not _age_ok(created):
                    dropped += 1
                    continue
                it = dict(by_addr[key])
                it["marketCapUsd"] = round(t["mc"], 2)
                it["liquidityUsd"] = round(t["liq"], 2)
                it["createdAt"] = created
                it["platform"] = _launch_platform(chain, it.get("address"))
                it["fetchedAt"] = now_iso()
                kept.append(it)
        for key, it in by_addr.items():
            if key not in confirmed:
                kept.append(it)  # unconfirmed this run — keep as-is, let the age cutoff handle it eventually
    if dropped:
        print(f"launches: {dropped} DexScreener token(s) dropped (crashed, thin liquidity, implausible cap, or older than {LAUNCH_MAX_AGE_DAYS} days)")
    return kept


def fetch_pumpfun_launches(existing_ids):
    out = []
    try:
        r = requests.get(PUMPFUN_URL, timeout=20, headers={"User-Agent": UA})
        coins = r.json()
        if not isinstance(coins, list):
            return out
        cutoff = datetime.now(timezone.utc) - timedelta(days=LAUNCH_MAX_AGE_DAYS)
        for c in coins:
            try:
                mc = float(c.get("usd_market_cap") or c.get("market_cap_usd") or 0)
                if mc < LAUNCH_MIN_USD or mc > LAUNCH_MAX_MC_USD:
                    continue
                created_ms = c.get("created_timestamp")
                created_dt = None
                if created_ms:
                    created_dt = datetime.fromtimestamp(int(created_ms) / 1000, tz=timezone.utc)
                    if created_dt < cutoff:
                        continue
                mint = c.get("mint")
                if not mint or ("pf-" + mint) in existing_ids:
                    continue
                out.append({
                    "id": "pf-" + mint, "name": c.get("name") or c.get("symbol") or "Unknown",
                    "symbol": c.get("symbol") or "", "chain": "Solana", "chainId": "solana",
                    "platform": "Solana · pump.fun",
                    "marketCapUsd": round(mc, 2),
                    "createdAt": created_dt.strftime("%Y-%m-%dT%H:%M:%SZ") if created_dt else None,
                    "fetchedAt": now_iso(), "link": f"https://pump.fun/{mint}", "address": mint,
                })
            except Exception:
                continue
    except Exception:
        traceback.print_exc()
    return out


def fetch_dexscreener_launches(existing_ids, known_addrs):
    """New tokens from DexScreener's promoted-token feeds, kept only if they
    pass the newness and data-quality checks above."""
    by_chain = {}
    for feed in DEXSCREENER_FEED_URLS:
        try:
            r = requests.get(feed, timeout=20, headers={"User-Agent": UA})
            entries = r.json()
            if not isinstance(entries, list):
                continue
        except Exception:
            traceback.print_exc()
            continue
        for p in entries[:150]:
            chain = p.get("chainId")
            addr = p.get("tokenAddress")
            if not chain or not addr or chain in LAUNCH_EXCLUDED_CHAINS:
                continue
            if addr.lower() in known_addrs:
                continue
            by_chain.setdefault(chain, {})[addr.lower()] = addr
        time.sleep(0.2)

    out = []
    for chain, addrs in by_chain.items():
        for pairs in _fetch_pairs(chain, list(addrs.values())):
            for key, t in _summarize_pairs(pairs).items():
                if key not in addrs or key in known_addrs:
                    continue
                uid = "ds-" + key
                if uid in existing_ids:
                    continue
                if t["mc"] < LAUNCH_MIN_USD or not _numbers_trustworthy(t["mc"], t["liq"]):
                    continue
                if not t["createdAt"] or not _age_ok(t["createdAt"]):
                    continue  # unknown or too old: not a new launch
                known_addrs.add(key)
                out.append({
                    "id": uid, "name": t["name"], "symbol": t["symbol"],
                    "chain": chain_label(chain), "chainId": chain,
                    "platform": _launch_platform(chain, t["address"]),
                    "marketCapUsd": round(t["mc"], 2), "liquidityUsd": round(t["liq"], 2),
                    "createdAt": t["createdAt"], "fetchedAt": now_iso(),
                    "link": t["url"], "address": t["address"],
                })
    return out


def sync_launches():
    current = load_json(LAUNCHES_PATH, {"updatedAt": None, "items": []})
    items = [l for l in current.get("items", []) if not _is_excluded_launch(l)]
    # Older runs stored Solana addresses lowercased, which DexScreener can't
    # look up (Solana addresses are case-sensitive). Drop those; any that are
    # still live get picked up again with the right address.
    items = [l for l in items if not (str(l.get("id", "")).startswith("ds-") and l.get("chainId") == "solana"
                                      and (l.get("address") or "") == (l.get("address") or "").lower())]

    # Re-check every already-saved item before adding anything new.
    pf_items, ds_items, other_items = [], [], []
    for l in items:
        lid = str(l.get("id") or "")
        if lid.startswith("pf-"):
            pf_items.append(l)
        elif lid.startswith("ds-"):
            ds_items.append(l)
        else:
            other_items.append(l)
    try:
        pf_items = refresh_pumpfun_items(pf_items)
    except Exception:
        traceback.print_exc()
    try:
        ds_items = refresh_dexscreener_items(ds_items)
    except Exception:
        traceback.print_exc()
    items = pf_items + ds_items + other_items

    # Safety-net cutoffs: anything unconfirmed for too long, and anything
    # that has stopped being new.
    stale_cutoff = (datetime.now(timezone.utc) - timedelta(days=LAUNCH_STALE_MAX_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    before = len(items)
    items = [l for l in items if (l.get("fetchedAt") or "") >= stale_cutoff and _age_ok(l.get("createdAt"))]
    if before - len(items):
        print(f"launches: {before - len(items)} item(s) dropped (unconfirmed {LAUNCH_STALE_MAX_DAYS}+ days, or older than {LAUNCH_MAX_AGE_DAYS} days)")

    # The same pump.fun token can turn up through DexScreener too; keep one.
    seen_addr, deduped = set(), []
    for l in sorted(items, key=lambda l: 0 if str(l.get("id", "")).startswith("pf-") else 1):
        a = (l.get("address") or "").lower()
        if a and a in seen_addr:
            continue
        if a:
            seen_addr.add(a)
        deduped.append(l)
    items = deduped

    existing_ids = {l.get("id") for l in items}
    new_items = []
    try:
        new_items += fetch_pumpfun_launches(existing_ids)
    except Exception:
        traceback.print_exc()
    seen_addr |= {(l.get("address") or "").lower() for l in new_items}
    try:
        new_items += fetch_dexscreener_launches(existing_ids | {l["id"] for l in new_items}, seen_addr)
    except Exception:
        traceback.print_exc()

    items = new_items + items
    items.sort(key=lambda l: l.get("marketCapUsd") or 0, reverse=True)

    # Solana first: every qualifying Solana token, plus at most
    # LAUNCH_NON_SOLANA_MAX from all other chains combined.
    final, others = [], 0
    for l in items:
        is_solana = (l.get("chainId") == "solana") or l.get("chain") == "Solana"
        if not is_solana:
            if others >= LAUNCH_NON_SOLANA_MAX:
                continue
            others += 1
        final.append(l)
    items = final[:MAX_LAUNCHES]

    save_json(LAUNCHES_PATH, {"updatedAt": now_iso(), "items": items})
    print(f"launches: {len(new_items)} new, {len(items)} total ({others} outside Solana)")


# --- Live coin prices (top coins by market cap) ----------------------------
# CoinGecko's free /coins/markets endpoint returns price, 24h change, 24h
# volume and market cap in a single no-key call — pulling 100 rows instead of
# 20 costs nothing extra (still one request) and gives the site's Live Prices
# table and the top-gainer/loser stat a much wider, more meaningful pool.
COINGECKO_MARKETS_URL = (
    "https://api.coingecko.com/api/v3/coins/markets"
    "?vs_currency=usd&order=market_cap_desc&per_page=100&page=1"
    "&sparkline=false&price_change_percentage=24h"
)


def fetch_prices():
    try:
        r = requests.get(COINGECKO_MARKETS_URL, timeout=20, headers={"User-Agent": UA, "Accept": "application/json"})
        data = r.json()
        if not isinstance(data, list):
            return []
        items = []
        for c in data:
            try:
                items.append({
                    "symbol": (c.get("symbol") or "").upper(),
                    "name": c.get("name") or "",
                    "price": c.get("current_price"),
                    "change24h": c.get("price_change_percentage_24h"),
                    "volume24h": c.get("total_volume"),
                    "marketCapUsd": c.get("market_cap"),
                    "marketCapRank": c.get("market_cap_rank"),
                })
            except Exception:
                continue
        return items
    except Exception:
        traceback.print_exc()
        return []


def sync_prices():
    items = fetch_prices()
    if not items:
        print("prices: fetch failed or returned nothing — keeping previous snapshot")
        return
    save_json(PRICES_PATH, {"updatedAt": now_iso(), "items": items})
    print(f"prices: {len(items)} coins")


# --- Crypto Fear & Greed Index ---------------------------------------------
# alternative.me's free, no-key, public-use index — a single 0-100 sentiment
# reading refreshed roughly daily on their end. Small, cheap to poll hourly.
FEAR_GREED_URL = "https://api.alternative.me/fng/?limit=1&format=json"


def fetch_fear_greed():
    try:
        r = requests.get(FEAR_GREED_URL, timeout=15, headers={"User-Agent": UA, "Accept": "application/json"})
        data = r.json()
        rows = data.get("data") or []
        if not rows:
            return None
        row = rows[0]
        value = int(row.get("value"))
        return {
            "value": value,
            "label": row.get("value_classification") or "",
            "updatedAt": now_iso(),
        }
    except Exception:
        traceback.print_exc()
        return None


def sync_sentiment():
    item = fetch_fear_greed()
    if not item:
        print("sentiment: fetch failed — keeping previous snapshot")
        return
    save_json(SENTIMENT_PATH, item)
    print(f"sentiment: {item['value']} ({item['label']})")


# --- Market dominance (top 5 coins by share of total crypto market cap) ---
# CoinGecko's free /global endpoint already computes each coin's dominance
# percentage across the WHOLE market (not just our top-100 snapshot), so we
# use its numbers directly rather than re-deriving a skewed figure ourselves.
COINGECKO_GLOBAL_URL = "https://api.coingecko.com/api/v3/global"
DOMINANCE_TOP_N = 5


def fetch_dominance():
    try:
        r = requests.get(COINGECKO_GLOBAL_URL, timeout=20, headers={"User-Agent": UA, "Accept": "application/json"})
        payload = r.json().get("data") or {}
        pct = payload.get("market_cap_percentage") or {}
        rows = sorted(pct.items(), key=lambda kv: kv[1] or 0, reverse=True)[:DOMINANCE_TOP_N]
        items = [{"symbol": sym.upper(), "pct": round(val, 2)} for sym, val in rows]
        total_mc = (payload.get("total_market_cap") or {}).get("usd")
        return {
            "updatedAt": now_iso(),
            "totalMarketCapUsd": total_mc,
            "items": items,
        }
    except Exception:
        traceback.print_exc()
        return None


def sync_dominance():
    result = fetch_dominance()
    if not result or not result.get("items"):
        print("dominance: fetch failed — keeping previous snapshot")
        return
    save_json(DOMINANCE_PATH, result)
    print(f"dominance: top {len(result['items'])} — " + ", ".join(f"{i['symbol']} {i['pct']}%" for i in result["items"]))


# --- New DeFi protocols/entities (by TVL, recently listed) ----------------
# DefiLlama's public protocols endpoint — no key needed. Each protocol has a
# "listedAt" unix-seconds field when DefiLlama has recorded a listing date;
# we surface the newest-listed ones above a small TVL floor so the feed
# skips dead-on-arrival forks and shows things that actually gained traction.
DEFILLAMA_PROTOCOLS_URL = "https://api.llama.fi/protocols"
MAX_DEFI = 40
DEFI_MIN_TVL = 100_000
DEFI_MAX_AGE_DAYS = 90

# DefiLlama sometimes files a perp DEX's deposit contract as a "Bridge".
# Fix those here, keyed by DefiLlama slug, so the auto-sync doesn't undo it.
DEFI_OVERRIDES = {
    "popdex-bridge": {"name": "PopDEX", "category": "Derivatives"},     # perp DEX on Morph Tachyon; TVL = USDT deposit contracts
    "pacifica-bridge": {"name": "Pacifica", "category": "Derivatives"},  # perp DEX on Solana; TVL = USDC deposit contract
}


def fetch_new_defi_protocols():
    out = []
    try:
        r = requests.get(DEFILLAMA_PROTOCOLS_URL, timeout=25, headers={"User-Agent": UA, "Accept": "application/json"})
        protocols = r.json()
        if not isinstance(protocols, list):
            return out
    except Exception:
        traceback.print_exc()
        return out

    cutoff = datetime.now(timezone.utc) - timedelta(days=DEFI_MAX_AGE_DAYS)
    for p in protocols:
        try:
            listed_at = p.get("listedAt")
            if not listed_at:
                continue
            listed_dt = datetime.fromtimestamp(int(listed_at), tz=timezone.utc)
            if listed_dt < cutoff:
                continue
            tvl = float(p.get("tvl") or 0)
            if tvl < DEFI_MIN_TVL:
                continue
            slug = p.get("slug") or p.get("name")
            uid = stable_id("defi", slug)
            chains = p.get("chains") or ([p["chain"]] if p.get("chain") else [])
            out.append({
                "id": uid, "name": p.get("name") or "Unknown", "symbol": p.get("symbol") or "",
                "category": p.get("category") or "", "chains": chains[:4],
                "tvlUsd": round(tvl, 2), "change1d": p.get("change_1d"),
                "listedAt": listed_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "fetchedAt": now_iso(),
                "link": p.get("url") or (f"https://defillama.com/protocol/{slug}" if slug else ""),
                **DEFI_OVERRIDES.get(p.get("slug") or "", {}),
            })
        except Exception:
            continue
    return out


def sync_defi():
    fetched = fetch_new_defi_protocols()
    if not fetched:
        print("defi: fetch failed or returned nothing — keeping previous snapshot")
        return
    by_id = {}
    for p in fetched:
        by_id[p["id"]] = p  # de-dupe by protocol, latest wins
    items = sorted(by_id.values(), key=lambda p: p.get("tvlUsd") or 0, reverse=True)[:MAX_DEFI]
    save_json(DEFI_PATH, {"updatedAt": now_iso(), "items": items})
    print(f"defi: {len(items)} newly-listed protocols")


# --- Hyperliquid whale positions & activity ($100K+) ----------------------
# Sourced directly from Hyperliquid's own public, unauthenticated endpoints —
# the same ones the Hyperliquid app itself calls from the browser — never
# from a third-party wallet-tracking product's private backend. The address
# pool isn't a fixed hand-picked watchlist: it's re-derived from Hyperliquid's
# public leaderboard every run, so it naturally rotates as accounts move up
# or down in size.
HL_INFO_URL = "https://api.hyperliquid.xyz/info"
HL_LEADERBOARD_URL = "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard"
HL_MIN_USD = 100_000
HL_POOL_SIZE = 40          # how many top-by-account-value addresses to scan per run
HL_MAX_POSITIONS = 60
HL_MAX_ACTIVITY = 60
HL_FILL_LOOKBACK_HOURS = 6  # only report trades from roughly the last sync window
HL_STABLES = {"USDC", "USDT0", "USDH", "USDE"}
# Known market-maker / aggregator / order-routing addresses to exclude from
# the whale tracker. These post large size as part of routine automated
# market-making or swap routing, not organic "whale" conviction — showing
# them alongside real large accounts is misleading, not informative.
# Add more addresses here (lowercase) as they're identified.
HL_EXCLUDED_ADDRESSES = {
    "0xecb63caa47c7c4e77f60f1ce858cf28dc2b82b00",  # Wintermute
}


def hl_info(payload):
    try:
        r = requests.post(HL_INFO_URL, json=payload, timeout=20, headers={"User-Agent": UA})
        return r.json()
    except Exception:
        return None


def fetch_hl_top_addresses(n):
    try:
        r = requests.get(HL_LEADERBOARD_URL, timeout=60, headers={"User-Agent": UA})
        rows = r.json().get("leaderboardRows") or []
    except Exception:
        traceback.print_exc()
        return []
    ranked = []
    for row in rows:
        try:
            addr = row.get("ethAddress")
            if addr and addr.lower() in HL_EXCLUDED_ADDRESSES:
                continue
            av = float(row.get("accountValue") or 0)
            if addr:
                ranked.append((av, addr))
        except Exception:
            continue
    ranked.sort(key=lambda t: t[0], reverse=True)
    return [addr for _, addr in ranked[:n]]


def fetch_hl_positions_for(address):
    out = []
    data = hl_info({"type": "clearinghouseState", "user": address})
    if not data:
        return out
    for ap in data.get("assetPositions") or []:
        try:
            pos = ap.get("position") or {}
            value = float(pos.get("positionValue") or 0)
            if value < HL_MIN_USD:
                continue
            szi = float(pos.get("szi") or 0)
            out.append({
                "id": stable_id("hlpos", address, pos.get("coin")),
                "address": address, "coin": pos.get("coin"),
                "side": "long" if szi >= 0 else "short",
                "size": abs(szi), "positionValueUsd": round(value, 2),
                "entryPx": pos.get("entryPx"), "unrealizedPnlUsd": round(float(pos.get("unrealizedPnl") or 0), 2),
                "leverage": (pos.get("leverage") or {}).get("value"),
                "kind": "perp", "fetchedAt": now_iso(),
                "link": f"https://hypurrscan.io/address/{address}",
            })
        except Exception:
            continue

    spot = hl_info({"type": "spotClearinghouseState", "user": address})
    if spot:
        try:
            stable_total = 0.0
            for bal in spot.get("balances") or []:
                if bal.get("coin") in HL_STABLES:
                    stable_total += float(bal.get("total") or 0)
            if stable_total >= HL_MIN_USD:
                out.append({
                    "id": stable_id("hlpos", address, "spot-stables"),
                    "address": address, "coin": "USDC-equiv",
                    "side": "spot", "size": round(stable_total, 2),
                    "positionValueUsd": round(stable_total, 2),
                    "entryPx": None, "unrealizedPnlUsd": None, "leverage": None,
                    "kind": "spot", "fetchedAt": now_iso(),
                    "link": f"https://hypurrscan.io/address/{address}",
                })
        except Exception:
            pass
    return out


def fetch_hl_activity_for(address, cutoff_ms):
    out = []
    fills = hl_info({"type": "userFills", "user": address})
    if not isinstance(fills, list):
        return out
    for f in fills:
        try:
            t = int(f.get("time") or 0)
            if t < cutoff_ms:
                continue
            px = float(f.get("px") or 0)
            sz = float(f.get("sz") or 0)
            notional = px * sz
            if notional < HL_MIN_USD:
                continue
            out.append({
                "id": "hlfill-" + str(f.get("hash") or f.get("tid")),
                "address": address, "coin": f.get("coin"), "dir": f.get("dir") or f.get("side"),
                "size": sz, "price": px, "notionalUsd": round(notional, 2),
                "closedPnlUsd": round(float(f.get("closedPnl") or 0), 2),
                "time": datetime.fromtimestamp(t / 1000, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "fetchedAt": now_iso(), "link": f"https://hypurrscan.io/address/{address}",
            })
        except Exception:
            continue
    return out


def sync_hyperliquid():
    addresses = fetch_hl_top_addresses(HL_POOL_SIZE)
    if not addresses:
        print("hyperliquid: leaderboard fetch failed — keeping previous snapshot")
        return
    cutoff_ms = int((datetime.now(timezone.utc) - timedelta(hours=HL_FILL_LOOKBACK_HOURS)).timestamp() * 1000)

    positions, activity = [], []
    for addr in addresses:
        try:
            positions += fetch_hl_positions_for(addr)
        except Exception:
            traceback.print_exc()
        try:
            activity += fetch_hl_activity_for(addr, cutoff_ms)
        except Exception:
            traceback.print_exc()
        time.sleep(0.15)

    positions.sort(key=lambda p: p.get("positionValueUsd") or 0, reverse=True)
    positions = positions[:HL_MAX_POSITIONS]
    activity_by_id = {a["id"]: a for a in activity}
    activity = sorted(activity_by_id.values(), key=lambda a: a.get("time") or "", reverse=True)[:HL_MAX_ACTIVITY]

    save_json(HYPERLIQUID_PATH, {"updatedAt": now_iso(), "positions": positions, "activity": activity})
    print(f"hyperliquid: {len(addresses)} addresses scanned, {len(positions)} positions, {len(activity)} large trades")


def html_escape(s):
    return (str(s if s is not None else "")
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;").replace("'", "&#39;"))


# Folders under /learn/ that are hand-made pages, never briefing slugs.
RESERVED_LEARN_SLUGS = {"c-7f3k9q"}


def norm_title(text):
    """Compare briefing titles loosely (case, quotes, punctuation)."""
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def slugify(text, used=None):
    """Turn a briefing title into a short, URL-safe, dateless slug.
    Dedupes against `used` (a set) by appending -2, -3, ... on collision."""
    s = (text or "").strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    s = s.strip("-")
    if len(s) > 70:
        s = s[:70].rsplit("-", 1)[0]
    if not s:
        s = "briefing"
    if used is not None:
        base = s
        n = 2
        while s in used:
            s = base + "-" + str(n)
            n += 1
        used.add(s)
    return s


REDIRECT_PAGE_TMPL = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%(title)s</title>
<link rel="canonical" href="%(canonical)s">
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=%(canonical)s">
</head>
<body>
<p>This page has moved to <a href="%(canonical)s">%(canonical)s</a>.</p>
</body>
</html>
"""


LEARN_PAGE_TMPL = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var t=localStorage.getItem("joc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-CVTJPLDH93"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-CVTJPLDH93');
</script>
<title>%(title)s</title>
<meta name="description" content="%(description)s">
<link rel="canonical" href="%(canonical)s">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#131B2B">
<meta property="og:type" content="article">
<meta property="og:site_name" content="JalalOnChain">
<meta property="og:url" content="%(canonical)s">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(description)s">
<meta property="og:image" content="%(site)s/assets/logo.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:site" content="@JalalOnChain">
<meta name="twitter:title" content="%(title)s">
<meta name="twitter:description" content="%(description)s">
<meta name="twitter:image" content="%(site)s/assets/logo.png">
<link rel="icon" type="image/png" href="%(site)s/assets/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Share+Tech+Mono&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<script type="application/ld+json">
%(jsonld)s
</script>
<style>
  :root{ --bg:#F4F6F9; --surface:#FFFFFF; --border:#DCE3EC; --text:#131B2B; --text-muted:#5C6B84; --text-faint:#93A1B8; --accent:#047857; --accent-soft:#D1FAE5; --teal:#047857; --teal-soft:#D1FAE5; color-scheme: light; }
  @media (prefers-color-scheme: dark){
    :root:not([data-theme="light"]){ --bg:#0B1220; --surface:#121B2E; --border:#233047; --text:#E7ECF5; --text-muted:#93A1B8; --text-faint:#5C6B84; --accent:#34D399; --accent-soft:#0B2A20; --teal:#34D399; --teal-soft:#0B2A20; color-scheme: dark; }
  }
  :root[data-theme="dark"]{ --bg:#0B1220; --surface:#121B2E; --border:#233047; --text:#E7ECF5; --text-muted:#93A1B8; --text-faint:#5C6B84; --accent:#34D399; --accent-soft:#0B2A20; --teal:#34D399; --teal-soft:#0B2A20; color-scheme: dark; }
  *{ box-sizing:border-box; }
  body{ margin:0; background:var(--bg); color:var(--text); font-family:"IBM Plex Sans",system-ui,sans-serif; line-height:1.6; }
  .wrap{ max-width:680px; margin:0 auto; padding:28px 20px 60px; }
  a{ color:var(--teal); text-decoration:none; }
  a:hover{ text-decoration:underline; }
  header.site{ display:flex; align-items:center; gap:10px; margin-bottom:28px; text-decoration:none; color:inherit; }
  header.site img{ width:36px; height:36px; border-radius:8px; }
  header.site .name{ font-weight:800; font-size:18px; color:var(--text); }
  header.site .name em{ font-style:normal; color:var(--accent); }
  .eyebrow{ font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--teal); font-weight:700; font-family:"IBM Plex Mono",monospace; margin-bottom:8px; }
  h1{ font-size:28px; line-height:1.3; margin:0 0 10px; }
  .date{ color:var(--text-faint); font-size:12px; font-family:"IBM Plex Mono",monospace; margin-bottom:18px; }
  .body{ font-size:16.5px; color:var(--text); white-space:pre-line; }
  .tags{ margin-top:22px; display:flex; gap:8px; flex-wrap:wrap; }
  .tag{ font-size:11px; background:var(--teal-soft); color:var(--teal); padding:4px 10px; border-radius:99px; font-weight:600; }
  .nav-links{ display:flex; justify-content:space-between; margin-top:36px; padding-top:20px; border-top:1px solid var(--border); font-size:13.5px; gap:12px; flex-wrap:wrap; }
  .back-home{ display:inline-block; margin-top:28px; font-size:13.5px; color:var(--accent); }
  .crumbs{ font-size:12.5px; color:var(--text-faint); margin:-14px 0 16px; }
  .crumbs a{ color:var(--text-muted); }
  .related{ margin-top:30px; padding:18px 20px; background:var(--surface); border:1px solid var(--border); border-radius:14px; }
  .related h2{ font-size:12px; text-transform:uppercase; letter-spacing:.07em; color:var(--text-faint); margin:0 0 10px; font-family:"IBM Plex Mono",monospace; }
  .related ul{ list-style:none; margin:0; padding:0; }
  .related li{ padding:7px 0; border-top:1px solid var(--border); font-size:14.5px; font-weight:600; }
  .related li:first-child{ border-top:none; }
  .related .tool{ margin-top:12px; font-size:13.5px; color:var(--text-muted); }
</style>
<style>
  .theme-toggle{ width:34px; height:34px; border-radius:999px; border:1px solid var(--border); background:var(--surface); color:var(--text); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; flex:none; transition:border-color .15s, color .15s; }
  .theme-toggle:hover{ border-color:var(--accent); color:var(--accent); }
  .theme-toggle svg{ width:17px; height:17px; }
  .theme-toggle.float{ position:fixed; top:16px; right:16px; z-index:100; box-shadow:0 2px 10px rgba(0,0,0,.12); }
</style>
<style>
/* HUD details */
.eyebrow{ font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--hud); font-weight:700; margin-bottom:8px; }
h1{ position:relative; padding-bottom:12px; }
h1::after{ content:""; position:absolute; left:0; bottom:0; width:64px; height:3px; background:linear-gradient(90deg,var(--hud),var(--hud2)); box-shadow:0 0 12px var(--hud); }
.lede{ font-size:15px; color:var(--text-muted); margin:6px 0 22px; max-width:620px; }
ul.hud-list{ list-style:none; margin:0; padding:0; counter-reset:n; }
ul.hud-list li{ border:none !important; margin-bottom:8px; counter-increment:n; }
ul.hud-list li a{ position:relative; display:flex; align-items:center; gap:14px; padding:14px 16px !important; background:color-mix(in srgb, var(--surface) 90%%, transparent); border:1px solid color-mix(in srgb, var(--hud) 28%%, var(--border)); clip-path:polygon(10px 0,100%% 0,100%% calc(100%% - 10px),calc(100%% - 10px) 100%%,0 100%%,0 10px); transition:border-color .15s, box-shadow .15s; text-decoration:none !important; }
ul.hud-list li a::before{ content:counter(n, decimal-leading-zero); font-family:"Share Tech Mono","IBM Plex Mono",monospace; font-size:12px; color:var(--hud); min-width:22px; }
ul.hud-list li a:hover{ border-color:var(--hud); box-shadow:inset 3px 0 0 var(--hud); }
ul.hud-list li a .t{ flex:1; }
.lesson-card{ position:relative; background:color-mix(in srgb, var(--surface) 92%%, transparent); border:1px solid color-mix(in srgb, var(--hud) 30%%, var(--border)); padding:20px 22px; clip-path:polygon(12px 0,100%% 0,100%% calc(100%% - 12px),calc(100%% - 12px) 100%%,0 100%%,0 12px); }
.lesson-card::before{ content:""; position:absolute; top:0; right:0; width:46px; height:3px; background:var(--hud); box-shadow:0 0 10px var(--hud); }
.lesson-card::after{ content:""; position:absolute; bottom:0; left:0; width:46px; height:3px; background:var(--hud2); box-shadow:0 0 10px var(--hud2); }
.lesson-card .body{ margin:0; }
/* ===== ROBOTIC / HUD THEME (inner pages) ===== */
:root{ --hud:#34D399; --hud2:#818CF8; --grid:rgba(52,211,153,.06); }
:root[data-theme="light"]{ --hud:#047857; --hud2:#4F46E5; --grid:rgba(4,120,87,.07); }
@media (prefers-color-scheme: light){ :root:not([data-theme="dark"]){ --hud:#047857; --hud2:#4F46E5; --grid:rgba(4,120,87,.07); } }
body{ background-image:linear-gradient(var(--grid) 1px, transparent 1px),linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size:36px 36px; background-attachment:fixed; }
body::after{ content:""; position:fixed; inset:0; pointer-events:none; z-index:200; background:repeating-linear-gradient(0deg, rgba(0,0,0,.035) 0 1px, transparent 1px 3px); }
h1,h2,h3,header.site .name{ font-family:"Orbitron","IBM Plex Sans",sans-serif !important; letter-spacing:.03em; }
h1{ font-weight:800; }
.eyebrow,.crumbs,.date,.tag,.hint,.back-home,.go,li .d,.related h2,.panel h2{ font-family:"Share Tech Mono","IBM Plex Mono",monospace !important; }
.eyebrow::before{ content:"// "; }
.panel,.related,.tcard,.dep-card,.notice,.verdict{ border-radius:0 !important; position:relative; border-color:color-mix(in srgb, var(--hud) 35%%, var(--border)) !important; clip-path:polygon(12px 0,100%% 0,100%% calc(100%% - 12px),calc(100%% - 12px) 100%%,0 100%%,0 12px); }
.panel::before,.related::before,.tcard::before{ content:""; position:absolute; top:0; right:0; width:46px; height:3px; background:var(--hud); box-shadow:0 0 10px var(--hud); }
.panel::after,.related::after,.tcard::after{ content:""; position:absolute; bottom:0; left:0; width:46px; height:3px; background:var(--hud2); box-shadow:0 0 10px var(--hud2); }
#searchBtn,#go,.tag,.theme-toggle,input,textarea{ border-radius:2px !important; }
#searchBtn,#go{ clip-path:polygon(8px 0,100%% 0,100%% calc(100%% - 8px),calc(100%% - 8px) 100%%,0 100%%,0 8px); text-transform:uppercase; letter-spacing:.05em; }
.tag{ text-transform:uppercase; letter-spacing:.04em; }
</style>
</head>
<body>
<div class="wrap">
  <a href="%(site)s/">
    <header class="site">
      <img src="%(site)s/assets/logo.png" alt="JalalOnChain logo">
      <span class="name">Jalal<em>OnChain</em></span>
    </header>
  </a>
  <nav class="crumbs" aria-label="Breadcrumb"><a href="%(site)s/">Home</a> &rsaquo; <a href="%(site)s/learn/">Learn</a></nav>
  <div class="eyebrow">Reading the Chain</div>
  <h1>%(title_html)s</h1>
  <div class="date">%(date_display)s</div>
  <div class="lesson-card">
    <p class="body">%(body_html)s</p>
    <div class="tags">%(tags_html)s</div>
  </div>
  %(related_html)s
  <div class="nav-links">
    <span>%(newer_link)s</span>
    <span>%(older_link)s</span>
  </div>
  <a class="back-home" href="%(site)s/learn/">&larr; All lessons</a>
</div>
<button type="button" class="theme-toggle float" id="themeToggle" aria-label="Switch between light and dark mode" title="Light / dark"></button>
<script>
(function(){
  var root=document.documentElement, btn=document.getElementById("themeToggle");
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  function current(){ var a=root.getAttribute("data-theme"); if(a) return a; return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"; }
  function paint(){ btn.innerHTML = current()==="dark" ? SUN : MOON; }
  btn.addEventListener("click",function(){ var next=current()==="dark"?"light":"dark"; root.setAttribute("data-theme",next); try{localStorage.setItem("joc-theme",next);}catch(e){} paint(); });
  paint();
})();
</script>
</body>
</html>
"""


SEO_DESC_MAX = 155
SEO_TITLE_MAX = 62
MIXER_WORDS = ("mixer", "tornado", "railgun", "privacy pool", "traceab", "peel chain", "clustering", "laundering")


def seo_description(text, limit=SEO_DESC_MAX):
    """Search-result snippet: whole sentences up to ~155 chars, never cut mid-word."""
    text = " ".join((text or "").split())
    if len(text) <= limit:
        return text
    out = ""
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(sent) + (1 if out else 0) > limit:
            break
        out = (out + " " + sent).strip()
    if out:
        return out
    cut = text[:limit - 1].rsplit(" ", 1)[0].rstrip(",;:—- ")
    return cut + "…"


def seo_title(title):
    full = title + " — JalalOnChain"
    return full if len(full) <= SEO_TITLE_MAX else title


def related_items(entry, items, n=3):
    tags = set(t.lower() for t in (entry.get("tags") or []))
    scored = []
    for it in items:
        if it is entry or not it.get("slug"):
            continue
        shared = len(tags & set(t.lower() for t in (it.get("tags") or [])))
        scored.append((shared, it.get("id", ""), it))
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    return [x[2] for x in scored[:n]]


def fmt_learn_date(ymd):
    try:
        d = datetime.strptime(ymd, "%Y-%m-%d")
        return d.strftime("%B %-d, %Y")
    except Exception:
        return ymd


def sync_learn_pages():
    """Give every daily knowledge briefing its own permanent, indexable page
    (data/knowledge.json is otherwise only ever rendered client-side, so
    without this Google has no URL to associate with that content).
    Pages live at /learn/<slug>/ where <slug> is derived from the title —
    not the date — since a descriptive slug is far more useful for search
    than a bare date. A lightweight redirect stub is kept at any legacy
    /learn/<date>/ URL so already-indexed/bookmarked links don't break."""
    knowledge = load_json(KNOWLEDGE_PATH, {"updatedAt": None, "items": []})
    items = sorted(knowledge.get("items", []), key=lambda it: it.get("id", ""), reverse=True)
    if not items:
        return []

    os.makedirs(LEARN_DIR, exist_ok=True)

    # Work out every slug the old logic gave out (repeat topics got -2, -3...),
    # so retired duplicates can be pointed at the one page we keep.
    old_slugs = set(RESERVED_LEARN_SLUGS)
    for entry in items:
        entry["slug"] = slugify(entry.get("title", ""), old_slugs)

    # One page per topic: keep the newest copy of each title, retire the rest.
    kept, retired, seen = [], [], {}
    for entry in items:
        key = norm_title(entry.get("title", ""))
        if key in seen:
            retired.append((entry, seen[key]))
        else:
            seen[key] = entry
            kept.append(entry)
    items = kept

    used_slugs = set(RESERVED_LEARN_SLUGS)
    for entry in items:
        entry["slug"] = slugify(entry.get("title", ""), used_slugs)

    # Retired duplicates: their old slug URL and date URL both redirect to the
    # surviving page, so nothing that was shared or indexed breaks.
    for dup, keeper in retired:
        target = SITE_URL + "/learn/" + keeper["slug"] + "/"
        stub = REDIRECT_PAGE_TMPL % {
            "canonical": target,
            "title": html_escape(keeper.get("title", "") + " — JalalOnChain"),
        }
        for d in {dup.get("slug", ""), dup.get("id", "")}:
            if d and d != keeper["slug"] and d not in RESERVED_LEARN_SLUGS:
                os.makedirs(os.path.join(LEARN_DIR, d), exist_ok=True)
                with open(os.path.join(LEARN_DIR, d, "index.html"), "w", encoding="utf-8") as f:
                    f.write(stub)
        print(f"learn: retired duplicate '{dup.get('title', '')}' ({dup.get('id', '')}) -> {keeper['slug']}")

    for i, entry in enumerate(items):
        eid = entry.get("id", "")
        slug = entry.get("slug", "")
        if not eid or not slug:
            continue
        title = entry.get("title", "").strip()
        body = entry.get("body", "").strip()
        tags = entry.get("tags", []) or []
        description = seo_description(body)
        canonical = SITE_URL + "/learn/" + slug + "/"

        newer = items[i - 1] if i > 0 else None
        older = items[i + 1] if i + 1 < len(items) else None
        newer_link = ('<a href="' + SITE_URL + "/learn/" + newer["slug"] + '/">&larr; Newer: '
                       + html_escape(newer.get("title", "")) + "</a>") if newer else ""
        older_link = ('<a href="' + SITE_URL + "/learn/" + older["slug"] + '/">Older: '
                       + html_escape(older.get("title", "")) + " &rarr;</a>") if older else ""

        jsonld = json.dumps({
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "Article",
                    "headline": title,
                    "datePublished": entry.get("createdAt") or (eid + "T00:00:00Z"),
                    "dateModified": entry.get("createdAt") or (eid + "T00:00:00Z"),
                    "author": {"@type": "Organization", "name": "JalalOnChain", "url": SITE_URL + "/"},
                    "publisher": {"@type": "Organization", "name": "JalalOnChain",
                                  "logo": {"@type": "ImageObject", "url": SITE_URL + "/assets/logo.png"}},
                    "image": SITE_URL + "/assets/logo.png",
                    "mainEntityOfPage": canonical,
                    "description": description,
                    "keywords": ", ".join(tags),
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE_URL + "/"},
                        {"@type": "ListItem", "position": 2, "name": "Reading the Chain", "item": SITE_URL + "/learn/"},
                        {"@type": "ListItem", "position": 3, "name": title, "item": canonical},
                    ],
                },
            ],
        }, ensure_ascii=False)

        rel = related_items(entry, items)
        related_html = ""
        if rel:
            related_html = ('<div class="related"><h2>Related lessons</h2><ul>'
                            + "".join('<li><a href="' + SITE_URL + "/learn/" + r["slug"] + '/">' + html_escape(r.get("title", "")) + "</a></li>" for r in rel)
                            + "</ul>")
            blob = (title + " " + body + " " + " ".join(tags)).lower()
            if any(w in blob for w in MIXER_WORDS):
                related_html += ('<div class="tool">Try it yourself: <a href="' + SITE_URL + '/tools/tornado-tracer/">Tornado Cash Tracer</a>'
                                 ' &middot; <a href="' + SITE_URL + '/tools/railgun-tracer/">Railgun Tracer</a></div>')
            related_html += "</div>"

        page = LEARN_PAGE_TMPL % {
            "related_html": related_html,
            "title": html_escape(seo_title(title)),
            "description": html_escape(description),
            "canonical": canonical,
            "site": SITE_URL,
            "jsonld": jsonld,
            "title_html": html_escape(title),
            "date_display": fmt_learn_date(eid),
            "body_html": html_escape(body),
            "tags_html": "".join('<span class="tag">' + html_escape(t) + "</span>" for t in tags),
            "newer_link": newer_link,
            "older_link": older_link,
        }
        page_dir = os.path.join(LEARN_DIR, slug)
        os.makedirs(page_dir, exist_ok=True)
        with open(os.path.join(page_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(page)

        # Legacy date-based URL: keep a small redirect stub so any link or
        # search-engine index pointing at the old /learn/<date>/ path still
        # resolves, and points search engines at the new canonical slug URL.
        if eid != slug:
            legacy_dir = os.path.join(LEARN_DIR, eid)
            os.makedirs(legacy_dir, exist_ok=True)
            redirect_page = REDIRECT_PAGE_TMPL % {
                "canonical": canonical,
                "title": html_escape(title + " — JalalOnChain"),
            }
            with open(os.path.join(legacy_dir, "index.html"), "w", encoding="utf-8") as f:
                f.write(redirect_page)

    save_json(KNOWLEDGE_PATH, {"updatedAt": knowledge.get("updatedAt"), "items": items})

    rows = "\n".join(
        '<li><a href="/learn/' + it["slug"] + '/"><span class="t">' + html_escape(it.get("title", ""))
        + '</span><span class="d">' + it["id"] + "</span></a></li>"
        for it in items
    )
    archive_jsonld = json.dumps({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Learn — Reading the Chain — JalalOnChain",
        "url": SITE_URL + "/learn/",
    }, ensure_ascii=False)
    archive_tmpl = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{var t=localStorage.getItem("joc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-CVTJPLDH93"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-CVTJPLDH93');
</script>
<title>Reading the Chain: Plain-English On-Chain Lessons — JalalOnChain</title>
<meta name="description" content="Plain-English lessons on reading the chain: mixers, peel chains, exchange flows, proof of reserves and how investigators trace funds.">
<link rel="canonical" href="%(site)s/learn/">
<meta name="robots" content="index, follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JalalOnChain">
<meta property="og:url" content="%(site)s/learn/">
<meta property="og:title" content="Reading the Chain: Plain-English On-Chain Lessons — JalalOnChain">
<meta property="og:description" content="Plain-English lessons on reading the chain: mixers, peel chains, exchange flows, proof of reserves and how investigators trace funds.">
<meta property="og:image" content="%(site)s/assets/logo.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:site" content="@JalalOnChain">
<meta name="twitter:title" content="Reading the Chain: Plain-English On-Chain Lessons — JalalOnChain">
<meta name="twitter:description" content="Plain-English lessons on reading the chain: mixers, peel chains, exchange flows, proof of reserves and how investigators trace funds.">
<meta name="twitter:image" content="%(site)s/assets/logo.png">
<meta name="theme-color" content="#131B2B">
<link rel="icon" type="image/png" href="%(site)s/assets/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Share+Tech+Mono&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<script type="application/ld+json">
%(jsonld)s
</script>
<style>
  :root{ --bg:#F4F6F9; --surface:#FFFFFF; --border:#DCE3EC; --text:#131B2B; --text-muted:#5C6B84; --text-faint:#93A1B8; --accent:#047857; --teal:#047857; color-scheme: light; }
  @media (prefers-color-scheme: dark){
    :root:not([data-theme="light"]){ --bg:#0B1220; --surface:#121B2E; --border:#233047; --text:#E7ECF5; --text-muted:#93A1B8; --text-faint:#5C6B84; --accent:#34D399; --teal:#34D399; color-scheme: dark; }
  }
  :root[data-theme="dark"]{ --bg:#0B1220; --surface:#121B2E; --border:#233047; --text:#E7ECF5; --text-muted:#93A1B8; --text-faint:#5C6B84; --accent:#34D399; --teal:#34D399; color-scheme: dark; }
  *{ box-sizing:border-box; }
  body{ margin:0; background:var(--bg); color:var(--text); font-family:"IBM Plex Sans",system-ui,sans-serif; }
  .wrap{ max-width:680px; margin:0 auto; padding:28px 20px 60px; }
  a{ color:var(--teal); text-decoration:none; }
  header.site{ display:flex; align-items:center; gap:10px; margin-bottom:28px; text-decoration:none; color:inherit; }
  header.site img{ width:36px; height:36px; border-radius:8px; }
  header.site .name{ font-weight:800; font-size:18px; color:var(--text); }
  header.site .name em{ font-style:normal; color:var(--accent); }
  h1{ font-size:22px; margin:0 0 20px; }
  ul{ list-style:none; margin:0; padding:0; }
  li{ border-top:1px solid var(--border); }
  li:first-child{ border-top:none; }
  li a{ display:flex; justify-content:space-between; gap:12px; padding:13px 0; color:var(--text); }
  li a:hover .t{ color:var(--teal); }
  li .d{ color:var(--text-faint); font-size:12px; font-family:"IBM Plex Mono",monospace; flex:none; padding-top:1px; }
  li .t{ font-size:14.5px; font-weight:600; }
  .back-home{ display:inline-block; margin-top:28px; font-size:13.5px; color:var(--accent); }
</style>
<style>
  .theme-toggle{ width:34px; height:34px; border-radius:999px; border:1px solid var(--border); background:var(--surface); color:var(--text); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; flex:none; transition:border-color .15s, color .15s; }
  .theme-toggle:hover{ border-color:var(--accent); color:var(--accent); }
  .theme-toggle svg{ width:17px; height:17px; }
  .theme-toggle.float{ position:fixed; top:16px; right:16px; z-index:100; box-shadow:0 2px 10px rgba(0,0,0,.12); }
</style>
<style>
/* HUD details */
.eyebrow{ font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--hud); font-weight:700; margin-bottom:8px; }
h1{ position:relative; padding-bottom:12px; }
h1::after{ content:""; position:absolute; left:0; bottom:0; width:64px; height:3px; background:linear-gradient(90deg,var(--hud),var(--hud2)); box-shadow:0 0 12px var(--hud); }
.lede{ font-size:15px; color:var(--text-muted); margin:6px 0 22px; max-width:620px; }
ul.hud-list{ list-style:none; margin:0; padding:0; counter-reset:n; }
ul.hud-list li{ border:none !important; margin-bottom:8px; counter-increment:n; }
ul.hud-list li a{ position:relative; display:flex; align-items:center; gap:14px; padding:14px 16px !important; background:color-mix(in srgb, var(--surface) 90%%, transparent); border:1px solid color-mix(in srgb, var(--hud) 28%%, var(--border)); clip-path:polygon(10px 0,100%% 0,100%% calc(100%% - 10px),calc(100%% - 10px) 100%%,0 100%%,0 10px); transition:border-color .15s, box-shadow .15s; text-decoration:none !important; }
ul.hud-list li a::before{ content:counter(n, decimal-leading-zero); font-family:"Share Tech Mono","IBM Plex Mono",monospace; font-size:12px; color:var(--hud); min-width:22px; }
ul.hud-list li a:hover{ border-color:var(--hud); box-shadow:inset 3px 0 0 var(--hud); }
ul.hud-list li a .t{ flex:1; }
.lesson-card{ position:relative; background:color-mix(in srgb, var(--surface) 92%%, transparent); border:1px solid color-mix(in srgb, var(--hud) 30%%, var(--border)); padding:20px 22px; clip-path:polygon(12px 0,100%% 0,100%% calc(100%% - 12px),calc(100%% - 12px) 100%%,0 100%%,0 12px); }
.lesson-card::before{ content:""; position:absolute; top:0; right:0; width:46px; height:3px; background:var(--hud); box-shadow:0 0 10px var(--hud); }
.lesson-card::after{ content:""; position:absolute; bottom:0; left:0; width:46px; height:3px; background:var(--hud2); box-shadow:0 0 10px var(--hud2); }
.lesson-card .body{ margin:0; }
/* ===== ROBOTIC / HUD THEME (inner pages) ===== */
:root{ --hud:#34D399; --hud2:#818CF8; --grid:rgba(52,211,153,.06); }
:root[data-theme="light"]{ --hud:#047857; --hud2:#4F46E5; --grid:rgba(4,120,87,.07); }
@media (prefers-color-scheme: light){ :root:not([data-theme="dark"]){ --hud:#047857; --hud2:#4F46E5; --grid:rgba(4,120,87,.07); } }
body{ background-image:linear-gradient(var(--grid) 1px, transparent 1px),linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size:36px 36px; background-attachment:fixed; }
body::after{ content:""; position:fixed; inset:0; pointer-events:none; z-index:200; background:repeating-linear-gradient(0deg, rgba(0,0,0,.035) 0 1px, transparent 1px 3px); }
h1,h2,h3,header.site .name{ font-family:"Orbitron","IBM Plex Sans",sans-serif !important; letter-spacing:.03em; }
h1{ font-weight:800; }
.eyebrow,.crumbs,.date,.tag,.hint,.back-home,.go,li .d,.related h2,.panel h2{ font-family:"Share Tech Mono","IBM Plex Mono",monospace !important; }
.eyebrow::before{ content:"// "; }
.panel,.related,.tcard,.dep-card,.notice,.verdict{ border-radius:0 !important; position:relative; border-color:color-mix(in srgb, var(--hud) 35%%, var(--border)) !important; clip-path:polygon(12px 0,100%% 0,100%% calc(100%% - 12px),calc(100%% - 12px) 100%%,0 100%%,0 12px); }
.panel::before,.related::before,.tcard::before{ content:""; position:absolute; top:0; right:0; width:46px; height:3px; background:var(--hud); box-shadow:0 0 10px var(--hud); }
.panel::after,.related::after,.tcard::after{ content:""; position:absolute; bottom:0; left:0; width:46px; height:3px; background:var(--hud2); box-shadow:0 0 10px var(--hud2); }
#searchBtn,#go,.tag,.theme-toggle,input,textarea{ border-radius:2px !important; }
#searchBtn,#go{ clip-path:polygon(8px 0,100%% 0,100%% calc(100%% - 8px),calc(100%% - 8px) 100%%,0 100%%,0 8px); text-transform:uppercase; letter-spacing:.05em; }
.tag{ text-transform:uppercase; letter-spacing:.04em; }
</style>
</head>
<body>
<div class="wrap">
  <a href="%(site)s/">
    <header class="site">
      <img src="%(site)s/assets/logo.png" alt="JalalOnChain logo">
      <span class="name">Jalal<em>OnChain</em></span>
    </header>
  </a>
  <div class="eyebrow">Learn</div>
  <h1>Reading the Chain</h1>
  <p class="lede">Plain-English lessons on how money moves on-chain, what the signals really mean, and how investigators trace funds.</p>
  <ul class="hud-list">
%(rows)s
  </ul>
  <a class="back-home" href="%(site)s/">&larr; Back to JalalOnChain</a>
</div>
<button type="button" class="theme-toggle float" id="themeToggle" aria-label="Switch between light and dark mode" title="Light / dark"></button>
<script>
(function(){
  var root=document.documentElement, btn=document.getElementById("themeToggle");
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  function current(){ var a=root.getAttribute("data-theme"); if(a) return a; return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"; }
  function paint(){ btn.innerHTML = current()==="dark" ? SUN : MOON; }
  btn.addEventListener("click",function(){ var next=current()==="dark"?"light":"dark"; root.setAttribute("data-theme",next); try{localStorage.setItem("joc-theme",next);}catch(e){} paint(); });
  paint();
})();
</script>
</body>
</html>
"""
    archive = archive_tmpl % {"site": SITE_URL, "jsonld": archive_jsonld, "rows": rows}
    with open(os.path.join(LEARN_DIR, "index.html"), "w", encoding="utf-8") as f:
        f.write(archive)

    return items


STATIC_PAGES_UPDATED = "2026-12-18"  # bump when the tool pages change


def sync_sitemap(learn_items):
    urls = [
        (SITE_URL + "/", "hourly", "1.0"),
        (SITE_URL + "/learn/", "daily", "0.6"),
        (SITE_URL + "/tools/", "weekly", "0.7"),
        (SITE_URL + "/tools/tornado-tracer/", "weekly", "0.6"),
        (SITE_URL + "/tools/railgun-tracer/", "weekly", "0.6"),
        (SITE_URL + "/play/", "weekly", "0.7"),
    ]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    newest = max((it.get("id", "") for it in learn_items), default=today) or today
    # Real "last changed" dates: Google ignores lastmod if every URL claims to
    # have changed today, so only the homepage gets today's date.
    lastmod = {SITE_URL + "/": today, SITE_URL + "/learn/": newest}
    for it in learn_items:
        loc = SITE_URL + "/learn/" + it["slug"] + "/"
        urls.append((loc, "monthly", "0.5"))
        lastmod[loc] = (it.get("createdAt") or it.get("id") or today)[:10]
    body = "\n".join(
        "  <url>\n    <loc>" + loc + "</loc>\n    <lastmod>" + lastmod.get(loc, STATIC_PAGES_UPDATED) + "</lastmod>\n    <changefreq>"
        + freq + "</changefreq>\n    <priority>" + pri + "</priority>\n  </url>"
        for loc, freq, pri in urls
    )
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "\n</urlset>\n")
    with open(SITEMAP_PATH, "w", encoding="utf-8") as f:
        f.write(xml)


KNOWLEDGE_INTERVAL_DAYS = 2  # publish a new briefing every N days, not every day


def sync_knowledge():
    knowledge = load_json(KNOWLEDGE_PATH, {"updatedAt": None, "items": []})
    pool = load_json(POOL_PATH, {"items": []}).get("items", [])
    state = load_json(STATE_PATH, {"nextIndex": 0})
    today_dt = datetime.now(timezone.utc).date()
    today = today_dt.strftime("%Y-%m-%d")

    items = knowledge.get("items", [])
    last_id = items[0].get("id") if items else None
    due = True
    if last_id:
        try:
            last_dt = datetime.strptime(last_id, "%Y-%m-%d").date()
            due = (today_dt - last_dt).days >= KNOWLEDGE_INTERVAL_DAYS
        except Exception:
            due = True
    already_have_today = any(it.get("id") == today for it in items)

    # Never publish the same topic twice. Walk the pool from nextIndex and take
    # the first entry whose title hasn't been published yet; once every pool
    # topic is out, publishing pauses until new topics are added to the pool.
    published_titles = {norm_title(it.get("title", "")) for it in items}
    entry = None
    if due and not already_have_today and pool:
        start = state.get("nextIndex", 0)
        for step in range(len(pool)):
            idx = (start + step) % len(pool)
            if norm_title(pool[idx].get("title", "")) not in published_titles:
                entry = pool[idx]
                break
    if entry is not None:
        items.insert(0, {
            "id": today, "title": entry["title"], "body": entry["body"],
            "tags": entry.get("tags", []), "createdAt": now_iso(),
        })
        items = items[:MAX_KNOWLEDGE]
        state["nextIndex"] = idx + 1
        save_json(STATE_PATH, state)
        print(f"knowledge: published '{entry['title']}' for {today}")
    elif due and not already_have_today and pool:
        print("knowledge: every topic in the pool has been published; add new topics to data/knowledge-pool.json")
    else:
        print(f"knowledge: not due yet (last published {last_id}, interval {KNOWLEDGE_INTERVAL_DAYS}d)")

    save_json(KNOWLEDGE_PATH, {"updatedAt": now_iso(), "items": items})


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    sync_knowledge()
    learn_items = sync_learn_pages()
    sync_sitemap(learn_items)
    sync_news()
    sync_launches()
    sync_prices()
    sync_defi()
    sync_hyperliquid()
    sync_sentiment()
    sync_dominance()


if __name__ == "__main__":
    main()
