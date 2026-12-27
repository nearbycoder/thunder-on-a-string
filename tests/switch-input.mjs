// Use an actual browser click or touch for the first pointer action after
// simulating a connected standard controller. Keep the controller attached.
import {start,newPage} from './driver.mjs';
import {serve} from '../tools/serve.mjs';
import assert from 'node:assert/strict';
import * as L from '../docs/play/layout.js';
const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start(process.env.BROWSER||'chrome');
async function swap(mode,width,height){
 const d=await newPage(browser,url,{mode,width,height});
 const {page,advance,press,ctrl,view,read}=d;
 try{
   await press('launch');await advance(10);
   await d.connect();
   await ctrl(9);assert.equal(await view(),'pause');
   await ctrl(9);assert.equal(await view(),'flight');
   await advance(8);
   assert.equal(await page.locator('.instrument').getAttribute('data-pad'),'pad');
   await press('pause');
   assert.equal(await view(),'pause','First '+mode+' activation after gamepad Start');
   assert.equal(await page.evaluate(()=>navigator.getGamepads()[0].connected),true);
   await press('resume');await advance(8);
   await ctrl(2);
   const pause=await page.locator('[data-act=pause]').elementHandle();
   await ctrl(13,true);
   await page.keyboard.down('ArrowUp');await ctrl(13,false);await advance(5);await page.keyboard.up('ArrowUp');await advance(5);
   assert.equal(await page.locator('[data-hold=down]').getAttribute('aria-pressed'),'false','No stuck controller direction');
   assert.ok(await pause.evaluate(b=>b.isConnected),'Pause retained during hint change');
   await ctrl(2);
   const pull=await page.locator('[data-hold=pull]').elementHandle();
   await d.hold('pull');await advance(5);
   assert.ok(await pull.evaluate(b=>b.isConnected),'Pull retained during hint change');
   assert.equal(await page.locator('.instrument').getAttribute('data-pad'),mode==='touch'?'touch':'keys');
   await press('pause');
   assert.equal((await read())[L.REELS],1);
   assert.deepEqual(d.errors,[]);
   console.log(mode,width,'· Start, resume, first pointer Pause and first pointer Pull passed.');
 }finally{await page.close();}
}
async function receipt(){
 const {page,press,connect,ctrl,view,errors}=await newPage(browser,url,{width:1280,height:720,mode:'pad'});
 try{
   await connect();await press('launch');
   // The pad has been neutral for the whole flight. Activate the default
   // button on the very first frame of the return. No release is pending.
   const initial=await page.evaluate(()=>{
     for(let i=0;i<300&&document.body.dataset.view!=='receipt';i++)window.rehearsal.step(125);
     return [document.body.dataset.view,document.activeElement.dataset.act];
   });
   assert.deepEqual(initial,['receipt','shop']);
   await ctrl(0);assert.equal(await view(),'shop','First input after a neutral landing');
   await press('launch');await ctrl(0,true);
   const held=await page.evaluate(()=>{
     const r=window.rehearsal;
     for(let i=0;i<300&&document.body.dataset.view!=='receipt';i++)r.step(125);
     r.step(17,10);
     return document.body.dataset.view;
   });
   assert.equal(held,'receipt','A held Pull must not activate the next menu');
   await ctrl(0,false);assert.equal(await view(),'receipt');
   await ctrl(0);assert.equal(await view(),'flight','Fly again after release');
   assert.deepEqual(errors,[]);
   console.log('Immediate controller selection on a neutral landing, held Pull and release passed.');
 }finally{await page.close();}
}
async function activation(){
 const {page,press,advance,read,errors}=await newPage(browser,url,{width:568,height:320,mode:'keys'});
 try{
   await press('shop');await press('branch:5');
   const pane=page.locator('.details');
   let reached=false;
   for(let i=0;i<36&&!reached;i++){
     await page.keyboard.press('Tab');
     reached=await pane.evaluate(el=>el===document.activeElement);
   }
   assert.ok(reached,'Tab reached the preview with no enabled controls');
   await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');
   assert.ok(await pane.evaluate(el=>el.scrollTop>0));
   await page.keyboard.press('Escape');await press('launch');await advance(12);
   const click=async (name,on)=>{
     const target=page.locator('[data-hold="'+name+'"]');
     // Non-pointer activation such as a speech tool sends a single click.
     await target.evaluate(el=>el.click());await advance(5);
     assert.equal(await target.getAttribute('aria-pressed'),String(on));
   };
   await click('up',true);await click('down',true);
   assert.equal(await page.locator('[data-hold=up]').getAttribute('aria-pressed'),'false');
   await click('down',false);await click('pull',true);await click('pull',false);
   await page.keyboard.press('Escape');
   assert.equal((await read())[L.REELS],1);
   assert.deepEqual(errors,[]);
   console.log('Keyboard scrolling and single activations for Rise, Dive and Pull passed.');
 }finally{await page.close();}
}
try{
 for(const args of [['mouse',1366,768],['touch',390,844],['touch',844,390]]){
   if(!process.argv[2]||process.argv.slice(2).includes(args[0]))await swap(...args);
 }
 if(!process.argv[2]||process.argv.includes('keys'))await activation();
 if(!process.argv[2]||process.argv.includes('pad'))await receipt();
}finally{await browser.close();server?.close();}
