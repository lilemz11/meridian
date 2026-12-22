/* MERIDIAN shared components. Plain JS, no dependencies. */
(()=>{
'use strict';
const M=window.MERIDIAN={};
const $=M.$=id=>document.getElementById(id);
const el=M.el=(tag,props={},...kids)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(props||{})){if(v==null||v===false)continue;if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k==='style')n.setAttribute('style',v);else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v)}for(const c of kids.flat(3))if(c!=null&&c!==false)n.append(c);return n};
const NS='http://www.w3.org/2000/svg';
const sv=M.sv=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n};
const svText=(attrs,text)=>{const t=sv('text',attrs);t.textContent=text;return t};
M.safeUrl=u=>/^https:\/\//i.test(u||'')?u:null;
M.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
M.coarse=matchMedia('(pointer:coarse)').matches;
/* Canvas performance governor. tier 2 = full desktop quality, 1 = phone/tablet, 0 = minimal.
   Phones start at 1; any device drops a tier if its frames keep running long. Artwork reads
   M.perf.dpr() for its pixel ratio, M.perf.detail() for particle counts, M.perf.fancy() for shadow
   blur, and asks M.perf.due(now,lastDraw) before drawing a frame (paces frames, rests while scrolling). */
M.perf=(()=>{const low=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
 let tier=M.coarse||innerWidth<760||low?1:2,ema=0,gem=0,n=0,prev=0,scrolled=-1e9;const subs=new Set();
 addEventListener('scroll',()=>{scrolled=performance.now()},{passive:true});
 return{get tier(){return tier},dpr:()=>Math.min(devicePixelRatio||1,[1,1.5,2][tier]),detail:()=>[.3,.5,1][tier],fancy:()=>tier>1,
  due:(now,last)=>!(tier<2&&now-scrolled<180)&&now-last>=[45,31,0][tier],
  /* run one frame's drawing; if drawing runs long, or frames arrive far apart (the GPU is behind), step down a tier */
  time(fn){const a=performance.now(),gap=a-prev;prev=a;fn();const d=performance.now()-a;ema=n++?ema*.9+d*.1:d;if(gap<250)gem=gem?gem*.9+gap*.1:gap;
   if(n>30&&tier>0&&(ema>(tier>1?14:20)||gem>(tier>1?30:55))){tier--;n=0;ema=0;gem=0;subs.forEach(f=>f(tier))}},
  onChange:f=>subs.add(f)}})();
M.todayNY=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const parseDay=M.parseDay=d=>{const[y,m,a]=String(d).split('-').map(Number);return new Date(y,(m||1)-1,a||1)};
const fmtDay=M.fmtDay=(d,o={month:'short',day:'numeric',year:'numeric'})=>parseDay(d).toLocaleDateString('en-US',o);
const signed=M.signed=(v,dp=2,suf='')=>{const r=Math.abs(v).toFixed(dp),z=+r===0;return(z?'':v>0?'+':v<0?'−':'')+r+suf};
M.dirClass=v=>v>0?'up':v<0?'down':'flat';
M.arrow=v=>v>0?'▲ ':v<0?'▼ ':'';
M.DEPTS={markets:['Markets','#5b3fd1'],trades:['Housing & construction','#b4530a'],economy:['Economy','#0d7f71'],benefits:['Benefits','#b8236f'],policy:['Policy','#1f5fbf']};

/* ---------- navigation ---------- */
/* Sidebar groups, in the order a day's work runs: what happened -> what it means -> what to do. */
const ICON={prep:'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6M4 7v14h3',hot:'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 1.5 2.5 3 2.5-1-2.5-1-5 0-7.5z',today:'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',brief:'M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5',signals:'M3 12h4l3-7 4 14 3-7h4',markets:'M4 19V9M10 19V5M16 19v-7M22 19H2',toolkit:'M14 6l4 4-8 8H6v-4zM13 7l4 4',economy:'M4 20h16M6 16V10M10 16V6M14 16v-4M18 16V8',industry:'M3 20V10l6 4V10l6 4V6h6v14z',atlas:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',politics:'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6z',financialPolicy:'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',tools:'M4 6h16M4 12h10M4 18h7M18 15l3 3-3 3',innovation:'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z',learn:'M2 8l10-5 10 5-10 5zM6 10v5c3 3 9 3 12 0v-5'};
M.GROUPS=[
 ['daily','Daily',[['index.html','Today','today'],['brief.html','Morning brief','brief'],['prep.html','Meeting prep','prep'],['signals.html','Data explorer','signals']]],
 ['analysis','Analysis',[['markets.html','Markets','markets'],['hot-stocks.html','Hot stocks','hot'],['economy.html','Economy','economy'],['industry.html','Industry','industry'],['resource-atlas.html','Resource atlas','atlas']]],
 ['policy','Policy',[['politics.html','Politics','politics'],['financial-policy.html','Financial policy','financialPolicy']]],
 ['act','Tools & learning',[['tools.html','Research tools','tools'],['planning.html','Planning ideas','innovation'],['learn.html','Learn','learn']]]];
M.PAGES=M.GROUPS.flatMap(g=>g[2]);
const icon=k=>{const s=sv('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});s.append(sv('path',{d:ICON[k]||ICON.today}));return s};
M.nav=active=>{
 if(M._nav)return;M._nav=1;
 const st=el('div',{class:'status','aria-live':'polite'},el('b',{},el('span',{class:'dot'}),'Checking data…'),el('span',{}));
 const side=el('aside',{class:'side',id:'sidebar','aria-label':'MERIDIAN'},
  el('a',{class:'brand',href:'index.html'},'MERIDIAN',el('small',{text:'Markets & economy desk'})),st,
  el('nav',{'aria-label':'Pages'},M.GROUPS.map(g=>[el('div',{class:'grp',text:g[1]}),...g[2].map(([href,label,key])=>el('a',{href,'aria-current':key===active?'page':null},icon(key),label))])),
  el('div',{class:'foot'},el('button',{type:'button',onclick:()=>M.command()},el('span',{text:'Search everything'}),el('kbd',{text:'/'}))));
 const top=el('div',{class:'topbar'},el('a',{href:'index.html',text:'MERIDIAN'}),el('button',{type:'button','aria-label':'Search',onclick:()=>M.command(),text:'Search'}),el('button',{type:'button','aria-controls':'sidebar','aria-expanded':'false',text:'Menu',onclick:e=>{const o=document.body.classList.toggle('menu');e.currentTarget.setAttribute('aria-expanded',String(o))}}));
 const scrim=el('div',{class:'scrim',onclick:()=>document.body.classList.remove('menu')});
 const shell=el('div',{class:'shell'},top);
 [...document.body.children].filter(n=>n.tagName!=='SCRIPT').forEach(n=>shell.append(n));
 document.body.prepend(side,scrim,shell);
 M.load().then(()=>{const mk=M.marketStatus(),dot=st.querySelector('.dot');st.firstChild.replaceChildren(dot,mk.text.replace(' · ',', '));dot.classList.toggle('on',!!mk.open);const c=M.closeDay();st.lastChild.textContent=c?'Not live: closing prices from '+fmtDay(c,{weekday:'short',month:'short',day:'numeric'}):'Data unavailable'});
 M.hud();
};
M.footer=(notes=[])=>{(document.querySelector('.shell')||document.body).append(el('footer',{class:'mfoot'},el('div',{class:'wrap'},notes.filter(Boolean).map(t=>el('p',{text:t})),el('p',{text:'For your own research. Check figures at the source before using them with clients. This is not investment advice.'}))))};

/* ---------- data ---------- */
const get=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
let loading=null;
M.load=()=>loading||(loading=Promise.all([get('data/markets.json'),get('data/research.json'),get('data/brief.json')]).then(([mk,rs,br])=>{M.markets=mk&&Array.isArray(mk.series)?mk:null;M.research=rs&&Array.isArray(rs.items)?rs:null;M.brief=br&&br.date?br:null;return M}));
M.S=id=>M.markets?.series?.find(s=>s.id===id)||null;

/* ---------- formatting ---------- */
const money=v=>{const a=Math.abs(v),sg=v<0?'−':'';return a>=1e12?sg+'$'+(a/1e12).toFixed(2)+'T':a>=1e9?sg+'$'+(a/1e9).toFixed(1)+'B':a>=1e6?sg+'$'+(a/1e6).toFixed(1)+'M':sg+'$'+a.toFixed(0)};
M.fmtVal=(s,v)=>{switch(s?.unit){case'index':return v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});case'pct':return v.toFixed(2)+'%';case'usd':return'$'+v.toFixed(2);case'level':return v.toFixed(2);case'jobs':return(v/1000).toFixed(v>=1e5?1:2)+'M';case'rate_k':return Math.round(v).toLocaleString('en-US')+'k';case'yoy':return v.toFixed(1)+'%';case'persons':return Math.round(v/1000).toLocaleString('en-US')+'k';case'usd_mil':return money(v*1e6);case'usd_bil':return money(v*1e9);case'kchg':return signed(v,0,'k');default:return Number(v).toFixed(2)}};
M.fmtChange=(s,a,b)=>{const d=b-a,sg=Math.sign(d);switch(s?.change){case'pct':return{t:a?signed((b/a-1)*100,2,'%'):'',d:sg};case'bp':return{t:signed(d*100,0,' bp'),d:sg};case'pts':return{t:signed(d,2,' pts'),d:sg};case'pp':return{t:signed(d,1,' pts'),d:sg};case'k':return{t:signed(d,0,'k'),d:sg};case'abs':return{t:(d>0?'+':d<0?'−':'')+M.fmtVal(s,Math.abs(d)).replace('−',''),d:sg};default:return{t:'',d:0}}};
const lastDays=(s,days)=>{if(!s?.obs?.length)return[];const end=parseDay(s.obs.at(-1)[0]);const cut=new Date(end);cut.setDate(cut.getDate()-days);return s.obs.filter(o=>parseDay(o[0])>=cut)};
M.win=s=>!s?.obs?[]:s.freq==='d'?lastDays(s,92):s.freq==='w'?lastDays(s,370):s.freq==='q'?s.obs.slice(-20):s.obs.slice(-25);
M.span=s=>({d:'3-month',w:'1-year',m:'2-year',q:'5-year'})[s?.freq]||'recent';
M.prior=s=>({d:'the prior day',w:'the prior week',m:'the prior month',q:'the prior quarter'})[s?.freq]||'before';
M.position=s=>{const w=M.win(s);if(w.length<5)return'';const v=w.map(o=>o[1]),x=v.at(-1),lo=Math.min(...v),hi=Math.max(...v),sp=M.span(s);if(hi===lo)return`Unchanged over ${sp} window`;if(x<=lo)return`Lowest in ${sp} window`;if(x>=hi)return`Highest in ${sp} window`;const p=(x-lo)/(hi-lo);return p<.2?`Near ${sp} low`:p>.8?`Near ${sp} high`:`Mid ${sp} range`};
M.latest=s=>{const o=s?.obs;if(!o?.length)return null;const b=o.at(-1),a=o.at(-2);return{date:b[0],v:b[1],prev:a?.[1],ch:a?M.fmtChange(s,a[1],b[1]):{t:'',d:0}}};
M.read=s=>{const L=M.latest(s);if(!L)return'';const pos=M.position(s);const move=L.ch.t?`${L.ch.d>0?'Up':L.ch.d<0?'Down':'Unchanged'} ${L.ch.t.replace(/^[+−]/,'')} from ${M.prior(s)}`:'';return[move,pos].filter(Boolean).join(' · ')};
/* Freshness. Prices here are closes, never live quotes. lastSession is the newest trading day whose
   close should have been collected by now (sources post through the evening, so today counts from 8 PM ET). */
M.lastSession=(now=new Date())=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 const d=new Date(Date.UTC(+p.year,+p.month-1,+p.day));if(+p.hour<20)d.setUTCDate(d.getUTCDate()-1);
 while([0,6].includes(d.getUTCDay())||NYSE_HOLIDAYS.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)};
M.isBehind=s=>s?.freq==='d'&&!!s.obs?.length&&s.obs.at(-1)[0]<M.lastSession();
M.closeDay=(mk=M.markets)=>mk?.series?.find(s=>s.id==='SP500')?.obs?.at(-1)?.[0]||null;
M.closeNote=(mk=M.markets)=>{const c=M.closeDay(mk);return c?`Not live. Closing prices from ${fmtDay(c,{weekday:'long',month:'short',day:'numeric'})}. “Behind” marks a number whose source has not posted that session yet.`:''};
M.SOURCES='Federal Reserve Bank of St. Louis (FRED); closes and yields FRED has not posted yet come from Yahoo Finance and the US Treasury';
/* Last session's move for the 11 sector funds: the automatic feed, or the brief's own list if that is newer. */
M.sectorMoves=(mk=M.markets,br=M.brief)=>{const a=mk?.sectors,ok=x=>x.map(i=>({n:i.n,v:+i.v})).filter(i=>isFinite(i.v)).sort((x,y)=>y.v-x.v),b=ok(br?.sectors||[]);
 if(a?.items?.length&&(!b.length||a.date>=M.lastSession()))return{items:ok(a.items),note:`${fmtDay(a.date,{weekday:'long',month:'short',day:'numeric'})} close, with dividends counted. Sector funds, from ${a.source}.`};
 return{items:b,note:br?.sectorNote||''}};
M.dateLabel=s=>{const L=M.latest(s);if(!L)return'';if(M.isBehind(s))return fmtDay(L.date,{month:'short',day:'numeric'})+' (behind)';return s.freq==='m'?fmtDay(L.date,{month:'long',year:'numeric'}):s.freq==='q'?'Q'+(Math.floor(parseDay(L.date).getMonth()/3)+1)+' '+parseDay(L.date).getFullYear():fmtDay(L.date,{month:'short',day:'numeric'})};

/* What each series means, in plain English. */
M.INFO={
SP500:'The 500 largest US companies: the market most clients mean when they ask how stocks did.',DJIA:'Thirty large, well-known companies. Often quoted in headlines, but narrow and price-weighted.',NASDAQCOM:'Heavy in technology and growth companies, so it often moves more than the S&P 500.',
VIXCLS:'Expected stock-market swings over the next 30 days, read from option prices. Above about 20 means investors are bracing for turbulence.',DCOILWTICO:'US crude oil. Feeds into gas prices, travel and the cost of goods for every household.',DTWEXBGS:'The dollar against major trading partners. A stronger dollar makes imports cheaper and weighs on overseas earnings.',
DGS3MO:'What cash and T-bills earn. Closely follows the Fed’s policy rate.',DGS2:'Moves with what markets expect the Fed to do over the next two years.',DGS10:'Anchors mortgage, business-loan and bond rates. A key input for stock valuations.',DGS30:'Long-term borrowing cost; sensitive to inflation and federal debt worries.',DFII10:'The 10-year yield after expected inflation. High real yields make bonds attractive and pressure stock valuations.',T10YIE:'What bond investors expect inflation to average over 10 years.',
T10Y2Y:'Long rates minus short rates. Below zero is an “inverted” curve, which has often preceded recessions, though not on a fixed timetable.',T10Y3M:'The curve measure many economists prefer for recession risk. Negative means inverted.',DFF:'The overnight rate the Fed targets. Sets the floor for savings yields and short-term loans.',SOFR:'The benchmark for many floating-rate business loans and lines of credit.',MORTGAGE30US:'The average 30-year fixed mortgage rate. Drives home affordability and remodel financing.',
BAMLH0A0HYM2:'Extra yield investors demand to lend to riskier companies. Widening spreads signal rising stress.',BAMLC0A0CM:'Extra yield on high-quality corporate bonds over Treasuries.',BAMLH0A3HYC:'The riskiest corporate borrowers. Often the first place credit stress shows.',NFCI:'Chicago Fed gauge of overall credit and market conditions. Below zero means looser than average.',STLFSI4:'St. Louis Fed stress gauge. Zero is normal; above zero means more stress than usual.',DRCCLACBS:'Share of credit-card balances 30+ days late at banks. A read on household strain.',DRTSCILM:'Net share of banks making business loans harder to get. Rising means tighter credit for small businesses.',
WALCL:'Total Fed assets. Shrinking (quantitative tightening) slowly drains liquidity from markets.',RRPONTSYD:'Cash parked at the Fed overnight by money funds. Falling balances mean that cash moved elsewhere.',WRMFNS:'Money market fund assets held by individuals. A rough gauge of cash on the sidelines.',M2SL:'Growth in the broad money supply: cash, checking, savings and retail money funds.',
PCEC96:'Inflation-adjusted household spending: about two-thirds of the economy.',RRSFS:'Retail and restaurant sales after inflation.',PSAVERT:'Share of after-tax income households save. Low rates leave less cushion.',DSPIC96:'After-tax income adjusted for inflation: households’ real spending power.',UMCSENT:'University of Michigan survey of how consumers feel about finances and the economy.',
UNRATE:'Share of the labor force without a job and looking.',PAYEMS:'Total jobs on US payrolls. The monthly change is the headline jobs number.',ICSA:'New weekly unemployment claims: the fastest read on layoffs.',JTSJOL:'Open positions employers are trying to fill.',CES0500000003:'How fast average hourly pay is rising. Above inflation means workers gain buying power.',CIVPART:'Share of adults working or looking for work.',
CPIAUCSL:'Headline consumer inflation, year over year.',CPILFESL:'Inflation excluding food and energy, which shows the underlying trend.',PCEPILFE:'The Fed’s preferred inflation gauge. Its target is 2%.',CUSR0000SAH1:'Rent and owners’ housing costs: the largest piece of CPI.',CPIUFDSL:'Grocery and restaurant prices, year over year.',
GDPC1:'Total output of the economy after inflation, versus a year earlier.',INDPRO:'Output of factories, mines and utilities versus a year earlier.',DGORDER:'Orders for long-lasting goods; a read on business investment plans.',
HOUST:'New homes started, at an annual rate. More building eventually means more homes for buyers to choose from.',PERMIT:'Permits issued for new homes: work that is coming soon.',USCONS:'People employed in construction. The monthly change shows whether crews are hiring.',TTLCONS:'Total spending on construction projects, at an annual rate.',WPUSI012011:'Producer prices for construction materials, versus a year earlier. Feeds bids and margins.',CSUSHPINSA:'S&P CoreLogic Case-Shiller national home price index, versus a year earlier. Reported with a lag.',
BOPGSTB:'Exports minus imports of goods and services. Negative means a deficit.',PAYEMS_CH:'Jobs added or lost each month: the headline number in the monthly jobs report.',TLRESCONS:'Spending on homes and remodeling, at an annual rate. The pipeline for residential builders and trades.',TLNRESCONS:'Spending on commercial, industrial, institutional and public projects, at an annual rate.',CES2000000003:'Average hourly pay for construction workers. Rising pay squeezes bids unless contractors can pass it on.',JTS2300JOL:'Open construction jobs employers are trying to fill. High openings mean crews are hard to find.',WPU081:'Producer prices for lumber and wood products versus a year earlier. A direct input to framing and finish work.',WPU1017:'Producer prices for steel mill products versus a year earlier. Feeds structural, rebar and mechanical costs.',CPIMEDSL:'Medical care prices versus a year earlier. Health plan renewals tend to follow this trend.',ECIALLCIV:'Total cost of employee pay and benefits versus a year earlier: what employers pay per worker.',BUSLOANS:'Commercial and industrial loans on bank books. Growth means businesses are borrowing to fund work.',USCONS_CH:'Construction jobs added or lost each month.'};

/* ---------- good or bad? plain-English verdicts for every series ----------
   Each entry: [when it rises, when it falls, what it means for clients]. Tone: g good, b warning, m mixed, n neutral. */
