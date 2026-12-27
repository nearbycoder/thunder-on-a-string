// Fresh Chrome contexts. Throttle the HTTP connection, not the host CPU.
// Measure navigation to a working launch button, then let requests settle.
import {start} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start();
const late=['orchard','shoal','stormsky','oculus','bloom','post','friends','quilt'];
async function first(saveData){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
 try{
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{
     offline:false,latency:80,downloadThroughput:750000,uploadThroughput:200000,connectionType:'cellular4g'
   });
   await page.addInitScript(save=>{
     if(navigator.connection)Object.defineProperty(navigator.connection,'saveData',{value:save});
     const observe=new MutationObserver(()=>{
       if(!document.querySelector('[data-act=launch]'))return;
       window.appeared=performance.now();observe.disconnect();
     });
     observe.observe(document,{subtree:true,childList:true});
   },saveData);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('[data-act=launch]').waitFor();
   await page.waitForLoadState('networkidle');
   const result=await page.evaluate(()=>{
     const items=performance.getEntries().filter(r=>r.entryType==='resource'||r.entryType==='navigation');
     const bytes=items.reduce((n,r)=>n+r.transferSize,0);
     const art=items.filter(r=>r.name.includes('/art/')).map(r=>r.name.split('/').pop().split('.')[0]);
     return {saveData:navigator.connection?.saveData,readyMs:Math.round(window.appeared),
       MiB:+(bytes/1048576).toFixed(3),requests:items.length,art};
   });
   console.log('Cold launch · 390 × 844, 6 Mbps, 80 ms',result);
   assert.equal(result.saveData,saveData);
   await page.locator('[data-act=launch]').tap();
   await page.locator('.instrument').waitFor({state:'attached'});
   await page.waitForFunction(()=>Number(document.querySelector('[data-value=haul]').textContent)>0);
   await page.locator('[data-act=pause]').tap();
   await page.locator('body[data-view=pause]').waitFor();
   assert.deepEqual(result.art.filter(k=>late.includes(k)),[]);
   assert.ok(result.MiB<2,'Mobile opening transfer should stay under 2 MiB');
 }finally{await page.close();}
}
try{await first(true);await first(false);}finally{await browser.close();server?.close();}
