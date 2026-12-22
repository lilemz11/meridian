"""Checks for scripts/closes.py that need no network. Run: python tests/closes_test.py"""
import pathlib, sys
from datetime import datetime, timezone
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import closes as c

ts = lambda *a: int(datetime(*a, tzinfo=timezone.utc).timestamp())
result = {"meta": {"gmtoffset": -18000, "currentTradingPeriod": {"regular": {"end": ts(2026, 12, 22, 21)}}},
          "timestamp": [ts(2026, 12, 21, 14, 30), ts(2026, 12, 22, 14, 30)],
          "indicators": {"quote": [{"close": [100.0, 101.0]}]}}
midday = datetime(2026, 12, 22, 17, tzinfo=timezone.utc)
evening = datetime(2026, 12, 22, 21, 30, tzinfo=timezone.utc)
assert c.finished(result, midday) == [["2026-12-21", 100.0]], "a price from the middle of the day is not a close"
assert c.finished(result, evening)[-1] == ["2026-12-22", 101.0], "today's close is used after the bell"

s = [{"id": "SP500", "obs": [["2026-12-17", 1], ["2026-12-18", 2]]}]
closes = {"SP500": [["2026-12-18", 9], ["2026-12-21", 3]]}
c.overlay(s, closes)
assert s[0]["obs"][-2:] == [["2026-12-18", 2], ["2026-12-21", 3]] and s[0]["filled"] == 1, "FRED wins for a date it has"
c.overlay(s, closes)
assert len(s[0]["obs"]) == 3, "running twice adds nothing twice"
s[0] = {"id": "SP500", "obs": [["2026-12-18", 2], ["2026-12-21", 3.1]]}
c.overlay(s, closes)
assert "via" not in s[0] and s[0]["obs"][-1][1] == 3.1, "nothing is added once FRED catches up"
assert c.merge([["a", 1]], []) == [["a", 1]], "a failed fetch keeps earlier closes"
print("closes checks passed")
