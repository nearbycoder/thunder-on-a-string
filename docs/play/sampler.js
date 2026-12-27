// A moving illustration for each shelf of the workshop. This canvas is
// decorative. The actual quote and the active loadout come from the model.
import {images,skyNames,rod,disk,star,creature,TAU,sin,cos,wrap,hash,cream,ink} from './art.js';
import {littleKite} from './rig.js';
import {bead,storm,hoop,column,scrap} from './weather.js';
import * as L from './layout.js';

export const sampleSky=branch=>skyNames[[0,2,2,0,1,2,3,2,1][branch]];
export function sampler(canvas,id,s,time,opts){
  if(!canvas||!canvas.clientWidth)return;
  const c=canvas.getContext('2d');
  const t=opts.motion?1:time;
  const branch=id<90?Math.floor(id/10):id-90;
  const back=images[sampleSky(branch)]||images.valley;
  c.setTransform(2,0,0,2,0,0);
  c.save();
  c.drawImage(back,-11+sin(t*.14)*8,-19,266,149);
  c.fillStyle='#09426129';c.fillRect(0,0,244,96);
  const y=46+sin(t*2.4)*6;
  const kite=(x,y,r,wing=0)=>{
    rod(c,x-r*1.7,108,x,y,2.8,'#15304577');rod(c,x-r*1.7,108,x,y,1.3,cream);
    littleKite(c,x,y,.51+sin(t*3+x)*.126,r,wing,t,true);
  };
  if(branch===0){
    kite(171,y-9,63);
    const a=t*.4;
    rod(c,99,67,171,y-9,1.7,cream);
    c.translate(91,63);c.rotate(a);
    for(let r of [27,23,20,15,12,9])disk(c,0,0,r,({27:ink,23:'#cc6e2d',20:'#feda74',15:'#b84225',12:'#ff7741',9:'#852814'})[r]);
    for(let i=0;i<6;i++){
      c.rotate(TAU/6);disk(c,19,0,1.9,'#a56030');
    }
    if([2,6,8].includes(id))star(c,0,0,11,cream);
  }else if(branch===1){
    column(c,130,70,32,t,opts);
    kite(118+sin(t)*16,y-13+10*cos(t*1.26),59,s[L.WING]);
  }else if(branch===2){
    for(let i=0;i<7;i++){
      const x=wrap(41*i-t*22,287)-17;
      bead(c,x,50+18*sin(x*.03),13,i%3===2,t+i,opts.contrast);
    }
    kite(68,46,50);
  }else if(branch===3){
    c.drawImage(images.bus,42,9,175,88);
    for(let j=0;j<3;j++)bead(c,138+j*24,wrap(19*j+32*t,45)-7,8,false,t+j,false);
  }else if(branch===4){
    const third=id===47||id===49||id===94||s[L.LEVELS+47];
    const second=third||id===42||id===44||id===46||id===48||s[L.LEVELS+42];
    kite(166,y-8,63);kite(102,32+8*sin(t*2),36,1);
    if(second)kite(71,y+16,31,3);
    if(third)kite(137,67-sin(t*2)*5,30,2);
  }else if(branch===5){
    const wing=({50:1,51:2,52:3,53:1,54:3,55:2,56:1,57:2,58:3,59:0})[id]??s[L.WING];
    kite(133,y-5,wing===1?97:78,wing);
  }else if(branch===6){
    storm(c,172,36,30,t,true,opts);
    bead(c,166,79,11,true,t,true);
    kite(92,y+3,51,id===67?2:0);
  }else if(branch===7){
    const patch=[72,74,76,78].includes(id);
    creature(c,patch?0:1,patch?94:136,48,patch?119:146,t,.99);
    if(patch)scrap(c,177,y,25,t);
  }else{
    hoop(c,160,63,30,t,false,false,false,true);
    kite(94+59*sin(t*1.2),59+sin(t*1.19)*5,46);
    hoop(c,160,63,30,t,false,false,true,true);
  }
  c.restore();
}
