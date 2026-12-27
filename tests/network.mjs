// Simulate dropped transfers locally in a fresh browser. All untouched
// requests and retry responses come from the release directory.
import {start} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import {load} from './flights.mjs';
import {slots,inspect} from '../docs/play/save.js';
import * as L from '../docs/play/layout.js';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start();
const check=await load();
const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
page.setDefaultTimeout(12000);
const once=['game.wasm','bus.webp','spool.mp3','pip0.mp3'];
const hits={};
if(process.env.VERBOSE){
 page.on('console',msg=>console.log(msg.text()));
 page.on('pageerror',e=>console.log(e.message));
 page.on('requestfailed',r=>console.log(r.url(),r.failure()));
 page.on('response',r=>console.log(r.status(),r.url()));
}
let block='';
try{
 await page.addInitScript(()=>{
   window.cues=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer)window.cues.push([this.loop,this.buffer.duration]);
     return start.apply(this,args);
   };
 });
 await page.route('**/*',route=>{
   const key=new URL(route.request().url()).pathname.split('/').pop();
   hits[key]=(hits[key]||0)+1;
   if(block&&key===block||once.includes(key)&&hits[key]===1){
     if(key==='bus.webp')return route.abort('connectionreset');
     return route.fulfill({status:503,body:'Test interruption'});
   }
   return route.continue();
 });
 const read=async()=>inspect(await page.evaluate(k=>localStorage.getItem(k),slots.live),check).data;
 await page.goto(url);
 await page.locator('[data-act=launch]').tap();
 await page.waitForFunction(()=>window.cues.some(([loop,len])=>loop&&Math.abs(len-100)<.2)&&
   window.cues.some(([loop,len])=>!loop&&Math.abs(len-3.37)<.06));
 for(const name of once)assert.equal(hits[name],2,name);
 assert.ok(!hits['rooftop.mp3'],'Launching directly should load only the flight score');
 assert.ok(!hits['storm.mp3'],'First flight uses the breeze bed');
 await page.locator('[data-act=pause]').tap();
 const saved=await read();
 assert.equal(saved[L.MODE],1);
 console.log('Interrupted art, Wasm, speech and score each recovered with one retry.');
 for(const path of ['game.wasm','views.js']){
   block=path;
   const start=hits[block];
   await page.reload();
   await page.locator('#retry').waitFor();
   const button=await page.locator('#retry').boundingBox();
   assert.ok(button.x>0&&button.y>0&&button.y+button.height<320);
   assert.equal(hits[block]-start,block==='game.wasm'?2:1);
   assert.deepEqual(await read(),saved);
   block='';
   await page.locator('#retry').tap();
   await page.waitForSelector('body[data-view=pause]');
   assert.deepEqual(await read(),saved);
   console.log('Stopped '+path+' transfer, used Try again and returned to the same paused flight.');
 }
}finally{await browser.close();server?.close();}
