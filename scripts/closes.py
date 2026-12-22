"""Fill in the latest closing prices that FRED posts late, and the sector funds.

FRED carries the S&P 500, VIX and Treasury yields a business day or more behind.
This runs after markets.py on every collection and updates data/markets.json:
  - index closes (S&P 500, Dow, Nasdaq, VIX) from Yahoo Finance's daily chart
  - Treasury yields from the Treasury Department, the source FRED itself republishes
  - "sectors": the last session's move for the 11 S&P sector funds
Only finished sessions are used, never a price from the middle of the day.
FRED's own number always wins for a date it has. Fetched closes are kept under
"closes", so a failed request never makes a number go backwards.
"""
import csv, io, json, pathlib, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

OUT = pathlib.Path("data/markets.json")
NOW = datetime.now(timezone.utc)
UA = {"User-Agent": "Mozilla/5.0 (MERIDIAN dashboard; GitHub Actions)", "Accept": "*/*"}

INDEXES = {"SP500": "^GSPC", "DJIA": "^DJI", "NASDAQCOM": "^IXIC", "VIXCLS": "^VIX"}
SECTORS = [("XLK", "Technology"), ("XLC", "Communication"), ("XLY", "Consumer discretionary"), ("XLP", "Consumer staples"),
           ("XLE", "Energy"), ("XLF", "Financials"), ("XLV", "Health care"), ("XLI", "Industrials"),
           ("XLB", "Materials"), ("XLRE", "Real estate"), ("XLU", "Utilities")]
YIELDS = {"daily_treasury_yield_curve": {"3 Mo": "DGS3MO", "2 Yr": "DGS2", "10 Yr": "DGS10", "30 Yr": "DGS30"},
          "daily_treasury_real_yield_curve": {"10 YR": "DFII10"}}


def fetch(url):
    last = None
    for attempt in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                return r.read(4_000_000).decode("utf-8", "replace")
        except Exception as e:
            last = e
            time.sleep(2)
    raise last


def finished(result, now=NOW, field="close"):
    """[[date, value], ...] for sessions that have ended, from a Yahoo chart result."""
    meta = result["meta"]
    tz = timezone(timedelta(seconds=meta.get("gmtoffset") or 0))
    end = ((meta.get("currentTradingPeriod") or {}).get("regular") or {}).get("end") or 0
    # closing values settle a few minutes after the bell
    done = now.timestamp() >= end + 20 * 60
    live_day = datetime.fromtimestamp(end, tz).date().isoformat() if end else now.astimezone(tz).date().isoformat()
    ind = result["indicators"]
    values = ind["adjclose"][0]["adjclose"] if field == "adjclose" else ind["quote"][0]["close"]
    rows = {}
    for t, v in zip(result.get("timestamp") or [], values):
        day = datetime.fromtimestamp(t, tz).date().isoformat()
        if v is None or day > live_day or (day == live_day and not done):
            continue
        rows[day] = v
    return sorted([d, v] for d, v in rows.items())


def chart(symbol, field="close"):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(symbol)}?range=1mo&interval=1d"
    return finished(json.loads(fetch(url))["chart"]["result"][0], field=field)


def treasury(kind, year):
    """{column: [[date, value], ...]} from the Treasury Department's daily rates file."""
    url = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/"
           f"{year}/all?type={kind}&field_tdr_date_value={year}&page&_format=csv")
    out = {}
    for row in csv.DictReader(io.StringIO(fetch(url))):
        day = datetime.strptime(row["Date"], "%m/%d/%Y").date().isoformat()
        for col, v in row.items():
            if col != "Date" and v not in (None, "", "N/A"):
                out.setdefault(col.strip(), []).append([day, float(v)])
    if not out:
        raise ValueError("empty file")
    return {c: sorted(r) for c, r in out.items()}


def merge(old, new, keep=15):
    rows = {d: v for d, v in old or []}
    rows.update({d: v for d, v in new})
    return sorted([d, v] for d, v in rows.items())[-keep:]


def overlay(series, closes):
    """Add closes newer than FRED's last observation to each series."""
    for s in series:
        extra = closes.get(s["id"])
        if not extra or not s.get("obs"):
            continue
        n = s.get("filled", 0)  # points added by an earlier run
        base = s["obs"][:-n] if n else s["obs"]
        add = [r for r in extra if r[0] > base[-1][0]]
        s["obs"] = base + add
        if add:
            s["filled"] = len(add)
            s["via"] = "Yahoo Finance" if s["id"] in INDEXES else "US Treasury"
        else:
            s.pop("filled", None)
            s.pop("via", None)


def main():
    data = json.loads(OUT.read_text())
    before = json.dumps(data)
    closes = data.get("closes") or {}
    problems = []
    for sid, sym in INDEXES.items():
        try:
            closes[sid] = merge(closes.get(sid), [[d, round(v, 2)] for d, v in chart(sym)])
        except Exception as e:
            problems.append(f"{sid}: {type(e).__name__} {getattr(e, 'code', '')}".strip())
    for kind, cols in YIELDS.items():
        try:
            table = treasury(kind, NOW.year)
            for col, sid in cols.items():
                match = next(c for c in table if c.lower() == col.lower())
                closes[sid] = merge(closes.get(sid), table[match])
        except Exception as e:  # also expected for the first day or two of January, before the new file has rows
            problems.append(f"{kind}: {type(e).__name__} {getattr(e, 'code', '')}".strip())
    try:
        # adjusted closes, so a dividend payment does not look like a price drop
        rows = {name: chart(sym, "adjclose") for sym, name in SECTORS}
        day = max(r[-1][0] for r in rows.values())
        plain = chart("XLP")
        print("staples fund, price only:", round((plain[-1][1] / plain[-2][1] - 1) * 100, 2))
        if any(r[-1][0] != day or len(r) < 2 for r in rows.values()):
            raise ValueError("funds are on different dates")
        items = [{"n": n, "v": round((r[-1][1] / r[-2][1] - 1) * 100, 2)} for n, r in rows.items()]
        if day >= (data.get("sectors") or {}).get("date", ""):
            data["sectors"] = {"date": day, "source": "Yahoo Finance", "items": sorted(items, key=lambda x: -x["v"])}
    except Exception as e:
        problems.append(f"sectors: {type(e).__name__} {e}")
    data["closes"] = closes
    overlay(data["series"], closes)
    if json.dumps(data) != before:
        OUT.write_text(json.dumps(data, indent=1))
    last = {s["id"]: s["obs"][-1] for s in data["series"] if s["id"] in closes}
    print("closes:", last, "| sectors:", data.get("sectors"), "| problems:", problems or "none")
    return 0


if __name__ == "__main__":
    sys.exit(main())
