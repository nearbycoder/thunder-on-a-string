import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load,story,end} from './flights.mjs';
import * as L from '../docs/play/layout.js';
import {stitches,work} from '../docs/play/stitches.js';

// Buy legal loadouts from a real completed game. Keep a fixed reference
// layout so paired measurements differ by one patch only. Once airborne,
// arrange small encounters in the Wasm table to isolate individual contacts.
// The production module has no test, grant or teleport entry points.
const e=await load();
story(e);
end(e,2);
for(let i=0;i<9;i++)assert.ok(e.refund(i));
assert.ok(e.cmd(6,2));
assert.ok(e.call('valid'));
const clean=e.capture(),s=e.s;
function sew(id,include=true){
 if(id===99||id<90&&e.owned(id))return;
 for(const key of [2,3])sew(e.quote(id,key));
 if(include)assert.ok(e.buy(id),'legal purchase '+id);
}
function begin(id,enabled=true,extras=[],wing){
 s.set(clean);
 for(const k of extras)sew(k);
 sew(id,enabled);
 if(wing!==undefined)assert.ok(e.cmd(7,wing));
 assert.ok(e.call('valid'));
 assert.ok(e.cmd(1));
 assert.ok(e.call('valid'));
}
// A controlled stretch of empty sky, with no roof contribution to the haul.
function sky(){
 s.fill(0,L.POOL,L.BEST_SKY);
 s[L.TIME]=1;s[L.X]=100;s[L.VX]=100;s[L.Y]=45;s[L.VY]=0;s[L.LINE]=10;s[L.CHARGE]=.22;
 s[L.BUFFER]=2;s[L.NET_Y]=45;s[L.HELPER_Y]=70;s[L.ECHO_SIZE]=10;
 s.fill(70,L.ECHO,L.ECHO+10);
}
function place(k,y=45,dx=0,r=10,detail=0){
 s.set([k,s[L.X]+dx,y,r,0,detail,y,0],L.POOL);
}
function meet(k,dy=0,dx=0,flags=0){
 place(k,s[L.Y]+dy,dx,k===4?10.5:10);
 e.step(0,-1,0,flags);
}
function echo(k=1,dy=0){
 place(k,70+dy,-18);
 e.step();
}
function wind(){meet(3);}
function sling(){s[L.GUST]=1;s[L.POWER]=1;e.step(0,-1,0,1);}
function hoop(ride=false){
 s[L.LOOSE]+=320;
 meet(5,0,0,ride?2:0);
 return s[L.AWARD];
}
function nextMeasure(){
 s[L.X]=399.91;e.step();
 return L.POOL+3*16*L.STRIDE;
}
function measure(id,enabled){
 const extras={39:[40],61:[1],88:[30]};
 const wing={53:1,54:3,55:2,56:1,57:2,58:3,59:0};
 begin(id,enabled,extras[id],wing[id]);
 switch(id){
  case 0:case 90:return s[L.MAX_LINE];
  case 2:case 6:return s[L.SHIELD];
  case 5:return s[L.BURST]+s[L.CHARGE];
  case 12:return s[L.POOL+4*8+3];
  case 24:return s[L.POOL+8*8]+s[L.POOL+9*8];
  case 30:case 31:case 33:case 37:case 39:case 43:case 93:return e.roof();
  case 32:return e.wait(100,true);
  case 34:return e.roof(1);
  case 38:return e.roof(2);
  case 52:case 54:case 59:return s[L.TOW];
  case 70:return s[L.POOL+15*8+3];
  case 72:return s[L.POOL+13*8];
 }
 sky();
 switch(id){
  case 1:s[L.CHARGE]=.96;meet(2);return s[L.CHARGE];
  case 3:s[L.CHARGE]=.93;e.step(0,-1,0,1);return s[L.CHARGE];
  case 4:case 50:wind();return s[L.LINE];
  case 7:s[L.REELS]=2;sling();return s[L.LINE];
  case 8:s[L.COMBO]=6;s[L.LINE]=.002;e.step();return s[L.LINE];
  case 9:case 36:case 49:case 79:case 95:s[L.LOOSE]=500;return e.estimate();
  case 10:e.step(1);return s[L.VY];
  case 11:case 91:e.step();return s[L.BASE];
  case 13:s[L.VY]=-37;e.step(-1);return s[L.CHARGE];
  case 14:s[L.Y]=3.55;s[L.VY]=-70;e.step(-1);return s[L.LINE];
  case 15:case 51:sling();return s[L.BASE];
  case 16:wind();return s[L.GUST];
  case 17:s[L.Y]=81;e.step();return s[L.BASE];
  case 18:s[L.DIVE]=.66;wind();return s[L.SHIELD];
  case 19:s[L.SLINGS]=5;sling();return s[L.BASE];
  case 20:meet(1,0,15);return s[L.BEADS];
  case 21:case 92:meet(1);return s[L.LOOSE];
  case 22:s[L.COMBO]=4;meet(1);return s[L.GOLDS];
  case 23:meet(1);return s[L.BUFFER];
  case 25:s[L.COMBO]=7;meet(1);return s[L.LOOSE];
  case 26:meet(2);return s[L.LINE];
  case 27:s[L.EARLY]=.2;meet(1,0,27);return s[L.BEADS];
  case 28:s[L.COMBO]=9;meet(1);return s[L.LOOSE];
  case 29:sling();return s[L.CHARM];
  case 35:wind();return s[L.DRUM];
  case 40:echo();return s[L.ECHO_HAUL];
  case 41:echo(2);return s[L.ECHO_HAUL];
  case 42:echo(1,15);return s[L.ECHO_HAUL];
  case 44:echo();return s[L.CHARGE];
  case 45:echo(7);return s[L.KNOTS];
  case 46:s[L.HELPER_Y]=s[L.Y];e.step();return s[L.BASE];
  case 47:echo(1,-15);return s[L.ECHO_HAUL];
  case 48:echo();return s[L.COMBO];
  case 53:e.step();return s[L.LINE];
  case 55:s[L.EARLY]=.34;meet(4);return s[L.NEAR];
  case 56:s[L.Y]=82;e.step();return s[L.LINE];
  case 57:meet(4,18);return s[L.BASE];
  case 58:meet(1,0,-42);return s[L.LOOSE];
  case 60:meet(4,30);return s[L.NEAR];
  case 61:meet(4,18);return s[L.CHARGE];
  case 62:meet(4);return s[L.LINE];
  case 63:meet(4,18);return s[L.GUST];
  case 64:s[L.SHIELD]=1;meet(4);return s[L.LOOSE];
  case 65:meet(4,18);return s[L.SHIELD];
  case 66:meet(4,18);meet(1,29,75);return s[L.BEADS];
  case 67:meet(4,14);return s[L.LOOSE];
  case 68:s[L.COMBO]=7;meet(4);return s[L.COMBO];
  case 69:s[L.NEAR]=2;meet(4,18);return s[L.CHARM];
  case 71:meet(6);return s[L.LINE];
  case 73:meet(6);return s[L.BASE];
  case 74:meet(7);return s[L.SHIELD];
  case 75:meet(6);return s[L.CHARM];
  case 76:meet(7,0,-25);return s[L.KNOTS];
  case 77:meet(6);meet(1,30,120);return s[L.BEADS];
  case 78:s[L.KNOTS]=3;return s[nextMeasure()+14*8];
  case 80:return s[nextMeasure()+15*8+3];
  case 81:case 83:case 88:case 98:return hoop();
  case 82:s[L.PEAK]=541;return e.estimate();
  case 84:s[L.SKIPS]=2;return hoop();
  case 85:hoop(true);return s[L.LINE];
  case 86:s[L.SHIELD]=2;return hoop();
  case 87:s[L.STREAK]=1;return hoop();
  case 89:s[L.COMBO]=17;return hoop();
  case 94:echo();return s[L.LOOSE];
  case 96:meet(4,18);return s[L.LOOSE];
  case 97:meet(7);return s[L.LOOSE];
  default:assert.fail('no effect test for '+id);
 }
}
for(let id=0;id<99;id++){
 const name=id<90?stitches[id].name:work[id-90][0]+' mastery';
 test(id+' · '+name+' changes its advertised mechanic',()=>{
   const x=measure(id,false),y=measure(id,true);
   assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&y>x,'positive effect expected, '+x+' to '+y);
 });
}

