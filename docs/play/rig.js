import { ribbons } from './story.js';
import { images, sails, paintFrame, postage, rod, disk, star, shine, PI, TAU, abs, min, max, sin, cos, hypot, clamp, mix, ink, cream, honey } from './art.js';

// A short position-based string solver. A fixed root, gravity, relative wind,
// oscillation and three length constraint passes keep the forks independent.
class Ribbon {
  constructor(side){this.side=side;this.p=[];}
  step(x,y,len,t,dt,dir,wind,air) {
    const N=19, h=len/N;
    if(!this.p.length || hypot(x-this.p[0].x,y-this.p[0].y)>len*.6){
      this.p=Array.from({length:N+1},(_,i)=>{
        let a=x+dir*i*h*.81,b=y+(air?.31:.61)*i*h;
        return {x:a,y:b,px:a,py:b};
      });
    }
    if(dt<=0){
      const dx=x-this.p[0].x,dy=y-this.p[0].y;
      for(const node of this.p){node.x+=dx;node.y+=dy;node.px+=dx;node.py+=dy;}
      return;
    }
    let parts=max(1,Math.ceil(dt*75));
    dt=clamp(dt/parts,.001,.016);
    const p=this.p,side=this.side;
    for(let j=0;j<parts;j++){
      p[0].x=x;p[0].y=y;
      for(let i=1;i<=N;i++){
        const a=p[i],u=i/N;
        const dx=(a.x-a.px)*.886,dy=(a.y-a.py)*.886;
        const wave=sin(t*(air?7.5:4.6)-u*7+side*.75);
        a.px=a.x;a.py=a.y;
        const gust=wind*len*dt*dt;
        a.x+=dx+dir*gust*(17+wave*7);
        a.y+=dy+gust*((air?4:10)+15*wave+side*5);
      }
      for(let k=0;k<4;k++){
        for(let i=1;i<=N;i++){
          const a=p[i-1],b=p[i],rx=b.x-a.x,ry=b.y-a.y;
          const diff=1-h/(hypot(rx,ry)||.001);
          const weight=i===1?1:.54;
          b.x-=rx*diff*weight;b.y-=ry*diff*weight;
          a.x+=rx*diff*(1-weight);a.y+=ry*diff*(1-weight);
        }
      }
    }
  }
  draw(c,width,t,thread,grade) {
    const p=this.p, side=this.side;
    c.save();c.lineJoin='round';c.lineCap='round';
    const edges=p.map((a,i)=>{
      const b=p[max(0,i-1)],d=p[min(p.length-1,i+1)],dx=d.x-b.x,dy=d.y-b.y;
      const h=hypot(dx,dy)||.001,w=width*(.38+.23*sin(i*.46-t*4+side))*(1.13-i*.014);
      return [a.x+dy*w/h,a.y-dx*w/h,a.x-dy*w/h,a.y+dx*w/h];
    });
    c.beginPath();
    for(let i=0;i<edges.length;i++)c.lineTo(edges[i][0],edges[i][1]);
    c.lineTo(p[p.length-2].x,p[p.length-2].y);
    for(let i=edges.length-1;i>=0;i--)c.lineTo(edges[i][2],edges[i][3]);
    const [,first,second,shade,light]=ribbons[thread];
    c.closePath();c.strokeStyle=shade;c.lineWidth=max(1,width*.15);c.stroke();
    const dye=thread===7?c.createLinearGradient(p[0].x,p[0].y,p[p.length-1].x,p[p.length-1].y):null;
    if(dye)['#ff375b','#ffa424','#fcf790','#56d291','#75e8ff','#7360df','#ef53df'].forEach((k,i)=>dye.addColorStop(i/6,k));
    c.fillStyle=dye||(side===1?first:second);c.fill();
    c.beginPath();
    for(let i=0;i<edges.length;i++)c.lineTo(edges[i][0],edges[i][1]);
    c.strokeStyle=light;c.lineWidth=max(.8,width*.08);c.stroke();
    if(grade>=2) {
      c.lineWidth=max(.85,width*.11);
      c.setLineDash([width*.29,width*.38]);c.strokeStyle=cream;c.beginPath();
      for(let a of p)c.lineTo(a.x,a.y);
      c.stroke();c.setLineDash([]);
    }
    if(grade>=3)for(let i=5;i<p.length;i+=6)star(c,p[i].x,p[i].y,width*(.37+.2*sin(t*6+i)),cream);
    c.restore();
  }
}

export function littleKite(c,x,y,angle,w,wing,t,ghost=false) {
  c.save();c.translate(x,y);c.rotate(angle);
  if(ghost){
    c.strokeStyle='#ffd472';c.lineWidth=2;c.beginPath();c.moveTo(0,w*.36);
    c.bezierCurveTo(-w*.1,w*1.4,-w,w*.56,-w*.84,w*1.65+sin(t*6)*7);c.stroke();
  }
  const box=sails[wing], h=w*box[3]/box[2];
  paintFrame(c,images.sails,box,-w*.5,-h*.43,w,h);
  c.restore();
}

