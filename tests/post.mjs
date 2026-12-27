import {start,newPage} from './driver.mjs';
import {book} from '../production/session.mjs';
import {serve} from '../tools/serve.mjs';
import {envelope,slots,preferences} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';
import assert from 'node:assert/strict';
const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start(process.env.BROWSER||'chrome');
const {after}=await book();
const devices=[['keys',1440,900],['touch',390,844],['mouse',1280,720],['touch',320,568],['pad',1366,768],['touch',568,320],['touch',768,1024]];
try{
 for(const [mode,width,height] of devices){
   if(process.argv[2]&&!process.argv.slice(2).includes(String(width)))continue;
   const initial={[slots.live]:envelope(after),[slots.preferences]:JSON.stringify({...preferences(),guide:true,latch:true,mute:true})};
   const d=await newPage(browser,url,{mode,width,height,initial,reduced:false});
   const {page,press,view,read,back,advance,hold}=d;
   const shot=async id=>{
     if(!process.env.SHOTS)return;
     await page.evaluate(()=>{for(const a of document.getAnimations())if(a.effect.getTiming().iterations===1)a.finish();});
     await d.image('.work/look/mail',mode+width+'-'+id);
   };
   const check=async name=>{
     assert.equal(await view(),name);
     const scroll=await page.evaluate(()=>[...document.querySelectorAll('.panel,.panel-body,.mail-layout,.parcel,.panel footer,.post-side')].filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>e.className));
     assert.deepEqual(scroll,[],'horizontal overflow in '+name+' at '+width);
   };
   try{
     await page.waitForLoadState('networkidle');
     if(mode==='pad')await d.connect();
     await press('routes');
     const wing=mode==='mouse'?0:after[L.WING];
     if(wing!==after[L.WING])await press('wing:'+wing);
     await press('post');await check('post');
     await shot('index');
     for(let i=0;i<6;i++){
       await press('post-stop:'+i);
       assert.equal(await page.locator('[data-act="post-stop:'+i+'"]').getAttribute('aria-pressed'),'true');
       await press('dispatch:'+i);await check('flight');
       assert.equal((await read())[L.WING],wing,'Mail uses the kite selected in Routes');
       await hold('pull');await advance(38);
       if(i===5)await shot('approach');
       await advance(95);
       if(i===0){
         await d.pause();const s=await read();assert.equal(s[L.CARRY],1);
         await page.reload();await d.loaded();await check('pause');
         assert.equal((await read())[L.CARRY],1);
         if(mode==='pad')await d.connect();
         await press('resume');await hold('pull');
       }
       if(i===5){await advance(89);await shot('carry');}
       await advance(390,125);await check('receipt');
       if(['pad','keys'].includes(mode))await hold('pull',false);
       const s=await read();
       assert.equal(s[L.MAILED],4);assert.equal(s[L.POST_SKY],i);
       assert.equal(s[L.REPLIES],i+1);assert.equal(s[L.NEW_REPLY],1);
       assert.equal(s[L.MAIL_TOTAL],4*(i+1));
       assert.equal(s[L.ENTRIES],after[L.ENTRIES]);
       assert.equal(s[L.SKY_SCORE],after[L.SKY_SCORE]);
       if(i===5)await shot('return');
       await press('post:'+i);
       await check('post');
     }
     assert.equal((await read())[L.PIN],1);
     await shot('badge');
     await press('wear-pin');assert.equal((await read())[L.PIN],0);
     await press('wear-pin');assert.equal((await read())[L.PIN],1);
     await back();await press('home');await advance(34);await shot('home');
     await press('launch');await advance(12);await d.pause();
     assert.equal((await read())[L.POST],0);
     assert.deepEqual(d.errors,[]);
     console.log(mode,width,'six routes, 24 letters, resume, pin and forecast return OK');
   }catch(err){console.error(mode,width,d.errors);await d.image('.work/failures','post'+width);throw err;}
   finally{await page.close();}
 }
}finally{await browser.close();server?.close();}
