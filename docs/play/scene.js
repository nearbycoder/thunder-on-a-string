import * as L from './layout.js';
import {images, preload, backdrop, foreground, hangar, postage, creature, skyNames, rod, disk, star, shine, wrap, clamp, mix, ink, cream, honey, red, hash, abs, round, floor, min, max, sin, cos, PI, TAU} from './art.js';
import {patterns} from './story.js';
import {valley,crossing} from './return.js';
import {Rig,littleKite} from './rig.js';
import {targets} from './weather.js';

const events=['','','UPDRAFT','PULL!','SLINGSHOT!','ZAPPED','CLOSE SHAVE!','PATCH','HELLO!','BANKED','BLOCKED','','','SEALED','THE EYE','LOW LINE','RIDE ON','LAST STITCH','CHAIN','GOAL!','GOT MAIL!','DELIVERED!','MISSED'];
export class Scene {
  constructor(canvas,e,opts) {
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});
    this.engine=e;this.opts=opts;this.rig=new Rig();this.skyTime=1;
    this.reset();this.resize();
    new ResizeObserver(()=>this.resize()).observe(canvas);
  }
  reset(){
    this.rig.clear();this.bits=[];this.bursts=[];this.words=[];
    this.force=0;this.white=0;this.last=null;
    this.started=false;
    this.counters=Array.from({length:events.length},(_,j)=>this.engine.s[L.STREAM+j*3]);
  }
  resize(){
    const w=this.w=this.canvas.clientWidth||innerWidth,h=this.h=this.canvas.clientHeight||innerHeight;
    const d=this.d=min(devicePixelRatio||1,this.opts.economy?1:2,Math.sqrt((this.opts.economy?1350000:3600000)/(w*h)));
    this.canvas.width=round(w*d);this.canvas.height=round(h*d);
    this.c.setTransform(d,0,0,d,0,0);this.c.lineCap='round';this.c.lineJoin='round';
    this.rig.clear();
  }
  projection(){
    const {w,h}=this,s=this.engine.s;
    const phone=w<h*.89,small=phone||h<540;
    const top=phone?max(126,h*.205):h<520?61:max(76,h*.158);
    const base=phone?h-max(152,h*.224):h<520?h-73:h-max(86,h*.171);
    const sy=max(1.4,(base-top)/100);
    const span=clamp(451+(w/h-1.6)*104,phone?285:354,629);
    const sx=w/span;
    const x=w*(phone?.225:.256)+min(1,s[L.BURST])*min(22,w*.024);
    const y=base-s[L.Y]*sy;
    const z=clamp(min(w*(phone?.129:.074),h*.132),small?43:63,122);
    return {w,h,sx,sy,base,top,x,y,z,phone,small};
  }
  aim(y){const p=this.projection();return clamp((p.base-y)/p.sy,4,96);}
  scan(onEvent){
    const s=this.engine.s;
    for(let k=0;k<events.length;k++){
      let i=L.STREAM+k*3;
      if(s[i]===this.counters[k])continue;
      this.counters[k]=s[i];
      const p=this.projection();
      const x=p.x+(s[i+1]-s[L.X])*p.sx, y=p.base-s[i+2]*p.sy;
      this.pop(k,x,y,p);onEvent(k);
    }
  }
  pop(k,x,y,p){
    const blue=k===0||k===11||k===12;
    const col=blue?'#80ffff':k===5?'#ebb5ff':k===4?'#fff4bd':'#ffcf52';
    let n=blue?7:k===1?14:k===4||k===13?30:15;
    if(!this.opts.motion)for(let j=0;j<n;j++){
      const a=hash(j+this.skyTime)*TAU,v=p.z*(1.2+hash(39+j)*2.2);
      this.bits.push({x,y,dx:cos(a)*v,dy:sin(a)*v-48,size:2+hash(j+1)*5,
        life:0,duration:.29+hash(88+j)*.48,col:j%3?col:cream});
    }
    if(this.bits.length>270)this.bits.splice(0,this.bits.length-270);
    this.bursts.push({k,x,y,r:p.z,life:0,col});
    if(k===4||k===5||k===6||k===13||k===14){
      this.force=this.opts.motion?0:k===5?5.4:3;
      this.white=this.opts.flashes||this.opts.motion?0:k===5?.12:.068;
    }
    const label=k===2&&this.engine.s[L.POWER]===1?'DEEP DIVE!':k===4&&this.engine.s[L.POWER]===1?'SUPER SLING!':events[k];
    if(label){
      if(k===4)this.words=this.words.filter(o=>o.k!==2);
      if(k===2 && this.engine.s[L.GUST]<=0)return;
      this.words.push({text:label,k,x,y:y-p.z*.72,life:0,col:k===5?'#ffb1d1':k===2?'#90fff5':'#ffdf72'});
    }
    // Keep one compact ribbon of feedback when several catches coincide.
    if(this.words.length>2)this.words.splice(0,this.words.length-2);
  }
  // A distant fork feeds the charged cloud. One short, decaying stroke
  // keeps the direction of transfer legible without flashing the screen.
  lightning(c,p) {
    if(this.opts.motion||this.opts.flashes)return;
    for(const b of this.bursts) {
      if(b.k!==5&&b.k!==6)continue;
      const f=clamp(b.life/.55),r=p.z;
      if(f>=1)continue;
      const points=[[b.x,b.y]];
      for(let j=1;j<=15;j++){
        const u=j/15,drift=(hash(Math.round(b.y)+j)-.49)*.73;
        points.push([b.x+r*(u*2.56+drift+.19*sin(u*16)),b.y-u*(b.y+18)]);
      }
      c.save();c.globalAlpha=.92*(1-f*f)*(1-f*.65);
      c.lineCap='round';c.lineJoin='miter';c.miterLimit=2.9;
      c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
      for(const [size,color] of [[22,'#5f42cf42'],[11,'#ffb94b67'],[6,'#ffca59'],[3.2,'#ffffed']]){
        c.lineWidth=max(1.3,r*.01*size);c.strokeStyle=color;c.stroke();
      }
      for(const j of [3,7,11]){
        const [x,y]=points[j],dir=j===7?1:-1;
        c.beginPath();c.moveTo(x,y);
        for(let k=1;k<=7;k++)c.lineTo(x+dir*r*(k*.134+.22*hash(j*6+k)),y-r*(k*.134+hash(j*k)*.23));
        c.lineWidth=1.9;c.strokeStyle='#fff4c8';c.stroke();
      }
      shine(c,b.x,b.y,r*1.48,'#ffdd8cb9');c.restore();
    }
  }
  sparks(c,dt,p,t) {
    for(let a of this.bits) {
      a.life+=dt;const f=clamp(1-a.life/a.duration);
      a.x+=(a.dx-p.sx*68)*dt;a.y+=a.dy*dt;a.dy+=190*dt;
      if(f<=0)continue;
      c.globalAlpha=clamp(f*2);
      if(a.size>4)star(c,a.x,a.y,a.size*f,a.col);
      else disk(c,a.x,a.y,a.size*f,a.col);
    }c.globalAlpha=1;
    this.bits=this.bits.filter(a=>a.life<a.duration);
    for(let b of this.bursts){
      b.life+=dt;const f=clamp(b.life/(b.k===5||b.k===6?.56:.39));
      if(f>=1)continue;
      const a=b.k===4||b.k===6||b.k===13?1.2:.58;
      b.x-=dt*p.sx*85;c.globalAlpha=(1-f)*.74;
      if(b.k===6&&f<.95){
        const shake=this.opts.motion||this.opts.flashes?0:sin(t*9);
        c.beginPath();c.moveTo(b.x,b.y);
        for(let j=1;j<7;j++){
          const u=j/7;
          const bend=(hash(j*3+shake*.38)-.5)*p.z*.49;
          c.lineTo(mix(b.x,p.x,u)+bend,mix(b.y,p.y,u)-p.z*.12*sin(PI*u));
        }
        c.lineTo(p.x,p.y);
        c.strokeStyle='#3d285b';c.lineWidth=8;c.stroke();
        c.strokeStyle='#ffba32';c.lineWidth=5;c.stroke();
        c.strokeStyle='#fffbc5';c.lineWidth=2.6;c.stroke();
        shine(c,b.x,b.y,p.z*.74,'#ffeb858f');
      }
      c.beginPath();c.arc(b.x,b.y,b.r*(.12+f*a),0,TAU);c.strokeStyle=b.col;c.lineWidth=1+4*(1-f);c.stroke();
    }c.globalAlpha=1;this.bursts=this.bursts.filter(b=>b.life<.39);
    this.force*=Math.exp(-dt*11);this.white*=Math.exp(-dt*9);
  }
  callouts(c,dt,p) {
    for(let o of this.words)o.life+=dt;
    this.words=this.words.filter(o=>o.life<.87);
    if(!this.words.length)return;
    const size=clamp(p.z*.30,15,29),gap=size*1.24;
    const anchor=this.words.at(-1);
    const x=max(size*3.6,p.x-p.z*(p.phone?.33:1.15));
    const high=p.y<p.top+p.z*.96+gap;
    const ty=high?p.y+p.z*.96+gap:p.y-p.z*.8;
    const bottom=clamp(ty-min(1,anchor.life)*size*.6,p.top+2*gap,p.base-8);
    c.save();c.translate(x,bottom);c.rotate(-.064);
    c.textAlign='center';c.lineJoin='round';c.lineWidth=clamp(size*.19,3.3,5.7);
    c.font=size+'px Lilita, sans-serif';c.strokeStyle=ink;
    this.words.forEach((o,j)=>{
      c.globalAlpha=clamp(3-3*o.life/.87);
      const y=gap*(1+j-this.words.length);
      c.strokeText(o.text,0,y);c.fillStyle=o.col;c.fillText(o.text,0,y);
    });
    c.restore();
  }
  flock(c,p,t,air) {
    const s=this.engine.s;
    if(!s[L.LEVELS+40])return;
    for(let j=0;j<3;j++){
      if(j===1&&!s[L.LEVELS+42] || j===2&&!s[L.LEVELS+47])continue;
      const y=air?p.base-p.sy*clamp(s[L.HELPER_Y]+[0,15,-15][j],-5,105):p.y+p.z*(.21+.22*j)+sin(t*2+j)*6;
      const x=air?p.x-p.sx*18-p.z*(j===0?.55:.39):p.x-p.z*(.86+j*.44);
      c.save();c.globalAlpha=.85;
      rod(c,x,y,x-p.z*.45,y+p.z*.35,1.5,'#fffac5');
      const size=p.z*(air?.48:.33);
      littleKite(c,x,y,.45+sin(j+t*2)*.19,size,[1,0,3][j],t,true);
      star(c,x+size*.29,y-size*.3,5,'#ffffff'); c.restore();
    }
  }
  wind(c,p,s,t) {
    if(this.opts.motion)return;
    const u=clamp(s[L.BURST]), n=this.opts.economy?8:17;
    c.save();c.lineCap='round';
    for(let j=0;j<n+(u>0?14:0);j++){
      const f=hash(j+.4),a=wrap(hash(j+7)*(p.w+245)-s[L.X]*(.75+f*1.7)-t*41,p.w+245)-50;
      const b=p.h*(.15+.72*hash(j+53))+sin(t*.77+j)*16;
      const len=25+f*80+u*61, bend=cos(t*2+j)*6;
      c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+len*.46,b+bend,a+len,b-bend*.31);
      c.strokeStyle='rgba(255,255,240,'+(.23+u*.35)+')';c.lineWidth=1+f*1.6;c.stroke();
    }
    if(u>0) {
      for(let i=0;i<13;i++){
        const x=wrap(hash(i)*p.w-s[L.X]*2,p.w);
        const y=(i%2===0?.16:.84)*p.h+hash(i+54)*31;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+u*p.z*1.4,y+(i%2?2:-2));c.lineTo(x+40,y+2.5);
        c.globalAlpha=.32*u;c.fillStyle=ink;c.fill();
      }
    }
    c.restore();
  }
  tow(c,p,t) {
    const s=this.engine.s;
    if(!s[L.TOW])return;
    const a=p.x-p.sx*42,b=p.base-s[L.NET_Y]*p.sy;
    const size=clamp(s[L.TOW]*p.sy*.64,16,p.z*.9);
    c.save();c.strokeStyle='#79472c';c.lineWidth=2;
    rod(c,p.x,p.y,a,b-size,1.6,cream);rod(c,p.x,p.y,a,b+size,1.6,cream);
    c.translate(a,b);c.rotate(sin(t*4)*.07);
    c.beginPath();c.moveTo(0,-size);c.bezierCurveTo(-size*1.6,-size,-size*1.25,size,0,size);
    c.fillStyle='#ffdd7b63';c.fill();c.strokeStyle='#815522';c.lineWidth=3;c.stroke();
    for(let i=0;i<5;i++){
      c.beginPath();c.ellipse(-size*.17*i,0,size*.33,size*(1-i*.08),0,0,TAU);
      c.lineWidth=i===0?4:1.3;c.strokeStyle=i===0?'#fcbe39':'#c07c2b';c.stroke();
    }
    c.restore();
  }
  draw(dt,air,aim=-1,arrival=-1){
    const c=this.c,w=this.w,h=this.h,s=this.engine.s,opts=this.opts;
    if(!images.valley||!w||!h)return;
    if(!opts.motion)this.skyTime+=dt;
    let t=this.skyTime,stage=air?s[L.START_ROUTE]:s[L.ROUTE];
    if(!air&&s[L.MODE]===3)stage=5;
    if(air&&stage===5)stage=skyNames.indexOf(patterns[s[L.WEATHER]][2]);
    const p=this.projection(), dock=arrival>=0, finale=dock&&s[L.FINISH]===4;
    if(air!==this.started){this.started=air;this.rig.clear();}
    if(!air||(!opts.motion&&s[L.TIME]<.62)){
      const f=air?1-(1-clamp(s[L.TIME]/.62))**3:0;
      p.x=mix(w*(p.phone?.726:.659)+sin(t*.6)*w*.031,p.x,f);
      p.y=mix(h*(p.phone?.29:.295)+cos(t*1.12)*h*.045,p.y,f);
      p.z=mix(clamp(min(w*(p.phone?.26:.18),h*.288),80,305),p.z,f);
    }
    c.save();
    if(air&&this.force>.05)c.translate(sin(t*59)*this.force,cos(t*47)*this.force);
    backdrop(c,w,h,t,stage,s,air,opts);
    if(!air&&stage>0)creature(c,(stage-1)%3,w*wrap(.84-t*.017,1.35),h*.405+sin(t*.63)*h*.032,p.z*.61,t,.62);
    valley(c,p,s,t,air,opts);
    const anchor=hangar(c,w,h,t,s,air,opts);
    if(air){
      this.wind(c,p,s,t);this.lightning(c,p);
      if(!dock)targets(c,s,p,t,opts);
      if(aim>=0){
        const y=p.base-aim*p.sy;
        c.save();c.strokeStyle='#fffbdfad';c.lineWidth=1.75;c.setLineDash([3,5]);
        c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+p.z*.83,y);c.stroke();
        disk(c,p.x+p.z*.83,y,5,cream);c.restore();
      }
      this.tow(c,p,t);
    }
    if(dock){
      crossing(c,p,s,t,arrival,opts);
      if(!opts.motion){
        const f=arrival*arrival*(3-2*arrival);
        p.x+=f*w*(finale?.35:.15);p.y=mix(p.y,h*(finale?.35:.62),f)-sin(arrival*PI)*p.z*.74;
        p.z*=1+f*(finale?.7:.13);
      }
    }
    const thread=s[L.RIBBON], grade=thread===7?3:thread?s[L.BADGES+thread-1]:0;
    this.flock(c,p,t,air);
    if(air)this.sparks(c,dt,p,t);
    this.rig.draw(c,{x:p.x,y:p.y,w:p.z*(air?1.12:1),t,dt,wing:s[L.WING],air,vy:air?s[L.VY]:0,
      burst:air?s[L.BURST]:0,anchor,shield:air?s[L.SHIELD]:0,
      gust:air?s[L.GUST]:0,charged:air&&this.bursts.some(b=>b.k===6),opts,deep:s[L.DIVE]>.22,thread,grade,pull:air?s[L.EARLY]:0,pin:s[L.PIN]?this.engine.call('post'):0});
    if(air&&s[L.POST]&&s[L.CARRY]){
      const a=p.x-p.z*(.78+.06*sin(t*4)),b=p.y+p.z*(.42+.1*cos(t*5));
      rod(c,p.x,p.y,a,b,3,ink);rod(c,p.x,p.y,a,b,1.5,cream);
      postage(c,0,a,b,p.z*.66);
    }
    if(air){
      if(!dock)targets(c,s,p,t,opts,true);
      foreground(c,w,h,t,finale&&arrival>.4?5:stage,s,opts);
      this.callouts(c,dt,p);
      if(this.white>.01){c.fillStyle='rgba(255,252,215,'+this.white+')';c.fillRect(0,0,w,h);}
    }
    c.restore();
  }
}
