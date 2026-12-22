"""Collect market and economic series for the MERIDIAN morning brief.

Reads FRED and writes data/markets.json with recent observations for each
series. With a FRED_API_KEY environment variable (free key from
https://fredaccount.stlouisfed.org/apikeys, stored as a repository secret) it
uses FRED's official API; without one it falls back to the public graph CSV
endpoint, which FRED has been refusing from GitHub's servers since Dec 2026.
A failed series keeps its previous observations and is listed in "errors", so
one bad request never blanks the brief. If the first several requests all
fail, the rest are skipped, so a FRED outage costs seconds, not most of an hour.
"""
import csv, io, json, os, pathlib, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import date, datetime, timedelta, timezone

OUT = pathlib.Path("data/markets.json")

# id, label, group, unit, how to describe change, frequency
SERIES = [
    # markets
    ("SP500", "S&P 500", "markets", "index", "pct", "d"),
    ("DJIA", "Dow", "markets", "index", "pct", "d"),
    ("NASDAQCOM", "Nasdaq", "markets", "index", "pct", "d"),
    ("VIXCLS", "VIX", "markets", "level", "pts", "d"),
    ("DCOILWTICO", "Oil (WTI)", "markets", "usd", "pct", "d"),
    ("DTWEXBGS", "US dollar", "markets", "index", "pct", "d"),
    # rates and credit
    ("DGS3MO", "3-month Treasury", "rates", "pct", "bp", "d"),
    ("DGS2", "2-yr Treasury", "rates", "pct", "bp", "d"),
    ("DGS10", "10-yr Treasury", "rates", "pct", "bp", "d"),
    ("DGS30", "30-yr Treasury", "rates", "pct", "bp", "d"),
    ("DFII10", "10-yr real yield", "rates", "pct", "bp", "d"),
    ("T10YIE", "10-yr breakeven inflation", "rates", "pct", "bp", "d"),
    ("T10Y2Y", "10-yr minus 2-yr", "rates", "pct", "bp", "d"),
    ("T10Y3M", "10-yr minus 3-month", "rates", "pct", "bp", "d"),
    ("DFF", "Fed funds rate", "rates", "pct", "bp", "d"),
    ("SOFR", "SOFR", "rates", "pct", "bp", "d"),
    ("DPRIME", "Prime rate", "rates", "pct", "bp", "d"),
    ("MORTGAGE30US", "30-yr mortgage", "rates", "pct", "bp", "w"),
    ("BAMLH0A0HYM2", "High-yield spread", "credit", "pct", "bp", "d"),
    ("BAMLC0A0CM", "Investment-grade spread", "credit", "pct", "bp", "d"),
    ("BAMLH0A3HYC", "CCC and lower spread", "credit", "pct", "bp", "d"),
    ("NFCI", "Financial conditions (NFCI)", "credit", "level", "pts", "w"),
    ("STLFSI4", "Financial stress index", "credit", "level", "pts", "w"),
    ("DRCCLACBS", "Credit card delinquency", "credit", "pct", "pp", "q"),
    ("DRTSCILM", "Banks tightening business loans", "credit", "pct", "pp", "q"),
    # Fed and liquidity
    ("WALCL", "Fed balance sheet", "liquidity", "usd_mil", "pct", "w"),
    ("RRPONTSYD", "Overnight reverse repo", "liquidity", "usd_bil", "pct", "d"),
    ("WRMFNS", "Retail money market funds", "liquidity", "usd_bil", "pct", "w"),
    ("M2SL", "M2 money supply", "liquidity", "yoy", "pp", "m"),
    # economy: consumers
    ("PCEC96", "Real consumer spending", "consumer", "usd_bil", "pct", "m"),
    ("RRSFS", "Real retail sales", "consumer", "usd_mil", "pct", "m"),
    ("PSAVERT", "Personal saving rate", "consumer", "pct", "pp", "m"),
    ("DSPIC96", "Real disposable income", "consumer", "usd_bil", "pct", "m"),
    ("UMCSENT", "Consumer sentiment", "consumer", "level", "pts", "m"),
    # economy: labor
    ("UNRATE", "Unemployment rate", "labor", "pct", "pp", "m"),
    ("PAYEMS", "Payroll jobs", "labor", "jobs", "k", "m"),
    ("ICSA", "Initial jobless claims", "labor", "persons", "pct", "w"),
    ("JTSJOL", "Job openings", "labor", "jobs", "pct", "m"),
    ("CES0500000003", "Hourly earnings growth", "labor", "yoy", "pp", "m"),
    ("CIVPART", "Labor force participation", "labor", "pct", "pp", "m"),
    ("LNS14027662", "Unemployment, college graduates", "labor", "pct", "pp", "m"),
    # economy: inflation
    ("CPIAUCSL", "Inflation (CPI)", "inflation", "yoy", "pp", "m"),
    ("CPILFESL", "Core CPI", "inflation", "yoy", "pp", "m"),
    ("PCEPILFE", "Core PCE (Fed's gauge)", "inflation", "yoy", "pp", "m"),
    ("CUSR0000SAH1", "Shelter inflation", "inflation", "yoy", "pp", "m"),
    ("CPIUFDSL", "Food inflation", "inflation", "yoy", "pp", "m"),
    ("CPIMEDSL", "Medical care inflation", "inflation", "yoy", "pp", "m"),
    ("CWUR0000SA0", "CPI-W (Social Security COLA gauge)", "inflation", "yoy", "pp", "m"),
    ("CUSR0000SEHA", "Rent inflation", "inflation", "yoy", "pp", "m"),
    ("CUSR0000SEEB", "Tuition & childcare inflation", "inflation", "yoy", "pp", "m"),
    ("ECIALLCIV", "Employment cost index", "labor", "yoy", "pp", "q"),
    # economy: growth and business
    ("GDPC1", "Real GDP growth", "growth", "yoy", "pp", "q"),
    ("INDPRO", "Industrial production", "growth", "yoy", "pp", "m"),
    ("DGORDER", "Durable goods orders", "growth", "usd_mil", "pct", "m"),
    # housing and construction
    ("HOUST", "Housing starts", "trades", "rate_k", "pct", "m"),
    ("PERMIT", "Building permits", "trades", "rate_k", "pct", "m"),
    ("USCONS", "Construction jobs", "trades", "jobs", "k", "m"),
    ("TTLCONS", "Construction spending", "trades", "usd_mil", "pct", "m"),
    ("WPUSI012011", "Construction materials prices", "trades", "yoy", "pp", "m"),
    ("CSUSHPINSA", "Home prices", "trades", "yoy", "pp", "m"),
    ("TLRESCONS", "Residential construction spending", "trades", "usd_mil", "pct", "m"),
    ("TLNRESCONS", "Nonresidential construction spending", "trades", "usd_mil", "pct", "m"),
    ("CES2000000003", "Construction hourly earnings", "trades", "usd", "pct", "m"),
    ("JTS2300JOL", "Construction job openings", "trades", "rate_k", "pct", "m"),
    ("WPU081", "Lumber and wood prices", "trades", "yoy", "pp", "m"),
    ("WPU1017", "Steel mill products prices", "trades", "yoy", "pp", "m"),
    ("BUSLOANS", "Business loans at banks", "credit", "usd_bil", "pct", "m"),
    # global
    ("BOPGSTB", "Trade balance", "global", "usd_mil", "abs", "m"),
]

