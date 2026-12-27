// A browser-side clock and controller for repeatable tests and capture.
// Supplied via Playwright before navigation. No code here ships in the page.
// The simulation, renderer, storage, buttons, keys and hit tests are original.
import {chromium,webkit,firefox} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {slots,inspect} from '../docs/play/save.js';
import {load} from './flights.mjs';

export async function start(name='chrome'){
 const b={chrome:chromium,chromium,webkit,firefox}[name];
 const local=resolve('.cache/browser-tmp');
 mkdirSync(local,{recursive:true});
 process.env.TMPDIR=local;
 const env={...process.env};
 if(name==='firefox'&&process.platform==='darwin'){
   const home=resolve('.cache/firefox-home');
   for(const folder of ['Library/Application Support/Firefox/Profiles','Library/Caches/Firefox']){
     mkdirSync(resolve(home,folder),{recursive:true});
   }
   env.HOME=env.CFFIXED_USER_HOME=home;
 }
 return b.launch({...(name==='chrome'?{channel:'chrome'}:{}),env,headless:true});
}
export function manualFrames(){
 let clock=1000,serial=0;
 const pending=new Map();
 window.requestAnimationFrame=fn=>{pending.set(++serial,fn);return serial;};
 window.cancelAnimationFrame=id=>pending.delete(id);
 const step=(ms=1000/60,n=1)=>{
   for(let k=0;k<n;k++){
     const next=[...pending.values()];
     pending.clear();clock+=ms;
     for(const cb of next)cb(clock);
   }
   return document.body?.dataset.view;
 };
 const pad={
    mapping:'standard',index:0,id:'Standard fixture',connected:false,
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))
 };
 function button(index,down){
   pad.buttons[index]={pressed:down,touched:down,value:down?1:0};
 }
 function push(index){
   button(index,true);step();
   button(index,false);step();
 }
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected?pad:null]});
 window.rehearsal={step,pad,button,push};
}

