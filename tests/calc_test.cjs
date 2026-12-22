/* Checks for the planning calculators. Run: node tests/calc_test.cjs */
const assert=require('node:assert/strict'),C=require('../assets/calc.js');
const near=(a,b,t=1,m)=>assert(Math.abs(a-b)<=t,`${m||''} got ${a}, wanted ${b}`);
/* brackets by hand: 12,800 at 10%, 39,225 at 12%, 47,975 at 22% */
near(C.brackets(100000,'single'),1280+4707+10554.5,.01,'single 100k');
near(C.brackets(1000000,'joint'),2560+78450*.12+114200*.22+198400*.24+112450*.32+264550*.35+206350*.37,.01,'joint 1M');
/* Social Security: joint, 30,000 benefit, 40,000 other: provisional 55,000 -> .85*11,000+6,000 */
near(C.ssTaxable(30000,40000,'joint'),15350);near(C.ssTaxable(30000,10000,'joint'),0);near(C.ssTaxable(30000,200000,'joint'),25500);near(C.ssTaxable(20000,20000,'single'),2500);
/* gains sit on top of ordinary income: 40,000 ordinary taxable, 20,000 gains, 0% room is 11,050 */
near(C.fedTax({f:'single',ord:56600,gains:20000}).tax,C.brackets(40000,'single')+8950*.15,.01);
near(C.fedTax({f:'single',ord:0,gains:20000}).tax,0);
/* unused deduction shelters gains, and the 3.8% tax starts at 200,000 */
near(C.fedTax({f:'single',ord:190000,gains:20000}).tax,C.brackets(173400,'single')+3000+380,.01);
/* senior deduction: two people, MAGI 180,000: each loses 1,800 */
near(C.fedTax({f:'joint',ord:180000,n65:2}).deduction,33200+3400+8400,.01);
assert.deepEqual([112000,112001,212001,499999,500000].map(x=>C.tier(x,'single')),[0,1,4,4,5]);
near(C.irmaaYear(1),1189.2,.01);
/* a conversion with no other effects is taxed at the bracket */
{const r=C.roth({f:'joint',ord:150000,convert:10000,medicare:0});near(r.added,2200,.01);assert.equal(r.irmaa,0)}
{const r=C.roth({f:'joint',ord:220000,convert:10000,medicare:2});near(r.irmaa,2378.4,.01)}
/* required withdrawals */
assert.deepEqual([1950,1951,1959,1960].map(C.rmdStart),[72,73,73,75]);
{const r=C.rmd({born:1954,balance:265000,growth:0});assert.equal(r.rows[0].year,2027);near(r.rows[0].due,10000);near(r.rows[1].due,10000)}
{const r=C.rmd({born:1960,balance:100000,growth:.05});assert.equal(r.rows[0].year,2035);near(r.rows[0].balance,100000*1.05**8,1)}
near(C.factor(100),6.4,0);near(C.factor(90),12.2,0);near(C.factor(80),20.2,0);
/* Social Security: born 1960 or later, 70% at 62 and 124% at 70; born 1955, 66 and 2 months */
near(C.ssShare(1960,744),.70,1e-9);near(C.ssShare(1960,840),1.24,1e-9);near(C.ssShare(1954,744),.75,1e-9);assert.equal(C.fraMonths(1955),794);assert.equal(C.fraMonths(1959),802);
near(C.ssPlan({born:1960,pia:1000,to:90}).even62,80.37,.02);
/* stock pay and Roth limits */
{const r=C.rsu({f:'single',income:300000,vest:50000});near(r.due,17500,.01);near(r.held,11000,.01)}
{const b=(m,p=0)=>C.backdoor({f:'single',magi:m,age50:false,pretax:p});assert.equal(b(158000).direct,7500);assert.equal(b(165500).direct,3750);assert.equal(b(172900).direct,200);assert.equal(b(173000).direct,0);near(b(2e5,92500).taxableShare,.925,1e-9)}
console.log('calculator checks passed');
