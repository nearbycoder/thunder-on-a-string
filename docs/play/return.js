// The choices in the last chapter change what follows the laundry truck.
// These layers carry no collectibles or gameplay state.
import * as L from './layout.js';
import {images,creature,backdrop,clamp,wrap,mix,hash,sin,cos,min,max,PI,TAU,cream,rod,star,shine} from './art.js';

export function valley(c,p,s,t,air,opts) {
  const ending=s[L.ENDING];
  if(!ending)return;
  const {w,h,z,x,y}=p;
  const travel=opts.motion||!air?0:s[L.X];
  const small=opts.economy;
  c.save();
  // Tiny distant balloons rise from the refilled wells.
  if(ending===2)for(let i=0;i<(small?5:14);i++){
    const a=wrap(w*hash(i+70)-travel*(.22+.12*hash(i+12))-t*(7+9*hash(i+9)),w+110)-55;
    const b=h*(.88-wrap(hash(i+37)+t*.015,.79));
    const r=(4+hash(i+15)*10)*min(1.26,h/760);
    c.save();c.translate(a,b);c.rotate(sin(i+t*1.7)*.16);
    shine(c,0,0,r*3,'#ff9f4aaa');
    c.beginPath();c.moveTo(-r*.56,-r);c.bezierCurveTo(-r,-r*.36,-r*.69,r*.2,-r*.45,r);
    c.lineTo(.45*r,r);c.bezierCurveTo(r*.69,r*.2,r,-r*.36,r*.56,-r);c.closePath();
    c.strokeStyle='#7b421f';c.lineWidth=1.25;c.stroke();
    const dye=c.createLinearGradient(0,-r,0,r);
    dye.addColorStop(0,'#d63928');dye.addColorStop(.6,'#ffaf28');dye.addColorStop(1,'#fffbd2');
    c.fillStyle=dye;c.fill();
    rod(c,-r*.64,-r,r*.64,-r,1.6,'#722b25');rod(c,-r*.4,r,r*.4,r,1.6,'#783322');
    star(c,0,r*.44,r*.62,cream); c.restore();
  }
  if(ending===1)for(let j=0;j<(small?9:26);j++){
    const f=hash(j+43),a=wrap(hash(j+93)*w-travel*(.48+.33*f)-t*(19+21*f),w+70)-35;
    const b=wrap(hash(j+39)*h+t*(12+22*f)+sin(t+.77*j)*12,h+60)-30;
    const r=1+f*4.5;
    c.save();c.translate(a,b);c.rotate(j+t*.83);c.scale(1,.63+sin(t+f*10)*.36);
    c.fillStyle=j%3?'#ffeddd':'#ffd1cf';c.strokeStyle='#f9776299';c.lineWidth=1;
    for(let i=0;i<5;i++){
      c.rotate(TAU/5);c.beginPath();c.ellipse(0,r,r*.64,r,0,0,TAU);c.fill();c.stroke();
    }
    star(c,0,0,r,'#f2a53f');c.restore();
  }
  if(ending===3){
    const size=min(w*.24,h*.19);
    const a=air?x*.53:wrap(w*.85-t*12,w+2*size)-size*.58;
    const b=air?h*(.75+.07*sin(t*.73)):h*(.43+.07*sin(t*.81));
    creature(c,1,a,b,size,t*.72,.93);
    for(let j=0;j<5;j++){
      const u=wrap(t*.54+j*.2,1);
      const px=a-size*.17+sin(u*3+j)*size*.15;
      c.beginPath();c.arc(px,b-size*(.13+u*.38),size*(.023+u*.019),0,TAU);
      c.globalAlpha=.9*(1-u);c.strokeStyle=cream;c.lineWidth=1.8;c.stroke();
    }
  }
  c.restore();
}

export function crossing(c,p,s,t,f,opts) {
  const {w,h,x,y,z}=p;
  const eye=s[L.FINISH]===4;
  if(opts.motion)return;
  c.save();c.translate(x,y);
  if(eye) {
    // An aperture of daylight opens over the painted eye, releasing the water.
    const start=clamp((f-.16)/.61);
    const r=start*start*(3-2*start)*Math.hypot(w,h);
    if(r>1){
      c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.translate(-x,-y);
      backdrop(c,w,h,t,5,s,false,opts);
      c.restore();
      c.beginPath();c.arc(0,0,r,0,TAU);
      c.strokeStyle='#fff6ccdd';c.lineWidth=clamp(z*.088,5,14);c.stroke();
    }
    for(let k=0;k<4;k++){
      const u=clamp(start*1.25+k*.097);
      c.beginPath();c.arc(0,0,u*u*Math.hypot(w,h),0,TAU);
      c.globalAlpha=(1-u)*.9;c.lineWidth=5-k;c.strokeStyle=k%2?'#ffdb6e':cream;c.stroke();
    }
    c.globalAlpha=1;
    if(f>.4){
      for(let j=0;j<(opts.economy?30:103);j++){
        const q=hash(j+116);
        const rx=wrap(hash(j+60)*w-f*(80+50*q),w+26)-x;
        const ry=wrap(hash(j+33)*h+f*(1143+200*q),h+62)-y-29;
        const len=7+21*q;
        rod(c,rx,ry,rx-.23*len,ry+len,1+q*1.55,'#deffffaa');
      }
    }
  }
  const n=opts.economy?18:eye?96:36;
  for(let j=0;j<n;j++){
    const a=hash(j*2)*TAU,def=hash(j+22);
    const step=clamp((f-def*.13)*1.27);
    const rad=(eye?min(w,h)*.88:z*2.3)*step*(.42+def*1.2);
    const px=cos(a+f*.75)*rad;
    const py=sin(a+f*.75)*rad+(eye?1.44:.63)*z*step*step;
    c.globalAlpha=sin(step*PI);
    star(c,px,py,3+9*def,j%3?'#fffddd':'#ffac27');
  }
  c.restore();
}
