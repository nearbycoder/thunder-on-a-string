// Headless pilots. These take public actions only, through the exact Wasm
// build served by Pages. No save edits, grants, state writes or debug calls.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import * as L from '../docs/play/layout.js';
import {Engine} from '../docs/play/engine.js';
import {stitches} from '../docs/play/stitches.js';

export const binary=readFileSync(new URL('../docs/play/game.wasm',import.meta.url));
export const load=()=>Engine.load(binary);
const assertValid=(e,label)=>assert.equal(e.call('valid'),1,'invalid checkpoint · '+label);
const {abs,max,min,floor,round}=Math;

// Bank by default. Long contracts reward flying past the first ring.
// Aim only at targets the player can see. Keys sample every 1/5 second,
// point steering samples three times per second, with a little imprecision.
export function target(s,chapter,ride){
 let best=Infinity,aim=49,kind=0;
 for(let j=0;j<L.COUNT;j++){
   const i=L.POOL+j*8,k=s[i],x=s[i+1]-s[L.X];
   if(!k||s[i+4]!==0||x<4||x>165||k===5&&ride)continue;
   const focus=(k===7&&[4,9,19].includes(chapter))||(k===6&&[7,10].includes(chapter))||
     (k===4&&[15,17,18].includes(chapter))||(k===3&&[1,2,11,13].includes(chapter));
   const priority=k>=9?190:k===8||k===5?132:focus?89:k===3?39:k===4?23:0;
   const score=x-priority;
   if(score>=best)continue;
   best=score;aim=s[i+2];kind=k;
   if(k===4)aim+=aim<50?18:-18;
 }
 return {aim,kind};
}

export function fly(e,strategy='guided',config={}){
 const s=e.s,ch=s[L.CHAPTER], assist=strategy==='guided';
 assert.ok(e.cmd(1),'Launch must be possible.');
 let axis=0,y=-1,firstDrop=null,trip=0;
 const goal=ch<=20?ch:-1;
 const polls=strategy==='keys'?24:38;
 const limit=(config.limit??65)*120;
 for(;trip<limit&&s[L.MODE]===1;trip++){
   const ride=config.ride??(
     (ch===12&&s[L.X]<3300)||(ch===16&&s[L.PEAK]<730)||
     ([7,11,13].includes(ch)&&s[L.X]<1700&&s[L.LINE]>12&&e.goal(1)<e.goal())
   );
   let bits=ride?2:0;
   if(assist){
     bits|=28;
     if((ch===20&&s[L.EYE]>=3)||(ch===18&&s[L.LINK]>0))bits|=1;
   }else if(strategy!=='idle'){
     if(trip%polls===0){
       const {aim,kind}=target(s,goal,ride);
       const direction=aim-s[L.Y]-s[L.VY]*.13;
       if(strategy==='keys')axis=abs(direction)>6?Math.sign(direction):0;
       else y=aim+Math.sin(trip*.083)*3.5;
     }
     if(strategy==='tap'&&abs(s[L.Y]-y)<3.6)y=-1;
     if(ch===18? s[L.LINK]>.1||s[L.GUST]>0 : trip>=108)bits|=1;
   }
   e.step(axis,y,0,bits);
   if(firstDrop===null&&s[L.BEADS]>0)firstDrop=s[L.TIME];
   if(trip%240===0)assertValid(e,'in flight '+ch+' · tick '+trip);
 }
 if(s[L.MODE]===1)assert.ok(e.cmd(2));
 assertValid(e,'after flight '+ch);
 return {
   chapter:ch,next:s[L.CHAPTER],route:s[L.START_ROUTE],wing:s[L.WING],
   firstDrop,finish:s[L.FINISH],time:s[L.TIME],height:round(s[L.PEAK]),traveled:round(s[L.X]),
   progress:s[L.PROGRESS],slings:s[L.SLINGS],grazes:s[L.NEAR],shocks:s[L.HITS],beads:s[L.BEADS],
   friends:s[L.PALS],knots:s[L.KNOTS],paid:s[L.AWARD],total:s[L.TOTAL],
   score:s[L.CHECKS],medal:s[L.MEDAL]
 };
}

