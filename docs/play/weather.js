import * as L from './layout.js';
import { TAU, PI, sin, cos, max, min, abs, round, mix, clamp, hash, wrap, disk, star, rod, shine, ink, cream, honey, creature, images, paintFrame, postage } from './art.js';

export function bead(c,x,y,r,gold,t,vivid) {
  c.save();c.translate(x,y);
  if(gold) {
    const pulse=r*(1.2+sin(t*4)*.16);
    shine(c,0,0,r*2.4,'#ffcd2f95');
    for(let i=0;i<4;i++){
      const a=i*PI/2+t*.7,dx=cos(a),dy=sin(a);
      rod(c,dx*pulse,dy*pulse,dx*(pulse+4),dy*(pulse+4),2,'#fff4bb');
    }
  }
  const rect=gold?[354,3,249,311]:[36,3,244,311];
  if(vivid){disk(c,0,0,r*1.34,'#073551');disk(c,0,0,r*1.24,'#fffbdf');}
  paintFrame(c,images.pickups,rect,-r,-r*1.25,r*2,r*2.5);
  if(!vivid)star(c,-r*.47,-r*.31,2.5+sin(t*4),cream);
  c.restore();
}
export function scrap(c,x,y,r,t) {
  c.save();c.translate(x,y);c.rotate(-.17+sin(t*2)*.22);
  shine(c,0,0,r*2.14,'#ffd240b3');
  paintFrame(c,images.pickups,[5,328,299,301],-r,-r,r*2,r*2);
  c.restore();
}
function sign(c,x,y,text,color,size=14,light=cream) {
  c.save();c.translate(x,y);
  c.font='700 '+size+'px Barlow, sans-serif';c.textAlign='center';c.textBaseline='middle';
  const w=c.measureText(text).width+size*1.32,h=size*1.62;
  c.fillStyle=color;c.beginPath();c.roundRect(-w/2,-h*.5,w,h,5);c.fill();
  c.fillStyle=light;c.fillText(text,0,.5);
  c.restore();
}

export function column(c,x,y,r,t,opts) {
  c.save();c.translate(x,y);
  const wide=r*.72;
  // Air streams converge at the mouth and unwind one by one as they climb.
  const fill=c.createLinearGradient(0,-r*2,0,r);
  fill.addColorStop(0,'#cafff600');fill.addColorStop(.62,'#32dac866');fill.addColorStop(1,'#0caaa100');
  c.fillStyle=fill;c.beginPath();c.moveTo(-wide*1.42,-2*r);
  c.bezierCurveTo(wide*.20,-r*.27,-wide*.96,r*.12,-wide*1.01,r);
  c.lineTo(wide*.85,r);c.bezierCurveTo(wide*.47,r*.38,wide*.12,-r*.56,wide*1.4,-2*r);c.fill();
  for(let j=0;j<7;j++){
    const u=wrap(t*.52+j/7,1),b=r*(1-3.45*u);
    const w=wide*(1.21-.74*sin(u*PI)+u*.45);
    const a=sin(t*2+j)*r*.12;
    c.globalAlpha=clamp(1.6*sin(PI*u));
    c.beginPath();c.moveTo(a-w,b+r*.055);
    c.bezierCurveTo(a-w*.51,b+.22*r,a+w*1.14,b-.14*r,a+w*.86,b-.22*r);
    c.bezierCurveTo(a+w*.62,b-.33*r,a-w*.48,b-.18*r,a-w*.76,b-.04*r);
    c.bezierCurveTo(a-w*.98,b+r*.175,a+w*.26,b-r*.092,a+w*1.11,b-r*.33);
    c.strokeStyle='#1275898c';c.lineWidth=4.7;c.stroke();
    c.strokeStyle=j%3?'#fff9d9':'#7bfff1';c.lineWidth=j%3?2.3:3.2;c.stroke();
  }
  c.globalAlpha=1;
  for(let j=0;j<2;j++){
    let cy=r*(.08-.29*j)-4*sin(t*5);
    c.beginPath();c.moveTo(-r*.26,cy+8);c.lineTo(0,cy-5);c.lineTo(r*.26,cy+8);
    c.lineWidth=9;c.strokeStyle='#08586c';c.stroke();c.lineWidth=5;c.strokeStyle='#efffb3';c.stroke();
  }
  for(let j=0;j<6;j++){
    const v=wrap(t*.71+j*.23,1);
    const a=sin(8*j+v*6)*wide;
    star(c,a,r*(.8-2.86*v),4*sin(PI*v)+.5,'#fffeda');
  }
  c.restore();
}

