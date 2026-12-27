// Verify the first painted sky of saved flights under Save Data. Hold a
// later transfer open to check that a missing target cannot cost line time.
import {start,newPage} from './driver.mjs';
import {book} from '../production/session.mjs';
import {serve} from '../tools/serve.mjs';
import {load} from './flights.mjs';
import {slots,preferences,envelope} from '../docs/play/save.js';
import {patterns} from '../docs/play/story.js';
import * as L from '../docs/play/layout.js';
import assert from 'node:assert/strict';

const server=process.env.SITE?null:await serve();
const url=(process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/')+'play/';
const browser=await start(process.env.BROWSER||'chrome');
const library=await book();
const e=await load();
const monitor=page=>page.addInitScript(()=>{
  if(!navigator.connection)Object.defineProperty(navigator,'connection',{value:{}});
  Object.defineProperty(navigator.connection,'saveData',{value:true});
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  const log=window.paints=[];
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(this.canvas.id==='sky'&&image.src&&log.length<300){
      log.push(image.src.split('/').pop().split('.')[0]);
    }
    return draw.call(this,image,...args);
  };
});
const snapshot=data=>({[slots.live]:envelope(data),[slots.preferences]:JSON.stringify({...preferences(true),mute:true,guide:true})});
const small={mode:'touch',width:390,height:844,prepare:monitor};
async function resume(entry,sky,weather=null,mail=false){
  e.s.set(library[entry]);
  if(weather!==null)assert.ok(e.cmd(9,weather));
  assert.ok(e.cmd(mail?13:1,weather??0));
  for(let i=0;i<200;i++)e.step(0,-1,0,21);
  if(mail)assert.equal(e.s[L.CARRY],1);
  assert.equal(e.call('valid'),1);
  const d=await newPage(browser,url,{...small,initial:snapshot(e.capture())});
  const {page,advance,view,press,read}=d;
  try{
    assert.equal(await view(),'pause');
    assert.equal((await read())[L.TIME],e.s[L.TIME]);
    const [first,loaded]=await page.evaluate(async()=>{
       const {images}=await import('./art.js');
       return [window.paints[0],Object.keys(images)];
    });
    assert.equal(first,sky,entry+' first paint');
    if(entry!=='title')assert.ok(loaded.includes('friends'));
    assert.equal(loaded.includes('post'),mail);
    if(mail)assert.equal((await read())[L.CARRY],1);
    await press('resume');await advance(18);
    await press('pause');assert.ok((await read())[L.TIME]>e.s[L.TIME]);
    assert.deepEqual(d.errors,[]);
    console.log(entry,weather??'',sky,'· loaded at saved time and resumed');
  }finally{await page.close();}
}
async function delayed(){
  let release;
  const hold=new Promise(resolve=>release=resolve);
  const d=await newPage(browser,url,{...small,initial:snapshot(library.after)});
  const {page,press,advance,read,visible,move}=d;
  try{
    await page.route('**/art/oculus.webp*',async route=>{await hold;await route.continue();});
    await press('routes');await press('weather:1');
    const {x,y}=await visible('[data-act="fly-route"]');
    await move(x,y);
    assert.equal(await page.locator('#ui').getAttribute('aria-busy'),'true');
    await advance(150,100);
    await press('pause');
    assert.equal((await read())[L.TIME],0);
    release();
    await press('resume');await advance(20);
    assert.ok(await page.evaluate(()=>window.paints.includes('oculus')));
    await press('pause');
    assert.ok((await read())[L.TIME]>0);
    assert.deepEqual(d.errors,[]);
    console.log('Delayed forecast held the clock at zero, accepted pause and launched when ready.');
  }finally{release();await page.close();}
}
try{
  for(const pair of [['title','valley'],['orchard','orchard'],['shoal','shoal'],['storm','stormsky'],['eye','oculus']])await resume(...pair);
  for(let i=0;i<patterns.length;i++)await resume('after',patterns[i][2],i);
  await resume('post','oculus',5,true);
  await delayed();
}finally{await browser.close();server?.close();}
