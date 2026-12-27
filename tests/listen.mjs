// Listen to the actual game mix in Chromium. Record only the application's
// Web Audio master bus. This never opens a microphone or records other apps.
import {start} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve(),browser=await start();
const base=process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/';
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   const play=AudioBufferSourceNode.prototype.start;
   const session=window.listening={started:[],chunks:[],captions:[]};
   AudioNode.prototype.connect=function(...args){
     if(args[0] instanceof AudioDestinationNode&&!session.recording){
       const ctx=this.context;
       const out=ctx.createMediaStreamDestination();
       connect.call(this,out);
       const rec=new MediaRecorder(out.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
       rec.ondataavailable=e=>session.chunks.push(e.data);
       session.recording=rec;
       session.master=this;
       session.context=ctx;
       rec.start();
     }
     return connect.apply(this,args);
   };
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer)session.started.push([+this.context.currentTime.toFixed(2),+this.buffer.duration.toFixed(2),this.loop]);
     return play.apply(this,args);
   };
   document.addEventListener('DOMContentLoaded',()=>{
     const track=document.getElementById('captions');
     new MutationObserver(()=>{if(track.textContent)session.captions.push(track.textContent);}).observe(track,{childList:true});
   });
 });
 await page.goto(base+'play/');
 const act=k=>page.locator('[data-act="'+k+'"]').first().click();
 await page.locator('.ticket').waitFor();
 assert.equal(await page.evaluate(()=>!!window.listening.recording),false);
 await act('settings');await act('toggle:guide');await act('toggle:wide');await act('back');
 await page.waitForTimeout(1450);
 await act('launch');
 await page.waitForTimeout(1710);
 await page.keyboard.down('Space');
 await page.locator('.receipt').waitFor({timeout:30000});
 await page.keyboard.up('Space');await page.waitForTimeout(4750);
 await act('shop');await act('branch:3');await act('node:30');await act('buy');
 await page.waitForTimeout(6070);await act('home');
 await act('mute');await page.waitForTimeout(500);
 assert.ok(await page.evaluate(()=>window.listening.master.gain.value<.001));
 await act('mute');await page.waitForTimeout(500);
 assert.ok(await page.evaluate(()=>window.listening.master.gain.value>.8));
 const result=await page.evaluate(async()=>{
   const {recording,chunks,started,captions}=window.listening;
   await new Promise(r=>{recording.onstop=r;recording.stop();});
   const bytes=await new Blob(chunks).arrayBuffer();
   const a=new Uint8Array(bytes);
   const bits=[];
   for(let k=0;k<a.length;k+=24000)bits.push(btoa(String.fromCharCode(...a.subarray(k,k+24000))));
   return {started,captions,bits};
 });
 mkdirSync('.work',{recursive:true});
 writeFileSync('.work/playthrough.webm',Buffer.concat(result.bits.map(k=>Buffer.from(k,'base64'))));
 console.log('Real time Web Audio, loops:',result.started.filter(a=>a[2]),'one-shots:',result.started.filter(a=>!a[2]).length,'speech:',result.captions);
 assert.ok(result.captions.some(a=>a.includes('Pip')));
 assert.ok(result.captions.some(a=>a.includes('Bram')));
 assert.ok(result.started.filter(a=>a[2]).length>=3);
 assert.ok(result.started.length>25);
 assert.deepEqual(errors,[]);
}finally{await browser.close();server?.close();}
