import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync,statSync,openSync,readSync,closeSync} from 'node:fs';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {lines} from '../docs/play/lines.js';
import {stitches} from '../docs/play/stitches.js';
import {photos,photoPath,tagline} from '../docs/photos.js';
import {duration} from '../production/cut.mjs';
import {dialog} from '../production/dialogue.mjs';
import {readForecast,forecastLink} from '../docs/play/forecast.js';

const docs=fileURLToPath(new URL('../docs/',import.meta.url));
const root=resolve(docs,'..');
const file=path=>resolve(docs,path);
const read=path=>readFileSync(file(path),'utf8');
const data=p=>JSON.parse(read(p));
const game=data('release.json');

test('release describes actual local media, ten distinct shots and one clean voice',()=>{
  assert.equal(game.title,'Thunder on a String');
  assert.equal(game.slug,'thunder-on-a-string');
  assert.equal(game.repo,'https://github.com/nearbycoder/'+game.slug);
  assert.equal(game.tagline,tagline);
  assert.equal(game.play,'play/');
  assert.equal(game.wasm,'play/game.wasm');
  assert.deepEqual(game.screenshots,photos.map(photoPath));
  assert.equal(new Set(game.screenshots).size,10);
  const seen=[];
  for(const p of game.screenshots){
    const shot=readFileSync(file(p));
    assert.equal(shot.toString('ascii',8,12),'WEBP');
    for(const prev of seen)assert.ok(!shot.equals(prev));
    seen.push(shot);
  }
  for(const p of [game.play+'index.html',game.cover,game.trailer,game.poster,game.captions,game.transcript,game.voice,game.wasm,...game.screenshots]){
    assert.ok(!p.startsWith('/')&&!p.includes('..')&&!p.includes(':'));
    assert.ok(statSync(file(p)).size>100,p);
  }
  assert.equal(game.voice,'speech/pip0.mp3');
  assert.deepEqual([game.voiceName,game.voiceText],lines.pip0.slice(0,2));
  assert.deepEqual(readdirSync(file('speech')).sort(),Object.keys(lines).map(id=>id+'.mp3').sort());
  assert.equal(new Set(Object.values(lines).map(line=>line[0])).size,3);
  assert.equal(readdirSync(file('music')).length,3);
  assert.equal(readdirSync(file('sound')).length,10);
});

test('the guide and pairing index use the in-game names, stable string IDs and descriptions',()=>{
  const {title,upgrades}=data('upgrades.json');
  assert.equal(title,game.title);
  assert.equal(game.upgradeCount,90);
  assert.equal(upgrades.length,game.upgradeCount);
  assert.equal(new Set(upgrades.map(u=>u.name)).size,90);
  assert.equal(new Set(upgrades.map(u=>u.branch)).size,9);
  assert.deepEqual(upgrades,stitches.map(({id,branch,name,text})=>({id:String(id),branch,name,description:text})));
  const pairs=data('guide-pairs.json');
  assert.equal(pairs.length,3);
  const legal=new Set(upgrades.map(u=>u.id));
  assert.equal(new Set(pairs.map(p=>p.name)).size,3);
  for(const {ids,name,tip} of pairs){
    assert.ok(name&&tip.length>=50);assert.equal(ids.length,2);
    assert.notEqual(ids[0],ids[1]);assert.ok(ids.every(id=>legal.has(id)));
  }
});

test('captions and transcript follow every spoken line of the actual edit',()=>{
  const vtt=read(game.captions),transcript=read(game.transcript);
  const parts=vtt.trim().split('\n\n');assert.equal(parts.shift(),'WEBVTT');
  const clock=t=>t.split(':').reduce((acc,next)=>acc*60+Number(next),0);
  let until=0;
  const cues=parts.map(p=>{
    const [timing,...text]=p.split('\n');
    const [a,b]=timing.split(' --> ').map(clock);
    assert.ok(a>=until&&b>a&&b<=duration);until=b;
    return [a,b,text.join(' ')];
  });
  assert.equal(cues.length,14);assert.ok(duration>=35&&duration<=60);
  for(const {name,text,start,end,file} of dialog){
    assert.ok(existsSync(resolve(root,file)));
    const copy='['+name+'] '+text;
    assert.ok(cues.some(([a,b,line])=>Math.abs(a-start)<.002&&b+.002>=end&&line.includes(copy)),copy);
    assert.ok(transcript.includes(copy),copy);
  }
});

test('fast-start MP4s, self-contained sources and ordinary Git file sizes',()=>{
  for(const movie of [game.trailer,'video/trailer.mp4','../press/gameplay.mp4']){
    const path=file(movie),fd=openSync(path,'r'),len=statSync(path).size;
    try{
      let i=0;const atoms=[];
      while(i<len){
        const header=Buffer.alloc(8);assert.equal(readSync(fd,header,0,8,i),8);
        const n=header.readUInt32BE();assert.ok(n>=8&&i+n<=len);
        atoms.push(header.toString('latin1',4));i+=n;
      }
      assert.equal(atoms[0],'ftyp');assert.ok(atoms.includes('moov'));
      assert.ok(atoms.indexOf('moov')<atoms.indexOf('mdat'));
      assert.ok(len<100000000);
    }finally{closeSync(fd);}
  }
});

test('all static page paths and module imports resolve under a project prefix',()=>{
  const check=(from,ref)=>{
    if(!ref||ref.startsWith('#'))return;
    if(ref.startsWith('https:')){
      assert.ok(ref===game.repo||ref==='https://buymeacoffee.com/nearbycoder'||ref.startsWith('https://nearbycoder.github.io/'+game.slug+'/'),ref);
      return;
    }
    assert.ok(!ref.startsWith('/')&&!ref.includes(':'),ref);
    const path=resolve(dirname(file(from)),ref);
    assert.ok(!relative(docs,path).startsWith('..')&&existsSync(path),from+' -> '+ref);
  };
  for(const path of readdirSync(docs,{recursive:true})){
    if(path.endsWith('.html')){
      for(const [,ref] of read(path).matchAll(/(?:src|href|poster|srcset)="([^"]+)"/g))check(path,ref);
    }else if(path.endsWith('.css')){
      for(const [,ref] of read(path).matchAll(/url\(["']?([^"')]+)["']?\)/g))check(path,ref);
    }else if(path.endsWith('.js')){
      for(const [,ref] of read(path).matchAll(/from ['"](\.\.?\/[^"']+)['"]/g))check(path,ref);
    }
  }
  assert.ok(existsSync(file('.nojekyll')));
});

test('forecast links carry only bounded public weather and seed values',()=>{
 const base='https://nearbycoder.github.io/thunder-on-a-string/play/';
 for(let w=0;w<6;w++)for(const n of [1,999999,32000]){
   const link=forecastLink(base+'?drop=me#old',w,n);
   assert.equal(link,base+'#forecast-'+(w+1)+'-'+n);
   assert.deepEqual(readForecast(new URL(link).hash),{weather:w,seed:n});
 }
 for(const text of ['#forecast-0-1','#forecast-2-0','#forecast-7-4','#forecast-1-01','#forecast-1-1e5','#forecast-1-1000000','#forecast-1-1?data','#forecast-1-3/','', '#forecast-1-<a>']){
   assert.equal(readForecast(text),null);
 }
});