export class Rig {
  constructor(){this.tails=[new Ribbon(-1),new Ribbon(1)];this.turn=.35;this.trail=[];}
  clear(){this.trail=[];this.tails.forEach(r=>r.p=[]);}
  draw(c,{x,y,w,t,dt,wing,air,vy,burst,anchor,shield,gust,charged,opts,deep,thread=0,grade=0,pull=0,tailLength=1,pin=0}) {
    const phase=opts.motion?0:t;
    const nose=air?clamp(.49-vy*.0056,-.43,1.14):.43+.13*sin(phase*1.83);
    this.turn=mix(this.turn,nose,clamp(dt*12));
    const a=this.turn+sin(phase*5)*.025;
    const rect=sails[wing];
    const h=w*rect[3]/rect[2];
    const bottom=wing===1?.49:wing===2?.54:.52;
    const bx=x-sin(a)*h*bottom,by=y+cos(a)*h*bottom;
    const [ax,ay]=anchor;
    const sag=air?clamp(1-burst*.82)*min(82,w*.67):w*.24;
    const tug=sin(phase*2.1)*sag*.11;
    c.save();c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(ax,ay);
    c.bezierCurveTo(mix(ax,x,.32),mix(ay,y,.28)-sag*.54+tug,mix(ax,x,.78),mix(ay,y,.76)+sag,x,y);
    c.lineWidth=air?3:3.5;c.strokeStyle='#20314372';c.stroke();
    c.lineWidth=air?1.55:1.8;c.strokeStyle=burst>.42?'#fff4a3':'#fffbdf';c.stroke();
    if(charged){
      c.save();
      c.lineWidth=7;c.strokeStyle='#ffae2e88';c.stroke();
      c.lineWidth=3;c.strokeStyle='#fff782';c.stroke();
      c.setLineDash([13,16]);c.lineDashOffset=opts.motion||opts.flashes?0:phase*186;
      c.strokeStyle='#fff';c.stroke();c.restore();
    }
    if(air && !opts.motion) {
      const trail=this.trail;
      if(dt>0){
        for(let p of trail){p.x-=dt*w*(3.2+burst);p.age+=dt;}
        trail.unshift({x,y,age:0});
        while(trail.length&&trail[trail.length-1].age>.54)trail.pop();
      }
      if(burst>0 || abs(vy)>40) {
        for(let j=-1;j<=1;j++){
          c.beginPath();
          for(let i=0;i<trail.length;i++) {
            const p=trail[i],a=i/trail.length;
            c.lineTo(p.x-a*w*.4,p.y+w*(j*(.22+a*.12)+sin(a*4)*.08));
          }
          c.lineWidth=(j===0?5:2)*(deep?1.3:1);
          c.globalAlpha=.25+.34*min(1,burst);
          c.strokeStyle=j===0?'#ffd45d':'#fff9e2';c.stroke();
        }c.globalAlpha=1;
      }
    }
    for(let j=0;j<2;j++){
      const ribbon=this.tails[j];
      const len=w*tailLength*(air?j===0?1.58:1.16:j===0?1.48:1.06);
      ribbon.step(bx,by,len,phase,opts.motion?0:dt,air?-1:1,air?1.28:1,air);
      ribbon.draw(c,w*(air?.088:.082),phase,thread,grade);
    }
    if(air&&pull>0&&!opts.motion){
      const f=1-clamp(pull/.37);
      for(const i of [-1,1]){
        const px=mix(ax,x,.65+.33*f),py=mix(ay,y,.65+.33*f);
        c.beginPath();c.moveTo(px,py);
        c.quadraticCurveTo(mix(x,px,.5)+w*.07, mix(y,py,.5)+w*.15*i, x,y);
        c.strokeStyle=i>0?'#ffcf6f':'#fffbec';c.lineWidth=(1.1-f)*3;c.stroke();
      }
    }
    if(air&&gust>0){
      c.beginPath();c.arc(x,y,w*.63,-PI/2,-PI/2+TAU*clamp(gust/1.08));c.strokeStyle='#703c20';c.lineWidth=5;c.stroke();
      c.strokeStyle='#ffed7d';c.lineWidth=3;c.stroke();
    }
    if(burst>0||gust>0) {
      c.globalCompositeOperation='lighter';
      shine(c,x,y,w*.92,'#ffae353e');c.globalCompositeOperation='source-over';
    }
    c.translate(x,y);c.rotate(a);
    const roll=clamp(vy*.003,-.32,.32)+sin(phase*3.7)*.05;
    c.transform(1-abs(roll)*.32,roll*.18,0,1+sin(phase*6)*.015,0,0);
    if(!opts.economy){c.shadowColor='#35190356';c.shadowOffsetY=w*.036;c.shadowBlur=w*.037;}
    paintFrame(c,images.sails,rect,-w*.5,-h*.43,w,h);
    c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
    // Thread knot and sunlit edge on bank.
    if(wing===0){
      const sweep=c.createLinearGradient(-w*.5,0,w*.46,0);
      sweep.addColorStop(0,'#fff19400');
      sweep.addColorStop(clamp(.5+.33*sin(phase*2.2)), '#fff6ae41');
      sweep.addColorStop(1,'#fff19400');
      c.fillStyle=sweep;c.beginPath();c.moveTo(0,-h*.4);
      c.lineTo(w*.35,0);c.lineTo(0,h*.48);c.lineTo(-w*.33,.01*h);c.fill();
      disk(c,0,0,w*.016,'#ffe597');
    }
    if(pin){
      const y0=h*.18;
      if(pin===24){
        shine(c,0,y0,w*.39,'#ffe25cc9');
        for(let j=0;j<4;j++){
          const k=j*Math.PI*.5+phase;
          star(c,cos(k)*w*.25,y0+sin(k)*w*.18,w*.055,cream);
        }
      }
      postage(c,2,0,y0,w*.41);
    }
    c.restore();
    if(shield>0&&air){
      c.save();
      for(let j=0;j<shield;j++) {
        let alpha=PI*.91+j*.57+sin(phase*3)*.09;
        const a=x+cos(alpha)*w*.68,b=y+sin(alpha)*w*.68;
        disk(c,a,b,w*.096,'#0b4a66');
        disk(c,a,b,w*.075,'#2caaca');
        star(c,a,b,w*.061,cream);
      }
      c.restore();
    }
  }
}
