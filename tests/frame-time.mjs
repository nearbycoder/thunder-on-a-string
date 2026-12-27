// An actual wall-clock check, separate from deterministic input replays.
// Times describe this browser and machine, not a handset performance claim.
import {start,newPage} from './driver.mjs';
import {book} from '../production/session.mjs';
import {serve} from '../tools/serve.mjs';
import {slots,preferences,envelope} from '../docs/play/save.js';
import assert from 'node:assert/strict';
const server=process.env.SITE?null:await serve();
const base=process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/';
const browser=await start(process.env.BROWSER||'chrome'),library=await book();
try{
 for(const [scene,width,height,scale,eco] of [['title',1440,900,1,false],['storm',1920,1080,1,false],['after',390,844,2,false],['diver',844,390,3,true]]){
   const initial={[slots.live]:envelope(library[scene]),[slots.preferences]:JSON.stringify({...preferences(),guide:true,mute:true,economy:eco})};
   const d=await newPage(browser,base+'play/',{mode:scale>1?'touch':'mouse',width,height,scale,initial,reduced:false,fast:false});
   const {page}=d;
   try{
     await page.evaluate(async()=>{
       const {Scene}=await import('./scene.js');
       const {TIME}=await import('./layout.js');
       const draw=Scene.prototype.draw;
       const log=window.survey={interval:[],cost:[],start:0,end:0};
       Scene.prototype.draw=function(...args){
          const t=performance.now();
          draw.apply(this,args);
          if(document.body.dataset.view!=='flight')return;
          if(log.start===0)log.start=t;
          if(t-log.start>750){log.interval.push(t-log.end);log.cost.push(performance.now()-t);}
          log.end=t;log.time=this.engine.s[TIME];
       };
     });
     await page.locator('[data-act="launch"]').first().click();
     await page.keyboard.down('Space');await page.waitForTimeout(5200);await page.keyboard.up('Space');
     const {interval,cost,start,end,time}=await page.evaluate(()=>window.survey);
     const value=a=>Number(a.toFixed(2));
     const p95=a=>value(a.sort((a,b)=>a-b)[Math.floor(a.length*.95)]);
     const fps=value(1000*interval.length/interval.reduce((x,y)=>x+y,0));
     console.log({scene,width,height,scale,eco,fps,gap95Ms:p95(interval),paint95Ms:p95(cost),seconds:value((end-start)/1000),air:value(time)});
     assert.ok(interval.length>=45,'too few rendered frames');
     assert.ok(Math.abs(time-(end-start)/1000)<.5,'clock drift');
     assert.deepEqual(d.errors,[]);
   }finally{await page.close();}
 }
}finally{await browser.close();server?.close();}
