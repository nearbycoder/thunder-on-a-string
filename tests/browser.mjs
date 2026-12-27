import {start,newPage} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import * as L from '../docs/play/layout.js';
import {load,target} from './flights.mjs';
import assert from 'node:assert/strict';
import {slots} from '../docs/play/save.js';
import {fileURLToPath} from 'node:url';
const manual=!!process.env.MANUAL;
const log=(...args)=>{if(process.env.VERBOSE)console.log(...args);};

async function cockpit(d){
 const {page,mode,view,press,hold,advance,connect,ctrl,pause,move,back,read}=d;
 const handheld=mode==='touch'||mode==='mouse';
 assert.equal(await view(),'home');
 if(mode==='pad')await connect();
 await press('book');await press('page:1');await press('page:2');await back();
 assert.equal(await view(),'home');
 await press('launch');
 assert.equal(await view(),'flight');
 await advance(23);
 if(handheld){
   const {width,height}=page.viewportSize();
   await move(width*.58,height*.6);
   await advance(8);
   await move(width*.55,height*.39);
   await advance(12);
   if(mode==='mouse'){
     await page.mouse.down({button:'right'});await advance(3);await page.mouse.up({button:'right'});
   }else{
     const {x,y}=await d.visible('[data-hold=pull]');
     await move(x,y);await advance(4);
   }
 }else{
   await hold('down');await advance(9);await hold('down',false);
   await hold('up');await advance(11);await hold('up',false);
   await hold('pull');await advance(3);await hold('pull',false);
 }
 if(mode==='pad'){
   await page.evaluate(()=>{const r=window.rehearsal;r.pad.axes[0]=.7;r.pad.axes[1]=-.4;r.step(17,4);r.pad.axes.fill(0);r.pad.connected=false;r.step()});
   assert.equal(await view(),'pause','pad loss must suspend');
   await connect();
 }else await pause();
 assert.equal(await view(),'pause');
 const t=await read();
 assert.ok(t[L.REELS]>=1,'Pull responded');
 assert.ok(t[L.TIME]>0&&t[L.Y]>35,'manual steering');
 await advance(15,125);
 assert.equal((await read())[L.TIME],t[L.TIME]);
 await press('settings');
 for(const key of [...(manual?[]:['guide','wide']),...(handheld?['latch']:[]),'economy'])await press('toggle:'+key);
 await press('toggle:slow');await press('toggle:slow');
 await back();await press('resume');
 assert.equal(await view(),'flight');
 await advance(3);
}
// A separate pilot watches positions in the displayed scene, then acts through
// Playwright. No guided flight, enlarged targets, auto pull or commands to the
// model. The only injected listener reads coordinates after the actual draw.
async function track(page) {
 await page.evaluate(async()=>{
    const {Scene}=await import('./scene.js');
    const paint=Scene.prototype.draw;
    Scene.prototype.draw=function(...args){
      paint.apply(this,args);
      if(document.body.dataset.view==='flight')window.rehearsal.frame={s:this.engine.capture(),p:this.projection()};
    };
 });
}
async function steer(d,ch,forecast){
 const {page,advance,hold,mode,move,view}=d;
 const point=mode==='touch'||mode==='mouse';
 const prefs=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slots.preferences);
 assert.ok(!prefs.guide&&!prefs.sling&&!prefs.wide&&!prefs.slow);
 let phase=await advance(4),dir=0,tug=false,ride=false,frames=0;
 while(phase==='flight'&&frames++<455){
   const {s,p}=await page.evaluate(()=>window.rehearsal.frame);
   const skip=forecast||(ch===12&&s[L.X]<3300)||(ch===16&&s[L.PEAK]<730);
   if(ride!==skip){ride=skip;await hold('ride',ride);}
   const pull=ch===20?s[L.EYE]>=3:ch===18?s[L.LINK]>.1||s[L.GUST]>0:s[L.TIME]>.94;
   if(pull!==tug){tug=pull;await hold('pull',tug);}
   const {aim}=target(s,ch,skip);
   if(point){
     const y=aim+Math.sin(frames*2.85)*3.2;
     await move(p.w*.54,p.base-y*p.sy);
   }else{
     const delta=aim-s[L.Y]-s[L.VY]*.13;
     const steer=Math.abs(delta)>6?Math.sign(delta):0;
     if(steer!==dir){
       if(dir)await hold(dir>0?'up':'down',false);
       if(steer)await hold(steer>0?'up':'down');
       dir=steer;
     }
   }
   phase=await advance(point?3:2,100);
 }
 if(!point){
    if(tug)await hold('pull',false);
    if(ride)await hold('ride',false);
    if(dir)await hold(dir>0?'up':'down',false);
 }
 if(await view()==='flight')throw Error('Unexpectedly long flight on '+ch);
}
async function fly(d,ch,forecast=false){
 if(manual)await steer(d,ch,forecast);
 else await guided(d,ch,forecast);
 if(await d.view()==='crossing')await d.advance(32,125);
 if(await d.view()==='chapter'){
   await d.press('listen');await d.press('receipt');
 }
 assert.ok(['receipt','choice'].includes(await d.view()),'flight ended on '+await d.view());
}
async function guided(d,ch,forecast=false){
 const {view,hold,advance,page,mode}=d;
 await advance(3);
 if(ch!==20)await hold('pull');
 let ride=ch===12||ch===16||forecast;
 if(ride)await hold('ride');
 let last=ch!==20;
 let phase='flight',seconds=0;
 for(;seconds<76&&phase==='flight';seconds+=1){
    // Only scheduler timestamps are accelerated. The same 120 Hz fixed steps
    // and real DOM input events are used as in a foreground browser session.
    phase=await advance(8,125);
    if(phase!=='flight')break;
    if(ride&&!forecast&&seconds>=35){await hold('ride',false);ride=false;}
    if(!last){
      const msg=await page.locator('#prompt').textContent();
      if(msg.includes('last seal')||msg.includes('Open the eye')){
         await hold('pull');last=true;
      }
    }
 }
 if(mode==='keys'||mode==='pad'){
   if(last)await hold('pull',false);
   if(ride)await hold('ride',false);
 }
 if(await view()==='flight'){
   throw Error('Missed an expected landing on goal '+ch+' ('+await page.locator('#prompt').textContent()+')');
 }
}
async function buyPatch(d,id,first){
 const {view,press,read,back}=d;
 if(first)await press('shop');
 assert.equal(await view(),'shop');
 await press('branch:'+Math.floor(id/10));
 await press('node:'+id);
 await press('buy');
 const saved=await read();
 assert.ok(saved[L.LEVELS+id]===1,'purchase '+id);
}
const order=[0,30,20,10,2,12,80,40,50,70,71,72,60,61,63,15,51,45,4,22,5,42,56,24];
export async function campaign(d){
 const {mode,view,press,advance,page,read,errors}=d;
 const verifier=await load();
 if(manual)await track(page);
 await cockpit(d);
 let chapter=0,count=0;
 let paid=0;
 const routes=new Set(),goals=new Set();
 while(count++<91){
   await fly(d,chapter);
   const s=await read();
   routes.add(s[L.START_ROUTE]);goals.add(chapter);
   assert.ok(s[L.CHAPTER]>=chapter&&s[L.CHAPTER]<=chapter+1);
   chapter=s[L.CHAPTER];
   log(mode,count,'goal',chapter,'progress',s[L.PROGRESS],'time',s[L.TIME].toFixed(1),'rain',s[L.RAIN]);
   if(await view()==='choice')break;
   verifier.s.set(s);
   const id=order.find(i=>verifier.quote(i,1)===0);
   if(id!==undefined){
     await buyPatch(d,id,true);paid++;
     if(id===0){
       await press('refund');await press('unpick');
       assert.equal((await read())[L.RAIN],s[L.RAIN]);
       await buyPatch(d,0,false);
     }
   }
   await press('launch');
   assert.equal(await view(),'flight');
   assert.deepEqual(errors,[]);
 }
 assert.equal(chapter,21);assert.equal(routes.size,5);assert.equal(goals.size,21);
 assert.ok(paid>=12);
 assert.equal(await view(),'choice');
 const ending=mode==='touch'?1:mode==='mouse'?3:2;
 await press('end:'+ending);assert.equal(await view(),'epilogue');
 await press('credits');assert.equal(await view(),'credits');
 await press('afterrain');assert.equal(await view(),'routes');
 await press('weather:1');await press('seed:1');await press('wing:2');
 await press('fly-route');assert.equal(await view(),'flight');
 await fly(d,21,true);
 const after=await read();
 assert.equal(after[L.ENDING],ending);assert.equal(after[L.ENTRIES],1);
 assert.equal(after[L.SEED],1732);assert.equal(after[L.WEATHER],1);
 assert.ok(after[L.MEDAL]>=1);
 await press('postmarks');await press('ribbon:2');await press('back');
 assert.equal((await read())[L.RIBBON],2);
 await press('routes');await press('redirect');await press('end:'+(ending%3+1));
 assert.equal((await read())[L.ENDING],ending%3+1);
 await press('select');assert.equal(await view(),'home');
 assert.deepEqual(errors,[]);
 return {flights:count,purchases:paid,routes:routes.size,goals:goals.size,stamp:after[L.MEDAL],rain:after[L.TOTAL]};
}

