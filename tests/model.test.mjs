import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {binary,load,story,end,purchase,fly} from './flights.mjs';
import * as L from '../docs/play/layout.js';
import {stitches} from '../docs/play/stitches.js';
import {goals,patterns} from '../docs/play/story.js';

test('freestanding Wasm has no host calls and exports the gameplay API',()=>{
 const wasm=new WebAssembly.Module(binary);
 assert.deepEqual(WebAssembly.Module.imports(wasm),[]);
 const exports=WebAssembly.Module.exports(wasm).map(a=>a.name);
 for(const method of ['step','command','roof','wait','story','buy','respec','shop','score','stamp','estimate','valid','guide','train','post']){
  assert.ok(exports.includes('game_'+method));
 }
 const src=readFileSync(new URL('../sim/layout.blood',import.meta.url),'utf8');
 for(const [,k,n] of src.matchAll(/pub const (\w+): u64 = (\d+)/g))assert.equal(L[k],+n);
 assert.equal(goals.length,21);assert.equal(patterns.length,6);
});
test('first bead, automatic recovery, a cheap first stitch and an immediate retry',async()=>{
 const e=await load(),s=e.s;
 assert.equal(e.cmd(2),false);assert.equal(e.cmd(4,1),false);
 const f=fly(e,'idle');
 assert.ok(f.firstDrop<.8);
 assert.ok(f.paid>=e.quote(0)&&f.time>14&&f.time<40);
 assert.equal(f.finish,2);assert.ok(s[L.PROGRESS]>0);
 assert.ok(e.buy(0));
 assert.ok(!e.buy(0));
 assert.ok(e.cmd(1));assert.ok(!e.buy(10));assert.ok(!e.refund(0));
 assert.ok(s[L.MAX_LINE]>21);assert.ok(!e.cmd(1));
 assert.equal(e.estimate(),0); // no reward for a zero-time launch loop
 assert.ok(e.cmd(2));assert.equal(s[L.AWARD],0);
 assert.ok(e.refund(0));assert.equal(s[L.RAIN],f.paid);
});
test('tapping or holding pull never repeats a dry tug and does fire on wind',async()=>{
 const e=await load(),s=e.s;
 e.cmd(1);
 for(let i=0;i<192;i++)e.step(0,-1,0,1);
 assert.equal(s[L.REELS],1);
 for(let i=0;i<180;i++)e.step(0,-1,0,1);
 assert.equal(s[L.SLINGS],1);assert.equal(s[L.REELS],2);
});
test('rider can skip the hoop, bank later for more and fly glider routes continuously',async()=>{
 const e=await load(),s=e.s;
 story(e,'guided',{stop:4});
 assert.ok(e.owned(50));assert.ok(e.cmd(7,1));
 const base=e.capture();
 const short=fly(e);
 s.set(base);
 e.cmd(1);
 while(s[L.TIME]<180&&s[L.MODE]===1)e.step(0,-1,0,30);
 assert.ok(s[L.SKIPS]>=10);
 assert.ok(s[L.TIME]>=180);
 assert.equal(s[L.MODE],1);
 while(s[L.MODE]===1&&s[L.TIME]<205)e.step(0,-1,0,28);
 assert.equal(s[L.FINISH],1);
 assert.ok(s[L.AWARD]>short.paid*5&&s[L.PEAK]>short.height*5);
 assert.ok(e.call('valid'));
});
test('help needs three attempts of sufficient length, preserves rewards and advances once', async()=>{
 const e=await load(),s=e.s;
 assert.ok(!e.cmd(11));
 for(let tries=0;tries<3;tries++){
  assert.ok(!e.cmd(11));assert.ok(e.cmd(1));
  for(let j=0;j<1250;j++)e.step(1);
  e.cmd(2);
 }
 assert.equal(s[L.GOAL_TRIES],3);
 const before=s[L.TOTAL],ch=s[L.CHAPTER],extra=e.goal(2);
 assert.ok(e.cmd(11));
 assert.equal(s[L.CHAPTER],ch+1);assert.equal(s[L.TOTAL],before+extra);
 assert.equal(s[L.GOAL_TRIES],0);
 assert.ok(!e.cmd(11));assert.ok(e.call('valid'));
});