const orders={
 guided:[0,30,20,10,11,31,2,22,21,80,50,40,70,71,72,51,52,60,61,63,15,23,12,13,14],
 keys:[0,10,20,30,2,12,15,40,70,71,72,50,11,4,18,80,60,61,63,51,57,21,22,23,24],
 tap:[0,20,30,31,22,21,80,40,41,42,50,52,54,70,71,72,2,10,60,61,63,11,12,24,43,45],
 lean:[0,10,20,30,80,50,2,12,60,70,15,72,51,61,63]
};
export function purchase(e,order='guided',qty=3){
 const priority=order==='lean'?orders[order]:[...orders[order],...stitches.map(a=>a.id)];
 const ids=[];
 for(let k=0;k<qty;k++){
   const id=priority.find(i=>e.quote(i,1)===0);
   if(id===undefined)break;
   const before=e.s[L.RAIN],price=e.quote(id);
   assert.ok(e.buy(id),'buy '+id);
   assert.equal(before-price,e.s[L.RAIN]);
   assertValid(e,'buy '+id);
   ids.push(id);
 }
 return ids;
}
export function sail(e,order='guided'){
 const s=e.s,ch=s[L.CHAPTER];
 const design=ch===12?1:order==='tap'?3:order==='keys'?ch>=15?2:0:ch>=15?2:ch>=8?3:ch>=4?1:0;
 if(!e.cmd(7,design))e.cmd(7,0);
}
export function story(e,order='guided',{stop=21,help=false,hook,landing,limit=150}={}){
 const steering=order==='lean'?'guided':order;
 const s=e.s,list=[],bought=[],helped=[];
 let firstBuy,firstAuto;
 while(s[L.CHAPTER]<stop&&s[L.RUNS]<limit) {
   const ch=s[L.CHAPTER];
   const ids=purchase(e,order,order==='lean'?1:order==='guided'?4:2);
   if(ids.length&&!firstBuy)firstBuy=s[L.SKY_TIME];
   if(ids.includes(30))firstAuto=s[L.SKY_TIME];
   bought.push(...ids);
   sail(e,order);
   hook?.(e,ids);
   const item=fly(e,steering);
   list.push({...item,ids});
   landing?.(e,item);
   if(help&&s[L.CHAPTER]===ch&&s[L.GOAL_TRIES]>=3&&ch<20){
      assert.ok(e.cmd(11));helped.push(ch);assertValid(e,'Bram help');
   }
 }
 return {list,bought,helped,firstBuy,firstAuto,firstRain:list[0]?.firstDrop,
   storyTime:s[L.SKY_TIME],chapter:s[L.CHAPTER],banked:s[L.BANKS],rain:s[L.TOTAL]};
}
export function end(e,n=2){
 assert.equal(e.s[L.MODE],3);
 assert.ok(e.cmd(4,n));assertValid(e,'epilogue');
 assert.ok(e.cmd(5));assertValid(e,'afterrain');
}
export function report(stats){
 const byGoal=Array.from({length:21},(_,i)=>stats.list.filter(a=>a.chapter===i).length);
 return {
  chapter:stats.chapter,flights:stats.list.length,banks:stats.banked,patches:stats.bought.length,
  firstBead:+stats.firstRain.toFixed(2),firstPurchase:+stats.firstBuy.toFixed(1),
  automation:+stats.firstAuto?.toFixed(1),flightMinutes:+(stats.storyTime/60).toFixed(1),
  rain:stats.rain,contracts:byGoal.join(' '),helped:stats.helped
 };
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 for(const pilot of ['guided','tap','keys','lean']){
   const e=await load();
   const run=story(e,pilot);
   console.log(pilot,JSON.stringify(report(run)));
   if(e.s[L.MODE]!==3){ console.log(run.list.slice(-1));continue; }
   end(e,1);
   const scores=[];
   for(let j=0;j<6;j++){
     purchase(e,pilot);
     e.cmd(9,j);
     const flight=fly(e,pilot==='lean'?'guided':pilot,{ride:true});
     scores.push(flight.score);
   }
   console.log(' forecast scores',scores.join(' '),'stamps',e.s[L.STAMP_COUNT]);
 }
}