export async function newPage(browser,url,{width=1280,height=720,mode='mouse',initial=null,fast=true,reduced=true,scale=1,shared=false,prepare=null}={}){
 const touch=mode==='touch',errors=[];
 const options={
  viewport:{width,height},deviceScaleFactor:scale,hasTouch:touch,
  isMobile:touch&&browser.browserType().name()!=='firefox',
  reducedMotion:reduced?'reduce':'no-preference',acceptDownloads:true
 };
 const page=shared?await (await browser.newContext(options)).newPage():await browser.newPage(options);
 page.on('pageerror',e=>errors.push(e.stack||e.message));
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 if(fast)await page.addInitScript(manualFrames);
 if(initial)await page.addInitScript(data=>{
   if(location.protocol!=='about:'&&!sessionStorage.getItem('initialFlightLoaded')){
     for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);
     sessionStorage.setItem('initialFlightLoaded','yes');
   }
 },initial);
 if(process.env.SAVE_DATA==='1')await page.addInitScript(()=>{
   if(!navigator.connection)Object.defineProperty(navigator,'connection',{value:{}});
   Object.defineProperty(navigator.connection,'saveData',{configurable:true,value:true});
 });
 if(prepare)await prepare(page);
 const loaded=async()=>{
   await page.waitForFunction(()=>document.body?.dataset.view||document.querySelector('#retry'),null,{polling:20,timeout:10000});
   assert.equal(await page.locator('#retry').count(),0,errors.join('\n'));
   await page.evaluate(()=>document.fonts.ready);
   if(fast)await page.evaluate(()=>window.rehearsal.step(20,2));
 };
 await page.goto(url,{waitUntil:'load'});
 await loaded();
 const check=await load();
 const read=async()=>{
   const raw=await page.evaluate(k=>localStorage.getItem(k),slots.live);
   return raw?inspect(raw,check).data:null;
 };
 const view=()=>page.evaluate(()=>document.body.dataset.view);
 const advance=(n=1,step=1000/60)=>page.evaluate(([n,ms])=>window.rehearsal.step(ms,n),[n,step]);
 const ctrl=(button,pressed)=>page.evaluate(([i,down])=>{
    const r=window.rehearsal;r.pad.connected=true;
    if(down===undefined)r.push(i);
    else{r.button(i,down);r.step();}
 },[button,pressed]);
 const focus=()=>page.evaluate(()=>document.activeElement?.dataset.act||'');
 const visible=async selector=>{
   const pos=await page.evaluate(sel=>{
     const el=[...document.querySelectorAll(sel)].find(v=>v.offsetWidth&&v.offsetHeight&&!v.disabled);
     if(!el)return {error:'Control missing or disabled · '+sel};
     const rect=()=>el.getBoundingClientRect();
     function test(){
       const box=rect(),x=box.left+box.width/2,y=box.top+box.height/2;
       const top=document.elementFromPoint(x,y);
       if(!top||!el.contains(top))return null;
       return {x,y};
     }
     for(const block of ['nearest','center','end']){
       const p=test();if(p)return p;
       el.scrollIntoView({block,inline:'center',behavior:'instant'});
     }
     const box=rect();
     return test()||{error:'Cannot hit '+sel+' '+JSON.stringify(box.toJSON())};
   },selector);
   if(pos.error)throw Error(pos.error+' on '+await view());
   return pos;
 };
 const connect=async()=>{await ctrl(2);};
 const aim=async act=>{
   const keys=mode==='keys';
   for(let j=0;j<55;j++){
     const current=await page.evaluate(act=>{
       const all=[...document.querySelectorAll('#ui :is(button:not(:disabled),a[href],input:not([hidden]),[data-reader][tabindex="0"])')].filter(b=>b.offsetWidth&&b.offsetHeight);
       const index=all.indexOf(document.activeElement);
       const target=all.findIndex(b=>b.dataset.act===act);
       return {index,target,at:document.activeElement?.dataset.act,count:all.length};
     },act);
     if(current.at===act)return;
     if(current.target<0)throw Error('No active '+act+' on '+await view());
     const back=current.index>=0&&(current.target-current.index+current.count)%current.count>current.count*.5;
     if(keys)await page.keyboard.press(back?'Shift+Tab':'Tab');
     else await ctrl(back?4:5);
   }
   throw Error(mode+' could not focus '+act+', got '+await focus());
 };
 const move=async(x,y)=>{
   if(touch)await page.touchscreen.tap(x,y);
   else await page.mouse.click(x,y);
 };
 const press=async act=>{
   if(mode==='keys'||mode==='pad'){
     await aim(act);
     const ok=await page.evaluate(()=>{
       const el=document.activeElement,r=el.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return !!t&&el.contains(t);
     });
     if(!ok)throw Error(mode+' focused an obscured control '+act+' on '+await view());
     if(mode==='keys')await page.keyboard.press('Enter');else await ctrl(0);
   }else{
     const {x,y}=await visible('[data-act="'+act+'"]');
     await move(x,y);
   }
   if(['launch','resume','fly-route'].includes(act)||act.startsWith('dispatch:')){
     await page.waitForFunction(()=>!document.querySelector('#ui[aria-busy=true]'),null,{polling:20,timeout:12000});
   }
 };
 const back=async()=>{
   if(mode==='keys')await page.keyboard.press('Escape');
   else if(mode==='pad')await ctrl(1);
   else await press('back');
 };
 const hold=async(name,on=true)=>{
   if(mode==='pad')await ctrl(({pull:0,ride:1,up:12,down:13,fast:15,brake:14})[name],on);
   else if(mode==='keys')await page.keyboard[on?'down':'up'](({up:'ArrowUp',down:'ArrowDown',pull:'Space',ride:'Shift',fast:'ArrowRight',brake:'ArrowLeft'})[name]);
   else{
     // Tests enable Sticky controls through Settings before on-screen holds.
     const sel='[data-hold="'+name+'"]';
     const current=await page.locator(sel).evaluate(el=>el.classList.contains('pressed'));
     if(current!==on){
       const {x,y}=await visible(sel);
       await move(x,y);
       await advance(4);
     }
   }
 };
 const pause=async()=>{
    if(mode==='pad')await ctrl(9);
    else if(mode==='keys')await page.keyboard.press('Escape');
    else await press('pause');
 };
 const image=async(folder,name)=>{
   mkdirSync(folder,{recursive:true});
   await page.screenshot({path:folder+'/'+name+'.jpg',quality:93});
 };
 return {page,mode,touch,errors,view,read,advance,ctrl,connect,aim,focus,visible,press,back,hold,move,pause,image,loaded};
}
