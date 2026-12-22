"""Collect the stocks being talked about on Reddit (via ApeWisdom) and StockTwits.

Writes data/buzz.json. Each source keeps its last good snapshot when a fetch
fails, so the page never goes blank. Hand-written notes in the file's "notes"
key are kept as they are.
"""
import html, json, pathlib, re, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone, timedelta

P = pathlib.Path("data/buzz.json")
UA = {"User-Agent": "Mozilla/5.0 (MERIDIAN dashboard; GitHub Actions)", "Accept": "application/json"}
NOW = datetime.now(timezone.utc)

# Tickers that are also everyday words or trading slang, so Reddit mention
# counts for them are mostly noise (e.g. "DTE" = days to expiry, "ES" = S&P futures).
NOISE = set("""A AGI AI ALL AM AN ANY API ARE AT ATH ATR BE BIG BY CAN CD CEO CFO DD DTE EOD EPS ES ET EU EV FOR FUD GDP GO
HAS HE HOLD IQ IT IPO IRS JOB LOVE MA MOON NEW NOW ON ONE OPEN OR OUT PM PR REAL RH RSI SEE SMA SO TA TV UK USA VC
WSB YOLO YOU BOOM PUMP UP DC LOT EDIT DNA LOW GOOD BEST CASH FUN HUGE PLAY RUN SAFE TOP WIN""".split())
FUNDS = {"SPY", "QQQ", "VOO", "VTI", "VT", "VXUS", "SGOV", "IWM", "DIA", "SPX", "TQQQ", "SQQQ", "SOXL", "SOXS", "UVXY", "SCHD", "BND", "BIL", "VUG", "VGT", "GLD", "SLV", "TLT"}
FUND_NAME = re.compile(r"\b(ETF|Trust|Fund|ProShares|Direxion|iShares|Vanguard|Index)\b", re.I)


def get(url, headers=UA):
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read(5_000_000))


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


try:
    old = json.loads(P.read_text())
except (OSError, ValueError):
    old = {}
out = {"asOf": NOW.isoformat(timespec="seconds"), "notes": old.get("notes", {}), "errors": []}

# ---- Reddit, counted by ApeWisdom (r/wallstreetbets, r/stocks, r/investing and others) ----
try:
    rows = []
    for page in (1, 2):
        rows += get(f"https://apewisdom.io/api/v1.0/filter/all-stocks/page/{page}").get("results", [])
    keep = []
    for x in rows:
        t = str(x.get("ticker", "")).upper()
        name = str(x.get("name", "")).replace("&amp;", "&")
        if not t or t in NOISE or t in FUNDS or FUND_NAME.search(name):
            continue
        keep.append({"ticker": t, "name": name, "rank": int(x.get("rank") or 0),
                     "rank24": int(x.get("rank_24h_ago") or 0) or None,
                     "mentions": int(x.get("mentions") or 0), "mentions24": int(x.get("mentions_24h_ago") or 0),
                     "upvotes": int(x.get("upvotes") or 0)})
    if not keep:
        raise ValueError("no Reddit rows")
    out["reddit"] = {"asOf": NOW.isoformat(timespec="seconds"), "source": "https://apewisdom.io/all-stocks/", "items": keep[:40]}
except Exception as e:  # keep the last good snapshot
    out["errors"].append(f"reddit: {e}")
    if old.get("reddit"):
        out["reddit"] = old["reddit"]

# ---- StockTwits trending ----
try:
    syms = get("https://api.stocktwits.com/api/2/trending/symbols.json").get("symbols", [])
    keep = []
    for x in syms:
        if x.get("instrument_class") not in ("Stock", "DepositoryReceipt"):
            continue
        f = x.get("fundamentals") or {}
        tr = x.get("trends") or {}
        keep.append({"ticker": x.get("symbol"), "name": (x.get("title") or "").strip(), "rank": x.get("rank"),
                     "score": round(num(x.get("trending_score")) or 0, 2), "watchers": x.get("watchlist_count"),
                     "sector": x.get("sector") or "", "industry": x.get("industry") or "",
                     "mcap": num(f.get("MarketCapitalization") or f.get("MarketCap")),
                     "summary": tr.get("summary"), "summaryAt": tr.get("summary_at")})
    if not keep:
        raise ValueError("no StockTwits rows")
    out["stocktwits"] = {"asOf": NOW.isoformat(timespec="seconds"), "source": "https://stocktwits.com/sentiment/trending", "items": keep}
except Exception as e:
    out["errors"].append(f"stocktwits: {e}")
    if old.get("stocktwits"):
        out["stocktwits"] = old["stocktwits"]

# ---- When each ticker first showed up, so the page can flag newcomers ----
seen = old.get("seen", {})
today = NOW.date().isoformat()
for src in ("reddit", "stocktwits"):
    for x in (out.get(src) or {}).get("items", [])[:30]:
        s = seen.setdefault(x["ticker"], {"first": today})
        s["last"] = today
cut = (NOW - timedelta(days=30)).date().isoformat()
out["seen"] = {t: s for t, s in seen.items() if s.get("last", "") >= cut}

# ---- Price (Yahoo Finance chart) and analyst consensus (stockanalysis.com) for each chatter stock ----
BROWSER = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
           "Accept": "application/json, text/plain, */*"}


