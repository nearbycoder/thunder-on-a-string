// Drive the native player, captions, input choices and deep links from the
// public page. Set SITE to check a deployment, including its project prefix.
import assert from 'node:assert/strict';
import {serve} from '../tools/serve.mjs';
import {start} from './driver.mjs';
import {photos} from '../docs/photos.js';
import {lines} from '../docs/play/lines.js';
const server=process.env.SITE?null:await serve();
const base=process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/';
const browser=await start(process.env.BROWSER||'chrome');
const errors=[];
const record=page=>{
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
 page.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith(base)&&!r.url().startsWith('https://app.bloodhog.com/'))errors.push('Outside request '+r.url());});
};
async function player(page,long,hd=false){
 const movie=page.locator('#movie');
 if(hd)await movie.evaluate(v=>{
   v.src=new URL('video/trailer.mp4',document.baseURI);
   v.load();
 });
 const watch=page.locator('#watch');
 if(long){await watch.focus();await page.keyboard.press('Enter');}else await watch.click();
 await page.waitForSelector('#cinema[open]');
 const wait=async callback=>{
   try{await page.waitForFunction(callback,null,{timeout:18000});}
   catch(e){throw Error(JSON.stringify(await movie.evaluate(v=>[v.currentSrc,v.currentTime,v.duration,v.paused,v.error?.message,v.readyState,v.canPlayType('video/mp4'),v.textTracks[0]?.mode,v.textTracks[0]?.cues?.length]))+' '+e.message);}
 };
 await wait(()=>document.getElementById('movie').currentTime>.17);
 await wait(()=>document.getElementById('movie').textTracks[0]?.cues?.length>10);
 const media=await movie.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.textTracks[0].language,v.textTracks[0].cues.length,v.paused,v.muted]);
 assert.deepEqual(media.slice(0,2),hd?[1920,1080]:[1280,720]);
 assert.ok(Math.abs(media[2]-54.5)<.1);
 assert.equal(media[3],'en');
 assert.equal(media[5],false);
 assert.equal(media[6],false);
 if(!hd){
   const toggle=page.getByRole('button',{name:'CC · English captions',exact:true});
   assert.equal(await toggle.textContent(),'CC');
   assert.equal(await movie.evaluate(v=>v.textTracks[0].mode),'showing');
   for(const enable of [false,true]){
     await toggle.click();
     assert.equal(await toggle.getAttribute('aria-pressed'),String(enable));
     assert.equal(await movie.evaluate(v=>v.textTracks[0].mode),enable?'showing':'disabled');
   }
 }
 if(long){
   const result=await movie.evaluate(v=>new Promise((resolve,reject)=>{
     const voices=new Set(),track=v.textTracks[0];
     track.mode='showing';
     track.oncuechange=()=>{
       for(const c of Array.from(track.activeCues||[]))voices.add(c.text);
     };
     const limit=setTimeout(()=>reject(Error('Playback stalled at '+v.currentTime)),85000);
     v.onended=()=>{
       const q=v.getVideoPlaybackQuality?.();
       clearTimeout(limit);
       resolve({total:q?.totalVideoFrames,dropped:q?.droppedVideoFrames,voices:[...voices].join(' ')});
     };
   }));
   for(const text of ['Marlo','Bram','Pip','Those stitches grew wings','bright bell'])assert.ok(result.voices.includes(text),text);
   console.log('Real-time playback to the end',result.total,'frames,',result.dropped,'dropped.');
 }else{
    await movie.evaluate(v=>{v.textTracks[0].mode='showing';v.currentTime=23.5;});
    await wait(()=>Array.from(document.getElementById('movie').textTracks[0].activeCues||[]).some(k=>k.text.includes('grew wings')));
    await movie.evaluate(v=>{v.currentTime=53.4;});
    await wait(()=>document.getElementById('movie').currentTime>53.5);
 }
 console.log('Player',media);
 if(long)await page.keyboard.press('Escape');else await page.locator('#cinema [data-close]').click();
 await page.waitForFunction(()=>document.getElementById('movie').paused&&!document.getElementById('cinema').open);
}
async function check(width,height,touch,reduced){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch&&browser.browserType().name()!=='firefox',reducedMotion:reduced?'reduce':'no-preference',deviceScaleFactor:touch?2:1});
 record(page);
 const action=async selector=>{
    const el=page.locator(selector).first();
    if(touch)await el.tap();else await el.click();
 };
 try{
   await page.goto(base);
   await page.waitForFunction(()=>document.querySelectorAll('#wash button').length===8);
   await page.evaluate(()=>document.fonts.ready);
   const bounds=await page.evaluate(()=>{
     const choices=[...document.querySelectorAll('header nav a,main button,footer a,footer button,.down')].filter(b=>b.offsetWidth>0);
     return {overflow:document.documentElement.scrollWidth>innerWidth,
       clipped:choices.filter(b=>{const r=b.getBoundingClientRect();return r.x< -1||r.right>innerWidth+1||r.height<40||r.width<40;}).map(b=>b.outerHTML.slice(0,90)),
       inFrame:[...document.querySelectorAll('header nav a')].every(a=>a.getBoundingClientRect().bottom<innerHeight),
       art:document.querySelector('header picture img').currentSrc};
   });
   assert.equal(bounds.inFrame,true);assert.equal(bounds.overflow,false);assert.deepEqual(bounds.clipped,[]);
   if(width/height<.8)assert.ok(bounds.art.endsWith('portrait.webp'));
   if(width===1440||width===390||width===568)await player(page,width===1440&&!!process.env.FULL);
   if(width===1440&&process.env.HD)await player(page,false,true);
   for(const cue of ['Spin cycle!','Whale weather!','Sunshower!','Psst. Pull a sock.']){
     await action('[aria-label="Tug the striped sock"]');
     assert.equal(await page.locator('#forecast').innerText(),cue);
   }
   await action('#expand');await page.locator('#viewer').waitFor();
   const entries=new Set();
   for(const item of photos){
     await page.waitForFunction(()=>{const v=document.getElementById('full');return v.complete&&v.naturalWidth===1920;});
     assert.equal(await page.locator('#full-name').textContent(),item[1]);
     entries.add(await page.locator('#full').getAttribute('src'));
     if(touch)await action('#next-full');else await page.keyboard.press('ArrowRight');
   }
   assert.equal(entries.size,photos.length);
   await action('#viewer [data-close]');
   for(const [i,title] of ['Red diamond','Sun swallow','Storm needle','Ferry box'].entries()){
     await action('#wings button:nth-child('+(i+1)+')');
     assert.equal(await page.locator('#wing-name').textContent(),title);
   }
   for(const [mode,found] of [['pad','trigger'],['touch','Tap a height'],['keys','Space']]){
     await action('[data-input="'+mode+'"]');
     assert.ok((await page.locator('#moves').innerText()).includes(found));
   }
   for(const id of ['pip0','marlo4','bram0']){
     const [speaker,line]=lines[id];
     await action('[aria-label="Hear '+speaker+'"]');
     await page.waitForFunction(()=>document.getElementById('banter').currentTime>.1);
     assert.ok((await page.locator('#quote').innerText()).includes(line));
   }
   await action('#credits');await page.locator('#roll').waitFor();
   assert.equal(await page.locator('#banter').evaluate(v=>v.paused),true);
   await action('#roll [data-close]');
   assert.equal(await page.locator('footer a').last().getAttribute('href'),'https://buymeacoffee.com/nearbycoder');
   await action('a.start');
   await page.locator('[data-act="launch"]').first().waitFor();
   assert.equal(page.url(),base+'play/');
   await action('[data-act="launch"]');
   await page.waitForFunction(()=>document.body.dataset.view==='flight');
   await action('[data-act="pause"]');
   await page.reload();
   await page.waitForFunction(()=>document.body.dataset.view==='pause');
   console.log(width,height,touch?'emulated touch':'mouse',reduced?'reduced motion':'motion','passed');
 }catch(e){console.error(width,height,errors);throw e;}finally{await page.close();}
}
try{
 const sizes=[[1440,900,false,false],[390,844,true,true],[568,320,true,false],[320,568,true,false],[768,1024,true,true],[1024,768,true,false],[1366,768,false,true]];
 for(const args of sizes)if(!process.argv[2]||process.argv.slice(2).includes(String(args[0])))await check(...args);
 assert.deepEqual(errors,[]);
}finally{await browser.close();server?.close();}
