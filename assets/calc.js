/* MERIDIAN planning calculators. The math is in MERIDIAN_CALC (no page needed, so tests can check it);
   MERIDIAN.calculators() draws them. Every dollar limit below is a 2027 federal figure: update TAX each year. */
(()=>{
'use strict';
const TAX={year:2027,
 rates:[.10,.12,.22,.24,.32,.35,.37],
 single:{tops:[12800,52025,109125,208325,264550,661375],std:16600,age65:2100,senior:75000,gain:[51050,563200],ss:[25000,34000],niit:200000,irmaa:[112000,141000,177000,212000,500000],roth:[158000,173000]},
 joint:{tops:[25600,104050,218250,416650,529100,793650],std:33200,age65:1700,senior:150000,gain:[102100,633600],ss:[32000,44000],niit:250000,irmaa:[224000,282000,354000,424000,750000],roth:[250000,260000]},
 seniorMax:6000,irmaaB:[0,83.70,209.40,335,460.60,502.40],irmaaD:[0,15.40,39.70,64,88.30,96.40],
 ira:7500,iraCatch:1100,partB:209.40};
/* IRS Uniform Lifetime Table (Publication 590-B), ages 72 to 100 */
const ULT=[27.4,26.5,25.5,24.6,23.7,22.9,22.0,21.1,20.2,19.4,18.5,17.7,16.8,16.0,15.2,14.4,13.7,12.9,12.2,11.5,10.8,10.1,9.5,8.9,8.4,7.8,7.3,6.8,6.4];
const factor=age=>age<72?null:ULT[Math.min(age,100)-72];

const brackets=(x,f)=>{let tax=0,lo=0;const tops=[...TAX[f].tops,Infinity];for(let i=0;i<tops.length;i++){if(x<=lo)break;tax+=(Math.min(x,tops[i])-lo)*TAX.rates[i];lo=tops[i]}return tax};
const topRate=(x,f)=>{const i=TAX[f].tops.findIndex(t=>x<=t);return TAX.rates[i<0?6:i]};
/* taxable part of Social Security; other = all other income */
const ssTaxable=(ss,other,f)=>{const[b1,b2]=TAX[f].ss,pi=other+ss/2;if(pi<=b1)return 0;if(pi<=b2)return Math.min(ss/2,(pi-b1)/2);return Math.min(.85*ss,.85*(pi-b2)+Math.min(ss/2,(b2-b1)/2))};
/* federal income tax for one year. ord: wages, pensions, IRA withdrawals, interest; gains: long-term gains and qualified dividends */
const fedTax=({f,ord=0,gains=0,ss=0,n65=0,itemized=0})=>{const T=TAX[f],ssT=ssTaxable(ss,ord+gains,f),magi=ord+gains+ssT;
 const senior=n65*Math.max(0,TAX.seniorMax-.06*Math.max(0,magi-T.senior));
 const ded=Math.max(T.std+n65*T.age65,itemized)+senior;
 const ordT=Math.max(0,ord+ssT-ded),gT=Math.max(0,gains-Math.max(0,ded-ord-ssT));
 const at0=Math.max(0,Math.min(gT,T.gain[0]-ordT)),at15=Math.max(0,Math.min(gT-at0,T.gain[1]-Math.max(ordT,T.gain[0]))),at20=gT-at0-at15;
 const niit=.038*Math.min(gains,Math.max(0,magi-T.niit));
 return{tax:brackets(ordT,f)+at15*.15+at20*.20+niit,ordTaxable:ordT,magi,ssTaxable:ssT,deduction:ded,rate:topRate(ordT,f)}};
/* Medicare income tier, 0 (none) to 5 */
const tier=(magi,f)=>{const L=TAX[f].irmaa;let i=0;while(i<4&&magi>L[i])i++;return i===4&&magi>=L[4]?5:i};
const irmaaYear=t=>(TAX.irmaaB[t]+TAX.irmaaD[t])*12;
const roth=({convert,medicare=0,...p})=>{const a=fedTax(p),b=fedTax({...p,ord:p.ord+convert}),t0=tier(a.magi,p.f),t1=tier(b.magi,p.f);
 const top=TAX[p.f].tops.find(t=>a.ordTaxable<t),nextTier=TAX[p.f].irmaa[t0];
 return{before:a,after:b,added:b.tax-a.tax,rate:convert?(b.tax-a.tax)/convert:0,room:top==null?null:top-a.ordTaxable,t0,t1,irmaa:(irmaaYear(t1)-irmaaYear(t0))*medicare,tierRoom:t0<5?nextTier-a.magi:null}};
const rmdStart=born=>born>=1960?75:born>=1951?73:72;
/* balance is the balance on December 31 before the first year shown */
const rmd=({born,balance,growth,from=TAX.year,years=15})=>{const start=rmdStart(born),rows=[];let bal=balance;
 for(let y=from;rows.length<years&&y-born<=100;y++){const age=y-born,due=age>=start?bal/factor(age):0;if(age>=start)rows.push({year:y,age,balance:bal,due,pct:due/bal});bal=(bal-due)*(1+growth)}
 return{start,startYear:born+start,rows}};
const fraMonths=born=>born>=1960?804:born>=1955?792+(born-1954)*2:792;
/* share of the full benefit when claiming at an age in months */
const ssShare=(born,at)=>{const d=at-fraMonths(born);if(d>=0)return 1+Math.min(d,840-fraMonths(born))*(2/3)/100;const e=-d;return 1-(Math.min(e,36)*(5/9)+Math.max(0,e-36)*(5/12))/100};
const ssPlan=({born,pia,to})=>{const ages=[744,fraMonths(born),840];
 const opts=ages.map(m=>({at:m,monthly:pia*ssShare(born,m),total:pia*ssShare(born,m)*Math.max(0,to*12-m)}));
 const even=(a,b)=>(b.monthly*b.at-a.monthly*a.at)/(b.monthly-a.monthly)/12;
 return{opts,even62:even(opts[0],opts[2]),evenFra:even(opts[1],opts[2]),fra:ages[1]}};
/* withholding on stock pay: 22% flat (37% above $1 million) versus the real bracket */
const rsu=({f,income,vest})=>{const base=fedTax({f,ord:income}),all=fedTax({f,ord:income+vest}),due=all.tax-base.tax,held=Math.min(vest,1e6)*.22+Math.max(0,vest-1e6)*.37;return{due,held,gap:due-held,rate:all.rate}};
const backdoor=({f,magi,age50,pretax})=>{const max=TAX.ira+(age50?TAX.iraCatch:0),[lo,hi]=TAX[f].roth;
 let direct=magi<=lo?max:magi>=hi?0:Math.max(200,Math.ceil(max*(hi-magi)/(hi-lo)/10)*10);
 return{max,direct:Math.min(max,direct),taxableShare:pretax/(pretax+max),taxable:max*pretax/(pretax+max)}};
const CALC={TAX,factor,brackets,ssTaxable,fedTax,tier,irmaaYear,roth,rmdStart,rmd,fraMonths,ssShare,ssPlan,rsu,backdoor};
if(typeof module!=='undefined')module.exports=CALC;
if(typeof window==='undefined'||!window.MERIDIAN)return;
window.MERIDIAN_CALC=CALC;

const M=window.MERIDIAN,{el}=M;
const usd=v=>(v<0?'−':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US'),usdK=v=>v>=1e6?'$'+(v/1e6).toFixed(2)+'M':'$'+Math.round(v/1e3)+'k',pc=(v,d=1)=>(v*100).toFixed(d)+'%';
let uid=0;
const num=(label,value,{max=1e8,step=1000,hint}={})=>{const id='calc'+(++uid),i=el('input',{id,type:'number',min:0,max,step,value,inputmode:'decimal'});
 return{node:el('label',{class:'cf',for:id},el('span',{text:label}),i,hint?el('small',{text:hint}):null),get v(){return Math.min(max,Math.max(0,+i.value||0))}}};
const sel=(label,opts,value)=>{const id='calc'+(++uid),s=el('select',{id},opts.map(([v,t])=>el('option',{value:v,text:t,selected:v===value})));return{node:el('label',{class:'cf',for:id},el('span',{text:label}),s),get v(){return s.value}}};
const FILING=[['joint','Married, filing jointly'],['single','Single']],N=[['0','No one'],['1','One person'],['2','Two people']];
const stat=(k,v,note)=>el('div',{},el('span',{text:k}),el('b',{class:'num',text:v}),note?el('small',{text:note}):null);
const months=m=>`${Math.floor(m/12)}${m%12?` and ${m%12} months`:''}`;

const DEFS=[
 {key:'roth',tab:'Roth conversion',title:'What would a Roth conversion cost in 2027?',intro:'Estimates the federal tax a conversion adds, including the knock-on tax on Social Security and any Medicare surcharge.',
  build(){const f=sel('Filing status',FILING,'joint'),n=sel('Age 65 or older',N,'2'),ord=num('Income before converting',70000,{hint:'Pensions, wages, interest and IRA withdrawals'}),gains=num('Long-term gains and qualified dividends',10000),ss=num('Social Security, full year',45000),item=num('Itemized deductions',0,{hint:'Leave 0 to use the standard deduction'}),conv=num('Amount to convert',50000,{step:5000}),later=num('Expected tax rate later (%)',22,{max:60,step:1}),med=sel('On Medicare in two years',N,'2');
   return{inputs:[f,n,ord,gains,ss,item,conv,later,med],run(){const r=roth({f:f.v,n65:+n.v,ord:ord.v,gains:gains.v,ss:ss.v,itemized:item.v,convert:conv.v,medicare:+med.v}),all=conv.v?(r.added+r.irmaa)/conv.v:0,lt=later.v/100;
    return[el('div',{class:'dstats'},stat('Added federal tax',usd(r.added)),stat('Tax rate on the conversion',pc(r.rate),'Can be higher than the bracket'),stat('Medicare surcharge',r.irmaa?usd(r.irmaa)+' a year':'None added','Would apply two years later'),stat('Bracket before and after',`${pc(r.before.rate,0)} to ${pc(r.after.rate,0)}`)),
     el('p',{class:'say2'},conv.v?all<lt-.005?`Counting any surcharge, converting costs about ${pc(all)} now against ${pc(lt,0)} expected later, so it may be worth a closer look.`:all>lt+.005?`Counting any surcharge, converting costs about ${pc(all)} now against ${pc(lt,0)} expected later. A smaller amount, or a lower-income year, may work better.`:`The cost now is about the same as the ${pc(lt,0)} expected later, so the choice rests on other goals such as heirs or flexibility.`:'Enter an amount to convert.'),
     el('ul',{class:'cl'},r.room!=null?el('li',{text:`About ${usd(r.room)} more ordinary taxable income fits in the current ${pc(r.before.rate,0)} bracket. A conversion can use it up faster if it makes more Social Security taxable.`}):null,r.tierRoom!=null?el('li',{text:`Income for Medicare is about ${usd(r.before.magi)} before converting, ${usd(r.tierRoom)} below the next surcharge level.`}):null,el('li',{text:`Social Security counted as income goes from ${usd(r.before.ssTaxable)} to ${usd(r.after.ssTaxable)}.`}),el('li',{text:'A conversion cannot be undone. Paying the tax from outside the IRA keeps more money growing.'}))]}}},
  notes:'Medicare looks back two years, so a 2027 conversion affects 2029 premiums; this uses 2027 surcharge levels as a stand-in. Leaves out state tax, tax-exempt interest, the alternative minimum tax and credits. All gains are treated as investment income for the 3.8% tax.'},
 {key:'rmd',tab:'Required withdrawals',title:'When do required withdrawals start, and how big are they?',intro:'Projects required minimum distributions from traditional IRAs and workplace plans.',
  build(){const born=num('Year of birth',1955,{max:2010,step:1}),bal=num('Balance on December 31, 2026',750000,{step:10000}),g=num('Yearly growth (%)',5,{max:15,step:.5});const table=el('div');
   return{inputs:[born,bal,g],run(){if(born.v<1927)return[el('p',{class:'note',text:'Enter a birth year from 1927 on.'})];const r=rmd({born:born.v,balance:bal.v,growth:g.v/100}),a=r.rows[0];if(!a)return[el('p',{class:'note',text:'Nothing to show for these entries.'})];
    const tb=M.table(r.rows.map(x=>[String(x.year),String(x.age),usd(x.balance),usd(x.due),pc(x.pct)]),['Year','Age','Balance at start','Required','Share']);const ten=r.rows[Math.min(9,r.rows.length-1)];
    return[el('div',{class:'dstats'},stat(a.year===TAX.year&&born.v+r.start<=TAX.year?'Withdrawal for 2027':'First withdrawal year',a.year===TAX.year&&born.v+r.start<=TAX.year?usd(a.due):String(a.year),`Age ${a.age}`),stat('Required that year',usd(a.due),pc(a.pct)+' of the balance'),stat(`By ${ten.year}`,usd(ten.due),`Age ${ten.age}`)),
     el('p',{class:'say2',text:a.year>TAX.year?`Withdrawals begin in ${a.year}. The time before then is often the best window for Roth conversions or drawing the balance down on purpose.`:'Withdrawals have already begun. Charitable clients can send part or all of the amount straight from an IRA to charity and keep it out of income.'}),tb,
     el('ul',{class:'cl'},el('li',{text:'The first withdrawal can wait until April 1 of the next year, but then two fall in the same tax year.'}),el('li',{text:'Someone still working may be able to delay withdrawals from that employer’s plan.'})) ]}}},
  notes:'Uses the IRS Uniform Lifetime Table and assumes only the required amount is taken, at the start of each year. A spouse who is the only beneficiary and more than 10 years younger uses a different table with smaller withdrawals. Roth IRAs have no withdrawals during the owner’s life. People born before 1951 follow earlier start rules.'},
 {key:'ss',tab:'Social Security timing',title:'When should this client claim Social Security?',intro:'Compares claiming at 62, full retirement age and 70, in today’s dollars.',
  build(){const born=num('Year of birth',1965,{max:2005,step:1}),pia=num('Monthly benefit at full retirement age',2800,{max:10000,step:50,hint:'From the client’s ssa.gov statement'}),to=num('Plan to age',90,{max:110,step:1});
   return{inputs:[born,pia,to],run(){if(born.v<1943)return[el('p',{class:'note',text:'This covers people born in 1943 or later.'})];const r=ssPlan({born:born.v,pia:pia.v,to:to.v}),best=r.opts.reduce((a,b)=>b.total>a.total?b:a),chart=el('div',{class:'chart'}),names=['Claim at 62',`Claim at ${months(r.fra)}`,'Claim at 70'];
    const at=(o,age)=>[age,o.monthly*Math.max(0,age*12-o.at)],ages=[];for(let a=62;a<=Math.max(75,Math.min(100,to.v));a++)ages.push(a);
    M.lineChart(chart,r.opts.map((o,i)=>({obs:ages.map(a=>at(o,a)),label:names[i],color:[M.pal().chart3,M.pal().chart,M.pal().chart2][i],dash:i===0})),{fmt:usdK,xfmt:a=>'Age '+a,height:240});
    return[el('div',{class:'dstats'},r.opts.map((o,i)=>stat(names[i],usd(o.monthly),`a month; ${usd(o.total)} by age ${to.v}`))),
     el('p',{class:'say2',text:pia.v?`Living to ${to.v}, ${names[r.opts.indexOf(best)].replace('Claim','claiming')} pays the most in total. Waiting to 70 passes claiming at 62 around age ${Math.round(r.even62)}, and passes full retirement age around ${Math.round(r.evenFra)}.`:'Enter a monthly benefit.'}),
     el('div',{class:'legend'},names.map((n,i)=>el('span',{},el('i',{class:i===0?'dash':null,style:`--c:${[M.pal().chart3,M.pal().chart,M.pal().chart2][i]}`}),n))),chart,
     el('ul',{class:'cl'},TAX.year-born.v>62?el('li',{text:'This client is already past 62, so the earliest ages are shown only for comparison.'}):null,el('li',{text:'For couples, the larger benefit lasts as long as either spouse does, so delaying the higher earner’s claim can protect the survivor.'}),el('li',{text:'Working while claiming before full retirement age can hold back part of the benefit for a time.'}),el('li',{text:'Health, cash needs and family history matter as much as the break-even age.'}))]}}},
  notes:'Totals are before tax and leave out yearly cost-of-living raises, investment returns, spousal and survivor benefits, and the earnings test. Claiming exactly at 62 assumes the client qualifies in that first full month.'},
 {key:'rsu',tab:'Stock pay',title:'Is enough tax being held back on company stock?',intro:'Compares standard withholding on vested shares or bonuses with the federal income tax likely due.',
  build(){const f=sel('Filing status',FILING,'single'),inc=num('Household income without the stock',220000,{step:5000}),v=num('Stock vesting this year',80000,{step:5000}),own=num('Employer stock owned today',150000,{step:5000}),tot=num('All investments, including that stock',500000,{step:10000});
   return{inputs:[f,inc,v,own,tot],run(){const r=rsu({f:f.v,income:inc.v,vest:v.v}),share=tot.v?Math.min(1,own.v/tot.v):null;
    return[el('div',{class:'dstats'},stat('Likely tax on the stock',usd(r.due),`Reaches the ${pc(r.rate,0)} bracket`),stat('Usually withheld',usd(r.held),'22% flat, 37% above $1 million'),stat(r.gap>=0?'Possible shortfall':'Possible extra withheld',usd(Math.abs(r.gap))),share==null?null:stat('In employer stock',pc(share,0),share>=.1?'Above the common 10% guide':'Under the common 10% guide')),
     el('p',{class:'say2',text:r.gap>500?`Set aside about ${usd(r.gap)} for federal tax, raise paycheck withholding, or make an estimated payment.`:'Withholding looks close to or above the federal tax on this stock.'}),
     el('ul',{class:'cl'},el('li',{text:'Vested RSUs are taxed as pay, so holding them is the same choice as buying the stock with a cash bonus.'}),el('li',{text:'Incentive stock options work differently and can trigger the alternative minimum tax. Send those to a tax professional.'}),share>=.1?el('li',{text:'Pay and savings both depend on one company here. A selling schedule can bring that down over time.'}):null)]}}},
  notes:'Federal income tax only, using the standard deduction. Leaves out state tax, Social Security and Medicare taxes, and other withholding on the paycheck.'},
 {key:'backdoor',tab:'Backdoor Roth',title:'Can this client use a Roth IRA, or a backdoor Roth?',intro:'Checks the 2027 income limits and how existing pre-tax IRAs would affect a backdoor Roth.',
  build(){const f=sel('Filing status',FILING,'single'),magi=num('Modified adjusted gross income',210000,{step:5000}),age=sel('Age 50 or older',[['n','No'],['y','Yes']],'n'),pre=num('Pre-tax IRA balances',0,{step:1000,hint:'All traditional, rollover, SEP and SIMPLE IRAs'});
   return{inputs:[f,magi,age,pre],run(){const r=backdoor({f:f.v,magi:magi.v,age50:age.v==='y',pretax:pre.v}),full=r.direct>=r.max;
    return[el('div',{class:'dstats'},stat('Direct Roth IRA allowed',usd(r.direct),full?'Full amount':r.direct?'Reduced by income':'Income is too high'),stat('2027 IRA limit',usd(r.max)),stat('Taxable part of a backdoor Roth',pc(r.taxableShare,0),`${usd(r.taxable)} of ${usd(r.max)}`)),
     el('p',{class:'say2',text:full?'The client can put the full amount straight into a Roth IRA. No backdoor step is needed.':r.taxableShare<.01?'No meaningful pre-tax IRA money, so a backdoor Roth should convert with little or no tax.':`Most tax advisors would pause here: about ${pc(r.taxableShare,0)} of the conversion would be taxed, because the IRS looks at all IRAs together.`}),
     el('ul',{class:'cl'},pre.v&&!full?el('li',{text:'Rolling pre-tax IRA money into a current 401(k), if the plan accepts it, by December 31 can clear the way.'}):null,el('li',{text:'Each spouse is measured separately, using only their own IRAs.'}),el('li',{text:'The after-tax contribution has to be reported on Form 8606.'}),el('li',{text:'Also ask whether the 401(k) allows after-tax contributions, which can move much larger amounts to Roth.'}))]}}},
  notes:'Assumes the client has at least that much earned income and has no after-tax money already in an IRA. The taxable share uses all pre-tax IRA balances on December 31 of the year of the conversion.'}];

M.calculators=()=>{const tabs=el('div',{class:'pillrow',role:'group','aria-label':'Calculators'}),box=el('div',{class:'panel calcbox'}),made={};
 const show=k=>{const d=DEFS.find(x=>x.key===k)||DEFS[0];tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===d.key)));
  if(!made[d.key]){const c=d.build(),out=el('div',{class:'cout','aria-live':'polite'}),run=()=>out.replaceChildren(...c.run().filter(Boolean));const form=el('div',{class:'cform'},c.inputs.map(i=>i.node));form.addEventListener('input',run);
   made[d.key]=el('div',{id:'calc-'+d.key},el('h3',{text:d.title}),el('p',{class:'note',text:d.intro}),el('div',{class:'cgrid'},form,out),el('p',{class:'note cnote',text:d.notes}));box.replaceChildren(made[d.key]);run()}
  else box.replaceChildren(made[d.key])};
 DEFS.forEach(d=>tabs.append(el('button',{type:'button',class:'pill','data-k':d.key,text:d.tab,onclick:()=>{show(d.key);history.replaceState(null,'','#calc-'+d.key)}})));
 const h=location.hash.replace('#calc-','');show(DEFS.some(d=>d.key===h)?h:'roth');
 return el('div',{},tabs,box,el('p',{class:'note',style:'margin-top:10px',text:'Estimates for your own prep, using 2027 federal figures from the IRS, SSA and CMS. Nothing you type is saved or sent. Don’t enter names or account numbers, and confirm with a tax professional before a client acts.'}))};
})();