const json=file=>JSON.parse(readFileSync(new URL('../docs/'+file,import.meta.url)));
test('guide files match the game and each pair is simultaneously wearable',()=>{
 const {upgrades}=json('upgrades.json'),pairs=json('guide-pairs.json');
 assert.deepEqual(upgrades,stitches.map(a=>({id:String(a.id),name:a.name,description:a.text,branch:a.branch})));
 assert.equal(upgrades.length,90);
 assert.equal(new Set(upgrades.map(a=>a.name)).size,90);
 assert.equal(new Set(upgrades.map(a=>a.id)).size,90);
 assert.equal(pairs.length,3);
 assert.deepEqual(pairs.map(p=>p.ids),[['20','22'],['65','64'],['48','89']]);
 for(const {name,ids,tip} of pairs){
  assert.ok(name&&tip);
  assert.equal(new Set(ids).size,2);
  s.set(clean);
  for(const k of ids){
    assert.ok(upgrades.some(a=>a.id===k));sew(Number(k));
  }
  assert.ok(e.call('valid'));
  assert.ok(ids.every(k=>e.owned(Number(k))));
 }
});
test('Five for gold · five fringe contacts become four blue and one gold',()=>{
 begin(22);sky();
 for(let i=0;i<5;i++)meet(1,0,15);
 assert.equal(s[L.BEADS],5);
 assert.equal(s[L.GOLDS],1);
 assert.equal(s[L.COMBO],5);
});
test('Thunder pocket · earn and cash a shield on consecutive bolts',()=>{
 begin(65,true,[64]);sky();
 assert.equal(s[L.SHIELD],0);
 meet(4,18);
 assert.equal(s[L.SHIELD],1);
 const pre=s[L.LOOSE];
 meet(4);
 assert.equal(s[L.HITS],0);
 assert.equal(s[L.SHIELD],0);
 assert.equal(s[L.LOOSE]-pre,22);
});
test('Last-second delivery · a helper link adds eight before the route multiplier',()=>{
 const bankWithTwin=enabled=>{
   begin(89,true,enabled?[48]:[44]);sky();
   echo();
   const bonus=s[L.COMBO];assert.equal(s[L.ECHO_HAUL],1);
   assert.equal(bonus,enabled?1:0);
   return hoop();
 };
 const margin=bankWithTwin(true)-bankWithTwin(false);
 // Silver Shoal applies 1.8 to the payout before flooring it.
 assert.ok(margin===14||margin===15);
});