const MEAN={
 SP500:[['g','Higher stock prices lift 401(k) balances and owners’ confidence.'],['b','Lower stock prices shrink retirement balances and can rattle clients. Pullbacks of 5 to 10% happen most years.'],'Clients see this on their statements first. A drop is a chance to rebalance and to remind them of their time horizon.'],
 VIXCLS:[['b','Investors expect bigger swings ahead, so expect nervous client calls.'],['g','Markets are calmer: investors expect smaller swings.'],'Fear spikes are when clients most need a steady voice, and historically when patient investors were rewarded.'],
 DCOILWTICO:[['b','Higher oil raises fuel, freight and asphalt costs and adds to inflation.'],['g','Cheaper oil eases fuel and material costs and helps cool inflation.'],'Retirees on fixed incomes feel gas and travel costs quickly; it also feeds headline inflation.'],
 DTWEXBGS:[['m','A stronger dollar makes imports cheaper but hurts exporters and the overseas profits of big US companies.'],['m','A weaker dollar helps exporters and multinational profits but makes imported goods and materials pricier.'],'Matters mostly through international funds in a portfolio and the cost of travel abroad.'],
 DGS3MO:[['m','Cash and T-bills pay more, which is good for savers, but it reflects tighter Fed policy.'],['m','Cash pays less. That usually means the Fed is easing, which helps borrowers.'],'Sets roughly what money-market funds and T-bills pay: the yield on a retiree’s cash bucket or a young professional’s emergency fund.'],
 DGS2:[['m','Markets expect the Fed to keep rates higher for longer.'],['m','Markets expect rate cuts ahead, which would make borrowing cheaper.'],'Feeds into CD and short-term bond yields, and into car-loan and HELOC rates.'],
 DGS10:[['m','Borrowing gets pricier (mortgages, car loans and business loans) and stocks can feel pressure, though new bonds pay more.'],['m','Borrowing gets cheaper and existing bonds gain value, though falling yields can signal slower growth ahead.'],'The rate behind most mortgages, and the income new bonds pay retirees.'],
 DGS30:[['m','Long-term borrowing gets more expensive; new long bonds pay more.'],['m','Long-term borrowing gets cheaper; existing long bonds gain value.'],'Matters for long bond funds and annuity payout rates.'],
 DFII10:[['m','Borrowing costs after inflation are rising, which tightens conditions; bonds offer better real returns.'],['m','Borrowing costs after inflation are easing, which supports growth and stock valuations.'],'This is roughly what TIPS pay above inflation: a key number for locking in retirement income.'],
 T10YIE:[['b','Investors expect more inflation in the years ahead.'],['g','Investors expect inflation to cool.'],'If expectations climb, the Fed tends to keep rates higher.'],
 DFF:[['m','The Fed is tightening: credit costs more, which slows inflation and growth.'],['m','The Fed is easing: credit gets cheaper, which supports growth.'],'Credit cards, HELOCs and other variable-rate debt reset with this rate.'],
 SOFR:[['m','Short-term borrowing costs are rising, tracking the Fed.'],['m','Short-term borrowing costs are falling, tracking the Fed.'],'Many adjustable-rate mortgages and variable loans are priced off SOFR.'],
 MORTGAGE30US:[['b','Homes get less affordable, which slows buying, building and remodeling.'],['g','Cheaper mortgages support home sales, new building and remodeling.'],'The number every young professional shopping for a first home asks about, and the trigger for refinancing or downsizing decisions.'],
 BAMLH0A0HYM2:[['b','Lenders want more pay to lend to riskier companies: a sign of stress.'],['g','Credit markets are calm and lenders are confident.'],'When these spreads widen, high-yield bond funds held for income can fall.'],
 BAMLC0A0CM:[['b','Even strong companies are paying more to borrow: caution is rising.'],['g','Strong companies borrow cheaply: credit conditions are healthy.'],'A calm reading supports bond funds in retirement plans.'],
 BAMLH0A3HYC:[['b','The weakest borrowers are under pressure, often the first crack in credit.'],['g','Even the weakest borrowers can get money: credit is loose.'],'An early warning light for the business cycle.'],
 NFCI:[['b','Financial conditions are tightening: money is harder to get.'],['g','Financial conditions are loosening: money is easier to get.'],'Above zero means tighter than average.'],
 STLFSI4:[['b','Financial stress is rising.'],['g','Financial stress is easing.'],'Above zero means more stress than normal.'],
 DRCCLACBS:[['b','More households are falling behind on credit-card payments.'],['g','Fewer households are falling behind on card payments.'],'Rising delinquencies can come before consumers cut back spending.'],
 DRTSCILM:[['b','More banks are tightening lending standards for businesses.'],['g','Banks are easing up on business lending standards.'],'Tighter bank lending tends to come before slower hiring and slower growth.'],
 BUSLOANS:[['g','Businesses are borrowing more, usually to grow or to fund work.'],['b','Business borrowing is shrinking, a sign of tighter credit or weaker demand.'],'A read on whether owners feel confident enough to invest.'],
 WALCL:[['m','The Fed is adding money to the financial system.'],['m','The Fed is slowly draining money from the system (quantitative tightening).'],'A background force on interest rates and markets.'],
 RRPONTSYD:[['n','Money funds parked more cash at the Fed overnight.'],['n','Money funds moved cash out of the Fed facility, often into Treasury bills.'],'A technical plumbing measure; rarely a client topic.'],
 WRMFNS:[['m','More cash is sitting in money funds: investors are playing it safe.'],['m','Money is leaving money funds, often for stocks or bonds.'],'Large cash balances are money that could move back into markets.'],
 M2SL:[['m','The money supply is growing; growth that is too fast can feed inflation.'],['m','The money supply is shrinking or growing slowly, a tighter backdrop.'],'A slow-moving background measure.'],
 PCEC96:[['g','Households are spending more: the engine of about two-thirds of the economy.'],['b','Household spending is slipping, which slows the economy.'],'Consumer spending drives company earnings, and so the stocks in every portfolio.'],
 RRSFS:[['g','Shoppers are spending more after inflation.'],['b','Shoppers are pulling back after inflation.'],'A quick monthly read on consumer health.'],
 PSAVERT:[['m','Households are saving more: a bigger cushion, but less spending today.'],['m','Households are saving less: more spending now, but a thinner cushion.'],'A low saving rate makes families more vulnerable to a job loss; a good prompt for an emergency-fund check.'],
 DSPIC96:[['g','Paychecks are beating inflation: real buying power is growing.'],['b','Real income is falling: inflation is outpacing paychecks.'],'Rising real income supports spending and saving.'],
 UMCSENT:[['g','Consumers feel better, which tends to support spending.'],['b','Consumers feel worse; mood often sours before spending does.'],'Sentiment is soft data: it can move on headlines.'],
 UNRATE:[['b','More people are out of work, a sign the economy is cooling.'],['g','More people are finding work.'],'Pre-retirees worry most about a late-career layoff forcing an early retirement; young professionals about job security.'],
 PAYEMS:[['g','Employers are adding jobs.'],['b','The economy lost jobs.'],'More jobs mean more paychecks and more demand.'],
 PAYEMS_CH:[['g','Hiring picked up from the month before.'],['b','Hiring slowed from the month before.'],'Around 100,000 to 150,000 a month is roughly what keeps unemployment steady.'],
 ICSA:[['b','More people filed for unemployment: layoffs are picking up.'],['g','Fewer people filed for unemployment: layoffs remain low.'],'The fastest weekly warning sign for the job market.'],
 JTSJOL:[['g','Employers want to hire, a strong job market, though it can push wages and inflation up.'],['m','Fewer openings: hiring is cooling, which eases wage pressure but signals slowing.'],'Plenty of openings give young professionals leverage to change jobs, a good moment to review rollovers and new benefits.'],
 CES0500000003:[['m','Paychecks are growing faster: good for workers, but labor costs rise and inflation can stay sticky.'],['m','Wage growth is cooling: easier on business owners, less fuel for inflation.'],'Faster pay growth helps young professionals save more; check that 401(k) contributions rise with each raise.'],
 CIVPART:[['g','More people are working or looking for work.'],['b','Fewer people are in the labor force, which can make hiring harder.'],'Retirements of baby boomers are one reason participation has drifted lower.'],
 ECIALLCIV:[['m','Employers’ total pay-and-benefit costs are rising faster: good for workers, costly for owners.'],['m','Growth in pay-and-benefit costs is easing: relief for owners.'],'Includes health benefits, so it shows how fast employer benefit costs are growing.'],
 CPIAUCSL:[['b','Prices are rising faster, which erodes buying power and keeps the Fed from cutting rates.'],['g','Inflation is cooling, which protects buying power and opens the door to lower rates.'],'Inflation erodes cash and fixed incomes; it is why long-term savers need growth investments.'],
 CPILFESL:[['b','Underlying inflation is heating up, the trend the Fed watches.'],['g','Underlying inflation is cooling.'],'Core inflation is stickier and tells you where rates are heading.'],
 PCEPILFE:[['b','The Fed’s favorite inflation gauge moved away from its 2% goal.'],['g','The Fed’s favorite inflation gauge moved toward its 2% goal.'],'This gauge shapes Fed decisions, and through them every loan rate.'],
 CUSR0000SAH1:[['b','Housing costs are rising faster; they are the biggest piece of inflation.'],['g','Housing inflation is cooling, which should pull overall inflation down over time.'],'Shelter is slow to change, so it keeps inflation elevated for months.'],
 CPIUFDSL:[['b','Groceries are getting pricier, the inflation people notice most.'],['g','Grocery inflation is easing.'],'Food prices shape how clients feel about the economy.'],
 CPIMEDSL:[['b','Medical costs are rising faster.'],['g','Medical cost inflation is easing.'],'Health care is the biggest wildcard in a retirement budget; rising medical costs feed Medicare premiums and out-of-pocket spending.'],
 GDPC1:[['g','The economy is growing faster.'],['b','Economic growth is slowing.'],'Two negative quarters in a row is a common rule of thumb for recession.'],
 INDPRO:[['g','Factories, mines and utilities are producing more.'],['b','Industrial output is slipping.'],'A read on the goods side of the economy.'],
 DGORDER:[['g','Businesses ordered more long-lasting equipment: they are investing.'],['b','Businesses ordered less equipment: investment is cooling.'],'Equipment orders show whether companies are confident enough to invest.'],
 HOUST:[['g','More new homes were started: more work for builders and trades.'],['b','Fewer homes were started: the residential pipeline is thinning.'],'More homes under construction eventually means more choice for first-time buyers.'],
 PERMIT:[['g','More permits mean more building is on the way.'],['b','Fewer permits mean less building ahead.'],'Permits lead starts by a month or two: the earliest read on future work.'],
 TTLCONS:[['g','More money is flowing into construction projects.'],['b','Construction spending is slipping.'],'A broad read on building activity across the economy.'],
 TLRESCONS:[['g','More spending on homes and remodeling.'],['b','Less spending on homes and remodeling.'],'The pipeline for residential builders and remodelers.'],
 TLNRESCONS:[['g','More spending on commercial, industrial and public projects.'],['b','Less spending on commercial, industrial and public projects.'],'The pipeline for commercial contractors and specialty trades.'],
 USCONS:[['g','Construction firms are adding workers: they have work to do.'],['b','Construction employment is slipping.'],'Hiring by builders is a sign of confidence in backlogs.'],
 USCONS_CH:[['g','Construction hiring picked up.'],['b','Construction hiring slowed.'],'A monthly read on contractors’ confidence.'],
 JTS2300JOL:[['m','Builders want to hire more: demand is strong, but finding crews gets harder.'],['m','Fewer construction openings: hiring is easier, but demand may be cooling.'],'Labor is the top constraint most contractors name.'],
 CES2000000003:[['m','Construction pay is rising: good for workers, but it squeezes margins on fixed-price bids.'],['m','Construction pay growth is easing: relief on labor costs.'],'Bid with current wage rates, not last year’s.'],
 WPUSI012011:[['b','Construction materials cost more, squeezing margins on fixed-price bids.'],['g','Materials are getting cheaper, easing pressure on bids.'],'Escalation clauses protect contractors when this rises.'],
 WPU081:[['b','Lumber costs more, raising the price of framing and remodels.'],['g','Lumber is getting cheaper.'],'Lumber swings fast; quotes can go stale within weeks.'],
 WPU1017:[['b','Steel mill products cost more, raising costs for structural and mechanical work.'],['g','Steel is getting cheaper.'],'Steel prices can move with tariffs and trade news.'],
 CSUSHPINSA:[['m','Home values are rising: more owner equity and remodel budgets, but harder for first-time buyers.'],['m','Home price growth is cooling: more affordable, but owners feel less wealthy.'],'Home equity is often a retiree’s largest asset, and a high-price market is the hurdle young buyers face.'],
 BOPGSTB:[['m','The trade balance improved (a smaller deficit).'],['m','The trade deficit widened.'],'Matters mostly over long stretches; rarely a client topic.']};
MEAN.DJIA=MEAN.SP500;MEAN.NASDAQCOM=MEAN.SP500;
MEAN.CWUR0000SA0=[['b','The inflation gauge behind Social Security’s cost-of-living raise is running hotter.'],['g','The inflation gauge behind Social Security’s cost-of-living raise is cooling.'],'Social Security’s yearly COLA is set from this index (July to September average), so it previews next year’s raise.'];
MEAN.CUSR0000SEHA=[['b','Rents are rising faster, squeezing renters’ budgets.'],['g','Rent inflation is cooling, leaving renters more room to save.'],'Most young professionals rent before they buy; rent growth decides how fast a down-payment fund can grow.'];
MEAN.LNS14027662=[['b','More college-educated workers are out of work: white-collar hiring is softening.'],['g','Unemployment among college graduates is falling.'],'The job market most HENRYs and young professionals actually work in.'];
MEAN.CUSR0000SEEB=[['b','Tuition and childcare are getting pricier, squeezing young families and parents of students.'],['g','Tuition and childcare inflation is easing.'],'Childcare and school costs are among the biggest budget lines for young families and the sandwich generation.'];
MEAN.DPRIME=[['b','The prime rate rose: variable-rate business and personal credit costs more.'],['g','The prime rate fell: lines of credit get cheaper.'],'Banks set business lines of credit, SBA loans and home equity lines off the prime rate.'];
Object.assign(M.INFO,{CUSR0000SEEB:'Tuition, other school fees and childcare prices, versus a year earlier.',DPRIME:'The bank prime loan rate: the base rate for most business lines of credit, SBA loans and HELOCs. It sits 3 points above the top of the Fed funds target.'});
Object.assign(M.INFO,{CWUR0000SA0:'Inflation for wage earners and clerical workers (CPI-W), versus a year earlier. Social Security uses it to set the yearly cost-of-living adjustment.',CUSR0000SEHA:'Rent of a primary residence, versus a year earlier: what renters actually pay.',LNS14027662:'Unemployment rate for workers 25 and older with at least a bachelor’s degree.'});
const TONE={g:['Good sign','✓'],b:['Warning sign','⚠'],m:['Mixed','◐'],n:['Neutral','•']};
const INFL=new Set(['CPIAUCSL','CPILFESL','PCEPILFE']);
/* verdict for the latest move, with a level check where a target exists */
M.meaning=s=>{const m=MEAN[s?.id];if(!m)return null;const L=M.latest(s);if(!L)return null;let d=L.ch.d;if(d&&/^[+−-]?\$?0(\.0+)?(?![.\d1-9])/.test(String(L.ch.t||'').replace(/^[+−-]/,'')))d=0;let tone,why,label=null;
 if(d>0)[tone,why]=m[0];else if(d<0)[tone,why]=m[1];else{tone='n';why='No change from the prior reading.'}
 const v=L.v;
 if(INFL.has(s.id)){const lv=v>=3?'b':v>2.3?'m':'g',lt=v>=3?`At ${v.toFixed(1)}%, inflation is running well above the Fed’s 2% goal.`:v>2.3?`At ${v.toFixed(1)}%, inflation is above the Fed’s 2% goal.`:`At ${v.toFixed(1)}%, inflation is close to the Fed’s 2% goal.`;
  why=lt+' '+(d?why:'');tone=lv==='b'?'b':lv==='m'?(d>0?'b':'m'):(d>0?'m':'g')}
 if(s.id==='UNRATE'&&d===0){tone=v<=4.5?'g':'m';why=`Unemployment held at ${v.toFixed(1)}%, ${v<=4.5?'a historically healthy level':'higher than in recent years'}.`}
 if(/^T10Y(2Y|3M)$/.test(s.id)){if(v<0){tone='b';why='The curve is inverted (short rates above long rates), a pattern that has often come before recessions.'}else{tone=d>0?'g':'m';why=d>0?'The curve is steepening, the more normal shape.':'The curve is flattening toward inversion.'}}
 if(s.id==='PAYEMS_CH'){const k=Math.round(v);if(k<0){tone='b';why=`The economy lost about ${-k}k jobs last month.`}else if(k<100){tone='m';why=`Employers added about ${k}k jobs: positive, but below the roughly 100k a month that keeps unemployment steady.`}else{tone='g';why=`Employers added about ${k}k jobs, a healthy pace.`}}
 if(s.id==='USCONS_CH'){const k=Math.round(v);tone=k>0?'g':k<0?'b':'n';why=k>0?`Construction firms added about ${k}k jobs: crews are busy.`:k<0?`Construction lost about ${-k}k jobs last month.`:'Construction employment was flat.'}
 if(s.id==='GDPC1'&&v<0){tone='b';why='The economy shrank compared with a year earlier.'}
 if(s.id==='BAMLH0A0HYM2'){why+=` At ${v.toFixed(2)}%, spreads are ${v<3.5?'low: credit is calm':v<5?'in a normal range':'wide: lenders are cautious'}.`;if(v<5&&tone==='b')tone='m'}
 if(s.id==='VIXCLS'&&v>=20&&tone==='g'){tone='m';why+=` Still elevated at ${v.toFixed(1)}; above about 20 means investors expect turbulence.`}
 /* a routine-sized daily or weekly wiggle is not news: say so instead of calling it good or bad */
 if((tone==='g'||tone==='b')&&!/^(SP500|DJIA|NASDAQCOM|PAYEMS_CH|USCONS_CH|GDPC1|T10Y2Y|T10Y3M)$/.test(s.id)&&!INFL.has(s.id)){const z=M.surprise(s),lim=s.freq==='d'||s.freq==='w'?.8:.35;if(z&&Math.abs(z.z)<lim){label='Small move';why=`A routine-sized move. Direction: ${why.charAt(0).toLowerCase()+why.slice(1)}`;tone='n'}}
 const[lab0,icon]=TONE[tone];return{tone,label:label||lab0,icon,why:why.trim(),who:m[2]}};
