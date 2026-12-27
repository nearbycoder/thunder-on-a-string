import assert from 'node:assert/strict';
import test from 'node:test';
import {load,story,end,purchase,target} from './flights.mjs';
import {envelope,inspect} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';

async function completed(){
 const e=await load();story(e,'lean');end(e,1);
 return e;
}
function run(e,i,{seed=1731,style='keys',drop=4}={}){
 assert.ok(e.cmd(8,seed));assert.ok(e.cmd(13,i));
 const s=e.s;
 let y=-1,axis=0;
 for(let tick=0;tick<5600&&s[L.MODE]===1;tick++){
   const pull=style==='pulse'?s[L.WATCH]>.1:s[L.STOPS]!==drop;
   if(tick%(style==='tap'?39:24)===0){
     const {aim}=target(s,21,false);
     const delta=aim-s[L.Y]-s[L.VY]*.14;
     if(style==='tap')y=aim+Math.sin(tick*.07)*4;
     else if(style!=='idle'&&style!=='guide')axis=Math.abs(delta)>6?Math.sign(delta):0;
   }
   if(Math.abs(y-s[L.Y])<3.6)y=-1;
   e.step(axis,y,0,(style==='guide'?16:0)+(pull?1:0));
   if(tick%60===0)assert.equal(e.call('valid'),1,'checkpoint '+i+' · '+tick);
 }
 assert.equal(s[L.MODE],2);assert.ok(s[L.TIME]<=45);
 assert.equal(e.call('valid'),1);
 return s[L.MAILED];
}
test('the post opens only after the choice, protects active flights and preserves score runs',async()=>{
 const e=await load();
 assert.ok(!e.cmd(13,0));assert.ok(!e.cmd(14,1));
 story(e);assert.ok(!e.cmd(13,0));end(e);
 assert.ok(!e.cmd(13,6));assert.ok(!e.cmd(14,1));assert.ok(e.cmd(13,4));
 assert.ok(!e.cmd(13,0));assert.ok(!e.cmd(8,123));
 while(e.s[L.X]<250)e.step(0,-1,0,17);
 const other=await load();
 assert.equal(e.s[L.CARRY],1);
 other.s.set(inspect(envelope(e.capture()),other).data);
 while(e.s[L.MODE]===1){
   e.step(0,-1,0,17);other.step(0,-1,0,17);
 }
 assert.deepEqual(e.capture(),other.capture());assert.equal(e.s[L.MAILED],4);
 assert.equal(e.s[L.SKY_SCORE],0);assert.equal(e.s[L.ENTRIES],0);assert.equal(e.s[L.STAMP_COUNT],0);
 assert.equal(e.s[L.POST_SKY],4);assert.equal(e.s[L.MAIL_TRIPS],1);
 assert.ok(e.cmd(1));assert.equal(e.s[L.POST],0);
 assert.equal(e.s[L.MAIL_BEST+4],4);
});

test('manual keyboard, pulsed pulls and point pilots earn six replies in ordinary flights',async()=>{
 for(const style of ['keys','tap','pulse']){
    const e=await completed();
    for(let i=0;i<6;i++){
      const n=run(e,i,{style});
      assert.ok(n>=3,style+' '+i+' '+n);
      assert.equal(e.s[L.REPLIES],i+1);
      assert.equal(e.s[L.NEW_REPLY],1);assert.ok(e.s[L.EXTRA]>=7250);
    }
    assert.equal(e.s[L.PIN],1);assert.ok(e.cmd(14,0));assert.equal(e.s[L.PIN],0);
    assert.ok(e.cmd(14,1));assert.ok(e.call('post')>=18);
 }
});

test('a gap in the route never spoils the next letter. First rewards are one-time.',async()=>{
 const e=await completed(),s=e.s;
 assert.equal(run(e,0,{style:'guide',drop:1}),3);
 assert.equal(s[L.EXTRA],7250);assert.equal(s[L.REPLIES],1);
 assert.equal(run(e,0,{style:'guide'}),4);
 assert.equal(s[L.EXTRA],5500);assert.equal(s[L.NEW_REPLY],0);
 assert.equal(run(e,0,{style:'guide'}),4);
 assert.equal(s[L.EXTRA],3000);assert.equal(s[L.REPLIES],1);
 for(let i=1;i<6;i++)assert.equal(run(e,i,{style:'guide'}),4);
 assert.equal(e.call('post'),24);assert.equal(s[L.PIN],1);
 assert.equal(run(e,2,{style:'idle'}),0);
 assert.equal(e.call('post'),24);assert.equal(s[L.REPLIES],6);
});

test('a glider, dart, tow kite and red diamond can all complete the post. Brake buys time.',async()=>{
 const e=await completed();purchase(e,'guided',90);
 for(let wing=0;wing<4;wing++){
   assert.ok(e.cmd(7,wing));
   for(let j=0;j<6;j++)assert.equal(run(e,j,{seed:987600+j,style:'guide'}),4);
 }
 assert.equal(e.call('post'),24);
 assert.ok(e.cmd(13,2));const second=await load();second.s.set(e.s);
 for(let i=0;i<120;i++){e.step(0,-1,0,2);second.step();}
 assert.ok(e.s[L.X]<second.s[L.X]-10);
 assert.ok(e.cmd(2));assert.equal(e.call('valid'),1);
});

test('invalid letter inventories, records and pins cannot replace a real checkpoint',async()=>{
 const e=await completed();run(e,3);
 const good=e.capture();
 for(const [slot,value] of [[L.REPLIES,6],[L.MAIL_TOTAL,0],[L.MAIL_TRIPS,0],[L.MAIL_BEST+3,5],[L.PIN,1],[L.CARRY,2],[L.STOPS,2],[L.POST_SKY,6],[L.POST,0]]){
   const damaged=good.slice();damaged[slot]=value;
   assert.throws(()=>inspect(envelope(damaged),e));
   assert.deepEqual(e.capture(),good);
 }
});