# Enough history for a 3-month chart, and 13 months for year-over-year.
LOOKBACK = {"d": 190, "w": 430, "m": 1150, "q": 2300}


def parse(text):
    """Return [[date, value], ...] from a FRED graph CSV, skipping blanks."""
    rows = []
    reader = csv.reader(io.StringIO(text))
    header = next(reader, None)
    if not header or len(header) < 2:
        raise ValueError("unexpected header")
    for row in reader:
        if len(row) < 2:
            continue
        day, raw = row[0].strip(), row[1].strip()
        if raw in ("", "."):
            continue
        try:
            datetime.strptime(day, "%Y-%m-%d")
            rows.append([day, round(float(raw), 4)])
        except ValueError:
            continue
    return rows


def yoy(rows):
    """Turn a monthly index into year-over-year percent change."""
    by = {d: v for d, v in rows}
    out = []
    for d, v in rows:
        prev = f"{int(d[:4]) - 1}{d[4:]}"
        if prev in by and by[prev]:
            out.append([d, round((v / by[prev] - 1) * 100, 2)])
    return out


API_KEY = os.environ.get("FRED_API_KEY", "").strip()


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "MERIDIAN market brief (GitHub Actions)"})
    last = None
    for attempt in range(2):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.read(4_000_000).decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (400, 401, 403, 404):  # refusals don't get better on retry
                break
            time.sleep(3 * (attempt + 1))
        except Exception as e:  # retry transient failures
            last = e
            time.sleep(3 * (attempt + 1))
    raise last


