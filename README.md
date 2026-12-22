# MERIDIAN

Markets, economy and policy, in one daily view.

A static dashboard served by GitHub Pages. Start at `index.html` (Today).

## Pages
- **Daily:** Today (`index.html`), Morning brief (`brief.html`), Data explorer (`signals.html`)
- **Analysis:** Markets, Hot stocks (`hot-stocks.html`, list in `data/hotstocks.json`; social chatter in `data/buzz.json`), Economy, Industry, Resource atlas
- **Policy:** Politics, Financial policy
- **Tools & learning:** Research tools (`tools.html`), Planning ideas, Learn. The classic terminal is kept at `toolkit.html`.

## Fresh data
`.github/workflows/research.yml` runs every 15 minutes on weekdays (12:00–22:59 UTC) and twice a day on weekends. It:
1. collects official releases (Fed, SEC, DOL, BEA) into `data/research.json`,
2. pulls 60+ FRED series into `data/markets.json` (no API key needed),
3. collects the stocks trending on Reddit (via ApeWisdom) and StockTwits, plus each one's price (Yahoo Finance chart) and analyst consensus (stockanalysis.com, refreshed every 12 hours), into `data/buzz.json` (crowd notes under `notes` are hand-written and kept),
4. copies the latest hand-written morning brief into `data/brief.json`,
and commits the changes, which GitHub Pages publishes automatically.

## Go live
1. Settings → General → Danger zone → Change visibility → Public (free GitHub Pages needs a public repo).
2. Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.
3. Actions → MERIDIAN public research → Run workflow, to fetch today's data right away.