for(const pilot of ['guided','keys','tap','lean'])test(pilot+' pilot clears all acts and six forecasts on earned purchases',async()=>{
 const e=await load(),s=e.s;
 const run=story(e,pilot);
 assert.equal(run.chapter,21);
 assert.ok(run.list.length>=21&&run.list.length<=95);
 assert.deepEqual(run.helped,[]);
 assert.equal(s[L.EYE],4);assert.equal(s[L.PAGES],4);
 assert.ok(run.firstBuy<40&&run.firstAuto<180);
 assert.equal(run.list.at(-1).finish,4);
 assert.equal(s[L.MODE],3);
 assert.equal(new Set(run.list.map(a=>a.route)).size,5);
 assert.equal(new Set(run.list.map(a=>a.chapter)).size,21);
 assert.ok(!e.cmd(11));assert.ok(!e.cmd(1));assert.ok(!e.cmd(4,0));assert.ok(!e.cmd(4,4));
 end(e,1);
 const totals=new Set();
 for(let j=0;j<6;j++){
  assert.ok(e.cmd(9,j));assert.ok(e.cmd(8,10007+j));
  purchase(e,pilot,5);
  const result=fly(e,pilot==='lean'?'guided':pilot,{ride:true});
  assert.ok(result.time>10&&result.time<45.02);
  assert.equal(result.finish,5);
  assert.equal(result.score,s[L.BEST_SKY+j]);assert.equal(s[L.BEST_SEED+j],10007+j);
  assert.equal(result.medal,s[L.BADGES+j]);assert.ok(result.medal>=1);
  totals.add(result.score);
  assert.ok(e.cmd(12,j+1));
 }
 assert.equal(totals.size,6);
 assert.ok(!e.cmd(9,6));assert.ok(!e.cmd(8,0));assert.ok(!e.cmd(8,1000000));
 assert.ok(s[L.STAMP_COUNT]>=6);
 assert.equal(e.cmd(12,7),s[L.STAMP_COUNT]===18);
 if(pilot==='guided'){assert.equal(s[L.STAMP_COUNT],18);assert.equal(s[L.RIBBON],7);}
 assert.ok(e.call('valid'));
});
test('three redistributions change a rule, persist and can be changed',async()=>{
 const e=await load(),s=e.s;story(e);end(e,1);
 const normal=e.roof();assert.ok(normal>0);
 e.cmd(6,2);
 const checkpoint=e.capture(),runs=[];
 for(let k=1;k<=3;k++){
   s.set(checkpoint);
   assert.ok(e.cmd(10,k));assert.equal(s[L.ENDING],k);
   assert.ok(Math.abs(e.roof()-normal*(k===2?1.4:1))<.001);
   assert.ok(e.cmd(1));
   const shield=s[L.SHIELD];
   for(let n=0;n<6*120;n++)e.step(0,-1,0,28);
   assert.ok(s[L.PALS]>0);
   runs.push({shield,loose:s[L.LOOSE],pals:s[L.PALS]});
   assert.ok(e.call('valid'));
 }
 assert.equal(runs[0].shield,runs[1].shield+1);
 assert.equal(runs[0].loose,runs[1].loose);
 assert.ok(Math.abs(runs[2].loose-runs[1].loose-runs[2].pals*20)<1e-6);
});
test('the last ring waits for a pull, retains partial seals and supports a replay',async()=>{
 const e=await load(),s=e.s;
 story(e,'guided',{stop:20});
 assert.ok(e.cmd(1));
 while(s[L.TIME]<10&&s[L.MODE]===1)e.step(0,-1,0,28);
 assert.ok(s[L.EYE]>0&&s[L.EYE]<4);
 assert.ok(e.cmd(2));
 const first=s[L.EYE];
 assert.equal(s[L.PROGRESS],first);
 e.cmd(1);assert.equal(s[L.EYE_START],first);
 while(s[L.TIME]<34&&s[L.MODE]===1)e.step(0,-1,0,28);
 assert.equal(s[L.MODE],1);assert.equal(s[L.EYE],3);
 e.cmd(2);
 assert.equal(s[L.CHAPTER],20);assert.ok(!e.cmd(11));
 assert.equal(fly(e).finish,4);end(e,3);
 assert.ok(e.cmd(6,4));assert.ok(e.cmd(1));
 assert.equal(s[L.EYE_START],0);
 while(s[L.MODE]===1&&s[L.TIME]<60)e.step(0,-1,0,29);
 assert.equal(s[L.FINISH],4);assert.equal(s[L.MODE],2);
 assert.equal(s[L.PAGES],4);assert.equal(s[L.CHAPTER],21);
 assert.ok(e.call('valid'));
});
test('forecast numbers reproduce layouts and change with weather or high digits',async()=>{
 const e=await load(),s=e.s;
 story(e);end(e);
 const capture=(seed,w)=>{
  e.cmd(8,seed);e.cmd(9,w);e.cmd(1);
  const result=s.slice(L.POOL,L.BEST_SKY);
  e.cmd(2);return result;
 };
 const a=capture(317,2);
 assert.deepEqual(a,capture(317,2));assert.notDeepEqual(a,capture(317,3));
 assert.notDeepEqual(a,capture(100317,2));assert.notDeepEqual(a,capture(317+65521,2));
 assert.ok(!e.cmd(12,1));assert.ok(e.call('valid'));
});
test('all 90 nodes and all 225 ranks can be funded, equipped and refunded through real actions',async()=>{
 const e=await load(),s=e.s;
 const {bought}=story(e);
 end(e);
 assert.equal(stitches.length,90);
 const remaining=new Set(stitches.map(k=>k.id).filter(k=>!e.owned(k)));
 let flights=0;
 while(remaining.size&&flights++<20){
   for(const id of purchase(e,'guided',90)){
     assert.ok(!bought.includes(id));remaining.delete(id);
   }
   if(remaining.size)fly(e,'guided',{ride:true});
 }
 assert.equal(remaining.size,0);
 assert.equal(s.slice(L.LEVELS,L.REPEAT).reduce((a,b)=>a+b),90);
 // A series of forecast flights, rotating to the least trained affordable
 // branch. Each frame is simulated. No offline credit is required.
 assert.ok(e.cmd(7,2));assert.ok(e.cmd(9,1));
 const rank=()=>s.slice(L.REPEAT,L.REPEAT+9).reduce((a,b)=>a+b);
 for(let i=0;i<650&&rank()<225;i++){
   while(true){
     const next=Array.from({length:9},(_,k)=>90+k).filter(k=>!e.quote(k,1)).sort((a,b)=>e.quote(a)-e.quote(b))[0];
     if(next===undefined)break;
     assert.ok(e.buy(next));
   }
   if(rank()<225){e.cmd(8,i+1);fly(e,'guided',{ride:true});}
 }
 assert.equal(rank(),225);
 for(let i=0;i<9;i++){
  assert.ok(!e.buy(90+i));
  const price=e.quote(i,5),cash=s[L.RAIN];
  assert.ok(e.refund(i));
  assert.equal(s[L.RAIN],price+cash);assert.equal(s[L.REPEAT+i],0);
  assert.equal(e.quote(i,5),0);assert.ok(e.call('valid'));
 }
 assert.equal(s[L.WING],0);assert.equal(s[L.RAIN],s[L.TOTAL]);
 assert.equal(s[L.CHAPTER],21);
});

