"""Check the hand-written files behind the Morning brief and Hot stocks. Run from the repository root.

  python3 scripts/check_brief.py             check that the files have what the pages need
  python3 scripts/check_brief.py --new       also check today's writing rules (length, repeats)
"""
import json, re, sys

problems = []
bad = lambda f, m: problems.append(f"{f}: {m}")
DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def load(name, keys):
    try:
        d = json.load(open(f"data/{name}", encoding="utf-8"))
    except (OSError, ValueError) as e:
        bad(name, e)
        return {}
    for k in keys:
        if k not in d:
            bad(name, f"missing {k}")
    return d


def urls(name, x):
    if isinstance(x, dict):
        for k, v in x.items():
            if k in ("url", "source") and isinstance(v, str) and v.startswith("http") and not v.startswith("https://"):
                bad(name, f"not https: {v}")
            if k == "url" and not str(v).startswith("https://"):
                bad(name, f"bad url: {v}")
            urls(name, v)
    elif isinstance(x, list):
        for v in x:
            urls(name, v)


b = load("brief.json", ["date", "updated", "ticks", "stories", "calendar", "talk", "learn"])
a = load("advisor.json", ["date", "updated", "mood", "plain", "headlines", "whatsnew", "training"])
h = load("hotstocks.json", ["asOf", "note", "market", "stocks", "upcoming"])
for name, d in (("brief.json", b), ("advisor.json", a), ("hotstocks.json", h)):
    urls(name, d)
    if not DAY.match(str(d.get("date", d.get("asOf", "")))):
        bad(name, "date must be YYYY-MM-DD")
stories = b.get("stories", [])
for s in stories:
    for k in ("title", "short", "body", "why", "source", "url", "date", "dept"):
        if not s.get(k) and (k != "short" or s.get("lead")):  # only lead stories need a one-line version
            bad("brief.json", f"story '{s.get('title')}' is missing {k}")
    if s.get("dept") not in ("markets", "economy", "benefits", "policy", "trades"):
        bad("brief.json", f"unknown dept {s.get('dept')}")
if not any(s.get("lead") for s in stories):
    bad("brief.json", "no lead story")
for c in b.get("calendar", []):
    if not DAY.match(c.get("date", "")) or not c.get("what"):
        bad("brief.json", f"calendar item {c}")
for s in h.get("stocks", []):
    for k in ("ticker", "name", "sector", "tags", "headline", "price", "priceDate", "street", "why", "bull", "bear", "pending", "client", "actions", "sources"):
        if k not in s:
            bad("hotstocks.json", f"{s.get('ticker')} is missing {k}")

if "--new" in sys.argv:
    words = lambda t: len(str(t).split())
    if b.get("date") != a.get("date"):
        bad("brief.json", "brief and advisor files have different dates")
    if not 6 <= len(stories) <= 8:
        bad("brief.json", f"{len(stories)} stories; write 6 to 8")
    if sum(bool(s.get("lead")) for s in stories) != 3:
        bad("brief.json", "mark exactly 3 lead stories")
    if sum(s.get("dept") == "trades" for s in stories) > 1:
        bad("brief.json", "at most 1 trades story")
    for s in stories:
        if words(s.get("short")) > 25 or words(s.get("body")) > 60 or words(s.get("why")) > 40:
            bad("brief.json", f"too long: {s.get('title')}")
    key = lambda t: set(re.findall(r"[a-z0-9$%.]{4,}", t.lower()))
    for s in stories:
        for x in a.get("headlines", []):
            p, q = key(s.get("title", "")), key(x.get("title", ""))
            if len(p & q) >= 3 and len(p & q) / max(1, min(len(p), len(q))) >= 0.5:
                bad("brief.json", f"story repeats a client headline: {s.get('title')}")

print("\n".join(problems) if problems else "brief and hot stocks files look right")
sys.exit(bool(problems))
