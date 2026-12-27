// Build a small library of legal scenes for the press shoot. Every source
// checkpoint comes from flying the campaign, reaching a roof, paying full
// prices and taking ordinary menu actions. Save JSON never leaves this process.
import assert from 'node:assert/strict';
import {load,story,end,fly,purchase} from '../tests/flights.mjs';
import {newPage} from '../tests/driver.mjs';
import {slots,preferences,envelope} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';

export async function book(){
 const e=await load(),s=e.s;
 const library={},chapters=[];
 function remember(name){
   assert.equal(e.call('valid'),1,'invalid take '+name);
   library[name]=e.capture();
 }
 remember('title');
 story(e,'guided',{
  hook:e=>{chapters[e.s[L.CHAPTER]]??=e.capture();},
  landing:e=>{if(e.s[L.RUNS]===1)remember('first');}
 });
 remember('choice');end(e,1);
 for(let j=0;j<6;j++){
   purchase(e,'guided',90);
   assert.ok(e.cmd(9,j));assert.ok(e.cmd(8,7301+j));assert.ok(e.cmd(7,2));
   fly(e,'guided',{ride:true});
 }
 assert.equal(s[L.STAMP_COUNT],18);
 assert.ok(e.cmd(3));assert.ok(e.cmd(9,4));assert.ok(e.cmd(7,1));
 remember('after');
 assert.ok(e.cmd(10,2));assert.ok(e.cmd(9,2));remember('lanterns');
 assert.ok(e.cmd(10,3));assert.ok(e.cmd(9,3));remember('river');

 // A red diamond on a solo mail run. The lantern ending lights the valley.
 s.set(library.lanterns);
 assert.ok(e.refund(4));assert.ok(e.cmd(7,0));assert.ok(e.cmd(12,0));
 remember('post');

 function sew(n){
   if(n===99||e.owned(n))return;
   sew(e.quote(n,2));sew(e.quote(n,3));assert.ok(e.buy(n),'stitch '+n);
 }
 function dress(ch,remove,add,wing=0){
   s.set(chapters[ch]);
   if(s[L.MODE]===2)assert.ok(e.cmd(3));
   for(const j of remove)assert.ok(e.refund(j));
   for(const j of add)sew(j);
   assert.equal(e.cmd(7,wing),true);
 }
 dress(3,[5],[]);remember('diamond');
 dress(7,[4],[50],1);remember('before-flock');
 sew(40);sew(42);remember('orchard');
 dress(10,[1,2,3,6,8],[50,40,42,47,70,71],1);remember('shoal');
 dress(12,[1,3,6,8],[52,54,58,47],3);remember('tow');
 dress(15,[2,4,5],[20,21,22,63,65,68,15]);remember('storm');
 dress(17,[2,4,5],[20,21,22,25,63,65,68,15]);remember('storm-solo');
 dress(18,[4,7,8],[51,57,63,66,25,29],2);remember('diver');
 dress(20,[4,5],[50,63,65,25],1);remember('eye');
 dress(20,[4,5],[20,63,65,25]);remember('eye-red');
 return library;
}

export async function set(browser,url,takes,name,settings={}){
 const opts={...preferences(),guide:true,wide:false,captions:false,mute:true,...settings.prefs};
 const initial={[slots.live]:envelope(takes[name]),[slots.preferences]:JSON.stringify(opts)};
 const d=await newPage(browser,url,{width:settings.width||1920,height:settings.height||1080,
   mode:settings.mode||'keys',scale:settings.scale||1,reduced:false,initial});
 await d.page.waitForLoadState('networkidle');
 await d.page.evaluate(async()=>{
   await Promise.all(['Lilita','Barlow','Nunito','Fraunces'].map(f=>document.fonts.load('700 20px '+f)));
   await document.fonts.ready;
 });
 await d.advance(50);
 assert.deepEqual(d.errors,[]);
 return d;
}

export async function launch(d,pull=true,ride=false){
 await d.press('launch');
 assert.equal(await d.view(),'flight');
 if(ride)await d.hold('ride');
 if(pull)await d.hold('pull');
}
export const legalFlight=(d,n)=>d.advance(n,1000/60);
