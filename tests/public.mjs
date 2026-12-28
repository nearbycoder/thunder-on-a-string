// Compare a published Pages project with this checkout. No authentication,
// cookies or analytics. Requests stay on the site except for the public take.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {extname} from 'node:path';
import {serve} from '../tools/serve.mjs';
import {Engine} from '../docs/play/engine.js';
import * as L from '../docs/play/layout.js';

const server=process.env.SITE?null:await serve();
const base=process.env.SITE||'http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/';
assert.ok(base.endsWith('/'),'SITE must include the project path and final slash');
const slugs=['','play/','release.json','upgrades.json','guide-pairs.json'];
const files=readdirSync('docs',{recursive:true}).filter(path=>!path.startsWith('.')&&statSync('docs/'+path).isFile()&&!path.endsWith('index.html')&&!slugs.includes(path));
const types={
 '.html':/text\/html/,'.js':/(java|ecma)script/,'.css':/text\/css/,'.json':/application\/json/,'.webmanifest':/application\/manifest\+json/,
 '.wasm':/application\/wasm/,'.mp3':/audio\/(mpeg|mp3)/,'.mp4':/video\/mp4/,'.vtt':/text\/vtt/,'.webp':/image\/webp/,'.png':/image\/png/,'.jpg':/image\/jpeg/
};
const request=async (url,headers={})=>{
 const response=await fetch(url,{headers,signal:AbortSignal.timeout(90000),redirect:'error'});
 assert.ok(response.ok,url+' · '+response.status);
 return response;
};
let bytes=0,count=0;
const compare=async (path,url)=>{
 const r=await request(url);
 // The raw repository serves the silent editing take as a binary download.
 // Pages must serve both playable trailers as video/mp4.
 const type=path==='press/gameplay.mp4'&&new URL(url).hostname==='raw.githubusercontent.com'
   ? /^(application\/octet-stream|video\/mp4)(;|$)/ : types[extname(path)];
 if(type)assert.match(r.headers.get('Content-Type')||'',type,path);
 const actual=Buffer.from(await r.arrayBuffer()),expected=readFileSync(path);
 assert.ok(actual.equals(expected),'Published bytes differ from checkout at '+path);
 bytes+=actual.length;count++;
 if(path.endsWith('.wasm')){
   assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(actual)),[]);
   const game=await Engine.load(actual);
   assert.ok(game.cmd(1));for(let i=0;i<120;i++)game.step();
   assert.ok(game.s[L.BEADS]>0);
 }
};
const check=path=>compare('docs/'+path+(!path||path.endsWith('/')?'index.html':''),new URL(path,base).href);
try{
 for(const path of slugs)await check(path);
 const release=JSON.parse(readFileSync('docs/release.json'));
 const media=JSON.parse(readFileSync('docs/upgrades.json'));
 assert.equal(release.upgradeCount,media.upgrades.length);
 console.log('Play page, landing page, release,',media.upgrades.length,'stitches and guide pairs match.');
 for(const path of [release.trailer,'video/trailer.mp4',release.voice]){
   const url=new URL(path,base).href;
   const max=statSync('docs/'+path).size;
   const res=await request(url,{Range:'bytes=0-4095'});
   assert.equal(res.status,206,url);
   assert.equal(res.headers.get('Content-Range'),'bytes 0-4095/'+max);
   const data=Buffer.from(await res.arrayBuffer());
   assert.ok(data.equals(readFileSync('docs/'+path).subarray(0,4096)));
 }
 console.log('Byte-range playback confirmed.');
 const bad=[];
 async function worker(){
   for(let p;(p=files.shift());){
     try{await check(p);}catch(err){bad.push([p,err.message]);}
   }
 }
 await Promise.all([worker(),worker(),worker(),worker()]);
 assert.deepEqual(bad,[]);
 if(new URL(base).hostname==='nearbycoder.github.io'){
   await compare('press/gameplay.mp4','https://raw.githubusercontent.com/nearbycoder/thunder-on-a-string/main/press/gameplay.mp4');
   console.log('Press footage matches the public repository.');
 }
 console.log(count+' resources verified, '+bytes+' bytes identical. The served Blood module flew through its first rain bead.');
}finally{server?.close();}
