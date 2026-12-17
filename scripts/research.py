import json, pathlib, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
class PlainText(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts=[]
    def handle_data(self, data): self.parts.append(data)
def excerpt(value):
    parser=PlainText(); parser.feed(value or '')
    words=' '.join(' '.join(parser.parts).split()).split()
    return ' '.join(words[:55])+('…' if len(words)>55 else '')
from datetime import datetime, timezone
from urllib.parse import urlparse
from email.utils import parsedate_to_datetime
p=pathlib.Path("data/research.json")
try: old=json.loads(p.read_text()).get("items",[])
except (OSError,ValueError): old=[]
feeds={"Federal Reserve":"https://www.federalreserve.gov/feeds/press_all.xml","SEC":"https://www.sec.gov/news/pressreleases.rss","DOL":"https://www.dol.gov/rss/releases.xml","BEA":"https://www.bea.gov/rss/rss.xml"}
rows={x["url"]:x for x in old}
errors=[]
now=datetime.now(timezone.utc).isoformat()
for source,url in feeds.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"MERIDIAN research reader (GitHub Actions)"})
        with urllib.request.urlopen(req,timeout=25) as response:
            root=ET.fromstring(response.read(4000000))
        A="{http://www.w3.org/2005/Atom}"
        entries=root.findall(".//item") or root.findall(".//"+A+"entry")
        found=0
        for item in entries:
            title=(item.findtext("title","") or item.findtext(A+"title","")).strip()
            link=(item.findtext("link","") or "").strip()
            if not link:
                el=item.find(A+"link")
                link=(el.get("href","") if el is not None else "").strip()
            if link.startswith("http://"): link="https://"+link[7:]
            if not title or urlparse(link).scheme!="https": continue
            date=item.findtext("pubDate","") or item.findtext(A+"updated","") or item.findtext(A+"published","")
            try: date=parsedate_to_datetime(date).isoformat()
            except (ValueError,TypeError):
                try: date=datetime.fromisoformat(date.replace("Z","+00:00")).isoformat()
                except ValueError: date=""
            summary=excerpt(item.findtext("description","") or item.findtext(A+"summary",""))
            rows[link]={"summary":summary or rows.get(link,{}).get("summary",""),"title":title,"url":link,"source":source,"published":date,"collected":rows.get(link,{}).get("collected",now)}
            found+=1
        if not found: errors.append(source+": feed returned no usable items")
    except Exception as e: errors.append(source+": collection failed ("+type(e).__name__+")")
p.parent.mkdir(exist_ok=True)
p.write_text(json.dumps({"generated":now,"errors":errors,"items":sorted(rows.values(),key=lambda x:x.get("published") or x.get("collected",""),reverse=True)[:1000]},indent=2))