def fetch_rows(sid, start):
    """Return [[date, value], ...] for a series from its start date."""
    if API_KEY:
        q = urllib.parse.urlencode({"series_id": sid, "observation_start": start, "api_key": API_KEY, "file_type": "json"})
        data = json.loads(get("https://api.stlouisfed.org/fred/series/observations?" + q))
        rows = []
        for o in data.get("observations", []):
            try:
                rows.append([o["date"], round(float(o["value"]), 4)])
            except (KeyError, TypeError, ValueError):
                continue  # "." marks a missing day
        return rows
    return parse(get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start}"))


def why(e):
    code = getattr(e, "code", None)
    return f"{type(e).__name__} {code}" if code else type(e).__name__


def main():
    try:
        previous = json.loads(OUT.read_text())
        kept = {k: previous[k] for k in ("closes", "sectors") if k in previous}  # written by closes.py
        old = {s["id"]: s for s in previous.get("series", [])}
        age = datetime.now(timezone.utc) - datetime.fromisoformat(previous["generated"])
    except (OSError, ValueError, KeyError, TypeError):
        old, age, kept = {}, None, {}
    # The research workflow runs every 15 minutes; FRED updates daily.
    # Compare with what was requested last time, so a series FRED rejects does not force a refetch every run.
    asked = set(previous.get("requested") or old) if old else set()
    same_list = asked == {row[0] for row in SERIES}
    fresh = bool(old) and not previous.get("errors")  # retry sooner while series are failing
    if same_list and fresh and age is not None and age < timedelta(hours=3) and "--force" not in sys.argv:
        print(f"markets.json is {age} old; skipping")
        return 0
    today = date.today()
    series, errors = [], []
    ok = fails = 0
    for sid, label, group, unit, change, freq in SERIES:
        start = (today - timedelta(days=LOOKBACK[freq])).isoformat()
        entry = {"id": sid, "label": label, "group": group, "unit": unit, "change": change, "freq": freq}
        try:
            if not ok and fails >= 5:
                raise RuntimeError("skipped: FRED refused the first requests")
            rows = fetch_rows(sid, start)
            if unit == "yoy":
                rows = yoy(rows)
            if not rows:
                raise ValueError("no observations")
            entry["obs"] = rows[-{"d": 130, "w": 60, "m": 26, "q": 20}[freq]:]
            ok += 1
        except Exception as e:
            fails += 1
            errors.append(f"{label}: collection failed ({why(e)})")
            if sid in old and old[sid].get("obs"):
                n = old[sid].get("filled", 0)  # closes.py adds its own points back
                entry["obs"] = old[sid]["obs"][:-n] if n else old[sid]["obs"]
                entry["stale"] = True
            else:
                continue
        series.append(entry)
    if not series:
        print("No series collected; leaving markets.json unchanged", file=sys.stderr)
        return 1
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "Federal Reserve Bank of St. Louis (FRED)",
        "errors": errors,
        "requested": [row[0] for row in SERIES],
        **kept,
        "series": series,
    }, indent=1))
    print(f"{len(series)} series, {len(errors)} errors, via {'FRED API' if API_KEY else 'FRED graph CSV'}")
    if errors:
        print("first errors:", "; ".join(errors[:3]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