export async function testPilot(browser,url,settings){
 const d=await newPage(browser,url,settings);
 try{
   const result=await campaign(d);
   console.log([settings.mode,settings.width,settings.height].join('/'),result);
 }catch(e){
   console.log('Failure',settings,d.errors);
   const state=await d.page.evaluate(()=>[document.body.dataset.view,document.activeElement?.dataset.act,document.body.innerText.slice(0,380)]);
   console.log(state);await d.image('.work/failures',settings.mode+'-'+settings.width);
   throw e;
 }finally{await d.page.close();}
}
export const devices={
 keys:{mode:'keys',width:1440,height:900},
 mouse:{mode:'mouse',width:1280,height:720},
 pad:{mode:'pad',width:1366,height:768},
 phone:{mode:'touch',width:390,height:844},
 tablet:{mode:'touch',width:1024,height:768},
 landscape:{mode:'touch',width:844,height:390}
};
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const server=process.env.SITE?null:await serve();
 const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
 console.log(manual?'Manual steering through controls':'Steering assists after initial input');
 const browser=await start(process.env.BROWSER||'chrome');
 try{
    const names=process.argv.length>2?process.argv.slice(2):Object.keys(devices);
    for(const name of names)await testPilot(browser,url,devices[name]);
 }finally{await browser.close();server?.close();}
}