test('a repeatable quote is atomic, tracks its level and cannot spend future passive gains',async()=>{
 const e=await load(),one=await load();
 assert.equal(e.quote(90,6),0);
 assert.ok(!e.train(90,1));
 story(e);end(e);
 for(let j=0;j<9&&!e.owned(9);j++){purchase(e,'guided',90);fly(e,'guided',{ride:true});}
 assert.ok(e.owned(9));
 const n=e.quote(90,6),cost=e.quote(90,7);
 assert.ok(n>=2);
 const before=e.capture();
 assert.ok(!e.train(0,3));
 assert.ok(!e.train(90,0));
 assert.ok(!e.train(90,n+1));
 assert.ok(!e.train(99,1));
 assert.deepEqual(e.capture(),before);
 one.s.set(before);
 for(let i=0;i<n;i++)assert.ok(one.buy(90));
 assert.ok(e.train(90,n));
 assert.deepEqual(e.capture(),one.capture());
 assert.equal(before[L.RAIN]-e.s[L.RAIN],cost);
 e.s.set(before);
 e.wait(50000,true);
 const richer=e.s[L.RAIN];assert.ok(e.train(90,n));
 assert.equal(e.s[L.RAIN],richer-cost);
 assert.ok(e.call('valid'));
 e.cmd(1);assert.ok(!e.train(90,1));
});
