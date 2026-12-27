import assert from 'node:assert/strict';
import test from 'node:test';
import {load,story,fly,end,purchase} from './flights.mjs';
import {Saves,slots,inspect,envelope} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';

class Store{
 constructor(){this.map=new Map();}
 setItem(k,v){
  if(this.quota)throw Object.assign(Error('No more space'),{name:'QuotaExceededError'});
  this.map.set(k,String(v));
 }
 getItem(k){return this.map.get(k)??null;}
 removeItem(k){this.map.delete(k);}
}
function run(e,n){
 for(let i=0;i<n;i++)e.step(0,-1,i%100<20?.2:0,30);
}
const t=1760049812000;
test('an in-air checkpoint restores a bit-exact journey, route contacts and earnings',async()=>{
 const a=await load(),b=await load();
 story(a,'keys',{stop:10});
 a.cmd(1);run(a,1311);
 const store=new Store(),writer=new Saves(a,store);
 assert.ok(writer.write(t));
 const restored=new Saves(b,store).restore(t);
 assert.ok(restored.restored);assert.equal(restored.gain,0);
 assert.deepEqual(a.capture(),b.capture());
 run(a,1873);run(b,1873);
 assert.deepEqual(a.capture(),b.capture());
 a.cmd(2);b.cmd(2);assert.deepEqual(a.capture(),b.capture());
});
test('bad documents, out-of-bounds references and altered prices cannot overwrite the current game',async()=>{
 const e=await load();fly(e);e.buy(0);
 const before=e.capture();
 for(const raw of [null,'0','', '{}','{"bad":true}',envelope(before).slice(1),
    envelope(before).replace('String','strung'),envelope([...before,0]),envelope([1]),
    envelope(before,-123),envelope(before,1.2345),' '.repeat(160001)]){
   assert.throws(()=>inspect(raw,e));assert.deepEqual(e.capture(),before);
 }
 for(const [k,n]of [
    [L.VERSION,2],[L.MODE,7],[L.WING,1],[L.CHAPTER,21],[L.PAGES,1],[L.ROUTE,2],[L.SEED,1e7],
    [L.RAIN,100],[L.TOTAL,-2],[L.LEVELS+9,1],[L.LEVELS+12,.3],[L.REPEAT+3,1000000],
    [L.POOL,16],[L.POOL+2,-1],[L.POOL+5,12],[L.RECORD_SIZE,193],[L.ECHO_SIZE,303],
    [L.ECHO,116],[L.START_ROUTE,6],[L.FINISH,-1],[L.ENDING,1],[L.RIBBON,6],[L.RIBBON,7],
    [L.BEST_SKY+2,5000],[L.AWARD,undefined],[L.SKY_SCORE,Infinity],[L.DOORS,5],[L.SHIELD,-1]
  ]){
   const bad=before.slice();bad[k]=n;
   assert.throws(()=>inspect(envelope(bad,t),e),'slot '+k);
   assert.deepEqual(e.capture(),before);
 }
 e.cmd(1);
 for(const [k,v] of [[L.VX,900],[L.Y,-8],[L.X,-2],[L.LINE,0],[L.CYCLE,99],[L.CHARGE,1.2],[L.FINISH,1],[L.MET,1],[L.TIME,-1],[L.POOL+1,2000]]){
   const bad=e.capture();bad[k]=v;
   assert.throws(()=>inspect(envelope(bad),e),'in-flight slot '+k);
 }
});
test('auto backup is valid and recovers atomically when the newest write is damaged',async()=>{
 const e=await load(),store=new Store(),v=new Saves(e,store);
 fly(e);v.write(t);
 const saved=e.capture();
 e.buy(0);v.write(t+5000);
 store.setItem(slots.live,'truncated');
 const b=await load();const again=new Saves(b,store);
 const info=again.restore(t+8000);
 assert.ok(info.recovered);assert.deepEqual(b.capture(),saved);
 assert.deepEqual(inspect(store.getItem(slots.live),b).data,saved);
 store.setItem(slots.live,'broken');store.setItem(slots.backup,'broken');
 const c=await load();
 assert.ok(new Saves(c,store).restore(t+10000).damaged);
 assert.equal(c.s[L.RUNS],0);
});
test('import and restart keep an undo copy and never apply away credit from a file',async()=>{
 const e=await load(),store=new Store(),v=new Saves(e,store);
 story(e,'keys',{stop:6});e.cmd(1);run(e,490);
 assert.ok(e.roof()>0);
 v.write(t);
 const expected=e.capture();const old=envelope(expected,1);
 v.replace();
 assert.equal(e.s[L.RUNS],0);
 const fresh=e.capture();
 assert.deepEqual(inspect(v.undoCopy(),e).data,expected);
 v.replace(v.undoCopy());assert.deepEqual(e.capture(),expected);
 v.replace(null);v.replace(old);
 assert.deepEqual(e.capture(),expected);
 const a=new Saves(e,store);
 assert.deepEqual(inspect(a.undoCopy(),e).data,fresh);
 assert.throws(()=>v.replace('bad'));assert.deepEqual(e.capture(),expected);
 assert.deepEqual(inspect(v.undoCopy(),e).data,fresh);
});
test('newer tab wins without overwriting either flight in memory',async()=>{
 const store=new Store(),a=await load(),b=await load();
 const v=new Saves(a,store),w=new Saves(b,store);
 fly(a);v.write(t);w.restore(t+1000);b.buy(0);w.write(t+2000);
 const snapshot=store.getItem(slots.live);
 assert.ok(!v.write(t+5000));assert.ok(v.conflict);
 assert.equal(store.getItem(slots.live),snapshot);
 assert.equal(a.owned(0),0);assert.equal(b.owned(0),1);
 assert.equal(v.away(t+99000).gain,0);assert.throws(()=>v.replace(null));
});
test('offline recap uses exact rate, ignores clock rollback and never credits the same interval twice',async()=>{
 const a=await load(),store=new Store(),v=new Saves(a,store);
 fly(a);
 assert.ok(a.buy(30));assert.ok(v.write(t));
 const elapsed=300;
 const cash=a.s[L.RAIN],gain=Math.floor(elapsed*a.roof()*a.roof(3));
 const b=await load(),w=new Saves(b,store);
 const info=w.restore(t+elapsed*1000);
 assert.equal(info.elapsed,elapsed);assert.equal(info.gain,gain);assert.equal(info.seconds,elapsed);
 assert.equal(b.s[L.RAIN],cash+gain);
 assert.equal(w.away(t+elapsed*1000).gain,0);
 assert.equal(w.away(t-8).gain,0);
 const long=w.away(t+86400*1000);
 assert.equal(long.seconds,1800);assert.equal(long.gain,270);
});
test('away gain respects time and rain caps and leaves an in-progress flight stationary',async()=>{
 const e=await load(),store=new Store(),v=new Saves(e,store);story(e);end(e);
 while(purchase(e,'guided',90).length>0){}
 assert.ok(e.owned(38)&&e.owned(34));
 e.cmd(1);run(e,900);
 const time=e.s[L.TIME],x=e.s[L.X],line=e.s[L.LINE];v.write(t);
 const info=v.away(t+276500*1000);
 assert.equal(info.seconds,7200);assert.equal(info.gain,12000);
 assert.equal(e.s[L.TIME],time);assert.equal(e.s[L.X],x);assert.equal(e.s[L.LINE],line);
 e.wait(5);assert.equal(e.s[L.TIME],time);
 assert.ok(e.call('valid'));
});
test('forecast album, equipped ribbon and endings survive repeated reloads and tab suspension',async()=>{
 const e=await load(),store=new Store(),v=new Saves(e,store);story(e);end(e,3);
 for(let i=0;i<6;i++){e.cmd(8,i+200);e.cmd(9,i);fly(e,'guided',{ride:true});v.write(t);}
 assert.ok(e.cmd(12,4));v.write(t);
 const next=await load(),w=new Saves(next,store);
 w.restore(t);assert.deepEqual(next.capture(),e.capture());assert.equal(next.s[L.RIBBON],4);
});
test('full or disabled storage fails safely, damaged preferences keep sane defaults',async()=>{
 const e=await load(),store=new Store(),v=new Saves(e,store);
 fly(e);assert.ok(v.write(t));
 const ok=store.getItem(slots.live);
 store.quota=true;
 assert.ok(!v.write());assert.match(v.error,/storage full/i);
 assert.equal(store.getItem(slots.live),ok);
 assert.throws(()=>v.replace(null));assert.equal(e.s[L.RUNS],1);
 const alt=new Saves(e,store);assert.equal(alt.storage,null);assert.ok(!alt.write());
 const local=e.capture();alt.replace();alt.replace(alt.undoCopy());assert.deepEqual(e.capture(),local);
 store.quota=false;store.setItem(slots.preferences,JSON.stringify({speech:101,moon:4,guide:1,effects:-13}));
 assert.equal(v.prefs().speech,100);assert.equal(v.prefs().effects,0);assert.equal(v.prefs().guide,false);
 assert.ok(!('moon' in v.prefs()));
 store.setItem(slots.preferences,'unreadable');assert.ok(v.prefs(true).motion&&v.prefs(true).flashes);
});
