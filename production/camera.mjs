// Capture from a normal game tab. We drive its frame clock at 60 fps and
// photograph each step, so encoder speed cannot drop or duplicate frames.
// No renderer, artwork, game rules, HUD or input handling is replaced.
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {serve} from '../tools/serve.mjs';
import {start} from '../tests/driver.mjs';
import {book,set,launch,legalFlight} from './session.mjs';

export const folder='.work/movie';
export const rate=60;
export async function studio(callback){
 const [library,browser,server]=await Promise.all([book(),start(),serve()]);
 const url='http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/play/';
 const open=async(name,scale=1,extra={})=>{
   const d=await set(browser,url,library,name,{width:1280,height:720,scale,...extra});
   const cdp=await d.page.context().newCDPSession(d.page);
   const grab=async(path)=>{
     const clip={x:0,y:0,...d.page.viewportSize(),scale};
     const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:98,fromSurface:true,captureBeyondViewport:false,clip});
     writeFileSync(path,Buffer.from(data,'base64'));
   };
   await d.page.evaluate(async()=>{
      const {Sound}=await import('./audio.js');
      const r=window.rehearsal;r.log=[];r.frame=0;
      const fx=Sound.prototype.fx;
      Sound.prototype.fx=function(name,gain=.7,pitch=1){
        r.log.push({frame:r.frame,name,gain,pitch});
        return fx.call(this,name,gain,pitch);
      };
      // Wall time during a capture varies by machine. Step timeouts and
      // Web Animations on the same clock as requestAnimationFrame.
      let id=100000;
      const timers=new Map(),animations=new WeakMap(),cancel=window.clearTimeout;
      window.setTimeout=(fn,ms,...args)=>{
        timers.set(++id,{at:r.frame+(ms||0)*.06,fn,args});
        return id;
      };
      window.clearTimeout=(i)=>{if(!timers.delete(i))cancel(i);};
      const step=r.step;
      r.step=(ms,n=1)=>{
        for(let k=0;k<n;k++){
          r.frame++;
          for(const [i,o] of timers)if(r.frame>=o.at){timers.delete(i);o.fn(...o.args);}
          step(ms,1);
          for(const a of document.getAnimations()){
            if(!animations.has(a)){a.pause();animations.set(a,r.frame-1);}
            a.currentTime=(r.frame-animations.get(a))*1000/60;
            if(a.currentTime>=a.effect.getComputedTiming().endTime)a.finish();
          }
        }
        return document.body.dataset.view;
      };
   });
   const finish=async()=>{
     const cues=await d.page.evaluate(()=>window.rehearsal.log);
     assert.deepEqual(d.errors,[]);
     await d.page.close();
     return cues;
   };
   return {...d,grab,finish};
 };
 try{await callback(open);}finally{await browser.close();server.close();}
}

export async function record(open,shot,{scale=1.5,proof=false}={}){
 const {name,scene,from=0,frames,actions={},prepare,play=true,pull=true,ride=false}=shot;
 const path=folder+'/'+name;mkdirSync(path,{recursive:true});
 const d=await open(scene,scale,shot.options);
 if(prepare)await prepare(d);
 if(play)await launch(d,pull,ride);
 const start=await d.page.evaluate(()=>window.rehearsal.frame);
 if(from)await legalFlight(d,from);
 const now=Date.now();
 let view;
 for(let j=0;j<frames;j++){
   if(actions[j])await actions[j](d);
   view=await legalFlight(d,1);
   if(!proof||j%30===0||j===frames-1)await d.grab(path+'/'+String(j).padStart(5,'0')+'.jpg');
 }
 const log=(await d.finish()).map(c=>({...c,frame:c.frame-start-from})).filter(c=>c.frame>=0&&c.frame<frames);
 writeFileSync(path+'/cues.json',JSON.stringify(log,null,1)+'\n');
 console.log(name, frames+' frames',((Date.now()-now)*.001).toFixed(1)+'s',view,log.length+' sound events');
 return log;
}
