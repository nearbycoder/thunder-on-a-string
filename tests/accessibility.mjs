// Exercise both trailer states and the actual in-game menus. axe runs in the
// test page only. No audit code, libraries or reporting ship with the game.
import {start,newPage} from './driver.mjs';
import {book} from '../production/session.mjs';
import {serve} from '../tools/serve.mjs';
import {envelope,slots,preferences} from '../docs/play/save.js';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const script=createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const server=process.env.SITE?null:await serve();
const base=process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/';
const browser=await start();
const states=await book();
let scans=0;
const failures=new Map();
async function scan(page,name){
 if(process.env.VERBOSE)console.log('Scanning',name);
 const results=await page.evaluate(async()=>{
   await document.fonts.ready;
   const options={
     runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']},
     rules:{'label-content-name-mismatch':{enabled:true}},
     resultTypes:['violations']
   };
   const {violations}=await window.axe.run(document,options);
   return violations.flatMap(({id,impact,nodes})=>nodes.map(n=>[
     id,impact,n.target.join(' '),n.failureSummary,n.html.slice(0,170)
   ]));
 });
 scans++;
 for(const [id,impact,selector,msg,html] of results){
   const key=[id,selector,msg].join(' ');
   if(failures.has(key))continue;
   failures.set(key,name);
   console.log(name,impact,id,selector,msg,html);
 }
}
async function landing(width,height,touch){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 try{
   await page.goto(base);
   await page.locator('#wash button:visible').first().waitFor();
   await page.addScriptTag({path:script});
   await scan(page,'Home '+width);
   await page.locator('#watch').click();
   await page.locator('#cinema[open]').waitFor();
   await page.evaluate(()=>document.getElementById('movie').pause());
   const cc=page.getByRole('button',{name:'CC · English captions',exact:true});
   for(const [i,enabled] of [true,false,true].entries()){
     if(i)await cc.click();
     assert.equal(await cc.getAttribute('aria-pressed'),String(enabled));
     await scan(page,'CC '+enabled+' '+width);
   }
   await page.keyboard.press('Escape');
   for(const id of ['expand','credits']){
     await page.locator('#'+id).click();
     await page.locator('dialog[open]').waitFor();
     await scan(page,id+' '+width);
     await page.keyboard.press('Escape');
   }
 }finally{await page.close();}
}
async function gameplay(width,height,touch,checkpoint,walk){
 const initial={[slots.live]:envelope(states[checkpoint]),[slots.preferences]:JSON.stringify({...preferences(true),mute:true})};
 const d=await newPage(browser,base+'play/',{width,height,mode:touch?'touch':'keys',initial});
 const {page}=d;
 try{
   await page.waitForLoadState('networkidle');
   await page.addScriptTag({path:script});
   const audit=async phase=>scan(page,[width,checkpoint,phase,await d.view()].join(' '));
   await audit('open');
   for(const action of walk){
     if(action==='back')await d.back();
     else if(action==='pause')await d.pause();
     else await d.press(action);
     await d.advance(3);
     if(action!=='back')await audit(action);
   }
   assert.deepEqual(d.errors,[]);
 }finally{await page.close();}
}
try{
 for(const [w,h,t] of [[390,844,true],[1440,900,false],[568,320,true]]){
   if(process.argv[2]&&!process.argv.slice(2).includes(String(w)))continue;
   const before=scans;
   await landing(w,h,t);
   await gameplay(w,h,t,'title',[
     'shop','branch:5','node:55','back','routes','back','book','page:1','page:2','back',
     'settings','saves','reset','back','back','credits','back','back','launch','pause'
   ]);
   await gameplay(w,h,t,'first',['home','shop']);
   await gameplay(w,h,t,'choice',['end:1','credits']);
   await gameplay(w,h,t,'after',['routes','share','back','postmarks','back','redirect','back','post','dispatch:4']);
   console.log(w+' × '+h+' · '+(scans-before)+' checks');
 }
 assert.ok(scans);
 assert.equal(failures.size,0,'Distinct accessibility violations');
 console.log(scans,'axe checks passed. Automated checks do not certify accessibility.');
}finally{await browser.close();server?.close();}