M.meaningBox=s=>{const x=M.meaning(s);if(!x)return null;return el('div',{class:'meaning t-'+x.tone},el('span',{class:'verdict',text:x.icon+' '+x.label}),el('p',{text:x.why}),x.who?el('p',{class:'who'},el('b',{text:'For your clients: '}),x.who):null)};
M.MEAN=MEAN;M.TONE=TONE;
M.MIX={
  'hot|steady':['Mixed, leaning cautious','The good: people are working and getting paid, so spending and company earnings hold up. The bad: prices are rising well above the Fed’s 2% goal, and a solid job market gives the Fed no reason to cut rates. Expect interest rates to stay higher for longer: mortgages, car loans and credit cards stay expensive, while cash and bonds keep paying retirees decent yields.','“The economy is still creating jobs, but inflation means rates likely stay high for a while. Let’s make sure your borrowing plans and your cash are both working for you.”'],
  'hot|soft':['Mixed, leaning cautious','Unemployment has not jumped, so most people still have paychecks. But hiring has slowed while prices are rising well above the Fed’s 2% goal. That leaves the Fed in a bind: high inflation argues against cutting rates, and weaker hiring argues against raising them. One month of jobs data is often revised, so watch the next report before calling it a trend.','“Most people who want work still have it, but hiring has slowed and prices are still rising faster than we’d like. Let’s make sure your cash cushion and your borrowing plans hold up either way.”'],
  'hot|falling':['Running warm','Hiring is strong and prices are rising fast. That is good for paychecks and business demand, but it is exactly the mix that keeps the Fed cautious, and it could even lean toward higher rates. Borrowing stays expensive; savers earn more on cash.','“Paychecks are strong, but borrowing will stay pricey. For savers and retirees, cash and bonds are paying well; for anyone buying a home, plan around today’s rate.”'],
  'hot|rising':['The toughest mix','Prices are high while jobs are weakening, sometimes called stagflation risk. The Fed is stuck between fighting inflation and supporting jobs. Households feel squeezed and businesses face higher costs with softer demand.','“It’s a tricky stretch: costs are up while the economy cools. Let’s stress-test cash flow and make sure you have a cushion.”'],
  'above|steady':['Close to healthy','Inflation is a bit above the Fed’s goal and the job market is steady, the “soft landing” path. If it holds, the Fed can lower rates gradually, which helps borrowers and supports stocks.','“The economy is in decent shape. Rates may ease slowly, so keep investing steadily and stick with your withdrawal plan.”'],
  'above|soft':['Losing some steam','Inflation is a bit above the Fed’s goal and hiring has slowed, even though unemployment has not jumped. If hiring stays weak, rate cuts become more likely, which helps borrowers and lowers what cash pays. Jobs figures are often revised, so one report is not a trend.','“Hiring has slowed, though most people who want work still have it. It’s a good time to check your emergency fund and near-term withdrawals.”'],
  'above|falling':['Strong, slightly warm','The economy is strong and hiring is solid, with inflation a bit above goal. Good for business demand; the Fed may wait longer before cutting rates.','“The economy is strong, but don’t count on cheaper mortgages soon. Lock in today’s bond yields where they fit your plan.”'],
  'above|rising':['Cooling','Unemployment is creeping up while inflation is only a bit above goal. That makes rate cuts more likely, good for borrowers, but watch for slower demand and layoffs.','“Things are cooling. Lower rates may help borrowers, so this is a good time to make sure your emergency fund and near-term withdrawals are covered.”'],
  'near|steady':['The ideal mix','Inflation is near the Fed’s goal and jobs are steady, often called a Goldilocks economy. This backdrop has historically been good for stocks, borrowing costs and business planning.','“The backdrop is healthy. Stick with the plan and keep contributions going.”'],
  'near|soft':['Calm prices, slower hiring','Inflation is near the Fed’s goal, but employers are adding few jobs. That gives the Fed room to lower rates if hiring stays weak. Jobs figures are often revised, so one report is not a trend.','“Prices have settled down, but hiring has slowed. Rates could ease from here, so let’s look at where your cash is earning its keep.”'],
  'near|falling':['Very healthy','Prices are calm and hiring is strong. Watch only for the job market getting so tight that wages push inflation back up.','“Conditions are about as good as they get. A great time to fund retirement plans fully.”'],
  'near|rising':['Slowdown risk','Inflation is tamed but jobs are weakening. The Fed is likely to cut rates, which lowers borrowing costs, but slower hiring can mean layoffs and softer earnings.','“Rates are likely coming down, which helps borrowers but lowers what cash pays. Let’s lock in income where it makes sense and keep a cushion in case work slows.”']};
/* big picture from inflation and jobs; S is a lookup (id => series) so pages with their own data can use it */
M.bigPicture=(S=M.S)=>{const core=S('PCEPILFE'),cpi=S('CPIAUCSL'),un=S('UNRATE'),pay=S('PAYEMS')?.obs;if(!pay||pay.length<4)return null;
 const jobs=pay.at(-1)[1]-pay.at(-2)[1],avg=(pay.at(-1)[1]-pay.at(-4)[1])/3; /* thousands: last month, and the 3-month average */
 const iv=(core||cpi)?.obs?.at(-1)?.[1],uN=un?.obs?.at(-1)?.[1],u3=un?.obs?.at(-4)?.[1];if(iv==null||uN==null||u3==null)return null;
 const iK=iv>=3?'hot':iv>=2.3?'above':'near',lK=uN-u3>=.3?'rising':jobs<0||avg<50?'soft':uN-u3<=-.2&&avg>=100?'falling':'steady',mx=M.MIX[iK+'|'+lK];
 const title=`${iK==='hot'?'Inflation is running hot':iK==='above'?'Inflation is above the Fed’s goal':'Inflation is near the Fed’s goal'} while ${lK==='rising'?'unemployment is rising':lK==='falling'?'unemployment is falling':lK==='soft'?(jobs<0?'the economy lost jobs last month':'hiring has slowed'):'the job market is holding steady'}`;
 return{tag:mx[0],title,text:mx[1],say:mx[2]}};
/* monthly change series (jobs added) built from a level series */
M.changeSeries=(s,id)=>s?.obs?.length>2?{...s,id,obs:s.obs.slice(1).map((p,i)=>[p[0],+(p[1]-s.obs[i][1]).toFixed(1)]),change:'abs',unit:'jobs'}:null;
/* ---------- market regime: transparent, rule-based readings ---------- */
M.regime=()=>{const S=M.S,L=id=>M.latest(S(id)),mean=a=>a.reduce((x,y)=>x+y,0)/a.length,rules=[];
 const add=(key,label,sub,value,signal,rule,id)=>rules.push({key,label,sub,value,signal,rule,id});
 (()=>{const s=S('SP500');if(!s)return;const v=s.obs.map(o=>o[1]),x=v.at(-1),ma=mean(v.slice(-50));const gap=(x/ma-1)*100;
  add('trend','Stock trend','S&P 500 vs its 50-day average',M.signed(gap,1,'%'),gap>1?'supportive':gap<-1?'caution':'neutral','Above the average by more than 1% is supportive; below by more than 1% is caution.','SP500');
  const hi=Math.max(...v),dd=(x/hi-1)*100;add('drawdown','Drawdown','S&P 500 below its 6-month high',M.signed(dd,1,'%'),dd>-5?'supportive':dd>-10?'neutral':'caution','Within 5% of the high is supportive; more than 10% below is caution.','SP500')})();
 (()=>{const l=L('VIXCLS');if(!l)return;add('vix','Volatility','VIX',l.v.toFixed(1),l.v<16?'supportive':l.v<22?'neutral':'caution','Below 16 is calm; 16 to 22 is normal; above 22 is caution.','VIXCLS')})();
 (()=>{const s=S('BAMLH0A0HYM2');if(!s)return;const x=s.obs.at(-1)[1],m=s.obs.at(-22)?.[1]??s.obs[0][1],ch=x-m;
  add('credit','Credit stress','High-yield spread and its 1-month change',`${x.toFixed(2)}% (${M.signed(ch*100,0,' bp')})`,x>5||ch>.3?'caution':x<4&&ch<=.1?'supportive':'neutral','Below 4% and not widening is supportive; above 5% or 30 bp wider in a month is caution.','BAMLH0A0HYM2')})();
 (()=>{const l=L('T10Y3M');if(!l)return;add('curve','Yield curve','10-year minus 3-month Treasury',M.signed(l.v,2,' pts'),l.v>.5?'supportive':l.v<0?'caution':'neutral','Inverted (below zero) is caution; above 0.5 points is a normal, supportive slope.','T10Y3M')})();
 (()=>{const l=L('NFCI');if(!l)return;add('conditions','Financial conditions','Chicago Fed NFCI',l.v.toFixed(2),l.v<-.3?'supportive':l.v>0?'caution':'neutral','Below −0.3 is looser than average; above zero is tighter than average.','NFCI')})();
 (()=>{const s=S('ICSA');if(!s||s.obs.length<20)return;const v=s.obs.map(o=>o[1]),now=mean(v.slice(-4)),then=mean(v.slice(-17,-13)),ch=(now/then-1)*100;
  add('claims','Layoffs','Jobless claims, 4-week average vs 3 months ago',`${Math.round(now/1000)}k (${M.signed(ch,0,'%')})`,ch>15?'caution':ch>5?'neutral':'supportive','Up more than 15% is caution; up 5–15% is neutral; flat or lower is supportive.','ICSA')})();
 (()=>{const l=L('PCEPILFE');if(!l)return;add('inflation','Inflation','Core PCE, year over year',l.v.toFixed(1)+'%',l.v<2.5?'supportive':l.v<3?'neutral':'caution','Below 2.5% is near the Fed’s goal; 3% or more is caution.','PCEPILFE')})();
 (()=>{const l=L('DFII10');if(!l)return;add('real','Real yields','10-year yield after inflation',l.v.toFixed(2)+'%',l.v<1.5?'supportive':l.v<2.25?'neutral':'caution','Above 2.25% is restrictive for valuations; below 1.5% is supportive.','DFII10')})();
 const tally={supportive:0,neutral:0,caution:0};rules.forEach(r=>tally[r.signal]++);
 const lean=tally.caution>=tally.supportive+2?'cautious':tally.supportive>=tally.caution+2?'supportive':'mixed';
 return{rules,tally,lean}};
/* How unusual is the latest change? z-score against the series' own recent changes. */
M.surprise=s=>{const o=s?.obs;if(!o||o.length<12)return null;const d=o.slice(1).map((p,i)=>p[1]-o[i][1]),last=d.at(-1),hist=d.slice(-Math.min(60,d.length),-1),mu=hist.reduce((a,b)=>a+b,0)/hist.length,sd=Math.sqrt(hist.reduce((a,b)=>a+(b-mu)**2,0)/hist.length)||1e-9;return{z:(last-mu)/sd,last}};
/* Month-over-month change of a level series, as its own series. */
M.derive=(id,newId,label)=>{const s=M.S(id);if(!s||M.S(newId))return M.S(newId);const o=s.obs.slice(1).map((p,i)=>[p[0],+(p[1]-s.obs[i][1]).toFixed(1)]);const d={id:newId,label,group:s.group,unit:'kchg',change:'k',freq:s.freq,obs:o,stale:s.stale};M.markets.series.push(d);return d};

/* ---------- colors, read from the stylesheet so charts follow light and dark ---------- */
M.pal=()=>{const c=getComputedStyle(document.documentElement),g=k=>c.getPropertyValue(k).trim();return{chart:g('--chart')||'#1f4fbf',chart2:g('--chart2')||'#e0115f',chart3:g('--chart3')||'#8a95ad',grid:g('--grid')||'#e6eaf1',faint:g('--faint')||'#66728b',up:g('--up')||'#127a48',down:g('--down')||'#c42d38',panel:g('--panel')||'#fff',ink:g('--ink')||'#0f1b33',line:g('--line2')||'#c9d2e0'}};
const OLD={'#f5c76b':'chart','#5ee7ff':'chart','#4f9bff':'up','#f0645a':'down'};
const col=c=>{const P=M.pal();return c?(OLD[String(c).toLowerCase()]?P[OLD[String(c).toLowerCase()]]:c):P.chart};
M.col=col;
/* ---------- small charts ---------- */
M.spark=(obs,{w=160,h=34,stroke=null}={})=>{
 stroke=col(stroke);
 const s=sv('svg',{viewBox:`0 0 ${w} ${h}`,preserveAspectRatio:'none','aria-hidden':'true'});
 if(!obs||obs.length<2)return s;
 const v=obs.map(o=>o[1]),lo=Math.min(...v),hi=Math.max(...v),sx=w/(v.length-1),sy=hi===lo?0:(h-6)/(hi-lo);
 const pts=v.map((y,i)=>[i*sx,h-3-(y-lo)*sy]),d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
 const id='sg'+Math.random().toString(36).slice(2,8),g=sv('linearGradient',{id,x1:0,x2:0,y1:0,y2:1});g.append(sv('stop',{offset:0,'stop-color':stroke,'stop-opacity':.28}),sv('stop',{offset:1,'stop-color':stroke,'stop-opacity':0}));
 const defs=sv('defs');defs.append(g);s.append(defs,sv('path',{d:d+`L${w} ${h}L0 ${h}Z`,fill:`url(#${id})`}),sv('path',{d,fill:'none',stroke,'stroke-width':1.6,'vector-effect':'non-scaling-stroke','stroke-linejoin':'round'}));
 const l=pts.at(-1);s.append(sv('circle',{cx:l[0],cy:l[1],r:2.6,fill:stroke}));return s};

/* Line chart with crosshair. lines: [{obs:[[date,v]], label, color, dash}] sharing one y-axis. */
M.lineChart=(box,lines,opts={})=>{
 box.classList.add('chart');let lastW=0;
 const render=()=>{const w=Math.round(box.getBoundingClientRect().width);if(!w||Math.abs(w-lastW)<3)return;lastW=w;drawLine(box,lines,opts,w)};
 if(!box._ro){box._ro=new ResizeObserver(()=>render());box._ro.observe(box)}box._render=()=>{lastW=0;render()};render();if(!lastW)drawLine(box,lines,opts,1000);
};
const drawLine=(box,lines0,{fmt=v=>v.toFixed(2),height=240,zero=false,xfmt=d=>fmtDay(d,{month:'short',day:'numeric'}),xs=null}={},Wpx)=>{
 box.replaceChildren();const P=M.pal(),lines=lines0.map(l=>({...l,color:col(l.color)}));
 const W=Wpx,H=height,pl=6,pr=W<420?54:66,pt=12,pb=26,main=lines[0].obs;if(!main?.length)return;
 const all=lines.flatMap(l=>l.obs.map(o=>o[1]));if(zero)all.push(0);
 const lo=Math.min(...all),hi=Math.max(...all),pad=(hi-lo||Math.abs(hi)||1)*.08,y0=lo-pad,y1=hi+pad,n=main.length;
 const X=xs?(i=>pl+(W-pl-pr)*(xs[i]-xs[0])/(xs.at(-1)-xs[0])):(i=>pl+(W-pl-pr)*i/Math.max(1,n-1)),Y=y=>pt+(H-pt-pb)*(1-(y-y0)/(y1-y0));
 const s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':lines.map(l=>l.label).join(', ')+' chart',style:`height:${H}px`});
 for(let i=0;i<4;i++){const yv=y0+(y1-y0)*(i+.5)/4;s.append(sv('line',{x1:pl,x2:W-pr,y1:Y(yv),y2:Y(yv),stroke:P.grid,'vector-effect':'non-scaling-stroke'}),svText({x:W-pr+8,y:Y(yv)+4,fill:P.faint,'font-size':12},fmt(yv)))}
 if(zero&&y0<0&&y1>0)s.append(sv('line',{x1:pl,x2:W-pr,y1:Y(0),y2:Y(0),stroke:P.line,'vector-effect':'non-scaling-stroke'}));
 const ticks=xs?main.map((_,i)=>i):W<420?[0,n-1]:[0,Math.floor((n-1)/2),n-1];[...new Set(ticks)].forEach((i,k,a)=>s.append(svText({x:X(i),y:H-6,fill:P.faint,'font-size':12,'text-anchor':k===0?'start':k===a.length-1?'end':'middle'},xfmt(main[i][0]))));
 lines.forEach((l,li)=>{const d=l.obs.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
  if(li===0&&lines.length===1){const gid='lg'+Math.random().toString(36).slice(2,8),g=sv('linearGradient',{id:gid,x1:0,x2:0,y1:0,y2:1});g.append(sv('stop',{offset:0,'stop-color':l.color,'stop-opacity':.22}),sv('stop',{offset:1,'stop-color':l.color,'stop-opacity':0}));const defs=sv('defs');defs.append(g);s.append(defs,sv('path',{d:d+`L${X(l.obs.length-1)} ${H-pb}L${X(0)} ${H-pb}Z`,fill:`url(#${gid})`}))}
  s.append(sv('path',{d,fill:'none',stroke:l.color,'stroke-width':2,'stroke-dasharray':l.dash?'6 5':'none','vector-effect':'non-scaling-stroke','stroke-linejoin':'round'}))});
 const hair=sv('line',{y1:pt,y2:H-pb,stroke:P.line,'vector-effect':'non-scaling-stroke',opacity:0});s.append(hair);
 const dots=lines.map(l=>{const c=sv('circle',{r:4.5,fill:P.panel,stroke:l.color,'stroke-width':2,opacity:0});s.append(c);return c});
 const tip=el('div',{class:'ctip'});box.append(s,tip);
 const show=i=>{hair.setAttribute('x1',X(i));hair.setAttribute('x2',X(i));hair.setAttribute('opacity',1);lines.forEach((l,k)=>{const p=l.obs[i];if(!p)return;dots[k].setAttribute('cx',X(i));dots[k].setAttribute('cy',Y(p[1]));dots[k].setAttribute('opacity',1)});
  const b=s.getBoundingClientRect();tip.replaceChildren(el('div',{text:xfmt(main[i][0])+(xs?'':''),style:'color:var(--faint);font-size:12px'}),...lines.map(l=>l.obs[i]?el('div',{},el('b',{text:fmt(l.obs[i][1])}),lines.length>1?' '+l.label:'') :null));
  const x=X(i);tip.style.left=Math.max(60,Math.min(b.width-60,x))+'px';tip.style.opacity=1};
 const hide=()=>{hair.setAttribute('opacity',0);dots.forEach(d=>d.setAttribute('opacity',0));tip.style.opacity=0};
 const idx=e=>{const b=s.getBoundingClientRect(),x=(e.clientX-b.left);if(xs){let best=0;xs.forEach((_,i)=>{if(Math.abs(X(i)-x)<Math.abs(X(best)-x))best=i});return best}return Math.max(0,Math.min(n-1,Math.round((x-pl)/(W-pl-pr)*(n-1))))};
 s.addEventListener('pointermove',e=>show(idx(e)));s.addEventListener('pointerleave',hide);
 s.setAttribute('tabindex','0');let k=n-1;s.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){k=Math.max(0,k-1);show(k);e.preventDefault()}else if(e.key==='ArrowRight'){k=Math.min(n-1,k+1);show(k);e.preventDefault()}});s.addEventListener('focus',()=>show(k));s.addEventListener('blur',hide);
};
M.table=(rows,heads)=>el('div',{class:'tablewrap'},el('table',{class:'data'},el('thead',{},el('tr',{},heads.map(h=>el('th',{text:h})))),el('tbody',{},rows.map(r=>el('tr',{},r.map(c=>el('td',{class:'num',text:c})))))));
const fredLink=id=>`https://fred.stlouisfed.org/series/${encodeURIComponent(id.replace(/_CH$/,''))}`;

/* ---------- chart cards ---------- */
M.chartCards=(box,ids,{height=130}={})=>{
 box.replaceChildren();let n=0;
 for(const id of ids){const s=M.S(id);if(!s?.obs?.length)continue;n++;const L=M.latest(s),w=M.win(s);
  const chart=el('div');const tw=el('div',{hidden:true});
  const tbtn=el('button',{class:'ghost',type:'button',text:'Table','aria-expanded':'false'});
  tbtn.onclick=()=>{const on=tw.hidden;tw.hidden=!on;tbtn.setAttribute('aria-expanded',String(on));if(on&&!tw.children.length)tw.append(M.table([...w].reverse().map(o=>[fmtDay(o[0]),M.fmtVal(s,o[1])]),['Date',s.label]))};
  const card=el('article',{class:'ccard'},
   el('div',{class:'top'},el('h3',{text:s.label+(s.stale?' (not updated)':'')}),tbtn),
   el('div',{class:'top'},el('span',{class:'v num',text:M.fmtVal(s,L.v)}),el('span',{class:'c num flat',text:(L.ch.t?L.ch.t+' · ':'')+M.dateLabel(s)})),
   chart,el('p',{class:'read',text:M.read(s)}),M.meaningBox(s),
   M.INFO[id]?el('details',{},el('summary',{text:'What is this?'}),el('p',{text:M.INFO[id],style:'margin-top:6px'})):null,
   tw,el('div',{class:'src'},el('span',{text:M.span(s).replace(/^./,c=>c.toUpperCase())+' window'}),el('a',{href:fredLink(id),target:'_blank',rel:'noopener noreferrer',text:(s.via?'Latest: '+s.via+' · ':'')+'FRED · '+id.replace(/_CH$/,'')+' ↗'})));
  box.append(card);
  M.lineChart(chart,[{obs:w,label:s.label,color:'#f5c76b'}],{fmt:v=>M.fmtVal(s,v),height,zero:/T10Y|BOPGSTB|NFCI|STLFSI|_CH$/.test(id),xfmt:s.freq==='d'||s.freq==='w'?(d=>fmtDay(d,{month:'short',day:'numeric'})):(d=>fmtDay(d,{month:'short',year:'2-digit'}))});
 }
 return n;
};

