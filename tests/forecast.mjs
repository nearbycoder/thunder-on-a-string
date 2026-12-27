import {start,newPage} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import {load,story,end} from './flights.mjs';
import {forecastLink} from '../docs/play/forecast.js';
import {envelope,slots} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start(process.env.BROWSER||'chrome');
const e=await load();story(e);end(e,1);
const state=e.capture();
const code=forecastLink(url,4,345298);
const devices=[['mouse',1300,860],['touch',390,844],['keys',1160,700],['pad',1024,768],['touch',320,568],['touch',568,320]];
try{
 for(const [mode,width,height] of devices){
   const initial={[slots.live]:envelope(state)};
   const d=await newPage(browser,code,{mode,width,height,initial});
   const {page,press,view,read,back}=d;
   try{
     if(mode==='pad')await d.connect();
     assert.equal(await view(),'inbox');
     assert.match(await page.locator('.weather-letter').innerText(),/Honey rain/);
     assert.equal((await read())[L.SEED],state[L.SEED]);
     if(process.env.SHOTS)await d.image('.work/look/post',mode+width+'-inbox');
     await back();assert.equal(page.url(),url);
     assert.equal((await read())[L.WEATHER],state[L.WEATHER]);
     assert.equal((await read())[L.SEED],state[L.SEED]);
     await page.goto(code);
     await page.waitForFunction(()=>document.body.dataset.view==='inbox',null,{polling:30});
     await d.advance(2);
     await press('open-sky');assert.equal(await view(),'routes');
     assert.equal(page.url(),url);
     assert.equal((await read())[L.WEATHER],4);assert.equal((await read())[L.SEED],345298);
     assert.equal((await read())[L.RUNS],state[L.RUNS]);
     await press('wing:1');
     if(process.env.SHOTS)await d.image('.work/look/post',mode+width+'-routes');
     await press('share');assert.equal(await view(),'share');
     assert.equal(await page.locator('#permalink').inputValue(),code);
     // Simulate supported & restricted clipboard APIs without touching the OS.
     const allowed=mode==='keys'||mode==='mouse';
     await page.evaluate(ok=>Object.defineProperty(navigator,'clipboard',{value:ok?{writeText:async s=>{window.received=s;}}:undefined}),allowed);
     if(process.env.SHOTS)await d.image('.work/look/post',mode+width+'-share');
     await press('copy');
     if(allowed)assert.equal(await page.evaluate(()=>window.received),code);
     else assert.equal(await page.locator('#permalink').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),code);
     await back();assert.equal(await view(),'routes');
     assert.equal(await page.locator('[data-act="wing:1"]').getAttribute('aria-pressed'),'true');
     await press('fly-route');await d.advance(64,120);await d.pause();
     const mid=await read();assert.equal(mid[L.FLIGHT_SEED],345298);
     await press('land');await press('share:last');
     assert.equal(await page.locator('#permalink').inputValue(),code);
     await back();assert.equal(await view(),'receipt');
     assert.deepEqual(d.errors,[]);
     console.log(mode,width,'forecast link, saved route, copy, fly, share receipt OK');
   }finally{await page.close();}
 }
 const locked=await newPage(browser,code);
 assert.equal(await locked.view(),'home');
 await locked.press('launch');assert.equal((await locked.read())[L.ROUTE],0);
 await locked.page.close();
 assert.ok(e.cmd(1));
 const pause=await newPage(browser,code,{initial:{[slots.live]:envelope(e.capture())}});
 assert.equal(await pause.view(),'pause');
 assert.equal((await pause.read())[L.SEED],state[L.SEED]);
 await pause.press('land');assert.equal(await pause.view(),'inbox');
 await pause.back();assert.equal(await pause.view(),'receipt');
 await pause.page.close();
 console.log('New save and mid-flight links kept intact.');
}finally{await browser.close();server?.close();}
