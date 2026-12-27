// Paint layers and rigging. All coordinates are CSS pixels after the
// viewport transform. The model uses meters and an upward-positive wind lane.
import * as L from './layout.js';
import {readAsset} from './assets.js';
export const {PI, sin, cos, max, min, abs, round, floor, hypot}=Math;
export const TAU=PI*2, skyNames=['valley','orchard','shoal','stormsky','oculus','bloom'];
export const clamp=(x,l=0,h=1)=>min(h,max(l,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const wrap=(x,n)=>((x%n)+n)%n;
export const hash=n=>wrap(sin(n*172.23+15.13)*46253.431,1);
export const ink='#092f47', cream='#fff4ce', honey='#ffbf26', red='#e33a21';
export const images={};
// Mobile sheets retain the full atlas layout. Crop coordinates below are
// always authored in original art pixels, even on a smaller download.
const originalSize={
  bus:[1774,887],ridge:[2172,724],sails:[1312,1199],
  pilot:[1774,887],laundry:[2172,724],clouds:[1536,1024]
};
let compact=false;
export function useCompactArt(enabled){compact=enabled;}
const pending=new Map();
export function preload(keys){
  return Promise.all(keys.map(key=>{
    if(images[key])return;
    if(!pending.has(key))pending.set(key,decode(key).finally(()=>pending.delete(key)));
    return pending.get(key);
  }));
}
async function decode(key){
    const small=compact&&originalSize[key];
    const path='../art/'+(small?'compact/':'')+key+'.webp';
    const img=await readAsset(new URL(path,import.meta.url),async path=>{
      const image=new Image();
      image.src=path;
      await image.decode();
      return image;
    });
    if(small){
      img.ratioX=img.width/small[0];
      img.ratioY=img.height/small[1];
    }
    images[key]=img;
    if(key==='clouds')images.mist=clouds.map(crop=>feather(img,small?crop.map((v,i)=>Math.round(v*(i%2?img.ratioY:img.ratioX))):crop,.095,.11));
    if(key==='ridge')images.ledge=feather(img,[0,0,img.width,img.height],.13,0);
    if(key==='post'){
      const cells=[[3,145,666,421],[624,53,605,541],[9,715,682,434],[663,673,576,523]];
      images.stamps=cells.map(([x,y,w,h],i)=>{
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        const p=canvas.getContext('2d');
        // The watercolor wash extends beyond the die-cut outline. Mask the
        // adjoining sticker and compound its matte before drawing at scale.
        p.beginPath();p.moveTo(i===1?66:0,0);p.lineTo(w,0);
        p.lineTo(w,i===0?h*.67:i===2?h*.39:h);
        p.lineTo(i===0?w*.85:i===2?w*.86:w,h);
        p.lineTo(0,h);p.lineTo(0,i===1?h*.77:0);p.closePath();p.clip();
        p.drawImage(img,-x,-y);p.globalCompositeOperation='destination-in';
        p.drawImage(img,-x,-y);p.drawImage(img,-x,-y);
        return canvas;
      });
    }
}
// Blend the edges of the wide parallax layers at adjacent atlas frames.
function feather(img,crop,dx,dy){
  const canvas=document.createElement('canvas');
  canvas.width=crop[2];canvas.height=crop[3];
  const c=canvas.getContext('2d');
  c.drawImage(img,...crop,0,0,canvas.width,canvas.height);
  c.globalCompositeOperation='destination-in';
  for(let [d,x,y]of [[dx,canvas.width,0],[dy,0,canvas.height]]){
    if(!d)continue;
    const g=c.createLinearGradient(0,0,x,y);
    g.addColorStop(0,'transparent');g.addColorStop(d,'white');g.addColorStop(1-d,'white');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(0,0,canvas.width,canvas.height);
  }
  return canvas;
}
function cloud(c,index,x,y,w){
  const img=images.mist[index]; c.drawImage(img,x,y,w,w*img.height/img.width);
}
export const sails=[[65,4,527,528],[627,34,685,488],[8,558,622,604],[699,569,540,583]];
const castPose=[[2,0,504,493],[516,0,505,493],[1041,0,491,493],[0,514,512,500],[515,514,510,500],[1045,514,488,500]];
const pilots=[[0,0,561,887],[572,0,593,887],[1178,0,558,887]];
const creatures=[[2,10,759,420],[785,0,747,430],[65,433,1410,578]];
const clouds=[[0,0,766,485],[777,0,759,471],[0,495,832,529],[837,480,699,544]];
export function postage(c,number,x,y,width){
  const item=images.stamps?.[number];
  if(!item)return;
  const h=width*item.height/item.width;
  c.drawImage(item,x-width*.5,y-h*.5,width,h);
}
export function paintFrame(c,img,crop,x,y,w,h) {
  if(!img)return;
  h??=w*crop[3]/crop[2];
  if(img.ratioX){
    const sx=img.ratioX,sy=img.ratioY;
    c.drawImage(img,crop[0]*sx,crop[1]*sy,crop[2]*sx,crop[3]*sy,x,y,w,h);
  }else c.drawImage(img,...crop,x,y,w,h);
}
export function rod(c,a,b,d,e,width,color) {
  c.beginPath(); c.moveTo(a,b); c.lineTo(d,e);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
export function disk(c,x,y,r,color) {
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
export function shine(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function star(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();
  for(let i=0;i<8;i++){
    const a=PI/4*i, d=i%2?r*.235:r;
    c.lineTo(x+d*cos(a)*.79,y+d*sin(a));
  }
  c.closePath();c.fill();
}
export function portrait(c,frame,x,y,size) {
  paintFrame(c,images.cast,castPose[frame],x,y,size,size);
}
export function creature(c,kind,x,y,w,t,alpha=1) {
  const crop=creatures[kind], h=w*crop[3]/crop[2];
  c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(sin(t*2)*.075);
  c.translate(-w*.46,-h*.5);
  // The tail bends relative to the body. Sample narrow overlapping strips so
  // rounding never cuts a transparent seam at high device pixel ratios.
  const strips=20;
  for(let i=0;i<strips;i++){
    const u=i/strips, d=sin(t*4-u*6)*h*.132*u*u;
    const dx=w/strips;
    if(images.friends)c.drawImage(images.friends,crop[0]+u*crop[2],crop[1],crop[2]/strips,crop[3],u*w,d,dx+.75,h);
  }
  c.restore();
}
function veil(c,w,h,route,t) {
  c.save();
  const dark=route===3||route===4;
  const glow=c.createLinearGradient(w*.8,0,w*.52,h*.8);
  glow.addColorStop(0, dark?'rgba(255,187,133,.09)':'rgba(255,252,215,.14)');
  glow.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=glow;
  for(let i=0;i<7;i++){
    let x=w*(.3+hash(i+97)*.74+.03*sin(t*.12+i));
    const width=w*(.006+hash(i+82)*.05);
    c.beginPath();c.moveTo(x,0);c.lineTo(x+width,0);
    c.lineTo(x-w*.28+width*1.6,h*.92);c.lineTo(x-w*.28,h*.92);c.fill();
  }
  c.restore();
}
export function backdrop(c,w,h,t,stage,s,air,opts) {
  const sky=images[skyNames[stage]]||images.valley;
  const reduce=opts.motion, distance=air?s[L.X]:0;
  const travel=distance*(reduce?.08:1);
  const alt=air?min(1,s[L.ALT]/530):0;
  const drift=t*(reduce?.05:1);
  const base=max(w/sky.width,h/sky.height);
  const z=base*(1.09+(reduce?.012:.139)*alt);
  const bw=sky.width*z,bh=sky.height*z;
  const x=(w-bw)*(.46+.10*sin(drift*.033+travel*.0007));
  const y=(h-bh)*(.91-alt*.76);
  c.drawImage(sky,x,y,bw,bh);

  // A far layer of floating gouache clouds. The altitude shifts the horizon
  // while the foreground moves faster than the distant mountains.
  const billow=images.clouds, night=stage===3||stage===4;
  const scale=min(w,h*1.7);
  if(billow) {
    c.save();
    for(let j=0;j<7;j++){
      const cw=scale*(.19+.33*hash(j+7)), f=j/7;
      const cx=wrap((w+cw)*hash(j+21)-drift*(5+9*f)-travel*(.05+.17*f),w+cw)-cw;
      const cy=h*(.57+hash(j+77)*.4-.05*f+.10*alt);
      c.globalAlpha=night?.33:.68;
      cloud(c,night?3:j%3,cx,cy,cw);
    }
    for(let j=0;j<3;j++){
      c.globalAlpha=night?.19:.6;
      const cw=scale*(.28+.27*hash(j+37));
      const cx=wrap(w*(j*.5+.32)-drift*11-travel*.095,w+cw)-cw;
      cloud(c,1,cx,h*(.044+j*.11),cw);
    }
    c.restore();
  }
  if(!opts.economy)veil(c,w,h,stage,drift);
  if(alt>.1&&!night){
    const strato=c.createLinearGradient(0,0,0,h);
    strato.addColorStop(0,'#1740894d');strato.addColorStop(.58,'#3f89ab00');strato.addColorStop(1,'#e8fffd75');
    c.globalAlpha=clamp((alt-.1)*1.05);
    c.fillStyle=strato;c.fillRect(0,0,w,h);c.globalAlpha=1;
  }
  if(night) {
    const haze=c.createLinearGradient(0,0,0,h);
    haze.addColorStop(0,'#06183644');
    haze.addColorStop(.6,'#40427600');
    haze.addColorStop(1,'#160d4150');
    c.fillStyle=haze;c.fillRect(0,0,w,h);
  }
  if(!reduce) {
    // Small flocks are independent of the collectible sky creatures.
    c.save();
    for(let j=0;j<8;j++){
      const d=3+hash(j+52)*5;
      const a=wrap(.42*w+j*22-drift*16-travel*.075,w+270)-120;
      const b=h*(.25+.055*hash(j)+.05*sin(j*.84)+.018*sin(drift*.57-j*.26));
      c.strokeStyle=night?'#fff5c7ab':'#16395787'; c.lineWidth=1.45;
      const flap=.25+.66*sin(drift*4+j);
      c.beginPath();c.moveTo(a-d,b-d*flap);c.quadraticCurveTo(a-d*.27,b-d*.36,a,b);
      c.quadraticCurveTo(a+d*.35,b-d*.32,a+d,b-d*flap);c.stroke();
    }
    c.restore();
  }
}
export function foreground(c,w,h,t,stage,s,opts) {
  const dim=stage===3||stage===4;
  if(images.clouds){
    c.save();
    const drift=opts.motion?0:s[L.X]*.68+t*21;
    for(let j=0;j<4;j++){
      const cw=max(w*.48,h*.57);
      c.globalAlpha=.64;
      const x=wrap(j*cw*.88-drift,cw*3.52)-cw;
      cloud(c,dim?3:j%3,x,h*(.855+hash(j)*.04),cw);
    }
    c.restore();
  }
  if(opts.motion)return;
  const storm=stage===3||s[L.START_ROUTE]===5&&s[L.WEATHER]===5;
  const count=opts.economy?14:storm?143:stage===1||stage===5?39:18;
  const d=s[L.X];
  c.save();
  for(let i=0;i<count;i++){
    const f=hash(2+i),x=wrap(hash(i+34)*w-d*(.33+f*.61)-t*(25+f*49),w+80)-40;
    const y=wrap(hash(i+26)*h+t*(storm?375+317*f:14*f)+sin(t+i)*7,h+51)-25;
    if(storm) rod(c,x,y,x-7-f*6,y+15+14*f,1+f*.46,'#d1e9ff56');
    else if(stage===1||stage===5){
      c.save();c.translate(x,y);c.rotate(t+f*45);
      c.fillStyle=stage===1?'#ffbc23ad':'#ff94a4cb';c.beginPath();
      c.ellipse(0,0,2.5+3*f,1+1.7*f*abs(sin(t*1.8+i)),0,0,TAU);c.fill();c.restore();
    } else star(c,x,y,1+2.7*f,'#fff7d7ad');
  }
  c.restore();
}

function laundry(c,x,y,w,t) {
  const garments=[[5,275],[278,563],[571,874],[878,1027],[1032,1312],[1353,1639],[1651,1799],[1803,2172]];
  const point=u=>[x+u*w,y+sin(u*PI)*w*.083+u*w*.061+sin(t*2+u*5)*2];
  c.save();c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(...point(0));for(let i=1;i<=20;i++)c.lineTo(...point(i*.05));
  c.lineWidth=3;c.strokeStyle='#543624';c.stroke();c.lineWidth=1;c.strokeStyle=cream;c.stroke();
  for(let j=0;j<8;j++){
    const [a,b]=point((.45+j)/8), [l,r]=garments[j];
    const h=w*(.114+hash(j+4)*.044), width=h*(r-l)/385;
    const tilt=sin(t*3+j)*.075;
    c.save();c.translate(a,b);c.rotate(-.23+tilt+(j-4)*-.048);
    c.transform(1,0,.16+sin(t*3.12+j)*.06,1,0,0);
    paintFrame(c,images.laundry,[l,189,r-l,381],-width*.42,-h*.06,width,h);
    c.restore();
  } c.restore();
}

export function hangar(c,w,h,t,s,air,opts) {
  const phone=w<h*.85;
  const wide=w>h*2;
  const travel=air?max(0,s[L.TIME]):0;
  const tumble=opts.motion?0:t;
  const zoom=air?clamp(1-travel*.08,.65):1;
  // The camera leaves Pip's hands and settles behind the kite.
  const ease=air?opts.motion?1:1-(1-clamp(travel/.72))**3:0;
  const size=mix(min(w*(phone?.84:.49),h*(wide?.76:.95)), min(w*(phone?.56:.29),h*.54)*zoom,ease);
  const x=mix(w*(phone?.02:.035),w*.008-size*.19-travel*w*.102,ease);
  const bottom=mix(h*(phone?.682:.879),h*(.946+.036*travel)+s[L.ALT]*.55,ease);
  const y=bottom-size*.50;
  const ax=x+size*.657,ay=y+size*.153;
  if(air && (x+size< -35 || y>h*1.03))return [-w*.17,h*1.13];
  if(images.ridge){
    // The road sits five eighths down the 3:1 painting. On a tall
    // screen, fit the whole cliff below the wheels with one pixel of bleed.
    const road=.625;
    const rw=air?size*2.3:max(w*1.16,h*1.68,3*(h-bottom+1)/(1-road));
    const rh=rw/3;
    const rx=air?x-size*.57:w*.5-rw*.52;
    const ry=bottom-rh*road;
    c.drawImage(air?images.ledge:images.ridge,rx,ry,rw,rh);
  }
  c.save();c.translate(x,y);c.scale(size/1000,size/1000);
  c.beginPath();c.ellipse(480,475,511,41,-.023,0,TAU);c.fillStyle='#44291577';c.fill();
  const rack=660;
  const lh=mix(267,185,ease);
  const across=mix(phone?456:642,450,ease);
  rod(c,rack,180,rack,-lh*.38,6,'#614128');
  const post=rack+across, top=-lh*.38+across*.061;
  rod(c,post,422,935,422,13,'#513022');
  rod(c,post,422,935,422,7,'#d38243');
  rod(c,post,305,post-115,425,7,'#784727');
  rod(c,post,438,post,top-13,10,'#543423');
  rod(c,post-1,437,post-1,top-13,4,'#e1a859');
  for(let ht of [top-10,top+6,304,423]){
    disk(c,post,ht,10,'#794121'); disk(c,post-1,ht-2,6,'#ffd674');
  }
  laundry(c,rack,-lh*.38,across,tumble);
  // Three lit washer doors behind brass rims, then condensers on the rack.
  if(images.bus)c.drawImage(images.bus,0,0,1000,500);
  for(const k of [0,1,2]){
    const a=478+k*165,b=290;
    c.save();c.translate(a,b);
    c.beginPath();c.arc(0,0,47,0,TAU);c.clip();
    c.rotate(tumble*(.58+k*.29)*(k===1?-1:1));
    if(images.bus)c.drawImage(images.bus,-a,-b,1000,500);
    c.rotate(-tumble*.77);
    for(let o=0;o<4;o++)disk(c,-33+o*19,26+sin(tumble*2+o)*8,2+o*1.5,'#e9fcffb8');
    c.restore();
  }
  if(s[L.LEVELS+30]){
    for(let i=0;i<(s[L.LEVELS+37]?3:s[L.LEVELS+31]?2:1);i++){
      const k=764+i*53;
      rod(c,k,154,k,43,17,'#503220');rod(c,k,154,k,43,11,'#ce7831');
      for(let a=0;a<6;a++)rod(c,k-14,62+a*10,k+15,69+a*10,6,'#ffe791');
      disk(c,k,43,23,'#70451d');disk(c,k,43,18,'#60dbf8');star(c,k,42,11,'#fff8c3');
      const drop=wrap(tumble*47+i*23,73);
      disk(c,k,-48+drop,7,'#eefaff');
    }
  }
  const pose=(air&&s[L.BURST]>.45)?2:sin(tumble*1.21)>.59?1:0;
  const px=414,py=-226+sin(tumble*3)*2;
  paintFrame(c,images.pilot,pilots[pose],px,py,266,399);
  c.restore();
  // Exhaust puffs use several depths and dissolve as they drift downwind.
  for(let j=0;j<8;j++){
    const u=wrap(tumble*.25+j/8,1);
    c.save();c.globalAlpha=.81*(1-u);
    const cx=x+size*(.253-.265*u+.011*sin(j+tumble)), cy=y-size*(.006+.21*u);
    if(images.mist)cloud(c,0,cx-size*(.03+.093*u),cy-size*.042,size*(.052+.181*u));
    c.restore();
  }
  return [ax-size*(pose===2?.03:.006),ay-size*(pose===2?.18:pose===1?.349:.304)];
}
