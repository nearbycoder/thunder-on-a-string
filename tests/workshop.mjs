// Regression checks for postgame navigation at the 90th stitch. No grants.
// The starting checkpoint is built by playing to the end and flying forecasts.
import {start,newPage} from './driver.mjs';
import {book} from '../production/session.mjs';
import {load} from './flights.mjs';
import {serve} from '../tools/serve.mjs';
import {slots,envelope,preferences} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve(),browser=await start(process.env.BROWSER||'chrome');
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const {after}=await book();
const model=await load();model.s.set(after);
for(let j=0;j<90;j++)assert.ok(model.owned(j));
const initial={[slots.live]:envelope(after),[slots.preferences]:JSON.stringify({...preferences(true),mute:true})};
const sizes=[['keys',1536,864],['mouse',1100,680],['pad',1024,768],['touch',390,844],['touch',320,568],['touch',568,320]];
try{
 for(const [mode,width,height] of sizes){
  const d=await newPage(browser,url,{mode,width,height,initial});
  const {page,press,view,read}=d;
  try{
   if(mode==='pad')await d.connect();
   await press('shop');assert.equal(await view(),'shop');
   const choice=await page.locator('.details h3').innerText();assert.equal(choice,'Spool mastery');
   const train=await page.locator('.bundle').getAttribute('data-act');
   assert.equal(train,'train:'+model.quote(90,6));
   if(process.env.SHOTS)await d.image('.work/look/late',mode+width);
   await press(train);
   const s=await read();
   assert.equal(s[L.REPEAT],model.quote(90,6));
   assert.ok(s[L.RAIN]>=after[L.RAIN]-model.quote(90,7));
   await press('branch:8');
   await press('node:98');
   assert.equal(await page.locator('.details h3').innerText(),'Harbor mastery');
   await press('buy');
   assert.equal((await read())[L.REPEAT+8],1);
   await press('refund');await press('unpick');
   assert.equal((await read())[L.REPEAT+8],0);
   await press('branch:5');
   await press('refund');await press('unpick');
   assert.equal((await read())[L.WING],0);
   await press('node:59');
   assert.match(await page.locator('.need').innerText(),/Sew/);
   await press('launch');await d.advance(15);await d.pause();
   assert.equal((await read())[L.WING],0);
   assert.deepEqual(d.errors,[]);
   console.log(mode,width,'mastery, single, batch, respec, launch OK');
  }catch(e){console.error(mode,width,d.errors);await d.image('.work/failures','late-'+mode+width);throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();server?.close();}