/* ---------- tiles with detail panel ---------- */
M.tiles=(box,items,{onActive}={})=>{
 box.replaceChildren();
 const detail=el('div',{class:'detail',hidden:true,'aria-live':'polite'});box.after(detail);
 const close=()=>{detail.hidden=true;detail.dataset.key='';box.querySelectorAll('.tile').forEach(x=>x.setAttribute('aria-pressed','false'));onActive?.(null)};
 const open=t=>{if(!t.obs?.length)return;box.querySelectorAll('.tile').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.key===t.key)));detail.hidden=false;detail.dataset.key=t.key;onActive?.(t.key);
  const s=t.series,o=t.obs,ch=s?M.fmtChange(s,o[0][1],o.at(-1)[1]):null,chart=el('div'),tw=el('div',{hidden:true});
  const tb=el('button',{class:'ghost',type:'button',text:'Show table'});tb.onclick=()=>{const on=tw.hidden;tw.hidden=!on;tb.textContent=on?'Hide table':'Show table';if(on&&!tw.children.length)tw.append(M.table([...o].reverse().map(p=>[fmtDay(p[0]),s?M.fmtVal(s,p[1]):p[1].toFixed(2)]),['Date',t.label]))};
  detail.replaceChildren(el('header',{},el('div',{},el('h3',{text:`${t.label}: ${s?M.span(s)+' window':'recent'}`}),el('p',{class:'sum',text:(ch?.t?`${ch.t} since ${fmtDay(o[0][0])}. `:'')+(s?M.position(s)+'.':'')}),s&&M.INFO[s.id]?el('p',{class:'why',text:M.INFO[s.id]}):null,s?M.meaningBox(s):null),el('div',{class:'tools'},tb,el('button',{class:'ghost',type:'button',text:'Close',onclick:close}))),chart,tw);
  M.lineChart(chart,[{obs:o,label:t.label,color:'#f5c76b'}],{fmt:v=>s?M.fmtVal(s,v):v.toFixed(2),height:240});
  detail.scrollIntoView({block:'nearest',behavior:M.reduced?'auto':'smooth'})};
 for(const t of items){
  const b=el('button',{class:'tile',type:'button','aria-pressed':'false','data-key':t.key,'aria-label':`${t.label} ${t.value} ${t.change||''}`+(t.obs?.length?'. Show chart.':'')},
   el('span',{class:'n',text:t.label}),el('span',{class:'v num',text:t.value}),el('span',{class:'c num '+M.dirClass(t.d),text:(t.d?M.arrow(t.d):'')+(t.change||'')}),
   t.obs?.length?M.spark(t.obs,{stroke:t.d<0?M.pal().down:t.d>0?M.pal().up:M.pal().chart}):null,t.ctx?el('span',{class:'ctx',text:t.ctx}):null);
  b.addEventListener('pointerenter',()=>onActive?.(t.key));b.addEventListener('focus',()=>onActive?.(t.key));
  b.addEventListener('pointerleave',()=>onActive?.(detail.dataset.key||null));b.onclick=()=>open(t);box.append(b)}
};
/* Tile items from FRED ids. dirless: ids whose rise is not "good" or "bad" (rates, VIX). */
M.seriesTiles=ids=>ids.map(M.S).filter(Boolean).map(s=>{const L=M.latest(s);return{key:s.id,label:s.label,value:M.fmtVal(s,L.v),change:L.ch.t,d:['index','usd'].includes(s.unit)&&s.change==='pct'?L.ch.d:0,series:s,obs:M.win(s),ctx:[M.dateLabel(s),M.position(s)].filter(Boolean).join(' · ')}});

