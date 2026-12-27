// Animated closing graphic. This is a separate title card at the end of
// the edit. There are no graphic substitutions in the gameplay footage.
import {mkdirSync,writeFileSync} from 'node:fs';
import {start} from '../tests/driver.mjs';
import {serve} from '../tools/serve.mjs';
import {shots} from './cut.mjs';
import {folder} from './camera.mjs';

const output=folder+'/card',shot=shots.find(s=>s.slate);
mkdirSync(output,{recursive:true});
const browser=await start(),server=await serve();
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.route('**/slate',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link href="common.css" rel="stylesheet"><canvas width="1920" height="1080"></canvas>'}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/thunder-on-a-string/slate');
 await page.evaluate(async()=>{
  const {sin,cos,PI,max,min}=Math;
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
  const photo=new Image(),logo=new Image();
  photo.src='art/cover.webp';logo.src='art/wordmark.webp';
  await Promise.all([photo.decode(),logo.decode(),document.fonts.load('400 48px Lilita'),document.fonts.load('700 40px Barlow')]);
  const {star,hash}=await import('./play/art.js');
  const swoop=(t,start,d)=>1-(1-max(0,min(1,(t-start)/d)))**3;
  window.card=t=>{
    c.save();c.scale(1.6,1.6);
    c.drawImage(photo,0,0,1200,675);
    for(let k=0;k<19;k++){
      const a=sin(t*(1.4+hash(k)*1.6)+k*3.1);
      c.globalAlpha=.65*max(0,a);
      star(c,150+hash(k+13)*985,90+hash(k+54)*360-6*t,1+(1+a)*3,'#fffbdb');
    }
    c.globalAlpha=1;
    c.save();
    const pop=swoop(t,0,.42);
    const scale=.94+.06*pop+.003*sin(3*t);
    c.translate(291,160-36*(1-pop));c.scale(scale,scale);
    c.shadowColor='#07212cca';c.shadowOffsetY=5;c.shadowBlur=10;
    c.drawImage(logo,-265,-131,530,262);
    c.restore();
    const at=swoop(t,.32,.46);
    c.globalAlpha=at;c.fillStyle='#fff2ce';
    c.textAlign='center';c.font='27px Lilita';
    c.shadowColor='#06253b';c.shadowBlur=6;
    c.fillText('Play free in your browser',273,316+16*(1-at));
    c.shadowBlur=0;
    star(c,100,307,6,'#ffcf65');star(c,446,307,6,'#ffcf65');
    c.globalAlpha=1;
    const sparkle=max(0,sin((t-3.38)*5));
    if(t>3.38){star(c,921,124,22*sparkle,'#fff7d5');star(c,955,84,11*sparkle,'#ffffff');}
    c.translate(894,518+162*(1-swoop(t,.61,.46)));c.rotate(-.024);
    c.fillStyle='#092d41';c.beginPath();c.roundRect(-253,-33,506,66,12);c.fill();
    c.setLineDash([5,4]);c.lineWidth=1.2;c.strokeStyle='#ffdc8f';c.beginPath();c.roundRect(-247,-27,494,54,9);c.stroke();
    c.font='700 27px Barlow';c.fillStyle='#fff2ce';c.fillText('nearbycoder.github.io/thunder-on-a-string/',0,9);
    c.restore();
    return canvas.toDataURL('image/jpeg',.98).split(',')[1];
  };
 });
 const one=process.argv.includes('--proof');
 for(let i=0;i<shot.frames;i++){
   if(one&&i!==135)continue;
   const b64=await page.evaluate(i=>window.card(i/60),i);
   writeFileSync(output+'/'+String(i).padStart(5,'0')+'.jpg',Buffer.from(b64,'base64'));
 }
 writeFileSync(output+'/cues.json','[]\n');
}finally{await browser.close();server.close();}