export function storm(c,x,y,r,t,go,opts) {
  c.save();c.translate(x,y);
  const g=c.createRadialGradient(0,0,r*.23,0,0,r*1.5);
  g.addColorStop(0,'#241648ee');g.addColorStop(.53,'#62428cc7');g.addColorStop(1,'#37264a00');
  c.fillStyle=g;c.fillRect(-r*1.6,-r*1.6,3.2*r,3.2*r);
  paintFrame(c,images.pickups,[307,329,333,302],-r*1.14,-r*1.05,r*2.28,r*2.10);
  c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle='#ffd362';c.lineWidth=2.4;
  c.setLineDash([6,6]);c.lineDashOffset=-t*19;c.stroke();c.setLineDash([]);
  if(!opts.flashes&&go){
    c.beginPath();c.moveTo(-3,-r*.54);
    for(let j=1;j<=7;j++)c.lineTo((hash(j+Math.floor(t*10))-0.5)*r*1.3,r*(-.7+j*.19));
    c.lineWidth=3;c.strokeStyle='#edc0ff';c.stroke();
  }
  c.restore();
}

export function hoop(c,x,y,r,t,gate,final,front,small) {
  c.save();c.translate(x,y);
  const rx=r*(gate?.62:.52);
  if(!front){
    shine(c,0,0,r*1.75,gate?'#fff48d85':'#ffbd4929');
    for(let j=0;j<9;j++){
      const a=j*TAU/9+t*.65;
      star(c,rx*1.4*cos(a),r*1.25*sin(a),4+2.1*sin(a*4+t),cream);
    }
    if(!gate){
      rod(c,0,r,2,r*2.3,2,'#865332');rod(c,1,r,3,r*2.3,1,cream);
      for(let i=0;i<2;i++){
        const X=i===0?1:-1;
        c.beginPath();c.moveTo(0,r*.93);c.quadraticCurveTo(X*12,r*1.15,X*(17+sin(t*6)*5),r*1.61);
        c.lineWidth=6;c.strokeStyle=i===0?'#da3b1c':'#f7d780';c.stroke();
      }
    }
  }
  c.beginPath();c.ellipse(0,0,rx,r,0,front?-PI/2:PI/2,front?PI/2:PI*1.5);
  const metal=c.createLinearGradient(0,-r,0,r);
  for(const [u,col] of [[0,'#fff5a1'],[.22,gate?'#ffec59':'#fe9d45'],[.36,'#fff9cc'],[.62,gate?'#f6a126':'#b05f36'],[.87,'#ffd66d'],[1,'#e67422']])metal.addColorStop(u,col);
  const weight=clamp(r*.17,8,16);
  c.lineWidth=weight+4;c.strokeStyle='#763e20';c.stroke();
  c.lineWidth=weight;c.strokeStyle=metal;c.stroke();
  c.lineWidth=weight*.32;c.strokeStyle='#fff4bdcd';c.stroke();
  disk(c,0,-r,weight*.78,'#bd7329');star(c,0,-r,weight*.69,cream);
  if(front)sign(c,0,-r-26,gate?(final?'PULL IN THE EYE':'GOLD SEAL'):'BANK',gate?'#762c22':'#723912',small?13:16);
  c.restore();
}
function airway(c,s,x,y,p,k,r,u,opts){
  const letter=k===9;
  const usable=letter||s[L.CARRY];
  const size=max(p.z*(letter?.87:1.06),min(p.z*1.56,r*1.4));
  const radius=max(size*.55,r);
  c.save();c.translate(x,y);
  if(!usable)c.globalAlpha=.56;
  shine(c,0,0,radius*1.83,letter?'#fffada88':'#72faffe0');
  c.beginPath();c.arc(0,0,radius,0,TAU);
  c.lineWidth=p.small?4:6;c.strokeStyle=ink;c.stroke();
  c.lineWidth=p.small?2:4;c.strokeStyle=cream;c.stroke();
  c.strokeStyle=letter?'#d32a1b':'#0987ac';
  c.setLineDash([radius*.33,radius*.33]);c.lineDashOffset=u*11;c.stroke();c.setLineDash([]);
  if(letter)c.rotate(sin(u*4.7)*.13);
  postage(c,letter?0:1,0,0,size);
  if(!letter)sign(c,0,-radius-16,s[L.CARRY]?'PULL':'NO MAIL',s[L.CARRY]?'#99331d':ink,p.small?12:15);
  if(!opts.motion&&usable)star(c,-radius*.94,radius*.47,6+sin(u*4)*2,cream);
  c.restore();
}
export function targets(c,s,p,t,opts,front=false) {
  const {sx,sy,x,y,z,small,w}=p;
  const cx=v=>x+(v-s[L.X])*sx;
  const cy=v=>p.base-v*sy;
  const u=opts.motion?0:t;
  if(!front){
    // Broken ink catches on a glistening curve, a hand-painted route guide.
    c.save();c.lineCap='round';
    for(let n=0;n<4;n++){
      let i=L.POOL+16*n*L.STRIDE;
      if(s[i]===0 || cx(s[i+1])>w+80 || cx(s[i+1]+360)<-25)continue;
      c.lineWidth=4.6;c.beginPath();
      const point=j=>[cx(s[i+1+j*8]),cy(s[i+2+j*8])];
      c.moveTo(...point(0));
      c.bezierCurveTo(point(1)[0],point(0)[1],point(2)[0],point(3)[1],...point(3));
      c.quadraticCurveTo(point(4)[0],point(4)[1]+9,point(4)[0]+22,point(4)[1]-17);
      if(s[i+5*8])c.quadraticCurveTo(point(5)[0]+8,point(7)[1],...point(7));
      c.strokeStyle='#09648745';c.stroke();c.lineWidth=2.3;
      c.setLineDash([8,10]);c.lineDashOffset=-u*27;c.strokeStyle='#fffde3eb';c.stroke();c.setLineDash([]);
    }
    c.restore();
  }
  // Threats and gusts go behind items. The front half of each hoop overlaps
  // the kite when it threads the opening.
  for(let pass=front?1:0;pass<2;pass++)for(let j=0;j<L.COUNT;j++){
    const i=L.POOL+j*8,k=s[i], dx=s[i+1]-s[L.X];
    if(!k)continue;
    if(front && k!==5 && k!==8)continue;
    if(s[i+4] && !(k===5&&s[i+4]===1&&dx> -60)&&!(k===4&&dx> -44))continue;
    const a=cx(s[i+1]),b=cy(s[i+2]),r=s[i+3]*sy;
    if(a< -155 || a>w+180)continue;
    c.save();c.lineJoin='round';c.lineCap='round';
    if(pass===0){
      if(k===3)column(c,a,b,clamp(r*.82,small?30:42,small?58:88),u,opts);
      if(k===4){
        c.globalAlpha=clamp(1+dx/44);
        storm(c,a,b,clamp(r,20,61),u,dx<39,opts);
      }
      if(k===6){
        if(s[L.LEVELS+70]) {
          c.beginPath();c.moveTo(a-z*2,b+z*.44);c.quadraticCurveTo(a-z,b-z*.45,a,b);
          c.setLineDash([4,7]);c.strokeStyle=cream;c.lineWidth=3;c.stroke();
        }
        const scale=s[i+5]===2?1.94:s[i+5]===1?1.9:1.67;
        creature(c,s[i+5],a,b,z*scale,u);
        star(c,a-z*.73,b-z*.32,8+2*sin(u*5),'#fff5be');
      }
    } else if(k===1||k===2)bead(c,a,b,z*(k===1?.178:.226),k===2,u+j,opts.contrast);
    else if(k===7)scrap(c,a,b,z*.26,u);
    else if(k===9||k===10)airway(c,s,a,b,p,k,r,u,opts);
    else if(k===5||k===8)hoop(c,a,b,max(30,r),u,k===8,s[L.DOORS]+s[L.EYE_START]>=3,front,small);
    c.restore();
  }
}
