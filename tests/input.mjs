// Browser-dispatched gestures, analog triggers and scrolling on a small screen.
// Two-finger contacts use the Chrome DevTools touch emulator.
import assert from 'node:assert/strict';
import {start,newPage} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import * as L from '../docs/play/layout.js';
const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start();
async function touch(){
 const d=await newPage(browser,url,{mode:'touch',width:390,height:844,scale:2});
 const {page,press,advance,visible,read}=d;
 const cdp=await page.context().newCDPSession(page);
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const finger=async (action,id)=>({...await visible('[data-hold="'+action+'"]'),id});
 const pressed=()=>page.locator('.pressed[data-hold]').evaluateAll(els=>els.map(el=>el.dataset.hold).sort());
 await press('settings');
 await send('touchStart',[{x:139,y:640,id:1}]);
 for(let i=1;i<=8;i++)await send('touchMove',[{x:139,y:640-i*44,id:1}]);
 await send('touchEnd',[]);
 await page.waitForFunction(()=>document.querySelector('.panel-body').scrollTop>100,null,{polling:30,timeout:3000});
 await press('back');await press('launch');await advance(20);
 const up=await finger('up',1),pull=await finger('pull',2);
 await send('touchStart',[up]);await advance(4);
 assert.deepEqual(await pressed(),['up']);
 await send('touchStart',[up,pull]);await advance(9);
 assert.deepEqual(await pressed(),['pull','up']);
 await send('touchEnd',[]);await advance(5);
 assert.deepEqual(await pressed(),[]);
 const dive=await finger('down',3);
 await send('touchStart',[dive]);await advance(10);assert.deepEqual(await pressed(),['down']);
 await send('touchCancel',[]);await advance(4);assert.deepEqual(await pressed(),[]);
 await press('pause');assert.equal((await read())[L.REELS],1);
 assert.deepEqual(d.errors,[]);await page.close();
 console.log('Emulated two-finger Rise and Pull, release, touch cancellation and scrolling passed.');
}
async function keys(){
 const d=await newPage(browser,url,{mode:'keys',width:568,height:320});
 const {page,press}=d;
 await press('book');
 const y=()=>page.locator('.panel-body').evaluate(el=>el.scrollTop);
 await page.keyboard.press('Home');assert.equal(await y(),0);
 await page.keyboard.press('PageDown');assert.ok(await y()>0);
 await page.keyboard.press('PageUp');assert.equal(await y(),0);
 await page.keyboard.press('End');assert.ok(await y()>100);
 await d.back();await press('launch');
 await page.keyboard.press('m');
 assert.equal(await page.locator('#toast').textContent(),'Muted');
 await page.keyboard.press('p');assert.equal(await d.view(),'pause');
 await press('resume');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 assert.equal(await d.view(),'pause');
 assert.deepEqual(d.errors,[]);await page.close();
 console.log('Compact keyboard scroll, mute, P and blur pause passed.');
}
async function pad(){
 const d=await newPage(browser,url,{mode:'pad',width:844,height:390});
 const {page,press,advance,read}=d;
 await d.connect();await press('book');
 await page.evaluate(()=>{const r=window.rehearsal;r.pad.axes[3]=.92;r.step(17,20);r.pad.axes[3]=0;});
 assert.ok(await page.locator('.panel-body').evaluate(el=>el.scrollTop)>120);
 await d.back();await press('launch');await advance(12);
 const trigger=v=>page.evaluate(pressure=>{
   const r=window.rehearsal;
   r.pad.buttons[7]={value:pressure,pressed:false,touched:pressure>0};
   r.step(1000/60,6);
 },v);
 await trigger(.15);assert.equal(await page.locator('[data-hold=pull].pressed').count(),0);
 await trigger(.75);assert.equal(await page.locator('[data-hold=pull].pressed').count(),1);
 await trigger(0);await d.pause();
 assert.equal((await read())[L.REELS],1);
 assert.deepEqual(d.errors,[]);await page.close();
 console.log('Simulated standard controller scroll, partial trigger and pause passed.');
}
try{await touch();await keys();await pad();}finally{await browser.close();server?.close();}