/* ---------- generative artwork for cards ---------- */
const hash=M.hash=str=>{let h=2166136261;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=M.rng=seed=>{let a=seed||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/* Generative underlayer for card art: nebula, turbulence, flow field, sigil, plexus. */
M.artLayers=(s,defs,r,id,col,gx,gy,W,H)=>{
 const PAL=[col,'#7c5cff','#2dd4bf','#f5c76b','#4f9bff'];
 const fb=sv('filter',{id:id+'nb',x:'-50%',y:'-50%',width:'200%',height:'200%'});fb.append(sv('feGaussianBlur',{stdDeviation:16}));
 const ft=sv('filter',{id:id+'tb',x:0,y:0,width:'100%',height:'100%'});ft.append(sv('feTurbulence',{type:'fractalNoise',baseFrequency:`${(.008+r()*.01).toFixed(4)} ${(.02+r()*.02).toFixed(4)}`,numOctaves:3,seed:Math.floor(r()*999)}),sv('feColorMatrix',{type:'matrix',values:'0 0 0 0 .66  0 0 0 0 .55  0 0 0 0 1  0 0 0 1.6 -.75'}));
 const fg=sv('filter',{id:id+'fg',x:'-20%',y:'-20%',width:'140%',height:'140%'});fg.append(sv('feGaussianBlur',{in:'SourceGraphic',stdDeviation:2.4,result:'b'}));const mg=sv('feMerge');mg.append(sv('feMergeNode',{in:'b'}),sv('feMergeNode',{in:'SourceGraphic'}));fg.append(mg);
 const lg=sv('linearGradient',{id:id+'fl',x1:0,x2:1,y1:0,y2:0});lg.append(sv('stop',{offset:0,'stop-color':col}),sv('stop',{offset:.5,'stop-color':'#f5c76b'}),sv('stop',{offset:1,'stop-color':PAL[2]}));
 defs.append(fb,ft,fg,lg);
 const neb=sv('g',{filter:`url(#${id}nb)`,opacity:.8});for(let i=0;i<6;i++)neb.append(sv('ellipse',{cx:(r()*W).toFixed(1),cy:(r()*H).toFixed(1),rx:(30+r()*60).toFixed(1),ry:(14+r()*30).toFixed(1),fill:PAL[i%5],opacity:(.25+r()*.4).toFixed(2)}));s.append(neb);
 s.append(sv('rect',{width:W,height:H,filter:`url(#${id}tb)`,opacity:.5,style:'mix-blend-mode:screen'}));
 const a1=.01+r()*.02,a2=.01+r()*.025,p1=r()*7,p2=r()*7,sw=(r()-.5)*.08,fl=sv('g',{class:'fl',opacity:.75});
 for(let i=0;i<30;i++){let x=r()*W,y=r()*H,d=`M${x.toFixed(1)} ${y.toFixed(1)}`;for(let k=0;k<34;k++){const dx=x-gx,dy=y-gy,near=Math.hypot(dx,dy)<90,a=Math.sin(x*a1+p1)*1.8+Math.cos(y*a2+p2)*1.8+sw*k;const b=near?Math.atan2(dy,dx)+Math.PI/2:a;x+=Math.cos(b)*4.2;y+=Math.sin(b)*4.2;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`}
  fl.append(sv('path',{d,fill:'none',stroke:`url(#${id}fl)`,'stroke-width':(.4+r()*.9).toFixed(2),opacity:(.15+r()*.4).toFixed(2),'stroke-linecap':'round'}))}s.append(fl);
 const sg=sv('g',{transform:`translate(${gx.toFixed(1)} ${gy.toFixed(1)})`,opacity:.42});const sg2=sv('g',{class:'sig2'});sg.append(sg2);
 const R=5,rr=2+Math.floor(r()*3)+r()*.3,dd=1.2+r()*2,sc=7+r()*4;let d='';for(let i=0;i<=360;i++){const th=i/360*Math.PI*2*Math.ceil(rr);const x=((R-rr)*Math.cos(th)+dd*Math.cos((R-rr)/rr*th))*sc,y=((R-rr)*Math.sin(th)-dd*Math.sin((R-rr)/rr*th))*sc;d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
 sg2.append(sv('path',{d,fill:'none',stroke:'#f5c76b','stroke-width':.6,opacity:.7}));
 [38,52,64].forEach((rad,i)=>sg2.append(sv('circle',{r:rad,fill:'none',stroke:i===1?'#f5c76b':col,'stroke-width':i===1?.5:.8,'stroke-dasharray':i===0?'1 4':i===2?'14 6 2 6':'none',opacity:.8})));
 let tk='';for(let i=0;i<48;i++){const a=i/48*Math.PI*2,l=i%6?3:7;tk+=`M${(Math.cos(a)*44).toFixed(1)} ${(Math.sin(a)*44).toFixed(1)}L${(Math.cos(a)*(44+l)).toFixed(1)} ${(Math.sin(a)*(44+l)).toFixed(1)}`}sg2.append(sv('path',{d:tk,stroke:col,'stroke-width':.8}));s.append(sg);
 const pts=Array.from({length:14},()=>[r()*W,r()*H]);let pl='';pts.forEach((p,i)=>pts.slice(i+1).forEach(q=>{if(Math.hypot(p[0]-q[0],p[1]-q[1])<80)pl+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`}));
 s.append(sv('path',{d:pl||'M0 0',stroke:'#c9b8ff','stroke-width':.5,opacity:.3,fill:'none'}));pts.forEach((p,i)=>s.append(sv('circle',{cx:p[0].toFixed(1),cy:p[1].toFixed(1),r:i%4?1.1:1.9,fill:i%4?'#c9b8ff':'#f5c76b',opacity:.8})));
};
/* motif: markets | trades | economy | benefits | policy | idea | book | shield */
/* ---------- Philadelphia skyline: an original line drawing of the city's landmarks ----------
   x = center (0..1 across), w = width, h = height (tallest = 1). Shapes are simplified silhouettes. */
M.PHILLY=[
 {x:.025,w:.03,h:.17},{x:.06,w:.032,h:.27},{x:.095,w:.03,h:.21},
 {x:.135,w:.042,h:.47,k:'logan'},                 // Three Logan Square
 {x:.18,w:.032,h:.3},
 {x:.225,w:.05,h:1,k:'ctc',beacon:1},              // Comcast Technology Center
 {x:.272,w:.036,h:.36},
 {x:.318,w:.052,h:.87,k:'comcast',beacon:1},       // Comcast Center
 {x:.365,w:.034,h:.31},
 {x:.41,w:.05,h:.84,k:'liberty',beacon:1,lit:1},   // One Liberty Place
 {x:.462,w:.044,h:.75,k:'liberty',lit:1},          // Two Liberty Place
 {x:.52,w:.056,h:.7,k:'mellon'},                   // BNY Mellon Center
 {x:.57,w:.034,h:.4},
 {x:.632,w:.09,h:.5,k:'cityhall'},                 // City Hall and William Penn
 {x:.69,w:.032,h:.29},{x:.722,w:.03,h:.22},{x:.752,w:.028,h:.16}];
M.phillyBridge={x0:.78,x1:1,tower:[.84,.94],th:.3,deck:.09}; // Ben Franklin Bridge
M.phillyPoly=(b)=>{const{x,w,h}=b,L=x-w/2,R=x+w/2,P=(dx,dy)=>[x+dx*w,dy*h];
 switch(b.k){
  case'ctc':return[[L,0],[L,h*.93],P(-.42,1),P(.42,1),[R,h*.93],[R,0]];
  case'comcast':return[[L,0],P(-.4,.97),P(-.36,1),P(.36,.985),P(.4,.96),[R,0]];
  case'logan':return[[L,0],[L,h],[R,h*.9],[R,0]];
  case'liberty':return[[L,0],P(-.5,.62),P(-.4,.62),P(-.4,.7),P(-.3,.7),P(-.3,.76),P(-.17,.8),P(-.06,.88),P(-.015,.9),P(0,1),P(.015,.9),P(.06,.88),P(.17,.8),P(.3,.76),P(.3,.7),P(.4,.7),P(.4,.62),P(.5,.62),[R,0]];
  case'mellon':return[[L,0],P(-.5,.8),P(-.36,.8),P(-.36,.87),P(-.24,.87),P(-.24,.94),P(-.12,.94),P(-.12,1),P(.12,1),P(.12,.94),P(.24,.94),P(.24,.87),P(.36,.87),P(.36,.8),P(.5,.8),[R,0]];
  case'cityhall':return[[L,0],P(-.5,.3),P(-.12,.3),P(-.12,.7),P(-.14,.7),P(-.14,.77),P(-.1,.82),P(-.06,.88),P(-.02,.9),P(-.012,.9),P(-.012,1),P(.012,1),P(.012,.9),P(.02,.9),P(.06,.88),P(.1,.82),P(.14,.77),P(.14,.7),P(.12,.7),P(.12,.3),P(.5,.3),[R,0]];
  default:return[[L,0],[L,h],[R,h],[R,0]]}};
/* canvas: x0..x0+span across, base = ground y, H = pixel height of the tallest tower */
M.drawPhilly=(ctx,x0,base,span,H,t=0,accent='#5ee7ff')=>{const X=u=>x0+u*span,Y=v=>base-v*H,flick=(a,b)=>M.reduced?.8:.45+.45*Math.abs(Math.sin(t*.8+a*3.1+b*7.7));
 // bridge first, behind the towers
 const B=M.phillyBridge,bx0=X(B.x0),bx1=X(B.x1),dy=Y(B.deck),[t1,t2]=B.tower.map(X),ty=Y(B.th);ctx.save();ctx.strokeStyle=M.hexA(accent,.55);ctx.lineWidth=1.4;
 ctx.beginPath();ctx.moveTo(bx0,dy);ctx.lineTo(bx1,dy);ctx.stroke();ctx.lineWidth=2.2;[t1,t2].forEach(tx=>{ctx.beginPath();ctx.moveTo(tx,base);ctx.lineTo(tx,ty);ctx.stroke()});
 ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(bx0,dy);ctx.quadraticCurveTo((bx0+t1)/2,dy-(dy-ty)*.15,t1,ty);ctx.quadraticCurveTo((t1+t2)/2,ty+(dy-ty)*1.5,t2,ty);ctx.quadraticCurveTo((t2+bx1)/2,dy-(dy-ty)*.15,bx1,dy);ctx.stroke();
 for(let i=0;i<14;i++){const u=(i+.5)/14,lx=bx0+(bx1-bx0)*u;ctx.fillStyle=M.hexA('#f5c76b',flick(i,1)*.9);ctx.fillRect(lx,dy-1.5,2,2)}ctx.restore();
 M.PHILLY.forEach((b,i)=>{const pts=M.phillyPoly(b);ctx.beginPath();pts.forEach(([u,v],j)=>j?ctx.lineTo(X(u),Y(v)):ctx.moveTo(X(u),Y(v)));ctx.closePath();
  const g=ctx.createLinearGradient(0,Y(b.h),0,base);g.addColorStop(0,'#16224a');g.addColorStop(1,'#0b1330');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=M.hexA(b.k?accent:'#8fa3d6',b.k?.55:.18);ctx.lineWidth=b.k?1.2:1;ctx.stroke();
  // lit windows, clipped to the silhouette
  ctx.save();ctx.clip();const left=X(b.x-b.w/2),right=X(b.x+b.w/2),top=Y(b.h);for(let wy=top+5;wy<base-3;wy+=6)for(let wx=left+2;wx<right-2;wx+=4.5){const on=Math.sin(wx*12.9+wy*78.2+i*40)>.4;if(on){ctx.globalAlpha=flick(wx,wy);ctx.fillStyle=(Math.floor(wx+wy)%3===0)?accent:'#f5c76b';ctx.fillRect(wx,wy,1.8,2.2)}}ctx.restore();ctx.globalAlpha=1;
  // landmark details
  if(b.lit){ctx.save();ctx.shadowColor=accent;ctx.shadowBlur=10;ctx.strokeStyle=M.hexA(accent,.85);ctx.lineWidth=1.2;ctx.beginPath();const sp=pts.slice(5,-5);sp.forEach(([u,v],j)=>j?ctx.lineTo(X(u),Y(v)):ctx.moveTo(X(u),Y(v)));ctx.stroke();ctx.restore()}
  if(b.k==='cityhall'){ctx.fillStyle='#f5c76b';ctx.fillRect(X(b.x)-1,Y(b.h)-1,2,3);ctx.beginPath();ctx.arc(X(b.x),Y(b.h*.74),Math.max(1.5,b.w*span*.07),0,7);ctx.fillStyle=M.hexA('#ffe6ad',.9);ctx.fill()}
  if(b.k==='ctc'){const lx=X(b.x-b.w*.4),lw=b.w*span*.8,ly=Y(b.h)+1,lh=H*.06,g2=ctx.createLinearGradient(0,ly,0,ly+lh);g2.addColorStop(0,M.hexA(accent,.6));g2.addColorStop(1,M.hexA(accent,0));ctx.fillStyle=g2;ctx.fillRect(lx,ly,lw,lh);ctx.strokeStyle=M.hexA(accent,.5);for(let k=1;k<4;k++){ctx.beginPath();ctx.moveTo(lx+lw*k/4,ly);ctx.lineTo(lx+lw*k/4,ly+lh);ctx.stroke()}}
  if(b.beacon&&(!M.reduced?Math.sin(t*2.2+i)>.2:true)){ctx.fillStyle='#ff5a4e';ctx.beginPath();ctx.arc(X(b.x),Y(b.h)-2,1.8,0,7);ctx.fill()}});
 ctx.fillStyle='#0a1022';ctx.fillRect(x0,base,span,3)};
/* svg version for card art */
M.phillySvg=(s,W,H,base,col,r)=>{const span=W,Hs=(base-10)*.95,X=u=>u*span,Y=v=>base-v*Hs,tops=[];
 const B=M.phillyBridge,bx0=X(B.x0),bx1=X(B.x1),dy=Y(B.deck),[t1,t2]=B.tower.map(X),ty=Y(B.th);
 s.append(sv('path',{d:`M${bx0} ${dy}H${bx1}M${t1} ${base}V${ty}M${t2} ${base}V${ty}M${bx0} ${dy}Q${(bx0+t1)/2} ${dy-(dy-ty)*.15} ${t1} ${ty}Q${(t1+t2)/2} ${ty+(dy-ty)*1.5} ${t2} ${ty}Q${(t2+bx1)/2} ${dy-(dy-ty)*.15} ${bx1} ${dy}`,fill:'none',stroke:col,'stroke-width':1.3,opacity:.7}));
 M.PHILLY.forEach((b,i)=>{const pts=M.phillyPoly(b),d='M'+pts.map(([u,v])=>X(u).toFixed(1)+' '+Y(v).toFixed(1)).join('L')+'Z';
  s.append(sv('path',{d,fill:'#121c3d',stroke:b.k?col:'#ffffff1a','stroke-width':b.k?1.1:1,opacity:b.k?1:.95}));
  const left=X(b.x-b.w/2),right=X(b.x+b.w/2),topY=Y(b.k==='cityhall'?b.h*.3:b.k?b.h*.62:b.h);for(let wy=topY+5;wy<base-4;wy+=7)for(let wx=left+2.5;wx<right-4;wx+=5)if(r()>.6)s.append(sv('rect',{x:wx.toFixed(1),y:wy.toFixed(1),width:2.2,height:2.8,fill:r()>.3?'#f5c76b':col,opacity:.85}));
  if(b.k==='cityhall')s.append(sv('rect',{x:X(b.x)-1,y:Y(b.h)-1,width:2,height:3,fill:'#f5c76b'}),sv('circle',{cx:X(b.x),cy:Y(b.h*.74),r:1.8,fill:'#ffe6ad'}));
  if(b.beacon)s.append(sv('circle',{cx:X(b.x),cy:Y(b.h)-2,r:1.6,fill:'#ff5a4e'}));
  if(b.h>.6)tops.push([X(b.x),Y(b.h)])});
 return tops};
M.cardArt=(seedText,motif,color,variant=0,sign=null)=>null;
M._cardArtOld=(seedText,motif,color,variant=0,sign=null)=>{
 const r=rng(hash(seedText)),col=color||'#a77bff',W=320,H=160,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,preserveAspectRatio:'xMidYMid slice','aria-hidden':'true'}),id='a'+hash(seedText+motif).toString(36)+Math.floor(r()*1e6);
 const defs=sv('defs'),bg=sv('radialGradient',{id:id+'b',cx:(.25+r()*.5).toFixed(2),cy:'.35',r:'.9'});bg.append(sv('stop',{offset:0,'stop-color':'#2a1f5c'}),sv('stop',{offset:.55,'stop-color':'#0d1530'}),sv('stop',{offset:1,'stop-color':'#060a16'}));
 const glow=sv('radialGradient',{id:id+'g'});glow.append(sv('stop',{offset:0,'stop-color':col,'stop-opacity':.55}),sv('stop',{offset:1,'stop-color':col,'stop-opacity':0}));defs.append(bg,glow);
 s.append(defs,sv('rect',{width:W,height:H,fill:`url(#${id}b)`}));
 for(let i=0;i<26;i++)s.append(sv('circle',{cx:(r()*W).toFixed(1),cy:(r()*H*.7).toFixed(1),r:(r()*1.1+.3).toFixed(2),fill:i%5?'#c8d2ff':'#f5c76b',opacity:(r()*.6+.2).toFixed(2)}));
 const gx=W*(.55+r()*.3),gy=H*(.32+r()*.18);s.append(sv('circle',{cx:gx,cy:gy,r:70,fill:`url(#${id}g)`}));
 M.artLayers(s,defs,r,id,col,gx,gy,W,H);
 const motifStart=s.childNodes.length;
 const stroke=(d,c=col,w=1.6,o=1,g=s)=>g.append(sv('path',{d,fill:'none',stroke:c,'stroke-width':w,opacity:o,'stroke-linecap':'round','stroke-linejoin':'round'}));
 const v=variant%3;
 if(motif==='markets'){const up=sign!=null?sign>=0:r()>.5;let y=up?H*.72:H*.34;const pts=[];for(let i=0;i<14;i++){const x=18+i*21;y+=(up?-1:1)*(r()*9-2.5);y=Math.max(26,Math.min(H-30,y));pts.push([x,y]);const hg=8+r()*16,u=r()>(up?.3:.7);s.append(sv('line',{x1:x,x2:x,y1:y-hg*.9,y2:y+hg*.9,stroke:'#ffffff55'}),sv('rect',{x:x-4,y:y-hg/2,width:8,height:hg,rx:1.5,fill:u?'#4f9bff':'#f0645a',opacity:.9}))}stroke('M'+pts.map(p=>p.join(' ')).join('L'),'#f5c76b',2.2)}
 else if(motif==='trades'){for(let x=0;x<W;x+=20)stroke(`M${x} 0V${H}`,'#4f9bff',.5,.16);for(let y=0;y<H;y+=20)stroke(`M0 ${y}H${W}`,'#4f9bff',.5,.16);const flip=r()>.5,g=sv('g',flip?{transform:`translate(${W} 0) scale(-1 1)`}:{});s.append(g);
  if(v===0){const cx=40+r()*60;stroke(`M${cx} ${H}V30M${cx-8} ${H}V30`,col,2,1,g);for(let y=36;y<H;y+=14)stroke(`M${cx-8} ${y}L${cx} ${y+14}`,col,1,.7,g);stroke(`M${cx-30} 30H${cx+150}M${cx} 12L${cx-30} 30M${cx} 12L${cx+150} 30`,col,2,1,g);stroke(`M${cx+70+r()*60} 30V${70+r()*20}`,'#f5c76b',1.2,1,g);const fl=2+Math.floor(r()*3);for(let f=0;f<fl;f++){const y=H-18-f*22,x0=170+r()*14;stroke(`M${x0} ${y}H${x0+110}`,'#f5c76b',3,.85,g);for(let k=0;k<5;k++)stroke(`M${x0+k*27} ${y}v22`,'#f5c76b',1.4,.5,g)}}
  else if(v===1){const x0=60+r()*40,w=170,base=H-16,eave=base-58-r()*12,peak=eave-38;stroke(`M${x0} ${base}H${x0+w}M${x0} ${eave}H${x0+w}M${x0-10} ${eave+6}L${x0+w/2} ${peak}L${x0+w+10} ${eave+6}`,'#f5c76b',2.4,1,g);for(let k=0;k<=10;k++){const x=x0+k*w/10;stroke(`M${x} ${base}V${eave}`,col,1.3,.8,g)}for(let k=1;k<6;k++){const x=x0+k*w/6;stroke(`M${x} ${eave}L${x0+w/2} ${peak}`,col,1,.45,g)}}
  else{const base=H-14;for(let row=0;row<4;row++)for(let k=0;k<6-row;k++){const x=70+k*30+row*15,y=base-row*24;g.append(sv('circle',{cx:x,cy:y-11,r:11,fill:'#16223f',stroke:row%2?'#f5c76b':col,'stroke-width':1.6}))}for(let k=0;k<5;k++)stroke(`M215 ${base-8-k*13}H${300-k*6}`,k%2?col:'#f5c76b',8,.85,g)}}
 else if(motif==='economy'){const base=H-14,tops=M.phillySvg(s,W,H,base,col,r);for(let i=0;i<3;i++){const a=tops[Math.floor(r()*tops.length)],b=tops[Math.floor(r()*tops.length)];if(a&&b&&a!==b)stroke(`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2} ${Math.min(a[1],b[1])-34} ${b[0]} ${b[1]}`,col,1.2,.7)}s.append(sv('rect',{x:0,y:base,width:W,height:H-base,fill:'#0a1022'}))}
 else if(motif==='benefits'||motif==='shield'){const cx=W*(.42+r()*.16),cy=H*.48;
  if(v===0||motif==='shield'){s.append(sv('path',{d:`M${cx} ${cy-52}L${cx+44} ${cy-36}V${cy+2}Q${cx+44} ${cy+38} ${cx} ${cy+56}Q${cx-44} ${cy+38} ${cx-44} ${cy+2}V${cy-36}Z`,fill:'#1a1640',stroke:col,'stroke-width':2}));let d=`M0 ${cy}`;for(let x=0;x<=W;x+=8){const near=Math.abs(x-cx)<40;d+=`L${x} ${near?cy+(x%16?-1:1)*(10+r()*26):cy+(r()*4-2)}`}stroke(d,'#f5c76b',2);for(let i=1;i<4;i++)s.append(sv('circle',{cx,cy,r:60+i*22,fill:'none',stroke:col,opacity:.18/i}))}
  else if(v===1){const base=H-16;for(let k=0;k<5;k++){const h=3+k*2+Math.floor(r()*2),x=cx-110+k*52;for(let j=0;j<h;j++)s.append(sv('ellipse',{cx:x,cy:base-j*7,rx:18,ry:5,fill:j%2?'#e9b75a':'#f5c76b',stroke:'#7a5a1f','stroke-width':.8}))}stroke(`M${cx-130} ${base-30}Q${cx} ${base-120} ${cx+130} ${base-110}`,col,2)}
  else{stroke(`M${cx-70} ${cy}Q${cx} ${cy-80} ${cx+70} ${cy}`,col,2.4);for(let k=0;k<4;k++){const x=cx-70+k*46.7;stroke(`M${x} ${cy}q11.6 -12 23.3 0q11.6 -12 23.3 0`,col,1.6)}stroke(`M${cx} ${cy-58}V${cy+40}q0 12 -12 12`,'#f5c76b',2);for(let k=0;k<5;k++){const x=cx-48+k*24,y=H-26;s.append(sv('circle',{cx:x,cy:y-14,r:6,fill:'#f5c76b',opacity:.9}),sv('path',{d:`M${x-9} ${y+8}q9 -16 18 0z`,fill:col,opacity:.85}))}}}
 else if(motif==='policy'){const cx=W*(.42+r()*.16),base=H-18;
  if(v===0){s.append(sv('rect',{x:cx-80,y:base-36,width:160,height:36,fill:'#141d3e',stroke:col,'stroke-opacity':.5}));for(let i=0;i<9;i++)s.append(sv('rect',{x:cx-72+i*18,y:base-34,width:6,height:32,fill:'#2a3766'}));s.append(sv('path',{d:`M${cx-40} ${base-36}V${base-58}H${cx+40}V${base-36}Z`,fill:'#1a2550',stroke:col,'stroke-opacity':.6}),sv('path',{d:`M${cx-34} ${base-58}A34 34 0 0 1 ${cx+34} ${base-58}Z`,fill:'#232f60',stroke:col}));stroke(`M${cx} ${base-92}V${base-104}`,'#f5c76b',2)}
  else if(v===1){const tilt=(r()-.5)*16,top=30;stroke(`M${cx} ${base}V${top}M${cx-30} ${base}H${cx+30}`,'#f5c76b',3);const g=sv('g',{transform:`rotate(${tilt} ${cx} ${top+6})`});s.append(g);g.append(sv('path',{d:`M${cx-90} ${top+6}H${cx+90}`,stroke:'#f5c76b','stroke-width':3}));for(const sx of[-1,1]){const px=cx+sx*84;g.append(sv('path',{d:`M${px} ${top+6}L${px-22} ${top+56}M${px} ${top+6}L${px+22} ${top+56}`,stroke:col,'stroke-width':1.2,fill:'none'}),sv('path',{d:`M${px-28} ${top+56}Q${px} ${top+76} ${px+28} ${top+56}Z`,fill:'#1a2550',stroke:col}))}}
  else{const x0=cx-60,y0=22;s.append(sv('rect',{x:x0,y:y0,width:120,height:base-y0,rx:6,fill:'#141d3e',stroke:col,'stroke-opacity':.6}));for(let k=0;k<7;k++)stroke(`M${x0+16} ${y0+20+k*13}H${x0+16+(k%3===2?60:88)}`,'#c8d2ff',2,.45);s.append(sv('circle',{cx:x0+96,cy:base-18,r:18,fill:'none',stroke:'#f5c76b','stroke-width':2}))}
  s.append(sv('rect',{x:0,y:base,width:W,height:18,fill:'#0a1022'}))}
 else if(motif==='idea'){const cx=W*(.5+(r()-.5)*.3),cy=H*.5;for(let i=0;i<10;i++){const a=r()*Math.PI*2,R=40+r()*70,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R*.6,mx=cx+Math.cos(a)*R*.5;stroke(`M${cx} ${cy}L${mx} ${cy+Math.sin(a)*R*.3}L${x} ${y}`,i%3?col:'#f5c76b',1.4,.8);s.append(sv('circle',{cx:x,cy:y,r:3+r()*3,fill:i%3?col:'#f5c76b'}))}s.append(sv('circle',{cx,cy,r:16,fill:'#1a1640',stroke:'#f5c76b','stroke-width':2}),sv('circle',{cx,cy,r:6,fill:'#f5c76b'}))}
 else{/* book / constellation */const pts=Array.from({length:7},()=>[30+r()*(W-60),20+r()*(H-50)]);pts.forEach((p,i)=>{if(i)stroke(`M${pts[i-1][0]} ${pts[i-1][1]}L${p[0]} ${p[1]}`,col,1.2,.6);s.append(sv('circle',{cx:p[0],cy:p[1],r:i%3?3:5,fill:i%3?'#c8d2ff':'#f5c76b'}))});}
 const fg=sv('g',{filter:`url(#${id}fg)`,class:'fgm'});while(s.childNodes.length>motifStart)fg.append(s.childNodes[motifStart]);s.append(fg);
 const vg=sv('radialGradient',{id:id+'v',cx:.5,cy:.5,r:.75});vg.append(sv('stop',{offset:.6,'stop-color':'#060a16','stop-opacity':0}),sv('stop',{offset:1,'stop-color':'#060a16','stop-opacity':.75}));defs.append(vg);
 s.append(sv('rect',{width:W,height:H,fill:`url(#${id}v)`,'pointer-events':'none'}));
 return s};

/* ---------- stories (curated brief) ---------- */
M.storyCards=(box,stories,{sign=null}={})=>{
 box.replaceChildren();const seen={};
 stories.forEach((st,i)=>{const[dn,dc]=M.DEPTS[st.dept]||M.DEPTS.markets,v=seen[st.dept]=(seen[st.dept]??-1)+1,id='st'+Math.random().toString(36).slice(2,8);
  const more=el('div',{class:'more',id,hidden:true},el('p',{text:st.body||''}),st.why?el('h4',{text:'Why it matters to you'}):null,st.why?el('p',{text:st.why}):null,M.safeUrl(st.url)?el('a',{href:M.safeUrl(st.url),target:'_blank',rel:'noopener noreferrer',text:'Read the source ↗'}):null);
  const btn=el('button',{type:'button','aria-expanded':'false','aria-controls':id},el('span',{class:'art'},M.cardArt(st.title,st.dept,dc,v,st.dept==='markets'?sign:null)),el('span',{class:'meta'},el('span',{class:'dept',text:dn}),el('h3',{text:st.title}),el('span',{class:'src'},el('span',{text:st.source||''}),el('span',{text:st.date?fmtDay(st.date,{month:'short',day:'numeric'}):''}))));
  btn.onclick=()=>{const o=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',String(o));more.hidden=!o};
  box.append(el('article',{class:'story',style:`--dc:${dc}`},btn,more))});
 return stories.length};

/* ---------- official releases (research.json) ---------- */
const SRC_COL={'Federal Reserve':'#a77bff',SEC:'#60a5fa',BEA:'#2dd4bf',BLS:'#f5a35b'};
M.releases=(box,{sources=null,limit=8,match=null}={})=>{
 box.replaceChildren();const items=(M.research?.items||[]).filter(x=>(!sources||sources.includes(x.source))&&(!match||match.test(x.title+' '+x.summary))&&M.safeUrl(x.url)).slice(0,limit);
 items.forEach(x=>box.append(el('a',{class:'rel',href:M.safeUrl(x.url),target:'_blank',rel:'noopener noreferrer'},el('span',{class:'badge',style:`--c:${SRC_COL[x.source]||'#f5c76b'}`,text:x.source}),el('span',{},el('strong',{text:x.title}),x.summary?el('span',{class:'s',text:x.summary.length>220?x.summary.slice(0,217)+'…':x.summary}):null),el('time',{datetime:(x.published||'').slice(0,10),text:x.published?fmtDay(x.published.slice(0,10),{month:'short',day:'numeric'}):''}))));
 return items.length};


/* ---------- local storage (fails quietly in private mode) ---------- */
M.store={get(k,d){try{const v=localStorage.getItem('meridian.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('meridian.'+k,JSON.stringify(v))}catch{}}};
const ext=(t,u,cls)=>M.safeUrl(u)?el('a',{href:u,target:'_blank',rel:'noopener noreferrer',class:cls||null,text:t+' ↗'}):null;
M.ext=ext;
/* Cards with generated artwork. items: {tag,title,text,links:[[t,u]],motif,color,status:{label,kind},extra} */
M.infoCards=(box,items,{art=true}={})=>{box.replaceChildren();const seen={};
 items.forEach(it=>{const m=it.motif||'idea',v=seen[m]=(seen[m]??-1)+1,col=it.color||'var(--accent)';
  box.append(el('article',{class:'card',style:`--dc:${it.color||''}`},art?el('span',{class:'art'},M.cardArt(it.title,m,it.color||'#a77bff',v)):null,
   el('div',{class:'body'},el('p',{class:'tag',text:it.tag||''}),it.status?el('span',{class:'sig '+(it.status.kind||'neutral'),style:'justify-self:start',text:it.status.label}):null,el('h3',{text:it.title}),it.text?el('p',{text:it.text}):null,it.extra||null,
    it.links?.length?el('div',{class:'links'},it.links.map(([t,u])=>ext(t,u))):null)))});return items.length};
/* Study links with a "studied" checkmark saved in the browser. topics: [[name, khanUrl, direct]] */
M.studyPanel=(topics,key)=>{const done=M.store.get('studied',{});
 const yt=n=>'https://www.youtube.com/results?search_query='+encodeURIComponent(n+' explained finance');
 const rows=topics.map(([n,k,direct])=>{const id=key+':'+n,cb=el('input',{type:'checkbox',checked:!!done[id],onchange:e=>{const d=M.store.get('studied',{});if(e.target.checked)d[id]=1;else delete d[id];M.store.set('studied',d)}});
  return el('div',{class:'study'},el('label',{},cb,el('span',{text:n})),el('div',{class:'links'},ext(/khanacademy/.test(k)?(direct?'Khan Academy lesson':'Khan Academy course'):'Official guide',k),ext('Videos',yt(n))))});
 return el('details',{class:'panel learnbox'},el('summary',{},el('strong',{text:'Learn the concepts behind this page'}),el('span',{class:'note',text:' · tick each one off as you study it'})),
  el('p',{class:'note',text:'Course and video links are starting points, not vetted lessons. Check current tax and regulatory rules against primary sources.'}),...rows)};
/* ---------- holographic workstation layer ---------- */
const NYSE_HOLIDAYS=new Set(['2026-01-01','2026-01-19','2026-02-16','2026-04-03','2026-05-25','2026-06-19','2026-07-03','2026-09-07','2026-11-26','2026-12-25','2027-01-01','2027-01-18','2027-02-15','2027-03-26','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-12-24']);
const NYSE_EARLY=new Set(['2026-11-27','2026-12-24','2027-11-26']); /* 1 PM ET closes */
/* ---------- voice: pick the most natural voice the device has, speak sentence by sentence ---------- */
M.voice=(()=>{const ok='speechSynthesis'in window;let list=[],ready=null;
 const NOVELTY=/albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|kathy|fred\b/i,ROBOTIC=/eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i;
 const NICE=/\b(ava|zoe|evan|nathan|allison|samantha|susan|tom|noelle|joelle|aria|jenny|guy|emma|andrew|brian|michelle|ana|christopher|eric|steffan|roger|libby|sonia|ryan|serena|karen|daniel|moira|tessa)\b/i;
 const score=v=>{let n=0;const nm=v.name;if(!/^en/i.test(v.lang))return-999;if(NOVELTY.test(nm))return-500;if(ROBOTIC.test(nm))n-=120;
  if(/en[-_]US/i.test(v.lang))n+=25;else if(/en[-_](GB|AU|IE|CA)/i.test(v.lang))n+=12;
  if(/siri/i.test(nm))n+=130;if(/premium/i.test(nm))n+=120;if(/neural|natural/i.test(nm))n+=115;if(/enhanced/i.test(nm))n+=95;if(/google/i.test(nm))n+=70;if(/online/i.test(nm))n+=20;
  if(NICE.test(nm))n+=30;if(/compact/i.test(nm))n-=40;if(v.default)n+=3;return n};
 const load=()=>ready||(ready=new Promise(res=>{if(!ok)return res([]);const grab=()=>{list=speechSynthesis.getVoices().filter(v=>score(v)>-500).sort((a,b)=>score(b)-score(a));return list.length};if(grab())return res(list);
  speechSynthesis.addEventListener?.('voiceschanged',()=>{if(grab())res(list)});setTimeout(()=>{grab();res(list)},1500)}));
 const pick=()=>{const want=M.store.get('voice',null);return list.find(v=>v.voiceURI===want)||list[0]||null};
 const clean=t=>String(t).replace(/[“”"]/g,'').replace(/\bbp\b/g,'basis points').replace(/\bpts\b/g,'points').replace(/\bS&P\b/g,'S and P').replace(/\s*\(\+\d+ more\)/g,'').replace(/\s+\./g,'.').replace(/\bET\b/g,'Eastern').replace(/(\d)k\b/g,'$1 thousand').replace(/\$([\d.,]+)T\b/g,'$1 trillion dollars').replace(/\$([\d.,]+)B\b/g,'$1 billion dollars').replace(/\$([\d.,]+)M\b/g,'$1 million dollars').replace(/(\d+)h (\d+)m\b/g,'$1 hours $2 minutes').replace(/\b(\d+)h\b/g,'$1 hours').replace(/−/g,'minus ').replace(/(\d)×/g,'$1 times').replace(/\s*·\s*/g,', ').replace(/\s+/g,' ').trim();
 const chunks=t=>{const ss=clean(t).match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g)?.map(x=>x.trim()).filter(Boolean)||[],out=[];let cur='';ss.forEach(x=>{if(cur&&(cur+' '+x).length>230){out.push(cur);cur=x}else cur=cur?cur+' '+x:x});if(cur)out.push(cur);return out};
 let token=0;
 const api={ok,load,
  get list(){return list},
  get current(){return pick()},
  natural(){const v=pick();return!!v&&score(v)>=95},
  speaking:()=>ok&&(speechSynthesis.speaking||speechSynthesis.pending),
  stop(){token++;if(ok)speechSynthesis.cancel()},
  async speak(text,{onstart,onend}={}){if(!ok)return;await load();api.stop();const my=++token,v=pick(),parts=chunks(text);if(!parts.length){onend&&onend();return}
   const nat=v&&score(v)>=95;let done=false;const fin=()=>{if(done)return;done=true;onend&&onend()};
   parts.forEach((txt,i)=>{const u=new SpeechSynthesisUtterance(txt);if(v){u.voice=v;u.lang=v.lang}
    u.rate=nat?1.02:.96;u.pitch=1;u.volume=1;
    if(i===0)u.onstart=()=>{if(my===token&&onstart)onstart()};
    u.onerror=e=>{if(my!==token||e.error==='interrupted'||e.error==='canceled')fin()};
    if(i===parts.length-1)u.onend=()=>{if(my===token)fin()};
    speechSynthesis.speak(u)});
   // some browsers stall a long queue; a gentle resume keeps it moving
   const keep=setInterval(()=>{if(my!==token||done||!speechSynthesis.speaking){clearInterval(keep);return}if(speechSynthesis.paused)speechSynthesis.resume()},4000)},
  /* a <select> of the best voices, plus a hint when only robotic voices exist */
  picker(sample='Good morning. This is MERIDIAN with today’s briefing.'){const sel=M.el('select',{'aria-label':'Reading voice',class:'voicepick'}),wrap=M.el('span',{class:'voicebox'},M.el('label',{},'Voice ',sel)),hint=M.el('small',{class:'voicehint'});wrap.append(hint);
   load().then(()=>{const top=list.slice(0,14);if(!top.length){wrap.hidden=true;return}
    sel.replaceChildren(...top.map((v,i)=>M.el('option',{value:v.voiceURI,text:v.name.replace(/^Microsoft /,'').replace(/\s*-\s*English.*$/,'').replace(/\s*\(English.*?\)/,'').replace(/ Online/,'')+(i===0?' · best':'')})));sel.value=pick()?.voiceURI||'';
    const tip=()=>{hint.textContent=api.natural()?'':(/iP(hone|ad)|Mac/.test(navigator.userAgent)?'For a Siri-like voice: Settings › Accessibility › Spoken Content › Voices › English, download Ava or Zoe (Premium), then reload.':/Windows/.test(navigator.userAgent)?'For a natural voice, open the site in Microsoft Edge and choose Aria or Jenny (Natural).':'For a more natural voice, try Chrome (Google US English) or Edge (Natural voices).')};tip();
    sel.onchange=()=>{M.store.set('voice',sel.value);tip();api.speak(sample)}});
   return wrap}};
 return api})();
M.marketStatus=(now=new Date())=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 const day=`${p.year}-${p.month}-${p.day}`,mins=+p.hour*60+ +p.minute,wk=!['Sat','Sun'].includes(p.weekday);
 if(!wk||NYSE_HOLIDAYS.has(day))return{open:false,text:'NYSE CLOSED · '+(wk?'HOLIDAY':'WEEKEND')};
 const fm=m=>`${Math.floor(m/60)}H ${String(m%60).padStart(2,'0')}M`;
 if(mins<570)return{open:false,text:'PRE-MARKET · OPENS IN '+fm(570-mins)};const shut=NYSE_EARLY.has(day)?780:960;if(mins<shut)return{open:true,text:'NYSE OPEN · CLOSES IN '+fm(shut-mins)};return{open:false,text:'NYSE CLOSED · AFTER HOURS'}};
const PAGE_OF_GROUP={labor:'economy.html#jobs',inflation:'economy.html#inflation',consumer:'economy.html#consumers',trades:'economy.html#construction',growth:'economy.html#growth',credit:'economy.html#credit',liquidity:'economy.html#fed',global:'economy.html#global',markets:'markets.html#pulse',rates:'markets.html#rates'};
M.hud=()=>{
 if(M._hud)return;M._hud=1;
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((k==='k'&&(e.metaKey||e.ctrlKey))||(k==='/'&&!/input|textarea|select/i.test(document.activeElement?.tagName||'')&&!document.activeElement?.isContentEditable)){e.preventDefault();M.command()}});
};
M.fxOn=()=>false;
/* ---------- visor: the view from inside the helmet ----------
   Lens edge, heading strip (page sections as bearings), sector ladder (scroll depth), a live VIX
   threat gauge, corner readouts and a lock-on bracket. Every figure shown is real page or data state. */
M.visor=()=>{
 if(M._visor)return;M._visor=1;const bar=document.querySelector('.hud-bar');
 const canDefault=M.fxOn()&&!M.coarse&&innerWidth>=900;let on=M.store.get('visor',canDefault);
 const btn=el('button',{type:'button',class:'visorbtn','aria-pressed':String(on),title:'Show or hide the helmet visor overlay',text:'◉ VISOR'});
 if(bar)bar.insertBefore(btn,bar.querySelector('button'));
 const cv=el('canvas',{class:'hud-visor','aria-hidden':'true'}),lens=el('div',{class:'hud-lens','aria-hidden':'true'}),band=el('div',{class:'hud-band','aria-hidden':'true'});
 const lock=el('div',{class:'hud-lock','aria-hidden':'true'},el('i'),el('i'),el('i'),el('i'),el('span',{class:'tag'}));
 document.body.append(lens,band,cv,lock);const BH=58;const ctx=cv.getContext('2d');
 const C=a=>`rgba(94,231,255,${a})`,G=a=>`rgba(245,199,107,${a})`,mono=s=>`500 ${s}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
 let W=0,H=0,dpr=1,top=0,secs=[],ptr={x:.5,y:.5},px=0,py=0,raf=0,maxS=1;
 const hasSecs=()=>secs.length>1;
 const measure=()=>{dpr=M.perf.dpr();W=innerWidth;H=innerHeight-(parseFloat(getComputedStyle(document.body).getPropertyValue('--hudbar'))||0);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px'}top=(document.querySelector('header.mbar')?.getBoundingClientRect().bottom||0);top=Math.max(0,top);
  maxS=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  secs=[...document.querySelectorAll('main section.block:not([hidden])')].map(s=>{const h=s.querySelector('h2');if(!h||!s.offsetHeight)return null;
   return{p:Math.min(1,Math.max(0,(s.getBoundingClientRect().top+scrollY-top-BH-20)/maxS)),name:h.textContent.trim().replace(/\s+/g,' ')}}).filter(Boolean).sort((a,b)=>a.p-b.p);
  const b=hasSecs();band.style.top=top+'px';band.hidden=!b;document.body.classList.toggle('visorband',b);document.documentElement.style.scrollPaddingTop=b?(top+BH+12)+'px':''};
 const vix=()=>{const s=M.S?.('VIXCLS'),L=s&&M.latest(s);return L?L.v:null};
 const spx=()=>{const s=M.S?.('SP500'),L=s&&M.latest(s);return L&&L.prev?(L.v/L.prev-1)*100:null};
 const age=()=>{const g=M.markets?.generated;if(!g)return'—';const m=Math.round((Date.now()-new Date(g))/6e4);return m<60?m+'M':m<2880?Math.round(m/60)+'H':Math.round(m/1440)+'D'};
 function text(s,x,y,col,al='left',sz=11){ctx.font=mono(sz);ctx.textAlign=al;ctx.fillStyle=col;ctx.fillText(s,x,y)}
 function draw(){raf=0;if(!on)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  px+=((ptr.x-.5)*-10-px)*(M.reduced?1:.2);py+=((ptr.y-.5)*-7-py)*(M.reduced?1:.2);ctx.save();ctx.translate(px,py);
  const fx=M.perf.fancy();ctx.shadowColor=C(.8);ctx.shadowBlur=fx?6:0;ctx.lineWidth=1.2;
  /* helmet rim: arcs top and bottom with segment ticks */
  const rim=(y0,dir)=>{ctx.strokeStyle=C(.32);ctx.beginPath();ctx.moveTo(W*.04,y0+dir*H*.07);ctx.quadraticCurveTo(W/2,y0-dir*H*.035,W*.96,y0+dir*H*.07);ctx.stroke();
   for(let i=0;i<=40;i++){const t=i/40;if(t>.42&&t<.58)continue;const x=(1-t)*(1-t)*W*.04+2*(1-t)*t*W/2+t*t*W*.96,y=(1-t)*(1-t)*(y0+dir*H*.07)+2*(1-t)*t*(y0-dir*H*.035)+t*t*(y0+dir*H*.07);
    ctx.strokeStyle=C(i%5?.25:.55);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+dir*(i%5?4:8));ctx.stroke()}};
  rim(H-14,1);
  /* corner readouts */
  const ms=M.marketStatus(),v=vix(),sp=spx();ctx.shadowBlur=fx?4:0;
  if(hasSecs()&&W>=1100){text('MERIDIAN MK·VII  VISOR',W*.03,top+24,C(.85));text('DATA LINK  FRED '+age()+' AGO',W*.03,top+41,C(.6));
   text(ms.text,W*.97,top+24,ms.open?C(.85):G(.85),'right');text(M.brief?('BRIEF  '+(M.brief.date===M.todayNY?'CURRENT ✓':'EARLIER DAY')):'BRIEF  —',W*.97,top+41,C(.6),'right')}
  /* heading strip: page sections laid out as compass bearings */
  const p=Math.min(1,Math.max(0,scrollY/maxS));
  if(hasSecs()){const cw=Math.min(980,W*(W<1100?.86:.5)),cx=W/2,y=top+24,deg=3.2,hd=p*360;ctx.save();ctx.beginPath();ctx.rect(cx-cw/2,top,cw,BH);ctx.clip();
   for(let d=Math.floor((hd-cw/2/deg)/5)*5;d<=hd+cw/2/deg;d+=5){const x=cx+(d-hd)*deg,f=1-Math.abs(x-cx)/(cw/2);ctx.strokeStyle=C(.15+.5*f);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+(d%45?4:9));ctx.stroke()}
   const used=[];ctx.font=mono(10);secs.map(s=>({s,x:cx+(s.p*360-hd)*deg})).sort((a,b)=>Math.abs(a.x-cx)-Math.abs(b.x-cx)).forEach(({s,x})=>{if(Math.abs(x-cx)>cw/2+60)return;const f=Math.max(0,1-Math.abs(x-cx)/(cw/2));ctx.fillStyle=G(.3+.6*f);ctx.beginPath();ctx.moveTo(x,y-1);ctx.lineTo(x+3,y-5);ctx.lineTo(x,y-9);ctx.lineTo(x-3,y-5);ctx.fill();
    const t=s.name.slice(0,22).toUpperCase(),w=ctx.measureText(t).width+14;if(used.some(([a,b])=>x-w/2<b&&x+w/2>a))return;used.push([x-w/2,x+w/2]);text(t,x,y-13,G(.25+.6*f),'center',10)});
   ctx.restore();let cur=secs[0];secs.forEach(s=>{if(s.p<=p+.004)cur=s});
   ctx.fillStyle='rgba(4,10,24,.85)';const lab=('◢ '+cur.name).toUpperCase().slice(0,34);ctx.font=mono(11);const lw=ctx.measureText(lab).width+18;ctx.fillRect(cx-lw/2,y+14,lw,17);ctx.strokeStyle=C(.6);ctx.strokeRect(cx-lw/2,y+14,lw,17);text(lab,cx,y+26,'#e8fbff','center');
   ctx.fillStyle=C(.95);ctx.beginPath();ctx.moveTo(cx,y+2);ctx.lineTo(cx-5,y+11);ctx.lineTo(cx+5,y+11);ctx.fill()}
  /* left: sector ladder (how far down the page you are), sections marked */
  const ly0=top+BH+60,ly1=H-60,lx=26;if(W<900)return ctx.restore();
  if(hasSecs()&&ly1-ly0>200){const mid=(ly0+ly1)/2,u=7;ctx.save();ctx.beginPath();ctx.rect(0,ly0,lx+70,ly1-ly0);ctx.clip();
   for(let k=Math.floor(p*100-(mid-ly0)/u)-1;k<=p*100+(ly1-mid)/u+1;k++){if(k<0||k>100)continue;const y=mid+(k-p*100)*u,f=1-Math.abs(y-mid)/((ly1-ly0)/2);ctx.strokeStyle=C(.12+.5*f);ctx.beginPath();ctx.moveTo(lx,y);ctx.lineTo(lx+(k%10?6:14),y);ctx.stroke();if(k%10===0)text(String(k),lx+18,y+4,C(.2+.5*f),'left',10)}
   secs.forEach(s=>{const y=mid+(s.p*100-p*100)*u;ctx.fillStyle=G(.8);ctx.beginPath();ctx.moveTo(lx-2,y);ctx.lineTo(lx-8,y-4);ctx.lineTo(lx-8,y+4);ctx.fill()});ctx.restore();
   ctx.fillStyle='rgba(4,10,24,.85)';ctx.fillRect(lx-6,mid-10,56,20);ctx.strokeStyle=C(.7);ctx.strokeRect(lx-6,mid-10,56,20);text(String(Math.round(p*100)).padStart(3,'0')+'%',lx+22,mid+4,'#e8fbff','center');
   text('DEPTH',lx+22,ly0-8,C(.6),'center',10)}
  /* right: VIX threat gauge, zones named, plus S&P day move */
  const rx=W-22;if(v!=null&&hasSecs()&&ly1-ly0>200){const g0=ly0+10,g1=Math.min(ly1,ly0+Math.max(220,(ly1-ly0)*.6)),lo=10,hi=45,Y=x=>g1-(Math.min(hi,Math.max(lo,x))-lo)/(hi-lo)*(g1-g0);
   [[10,15,'CALM','#4f9bff'],[15,20,'NORMAL','#8ea3c7'],[20,30,'ELEVATED','#f5c76b'],[30,45,'STRESS','#f0645a']].forEach(([a,b,n,c])=>{ctx.fillStyle=hexA(c,.5);ctx.fillRect(rx,Y(b)+1,5,Y(a)-Y(b)-2);text(n,rx-6,(Y(a)+Y(b))/2+3,hexA(c,.75),'right',9)});
   const y=Y(v),zone=v<15?'CALM':v<20?'NORMAL':v<30?'ELEVATED':'STRESS';ctx.fillStyle='#e8fbff';ctx.beginPath();ctx.moveTo(rx-2,y);ctx.lineTo(rx-12,y-6);ctx.lineTo(rx-12,y+6);ctx.fill();
   ctx.fillStyle='rgba(4,10,24,.85)';ctx.fillRect(rx-72,y-27,66,18);ctx.strokeStyle=C(.7);ctx.strokeRect(rx-72,y-27,66,18);text('VIX '+v.toFixed(1),rx-39,y-14,'#e8fbff','center',10);
   text('FEAR GAUGE',rx+2,g0-12,C(.6),'right',10);
   if(sp!=null){text('S&P 500',rx+2,g1+22,C(.6),'right',10);text((sp>=0?'▲ +':'▼ −')+Math.abs(sp).toFixed(2)+'%',rx+2,g1+37,sp>=0?'#9cc8ff':'#ffa49d','right',11)}void zone}
  ctx.restore()}
 const req=()=>{if(!raf&&on)raf=requestAnimationFrame(draw)};
 /* lock-on bracket */
 const SEL='.card,.ccard,.tile,.story,.step,.deptlink,.stat,.panel,.glass,.queue li,.dock a,.rel';let tgt=null,box={x:-200,y:-200,w:40,h:40},lraf=0;
 const label=t=>{const lines=(t.innerText||t.textContent||'').split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);if(!lines.length)return'LOCK ▸ TARGET';
  const num=x=>/\d/.test(x)&&x.length<=18;let title=lines.find(x=>!num(x))||lines[0];const vEl=t.querySelector('.big,.val,.value,.num'),val=vEl?vEl.textContent.trim():lines.find(num);
  return'LOCK ▸ '+title.slice(0,42).toUpperCase()+(val&&val!==title?'  ·  '+val.slice(0,18):'')};
 const lstep=()=>{lraf=0;if(!tgt||!on){lock.classList.remove('on');return}const b=tgt.getBoundingClientRect(),k=M.reduced?1:.28,pad=6;
  box.x+=(b.left-pad-box.x)*k;box.y+=(b.top-pad-box.y)*k;box.w+=(b.width+pad*2-box.w)*k;box.h+=(b.height+pad*2-box.h)*k;
  lock.style.transform=`translate(${box.x}px,${box.y}px)`;lock.style.width=box.w+'px';lock.style.height=box.h+'px';
  if(Math.abs(b.left-pad-box.x)+Math.abs(b.top-pad-box.y)+Math.abs(b.width+pad*2-box.w)>.6)lraf=requestAnimationFrame(lstep);else lock.classList.add('locked')};
 const aim=t=>{if(!on)t=null;if(t===tgt)return;tgt=t;lock.classList.remove('locked');if(!t){lock.classList.remove('on');return}
  if(!lock.classList.contains('on')){const b=t.getBoundingClientRect();box={x:b.left-60,y:b.top-60,w:b.width+120,h:b.height+120}}
  lock.querySelector('.tag').textContent=label(t);lock.classList.add('on');if(!lraf)lraf=requestAnimationFrame(lstep)};
 addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;aim(e.target.closest?.(SEL)||null)},{passive:true});
 document.addEventListener('focusin',e=>{const t=e.target.closest?.(SEL);if(t)aim(t)});
 document.addEventListener('mouseleave',()=>aim(null));
 /* scan sweep the first time each section comes into view */
 if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('hud-scan');io.unobserve(e.target)}}),{rootMargin:'0px 0px -20% 0px'});
  const arm=()=>document.querySelectorAll('main section.block:not(.hud-scan)').forEach(s=>io.observe(s));arm();setTimeout(arm,1500)}
 const set=v=>{on=v;M.store.set('visor',v);btn.setAttribute('aria-pressed',String(v));document.body.classList.toggle('visor',v);if(v){measure();req()}else{ctx.clearRect(0,0,cv.width,cv.height);aim(null);document.documentElement.style.scrollPaddingTop='';document.body.classList.remove('visorband')}};
 btn.onclick=()=>set(!on);
 addEventListener('scroll',()=>{req();if(tgt&&!lraf)lraf=requestAnimationFrame(lstep)},{passive:true});
 addEventListener('resize',()=>{if(on){measure();req()}});
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||M.reduced)return;ptr={x:e.clientX/innerWidth,y:e.clientY/innerHeight};req()},{passive:true});
 setInterval(()=>{if(!document.hidden)req()},1000);let mt=0;new MutationObserver(()=>{clearTimeout(mt);mt=setTimeout(()=>{if(on){measure();req()}},300)}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});M.perf.onChange(()=>{if(on){measure();req()}});
 M.load().then(()=>{if(on){measure();req()}});
 set(on)};
M.command=async(q='')=>{q=typeof q==='string'?q:'';
 let ov=document.querySelector('.hud-cmd');if(ov&&!ov.hidden){const i=ov.querySelector('input');if(q){i.value=q;ov._draw()}i.focus();return}
 await M.load();const back=document.activeElement;
 if(!ov){const inp=el('input',{type:'text',role:'combobox','aria-expanded':'true','aria-controls':'hudList','aria-autocomplete':'list',placeholder:'Jump to a page or section, or pull up any data series…','aria-label':'Command'}),list=el('ul',{id:'hudList',role:'listbox'}),pv=el('div',{class:'pv','aria-live':'polite'});
  ov=el('div',{class:'hud-cmd',role:'dialog','aria-modal':'true','aria-label':'MERIDIAN command console'},el('div',{class:'box'},el('div',{class:'q'},el('span',{text:'MERIDIAN ▸'}),inp,el('kbd',{text:'esc'})),el('div',{class:'split'},list,pv)));
  document.body.append(ov);
    const pages=M.GROUPS.flatMap(g=>g[2].map(([h,l])=>({kind:'Page',label:l,go:h})));
  const secs=[...document.querySelectorAll('section[id] h2')].map(h=>({kind:'Section',label:h.textContent,go:'#'+h.closest('section').id}));
  const ser=(M.markets?.series||[]).filter(s=>!s.id.endsWith('_CH')).map(s=>({kind:'Data',label:s.label,s,go:PAGE_OF_GROUP[s.group]||'economy.html'}));
  const all=[...secs,...pages,...ser];let shown=[],sel=0;
  const preview=it=>{pv.replaceChildren();if(!it)return;
   if(it.s){const s=it.s,L=M.latest(s);pv.append(el('small',{style:'color:var(--faint);font-size:12.5px',text:'DATA · '+s.id+' · '+M.dateLabel(s)}),el('h3',{text:s.label}),el('div',{class:'big',text:M.fmtVal(s,L.v)}),el('p',{text:M.read(s)}));const c=el('div',{class:'chart'});pv.append(c);
    M.lineChart(c,[{obs:M.win(s),label:s.label,color:'#5ee7ff'}],{fmt:v=>M.fmtVal(s,v),height:170,xfmt:s.freq==='d'||s.freq==='w'?(d=>M.fmtDay(d,{month:'short',day:'numeric'})):(d=>M.fmtDay(d,{month:'short',year:'2-digit'}))});
    if(M.INFO[s.id])pv.append(el('p',{text:M.INFO[s.id]}));pv.append(el('p',{},el('a',{href:it.go,text:'Open its desk →'}),'  ·  ',M.ext('FRED','https://fred.stlouisfed.org/series/'+s.id)))}
   else pv.append(el('small',{style:'color:var(--faint);font-size:12.5px',text:it.kind.toUpperCase()}),el('h3',{text:it.label}),el('p',{text:it.kind==='Section'?'Jump to this section on the current page.':'Open this page.'}),el('p',{class:'note',text:'Enter to go · ↑↓ to move'}))};
  const draw=()=>{const q=inp.value.trim().toLowerCase();shown=(q?all.filter(x=>x.label.toLowerCase().includes(q)||x.s?.id.toLowerCase().includes(q)):all).slice(0,60);sel=Math.min(sel,Math.max(0,shown.length-1));
   list.replaceChildren(...shown.map((x,i)=>el('li',{role:'option',id:'ho'+i,'aria-selected':String(i===sel),onclick:()=>{sel=i;go()},onpointerenter:()=>{sel=i;mark()}},el('span',{text:x.label}),el('small',{text:x.kind}))));
   if(!shown.length)list.append(el('li',{'aria-disabled':'true'},el('span',{text:'No match'})));mark()};
  const mark=()=>{[...list.children].forEach((li,i)=>li.setAttribute('aria-selected',String(i===sel)));inp.setAttribute('aria-activedescendant',shown.length?'ho'+sel:'');list.children[sel]?.scrollIntoView({block:'nearest'});preview(shown[sel])};
  const close=()=>{ov.hidden=true;back?.focus?.()};
  const go=()=>{const it=shown[sel];if(!it)return;close();if(it.go.startsWith('#')){document.querySelector(it.go)?.scrollIntoView({behavior:M.reduced?'auto':'smooth'})}else location.href=it.go};
  inp.addEventListener('input',()=>{sel=0;draw()});
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowDown'){sel=Math.min(shown.length-1,sel+1);mark();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);mark();e.preventDefault()}else if(e.key==='Enter'){go();e.preventDefault()}else if(e.key==='Tab')e.preventDefault()});
  ov.addEventListener('click',e=>{if(e.target===ov)close()});ov._draw=draw}
 ov.hidden=false;const inp=ov.querySelector('input');inp.value=q;ov._draw();inp.focus()};
/* ---------- generative effects engine (shared by every hero) ---------- */
/* Layers: nebula, aurora, god rays, neural mesh, comets, a particle vortex around the core,
   and a halo of sacred geometry with a radial bar ring drawn from the active data series. */
const hexA=M.hexA=(h,a)=>{const n=parseInt(String(h).slice(1,7),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
M.fx=(opts={})=>{
 const acc=opts.accent||'#a77bff',PAL=[acc,'#7c5cff','#2dd4bf','#f5c76b','#4f9bff',acc],seed=opts.seed||hash(acc);
 let W=0,H=0,neb=null,trail=null,tctx=null,parts=[],mesh=[],lastT=null,ptr=null,comets=[];
 const field=(x,y,t)=>Math.sin(x*.0042+t*.09)*1.6+Math.cos(y*.0051-t*.12)*1.6+Math.sin((x+y)*.0019+t*.05)*1.1;
 function nebula(){const c=document.createElement('canvas'),k=.5;c.width=Math.max(1,W*k);c.height=Math.max(1,H*k);const g=c.getContext('2d');g.scale(k,k);g.globalCompositeOperation='lighter';
  const r=rng(seed);for(let i=0;i<34;i++){const x=W*(.3+r()*.75),y=H*(r()*.9),rad=60+r()*Math.max(W,H)*.28,col=PAL[i%PAL.length],gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,hexA(col,.05+r()*.07));gr.addColorStop(.5,hexA(col,.02+r()*.03));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
  // wispy filaments along the flow field
  g.lineWidth=1;for(let i=0;i<420;i++){let x=W*(.25+r()*.8),y=H*r();g.strokeStyle=hexA(PAL[i%5],.03+r()*.05);g.beginPath();g.moveTo(x,y);for(let s=0;s<26;s++){const a=field(x,y,seed%97);x+=Math.cos(a)*7;y+=Math.sin(a)*7;g.lineTo(x,y)}g.stroke()}
  // dust
  for(let i=0;i<900;i++){g.fillStyle=hexA(i%7?'#cdd6ff':'#f5c76b',r()*.35);g.fillRect(W*r(),H*r(),r()*1.2+.2,r()*1.2+.2)}
  return c}
 const spawn=(p,info)=>{const r=Math.random;const nearCore=r()<.55&&info;if(nearCore){const a=r()*7,d=info.cr*(1.3+r()*4.5);p.x=info.cx+Math.cos(a)*d*1.4;p.y=info.cy+Math.sin(a)*d*.75}else{p.x=W*(.35+r()*.7);p.y=H*r()}p.px=p.x;p.py=p.y;p.life=60+r()*180;p.c=PAL[Math.floor(r()*PAL.length)];p.w=r()<.12?1.8:.9};
 const api={
  resize(w,h,info){const same=neb&&Math.abs(w-W)<2&&Math.abs(h-H)<120;W=w;H=h;if(!same)neb=nebula();trail=document.createElement('canvas');trail.width=Math.max(1,W);trail.height=Math.max(1,H);tctx=trail.getContext('2d');
   const n=Math.round(Math.min(1100,Math.max(260,W*H/1100))*M.perf.detail());parts=Array.from({length:n},()=>{const p={};spawn(p,info);p.life*=Math.random();return p});
   const r=rng(seed+7);mesh=Array.from({length:M.perf.tier>1?48:M.perf.tier?30:18},()=>({x:.42+r()*.6,y:.05+r()*.8,ph:r()*7,sp:.2+r()*.5}));
   lastT=null;if(info)for(let i=0;i<(M.reduced?140:40);i++)api.step(i*.033,info,true)},
  pointer(p){ptr=p},
  /* sky layers behind the planet */
  back(ctx,t,info){
   const mx=ptr?(ptr.x/W-.5)*14:0,my=ptr?(ptr.y/H-.5)*10:0;
   if(neb){ctx.globalAlpha=.9;ctx.drawImage(neb,-mx*.6-8+Math.sin(t*.05)*8,-my*.6-6,W+16,H+12);ctx.globalAlpha=1}
   ctx.save();ctx.globalCompositeOperation='lighter';
   // aurora curtains
   for(let b=0;b<3;b++){const col=[acc,'#2dd4bf','#7c5cff'][b],base=H*(.2+b*.11),amp=18+b*10;const gr=ctx.createLinearGradient(0,base-60,0,base+90);gr.addColorStop(0,hexA(col,0));gr.addColorStop(.45,hexA(col,.07+.03*Math.sin(t*.4+b)));gr.addColorStop(1,hexA(col,0));ctx.fillStyle=gr;ctx.beginPath();
    for(let x=W*.3;x<=W+20;x+=16){const y=base+Math.sin(x*.006+t*.25+b*2)*amp+Math.sin(x*.017-t*.4+b)*amp*.35;x<=W*.3?ctx.moveTo(x,y):ctx.lineTo(x,y)}for(let x=W+20;x>=W*.3;x-=16){const y=base+90+Math.sin(x*.004+t*.2+b)*amp*.6;ctx.lineTo(x,y)}ctx.closePath();ctx.fill();
    // vertical rays inside the curtain
    for(let x=W*.32;x<W;x+=9){const y=base+Math.sin(x*.006+t*.25+b*2)*amp;const a=.04*(.5+.5*Math.sin(x*.05+t*1.3+b));if(a<.012)continue;ctx.strokeStyle=hexA(col,a);ctx.beginPath();ctx.moveTo(x,y-30);ctx.lineTo(x,y+70);ctx.stroke()}}
   // god rays from the core
   if(info){const{cx,cy,cr}=info,R=Math.max(W,H)*.9,gr=ctx.createRadialGradient(cx,cy,cr*.8,cx,cy,R);gr.addColorStop(0,hexA(acc,.11));gr.addColorStop(.35,hexA(acc,.025));gr.addColorStop(1,hexA(acc,0));ctx.fillStyle=gr;
    for(let i=0;i<16;i++){const a=i/16*Math.PI*2+t*.02,w=.05+.04*Math.sin(t*.7+i*1.7);ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,a-w,a+w);ctx.closePath();ctx.fill()}}
   // neural mesh with travelling pulses
   const pts=mesh.map(m=>[m.x*W+Math.sin(t*m.sp+m.ph)*18-mx,m.y*H+Math.cos(t*m.sp*.8+m.ph)*14-my]),lim=Math.min(150,W*.12);ctx.lineWidth=1;
   for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dx=pts[i][0]-pts[j][0],dy=pts[i][1]-pts[j][1],d=Math.hypot(dx,dy);if(d>lim)continue;const a=(1-d/lim)*.22;ctx.strokeStyle=hexA((i+j)%3?acc:'#f5c76b',a);ctx.beginPath();ctx.moveTo(pts[i][0],pts[i][1]);ctx.lineTo(pts[j][0],pts[j][1]);ctx.stroke();
    if((i*7+j)%9===0){const k=(t*.35+i*.13)%1,x=pts[i][0]-dx*k,y=pts[i][1]-dy*k;ctx.fillStyle=hexA('#ffe6ad',.7*(1-d/lim));ctx.beginPath();ctx.arc(x,y,1.7,0,7);ctx.fill()}}
   pts.forEach(([x,y],i)=>{ctx.fillStyle=hexA(i%4?'#c9b8ff':'#f5c76b',.55);ctx.beginPath();ctx.arc(x,y,i%5?1.4:2.4,0,7);ctx.fill()});
   // comets
   if(!M.reduced&&Math.random()<.006&&comets.length<2)comets.push({x:W*(.4+Math.random()*.6),y:-10,vx:-(140+Math.random()*120),vy:90+Math.random()*90,life:1});
   comets=comets.filter(c=>c.life>0&&c.y<H*.75);comets.forEach(c=>{c.x+=c.vx*.016;c.y+=c.vy*.016;c.life-=.006;const gr=ctx.createLinearGradient(c.x,c.y,c.x-c.vx*.35,c.y-c.vy*.35);gr.addColorStop(0,'rgba(255,240,210,.9)');gr.addColorStop(1,'rgba(255,240,210,0)');ctx.strokeStyle=gr;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x-c.vx*.35,c.y-c.vy*.35);ctx.stroke()});
   ctx.restore()},
  /* particle vortex: advance and paint onto the trail layer */
  step(t,info,force){if(!tctx||!info)return;if(lastT===null){lastT=t;if(!force)return}else if(t===lastT&&!force)return;const dt=Math.min(.05,Math.max(0,t-lastT))||.016;lastT=t;
   tctx.globalCompositeOperation='destination-out';tctx.fillStyle='rgba(0,0,0,.075)';tctx.fillRect(0,0,W,H);tctx.globalCompositeOperation='lighter';
   const{cx,cy,cr}=info,sp=(55+(info.mood||0)*45)*dt,bias=(info.dir||0)*-.35;
   for(const p of parts){p.px=p.x;p.py=p.y;let a=field(p.x,p.y,t),vx=Math.cos(a),vy=Math.sin(a)+bias;
    const dx=p.x-cx,dy=(p.y-cy)*1.8,d=Math.hypot(dx,dy)||1,sw=Math.exp(-d/(cr*5))*3.2;vx+=(-dy/d)*sw-dx/d*sw*.18;vy+=(dx/d)*sw*.55-dy/d*sw*.1;
    if(ptr){const ex=p.x-ptr.x,ey=p.y-ptr.y,e=Math.hypot(ex,ey);if(e<130){const f=(1-e/130)*3;vx+=ex/e*f+(-ey/e)*f;vy+=ey/e*f+(ex/e)*f}}
    p.x+=vx*sp;p.y+=vy*sp;p.life-=1;
    if(d<cr*.9||p.life<=0||p.x<-20||p.x>W+20||p.y<-20||p.y>H+20){spawn(p,info);continue}
    const fade=Math.min(1,p.life/40);tctx.strokeStyle=hexA(p.c,.55*fade);tctx.lineWidth=p.w;tctx.beginPath();tctx.moveTo(p.px,p.py);tctx.lineTo(p.x,p.y);tctx.stroke()}},
  trails(ctx){if(trail)ctx.drawImage(trail,0,0,W,H)},
  /* HUD readouts: real values only. rib = {label, pts, fmtPt} */
  hud(ctx,t,info,rib){const{cx,cy,cr,zone:Z}=info;if(!Z)return;const C='rgba(94,231,255,',mono='500 11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';ctx.save();
   // rotating scan arcs with bearing marks
   ctx.lineWidth=1.6;for(let k=0;k<3;k++){const a0=t*(.4+k*.15)*(k%2?-1:1)+k*2.1,R=cr*(3.3+k*.28);ctx.strokeStyle=C+(.55-k*.12)+')';ctx.beginPath();ctx.arc(cx,cy,R,a0,a0+.7+k*.25);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,R,a0+Math.PI,a0+Math.PI+.35);ctx.stroke()}
   if(!api._scan){const pc=document.createElement('canvas');pc.width=1;pc.height=3;const g=pc.getContext('2d');g.fillStyle='rgba(94,231,255,.05)';g.fillRect(0,0,1,1);api._scan=ctx.createPattern(pc,'repeat')}ctx.fillStyle=api._scan;ctx.fillRect(0,0,W,H);
   // zone brackets
   const L=18;ctx.strokeStyle=C+'.6)';ctx.lineWidth=1.5;[[Z.x,Z.y,1,1],[Z.x+Z.w,Z.y,-1,1],[Z.x,Z.y+Z.h,1,-1],[Z.x+Z.w,Z.y+Z.h,-1,-1]].forEach(([x,y,sx,sy])=>{ctx.beginPath();ctx.moveTo(x+sx*L,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*L);ctx.stroke()});
   // scan beam sweeping down the projection
   if(!M.reduced){const y=Z.y+((t*.11)%1)*Z.h,g=ctx.createLinearGradient(0,y-26,0,y+2);g.addColorStop(0,C+'0)');g.addColorStop(1,C+'.16)');ctx.fillStyle=g;ctx.fillRect(Z.x,y-26,Z.w,28);ctx.fillStyle=C+'.55)';ctx.fillRect(Z.x,y,Z.w,1)}
   // target readout tied to the active series
   if(rib&&rib.pts?.length&&W>=860){const last=rib.pts.at(-1),fp=rib.fmtPt(last),v=fp[1],d=rib.series&&M.dateLabel?M.dateLabel(rib.series):fp[0],bx=Z.x+Z.w*.02,by=Z.y+Z.h*.08,lines=['◢ TARGET LOCK',String(rib.label||'').toUpperCase(),v+'  ·  '+String(d).toUpperCase(),'OBS '+rib.pts.length];
    ctx.font=mono;ctx.textAlign='left';ctx.textBaseline='top';const w=Math.max(...lines.map((s,i)=>{ctx.font=i===2?'600 12px ui-monospace,Menlo,monospace':mono;return ctx.measureText(s).width}))+20,h=lines.length*16+12;
    ctx.fillStyle='rgba(4,10,26,.55)';ctx.fillRect(bx,by,w,h);ctx.strokeStyle=C+'.5)';ctx.strokeRect(bx+.5,by+.5,w,h);
    lines.forEach((s,i)=>{ctx.fillStyle=i===0?C+'.95)':i===2?'#ffe6ad':'#d9f6ff';ctx.font=i===2?'600 12px ui-monospace,Menlo,monospace':mono;ctx.fillText(s,bx+10,by+8+i*16)});
    ctx.strokeStyle=C+'.35)';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(bx+w,by+h/2);ctx.lineTo(cx-cr*1.2,cy-cr*.4);ctx.stroke();ctx.setLineDash([])}
   ctx.restore()},
  /* halo: geometry + radial data ring. data = array of numbers (oldest first) */
  halo(ctx,t,info,data){const{cx,cy,cr}=info;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(cx,cy);
   // spirograph that slowly morphs
   const R=5,rr=3+Math.sin(t*.05)*.18,dd=2.2+Math.sin(t*.07)*.4,sc=cr*.42;ctx.strokeStyle=hexA('#f5c76b',.16);ctx.lineWidth=1;ctx.beginPath();
   for(let i=0;i<=720;i++){const th=i/720*Math.PI*6,x=((R-rr)*Math.cos(th)+dd*Math.cos((R-rr)/rr*th))*sc,y=((R-rr)*Math.sin(th)-dd*Math.sin((R-rr)/rr*th))*sc*.62;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
   // tick ring
   ctx.save();ctx.rotate(t*.06);ctx.strokeStyle=hexA(acc,.55);for(let i=0;i<120;i++){const a=i/120*Math.PI*2,l=i%10?3:9,r0=cr*1.5;ctx.lineWidth=i%10?1:1.6;ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*(r0+l),Math.sin(a)*(r0+l));ctx.stroke()}ctx.restore();
   // hexagram + 12-gon, counter-rotating
   ctx.save();ctx.rotate(-t*.035);ctx.strokeStyle=hexA(acc,.3);ctx.lineWidth=1.1;for(const off of[0,Math.PI/3]){ctx.beginPath();for(let i=0;i<=3;i++){const a=off+i*2*Math.PI/3-Math.PI/2;const x=Math.cos(a)*cr*2.05,y=Math.sin(a)*cr*2.05;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
   ctx.strokeStyle=hexA('#f5c76b',.2);ctx.beginPath();for(let i=0;i<=12;i++){const a=i/12*Math.PI*2;const x=Math.cos(a)*cr*2.45,y=Math.sin(a)*cr*2.45;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
   ctx.setLineDash([2,6]);ctx.beginPath();ctx.arc(0,0,cr*2.9,0,7);ctx.stroke();ctx.setLineDash([]);ctx.restore();
   // radial data ring: one bar per observation, newest at 12 o'clock going clockwise
   if(data&&data.length>3){const v=data.slice(-96),lo=Math.min(...v),hi=Math.max(...v),sp=hi-lo||1,n=v.length,r0=cr*1.16,len=cr*.95,sweep=M.reduced?1:Math.min(1,((t*.5)%6)/1.6);
    for(let i=0;i<n;i++){if(i/n>sweep)break;const a=-Math.PI/2+i/n*Math.PI*2,k=(v[i]-lo)/sp,L=3+k*len,last=i===n-1;ctx.strokeStyle=last?'rgba(255,255,255,.95)':hexA(k>.5?'#f5c76b':acc,.35+k*.5);ctx.lineWidth=Math.max(1.2,Math.min(4,r0*2*Math.PI/n*.55));ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*(r0+L),Math.sin(a)*(r0+L));ctx.stroke()}}
   ctx.restore()}};
 return api};
/* ---------- hero artwork engine ---------- */
/* opts: {accent, motif:'none'|'skyline'|'capitol'|'shield'|'circuit'|'constellation', nodes:[{key,label,change,d}], mood:0..2, dir:-1|0|1} */
/* Page header: the finding on the left, a featured chart on the right that follows the tile in focus. */
M.hero=(host,opts={})=>{
 const zone=host.querySelector('.zone');let cur=null;
 const api={set(){},append(...n){},
  ribbon(item,key=null,hint=''){if(!zone)return;if(!item?.obs?.length){zone.replaceChildren();cur=null;return}
   if(cur===item.label&&!key)return;cur=item.label;const s=item.series,o=item.obs,last=o.at(-1),first=o[0];
   const fmt=item.fmt?(p=>item.fmt(p)[1]):(p=>s?M.fmtVal(s,p[1]):Number(p[1]).toLocaleString('en-US',{maximumFractionDigits:2}));
   const ch=s?M.fmtChange(s,first[1],last[1]):null,chart=el('div');
   zone.replaceChildren(...[el('div',{class:'zt'},el('b',{text:item.label}),el('span',{text:s?M.span(s)+' window':(item.caption||'')})),
    el('div',{class:'zt'},el('span',{class:'zv num',text:fmt(last)}),ch?.t?el('span',{class:'num '+M.dirClass(last[1]-first[1]),text:ch.t+' over the window'}):null),chart,
    hint?el('p',{class:'hint',text:hint.charAt(0).toUpperCase()+hint.slice(1)+'.'}):null].filter(Boolean));
   M.lineChart(chart,[{obs:o,label:item.label,color:null}],{fmt:v=>item.fmt?item.fmt([0,v])[1]:s?M.fmtVal(s,v):Number(v).toLocaleString('en-US',{maximumFractionDigits:2}),height:190,xfmt:typeof first[0]==='string'?(s&&!/[dw]/.test(s.freq)?(d=>fmtDay(d,{month:'short',year:'2-digit'})):(d=>fmtDay(d,{month:'short',day:'numeric'}))):(d=>String(d))})}};
 return api;
};
M.fx=()=>({set(){},pointer(){}});
/* Build the standard page header. */
M.heroMarkup=({eyebrow,title,lede,chips=[],cta})=>el('section',{class:'mhero','aria-label':'Overview'},
 el('div',{class:'text'},el('p',{class:'eyebrow',text:eyebrow}),el('h1',{text:title}),lede?el('p',{class:'lede',text:lede}):null,el('div',{class:'chips'},chips),cta?el('a',{class:'cta',href:cta[0],text:cta[1]}):null),
 el('div',{class:'zone'}));
M.chip=(text,color)=>el('span',{class:'chip',style:color?`--c:${color}`:null},el('i'),text);
M.section=(id,eyebrow,title,side,...kids)=>el('section',{class:'block',id,'aria-labelledby':id+'H'},el('div',{class:'sechead'},el('div',{},el('p',{class:'eyebrow',text:eyebrow}),el('h2',{id:id+'H',text:title})),side?(typeof side==='string'?el('p',{text:side}):side):null),...kids);
M.hint=()=>M.coarse?'tap a tile for its chart':'hover a tile to light up its chart';
/* ---------- client lens: today's numbers for each client and prospect group Emily serves ---------- */
M.drawdown=()=>{const s=M.S('SP500');if(!s?.obs?.length)return null;const hi=Math.max(...s.obs.map(o=>o[1])),x=s.obs.at(-1)[1];return hi?(1-x/hi)*100:null};
M.CLIENT_CATS=[['book','Current book'],['next','Next generation'],['prospect','Prospects'],['transition','Life transitions']];
M.CLIENTS=[
 {key:'retire',cat:'book',name:'Pre-retirees & retirees',who:'Most of your current book: protecting what they built and turning it into income.',color:'#0d7f71',
  ids:[['DGS3MO'],['DGS10'],['DFII10'],['CWUR0000SA0','CPIAUCSL'],['CPIMEDSL']],
  talk:(v,dd)=>[
   v.DGS3MO&&`Cash and T-bills pay about ${v.DGS3MO}. Holding one to two years of planned withdrawals in cash means not having to sell stocks in a downturn.`,
   v.DGS10&&`New 10-year Treasuries yield about ${v.DGS10}${v.DFII10?`, and TIPS about ${v.DFII10} above inflation`:''}: a chance to lock in income with a bond ladder.`,
   v.CWUR0000SA0?`The inflation gauge behind Social Security’s cost-of-living raise (CPI-W) is running ${v.CWUR0000SA0} over a year ago.`:v.CPIAUCSL?`Inflation is running ${v.CPIAUCSL}. Social Security’s cost-of-living raise follows a close cousin of this index (CPI-W).`:null,
   v.CPIMEDSL&&`Medical prices are up ${v.CPIMEDSL} from a year ago. Health care is the hardest retirement expense to predict, so budget for Medicare premiums and out-of-pocket costs.`,
   dd==null?null:dd>=5?`Stocks are about ${dd.toFixed(0)}% below their recent high. For someone just retiring, early losses plus withdrawals do the most damage, so revisit the withdrawal plan.`:'Stocks are near their highs: a good time to refill the cash bucket from gains.',
   'Required minimum distributions start at 73 (75 if born in 1960 or later). The years between retiring and RMDs are often a window for Roth conversions.']},
 {key:'giving',cat:'book',name:'Charitably minded clients',who:'Clients who give regularly to church, school or causes, and want the gifts to go further.',color:'#a16207',
  ids:[['SP500'],['DGS10'],['DGS3MO'],['CPIAUCSL']],
  talk:(v,dd)=>[
   dd==null?null:dd>=5?`Stocks are about ${dd.toFixed(0)}% below their recent high, so appreciated shares are worth a bit less as gifts today. Cash gifts or a QCD may make more sense this month.`:'Stocks are near their highs: giving long-held, appreciated shares instead of cash avoids the capital gains tax and gives the full value.',
   'From age 70½, qualified charitable distributions (QCDs) go straight from an IRA to charity, stay out of taxable income and count toward RMDs.',
   'Starting with 2026 returns, people who take the standard deduction can deduct up to $1,000 of cash gifts ($2,000 married filing jointly).',
   'Itemizers now only deduct gifts above 0.5% of their income. Bunching several years of giving into a donor-advised fund in one year can clear that floor.',
   v.DGS10&&`With 10-year Treasuries near ${v.DGS10}, a charitable gift annuity or charitable remainder trust can pay the donor an income and leave the rest to charity.`]},
 {key:'kids',cat:'next',name:'Clients’ adult children, starting out',who:'Your clients’ kids in their 20s and early 30s: first jobs, first apartments, first 401(k). Meeting them now keeps the relationship in the family.',color:'#c2410c',
  ids:[['LNS14027662','UNRATE'],['CUSR0000SEHA','CUSR0000SAH1'],['CES0500000003'],['DGS3MO'],['DRCCLACBS']],
  talk:(v,dd)=>[
   v.LNS14027662?`Unemployment among college graduates is ${v.LNS14027662}. A job search can take months, so a cash cushion of three to six months matters most early on.`:v.UNRATE?`Unemployment is ${v.UNRATE}. A job search can take months, so a cash cushion of three to six months matters most early on.`:null,
   v.CUSR0000SEHA?`Rents are up ${v.CUSR0000SEHA} from a year ago. Keeping rent near 30% of take-home pay leaves room to save.`:null,
   v.CES0500000003&&`Pay is growing about ${v.CES0500000003} a year. Raising the 401(k) contribution by a point or two with each raise is close to painless.`,
   'Contribute at least enough to get the full employer match: it is an instant return no investment can promise.',
   'A Roth IRA fits a low early-career tax bracket. Parents or grandparents can fund one as a gift, up to the child’s earned income for the year.',
   v.DRCCLACBS&&`Credit card delinquencies are at ${v.DRCCLACBS} of balances. Paying the card in full each month builds the credit score that makes a first mortgage cheaper.`,
   'Federal student loan repayment plans changed in 2026. Check which plan they are on before deciding to pay extra.']},
 {key:'family',cat:'next',name:'Young families',who:'Clients’ children raising kids of their own: a bigger home, childcare, and the first real need for insurance and a will.',color:'#be185d',
  ids:[['MORTGAGE30US'],['CSUSHPINSA'],['CUSR0000SEEB','CPIAUCSL'],['DGS3MO'],['PSAVERT']],
  talk:(v,dd)=>[
   v.MORTGAGE30US&&`Mortgage rates are about ${v.MORTGAGE30US}${v.CSUSHPINSA?` and home prices are up ${v.CSUSHPINSA} from a year ago`:''}. Before moving up to a bigger home, test the payment against childcare costs, not just income.`,
   v.CUSR0000SEEB?`Tuition and childcare prices are up ${v.CUSR0000SEEB} from a year ago. A dependent care FSA and the child care tax credit take some of the sting out.`:null,
   'Grandparents can help through a 529 plan: five years of annual gift exclusions can go in at once, and unused money can later roll into the child’s Roth IRA (up to $35,000, with conditions).',
   'Children born from 2025 through 2028 can get a $1,000 federal deposit in a new Trump account. Parents and grandparents can add up to $5,000 a year.',
   'Term life and disability insurance matter most now. A common rule of thumb is 10 to 12 times income for each working parent.',
   'A will that names guardians for the children, plus up-to-date beneficiaries, is the most important estate document for young parents.']},
 {key:'heirs',cat:'next',name:'Heirs & the great wealth transfer',who:'Clients’ children who will inherit, or just have. Many heirs move the money to a new advisor, so meeting them before it happens matters.',color:'#7c2d12',
  ids:[['SP500'],['DGS10'],['DGS3MO'],['VIXCLS']],
  talk:(v,dd)=>[
   'Suggest a family meeting while the parents are alive: heirs who already know the plan and the advisor are far more likely to stay.',
   'Inherited IRAs: most heirs other than a spouse must empty the account within 10 years, with yearly withdrawals if the parent had already started RMDs. Spreading them out avoids a tax spike.',
   'Inherited homes and taxable accounts usually get a step-up in cost basis, so selling soon after inheriting often means little capital gains tax.',
   dd==null?null:dd>=5?`Stocks are about ${dd.toFixed(0)}% below their recent high. A new heir does not need to rush${v.DGS3MO?`: T-bills pay about ${v.DGS3MO} while the plan comes together`:''}.`:`Stocks are near their highs. An heir nervous about timing can phase money in over several months${v.DGS3MO?`, earning about ${v.DGS3MO} in T-bills meanwhile`:''}.`,
   'The federal estate and gift tax exemption is now about $15 million per person and indexed for inflation, so for most families the focus is income tax and family dynamics, not estate tax.']},
 {key:'henry',cat:'prospect',name:'HENRYs & young professionals',who:'High earners still building wealth: prospects early in their careers.',color:'#5b3fd1',
  ids:[['MORTGAGE30US'],['CUSR0000SEHA','CUSR0000SAH1'],['LNS14027662','UNRATE'],['CES0500000003'],['DGS3MO']],
  talk:(v,dd)=>[
   v.MORTGAGE30US&&`Mortgage rates are about ${v.MORTGAGE30US}. For a first home, budget at today’s rate and treat a future refinance as a bonus, not the plan.`,
   v.DGS3MO&&`Cash pays about ${v.DGS3MO}. A money-market fund or high-yield savings account is a good home for the emergency fund and a down-payment fund.`,
   'High income can phase out direct Roth IRA contributions. Check whether a backdoor Roth or the 401(k)’s after-tax and Roth options fit.',
   'RSUs, options and ESPP shares can quietly pile up in one stock. Ask how much of their net worth sits in their employer.',
   dd==null?null:dd>=5?`Stocks are about ${dd.toFixed(0)}% below their recent high. Steady 401(k) contributions buy more shares on dips.`:'Stocks are near their highs: a good moment to rebalance and trim concentrated positions.']},
 {key:'owners',cat:'prospect',name:'Business owners & the self-employed',who:'Owners, partners and 1099 professionals, for whom the business is often the biggest asset.',color:'#1d4ed8',
  ids:[['DPRIME','DFF'],['DRTSCILM'],['BUSLOANS'],['ECIALLCIV','CES0500000003'],['DGS3MO']],
  talk:(v,dd,r)=>[
   v.DPRIME?`The prime rate is ${v.DPRIME}. Business lines of credit and many SBA loans float off it, so variable-rate debt feels every Fed move.`:v.DFF?`The Fed funds rate is ${v.DFF}. Business lines of credit float off the prime rate, which moves with it.`:null,
   r.DRTSCILM!=null&&(r.DRTSCILM>0?`A net ${v.DRTSCILM} of banks are tightening standards on business loans. Owners who may need credit should line it up before they need it.`:`Banks are, on net, easing standards on business loans (${v.DRTSCILM}): a reasonable time to set up or expand a credit line.`),
   v.ECIALLCIV?`Employers’ labor costs are up ${v.ECIALLCIV} over a year. A retirement plan or other benefits can help keep key staff without matching every raise in cash.`:null,
   'A Solo 401(k) or SEP IRA shelters far more than an IRA, and a cash balance plan can add six figures a year of deductions for older, high-earning owners.',
   'A buy-sell agreement, key-person insurance and an exit plan protect what is often most of the owner’s net worth.',
   'The 20% qualified business income deduction was made permanent in 2025, so entity type and owner pay still matter for taxes.',
   v.DGS3MO&&`Idle operating cash can earn about ${v.DGS3MO} in T-bills or a money-market sweep.`]},
 {key:'sandwich',cat:'prospect',name:'The sandwich generation',who:'People in their 40s and 50s helping children through school and aging parents at the same time.',color:'#0e7490',
  ids:[['CUSR0000SEEB','CPIAUCSL'],['CPIMEDSL'],['PSAVERT'],['DGS10']],
  talk:(v,dd)=>[
   v.CUSR0000SEEB?`Tuition and childcare prices are up ${v.CUSR0000SEEB} from a year ago. Retirement saving comes before college: students can borrow for school, nobody can borrow for retirement.`:'Retirement saving comes before college: students can borrow for school, nobody can borrow for retirement.',
   v.CPIMEDSL&&`Medical prices are up ${v.CPIMEDSL}. A nursing home can cost well over $100,000 a year, so ask who would pay if a parent needed care.`,
   'Make sure the parents have powers of attorney, health-care directives and a current will, and that the adult child knows where to find them.',
   'If they provide more than half a parent’s support, the parent may count as a dependent, and medical bills they pay can count toward their own medical deduction.',
   v.PSAVERT&&`Americans are saving ${v.PSAVERT} of income. Squeezed from both sides, this group often saves less; an automatic 401(k) increase each year keeps retirement on track.`]},
 {key:'transition',cat:'transition',name:'Recently widowed or divorced',who:'People going through the loss of a spouse or a divorce: often the moment an advisor relationship is won or lost.',color:'#9f1239',
  ids:[['DGS3MO'],['DGS10'],['CPIAUCSL'],['MORTGAGE30US']],
  talk:(v,dd)=>[
   'Where possible, put off big, hard-to-reverse decisions, like selling the house or choosing a pension lump sum, for the first several months.',
   v.DGS3MO&&`Cash pays about ${v.DGS3MO}, so parking insurance or settlement money while the plan comes together costs little.`,
   'A surviving spouse can roll an inherited IRA into their own, or keep it as an inherited IRA to take penalty-free withdrawals before 59½. The choice matters.',
   'Social Security: survivor benefits can start as early as 60, and a divorced spouse married 10 years or more may claim on an ex’s record.',
   'Retitle accounts and update every beneficiary designation. Splitting a 401(k) in a divorce needs a QDRO to avoid taxes and penalties.',
   v.MORTGAGE30US&&`Mortgage rates are about ${v.MORTGAGE30US}. Keeping the house often means refinancing it into one name at today’s rate, so run that payment first.`]}];
/* one client type's current readings: the series it follows and its talking points */
M.clientRead=(c,dd=M.drawdown())=>{const v={},r={},series=c.ids.map(alts=>alts.map(M.S).find(x=>x?.obs?.length)).filter(Boolean);
 series.forEach(s=>{const L=M.latest(s);v[s.id]=M.fmtVal(s,L.v);r[s.id]=L.v});return{series,pts:c.talk(v,dd,r).filter(Boolean)}};
M.clientLens=()=>{const dd=M.drawdown(),KEY='meridian.lens';let pick='all';try{pick=localStorage.getItem(KEY)||'all'}catch{}
 if(pick!=='all'&&!M.CLIENT_CATS.some(c=>c[0]===pick))pick='all';
 const cards=M.CLIENTS.map(c=>{const{series,pts}=M.clientRead(c,dd),stats=[];
  series.forEach(s=>{const L=M.latest(s);
   stats.push(el('a',{class:'lens-stat',href:PAGE_OF_GROUP[s.group]||'economy.html',title:M.INFO?.[s.id]||s.label},el('span',{text:s.label}),el('b',{text:M.fmtVal(s,L.v)}),el('small',{text:[L.ch.t,M.dateLabel(s)].filter(Boolean).join(' · ')})))});
  const cat=M.CLIENT_CATS.find(x=>x[0]===c.cat);
  const card=el('article',{class:'panel lens-card',style:`--c:${c.color}`,'data-cat':c.cat},el('p',{class:'tag',style:'color:var(--c)',text:cat[1]}),el('h3',{text:c.name}),el('p',{class:'note',text:c.who}),
   el('div',{class:'lens-stats'},stats),el('h4',{text:'Conversation starters'}),el('ul',{class:'lens-talk'},pts.map(t=>el('li',{text:t}))),el('p',{},el('a',{class:'linkpill',href:'prep.html#'+c.key,text:'Make a prep sheet →'})));
  return card});
 const grid=el('div',{class:'lens'},cards);
 const tabs=[['all','All groups'],...M.CLIENT_CATS].map(([k,label])=>{const n=k==='all'?M.CLIENTS.length:M.CLIENTS.filter(c=>c.cat===k).length;
  return el('button',{type:'button',class:'pill','data-k':k,'aria-pressed':String(k===pick)},label+' ',el('span',{class:'num',text:String(n)}))});
 const show=k=>{pick=k;tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)));cards.forEach(c=>c.hidden=k!=='all'&&c.dataset.cat!==k);try{localStorage.setItem(KEY,k)}catch{}};
 tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.k)));show(pick);
 return el('div',{},el('div',{class:'pillrow lens-tabs',role:'group','aria-label':'Show client groups'},tabs),grid)};
})();