def quote(t):
    d = get(f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(t)}?range=6mo&interval=1d")
    r = d["chart"]["result"][0]
    m = r["meta"]
    closes = (r.get("indicators", {}).get("quote") or [{}])[0].get("close") or []
    pts = [[datetime.fromtimestamp(a, timezone.utc).date().isoformat(), round(c, 2)]
           for a, c in zip(r.get("timestamp") or [], closes) if c is not None]
    if not pts:
        raise ValueError("no prices")
    price = num(m.get("regularMarketPrice")) or pts[-1][1]
    return {"price": round(price, 2), "asOf": datetime.fromtimestamp(m.get("regularMarketTime") or 0, timezone.utc).isoformat(timespec="minutes"),
            "prev": pts[-2][1] if len(pts) > 1 else None, "hi52": num(m.get("fiftyTwoWeekHigh")), "lo52": num(m.get("fiftyTwoWeekLow")),
            "volume": m.get("regularMarketVolume"), "exchange": m.get("fullExchangeName") or m.get("exchangeName"), "closes": pts[-126:]}


def ratings(t):
    """Analyst consensus from stockanalysis.com's forecast page (data from S&P Global)."""
    url = f"https://stockanalysis.com/stocks/{urllib.parse.quote(t.lower())}/forecast/"
    try:
        req = urllib.request.Request(url, headers={**BROWSER, "Accept": "text/html"})
        with urllib.request.urlopen(req, timeout=20) as r:
            page = r.read(3_000_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise ValueError("not covered")
        raise
    text = html.unescape(re.sub(r"<[^>]+>", "", page))
    m = re.search(r'According to (\d+) analysts?.{0,80}?consensus rating of "([^"]+)" and an average price target of \$([\d,.]+)', text)
    if not m:
        raise ValueError("no coverage")
    money = lambda v: float(v.replace(",", "").rstrip("."))
    out = {"analysts": int(m.group(1)), "consensus": m.group(2), "avg": money(m.group(3)), "source": url,
           "asOf": NOW.isoformat(timespec="minutes")}
    lo = re.search(r"lowest is \$([\d,.]+)", text[m.start():m.start() + 600])
    hi = re.search(r"highest is \$([\d,.]+)", text[m.start():m.start() + 600])
    out["low"], out["high"] = (money(lo.group(1)) if lo else None), (money(hi.group(1)) if hi else None)
    recs = re.findall(r'\{buy:(\d+),hold:(\d+),sell:(\d+),month:"([^"]+)",total:\d+,strongBuy:(\d+),strongSell:(\d+)\}', page)
    if recs:
        b, h, s_, month, sb, ss = recs[-1]
        out.update({"sb": int(sb), "b": int(b), "h": int(h), "s": int(s_), "ss": int(ss), "mixMonth": month})
    time.sleep(0.5)  # be gentle
    return out


old_detail = old.get("detail", {})
tickers = []
for x in (out.get("stocktwits") or {}).get("items", []) + (out.get("reddit") or {}).get("items", [])[:25]:
    t = {"GOOGL": "GOOG"}.get(x["ticker"], x["ticker"])
    if t not in tickers:
        tickers.append(t)
# The hand-written Hot stocks cards take their price and analyst targets from here too, so they come first.
try:
    cards = [s["ticker"] for s in json.loads(pathlib.Path("data/hotstocks.json").read_text())["stocks"]]
except (OSError, ValueError, KeyError):
    cards = []
tickers = cards + [t for t in tickers if t not in cards]
detail, strikes = {}, {"quote": 0, "ratings": 0}
for t in tickers:
    d = dict(old_detail.get(t, {}))
    if strikes["quote"] < 4:
        try:
            d["quote"] = quote(t); strikes["quote"] = 0
        except Exception as e:
            strikes["quote"] += 1
            if strikes["quote"] == 4: out["errors"].append(f"prices: stopped after repeated failures ({type(e).__name__} {getattr(e, 'code', '')})")
    # analyst views change slowly: refresh at most every 12 hours
    fresh = d.get("ratings", {}).get("asOf", "") > (NOW - timedelta(hours=12)).isoformat()
    if strikes["ratings"] < 4 and not fresh:
        try:
            d["ratings"] = ratings(t); strikes["ratings"] = 0
        except ValueError:
            d.setdefault("ratings", {"none": True, "asOf": NOW.isoformat(timespec="minutes")})
        except Exception as e:
            strikes["ratings"] += 1
            if strikes["ratings"] == 4: out["errors"].append(f"ratings: stopped after repeated failures ({type(e).__name__} {getattr(e, 'code', '')})")
    if d:
        detail[t] = d
out["detail"] = detail

if not out.get("reddit") and not out.get("stocktwits"):
    raise SystemExit("No buzz data from either source: " + "; ".join(out["errors"]))
P.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print("buzz:", len((out.get("reddit") or {}).get("items", [])), "reddit,", len((out.get("stocktwits") or {}).get("items", [])), "stocktwits,", sum("quote" in d for d in detail.values()), "prices,",
      sum(bool(d.get("ratings", {}).get("avg")) for d in detail.values()), "with ratings", out["errors"] or "")
print("cards:", {t: (detail.get(t, {}).get("quote", {}).get("price"), detail.get(t, {}).get("ratings", {}).get("avg")) for t in cards})
