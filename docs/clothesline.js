// The hand-painted shirts double as a weather instrument. This is cosmetic
// and lives entirely on the public cover. It never opens a save.
import {images,preload,clamp,wrap,hash,rod,shine,creature,star,TAU,cos,sin,PI} from './play/art.js';
import {Rig} from './play/rig.js';
const pieces=[
 [6,273,6,'cream tea towel'],[279,562,14,'striped shirt'],[574,870,22,'scarlet shirt'],[880,1027,30,'missing sock'],
 [1652,1798,70,'striped sock'],[1034,1314,78,'yellow tea towel'],[1354,1636,86,'white shirt'],[1806,2170,94,'striped tea towel']
];
export function weatherStation(wind,wash,canvas,reduced){
  const forecast=document.getElementById('forecast');
  const sky=document.createElement('canvas');sky.id='shower';sky.hidden=true;
  sky.setAttribute('aria-hidden','true');document.body.append(sky);
  const c=canvas.getContext('2d'),wc=wind.getContext('2d'),sc=sky.getContext('2d');
  let wing=1,kite=new Rig(),occasion=0,started=0,old=0,visible=false,cover=false,request=null,timer;
  const mood=['Psst. Pull a sock.','Spin cycle!','Whale weather!','Sunshower!'];
  const paint=()=>{
    if(request||document.hidden)return;
    request=requestAnimationFrame(step);
  };
  const obs=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.target===wind)cover=e.isIntersecting;
      if(e.target===canvas)visible=e.isIntersecting;
    }
    paint();
  });
  obs.observe(wind);obs.observe(canvas);
  function changeSky(n){
    clearTimeout(timer);occasion=n;started=performance.now();
    sky.hidden=!n;forecast.textContent=mood[n];
    if(n){
      timer=setTimeout(()=>changeSky(0),reduced.matches?5000:11500);
      if(n===2)preload(['friends']).then(paint).catch(()=>{});
    }else sc.clearRect(0,0,sky.width,sky.height);
    paint();
  }
  const tug=()=>{
    if(occasion===0)changeSky(1);
    else changeSky((occasion+1)%mood.length);
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&occasion)changeSky(0);});
  function clothes(){
    const img=images.laundry;
    pieces.forEach(([a,b,at,label],j)=>{
      const button=document.createElement('button'),item=document.createElement('canvas');
      button.type='button';button.setAttribute('aria-label','Tug the '+label);
      button.style.setProperty('--delay',(-.42-j*1.39)+'s');
      button.style.left=at+'%';button.style.top='calc(var(--sag)*'+(at*(100-at)*.000379)+' - 4px)';
      button.onclick=tug;
      item.width=b-a;item.height=376;
      item.getContext('2d').drawImage(img,a,189,b-a,376,0,0,b-a,376);
      button.append(item);wash.append(button);
    });
  }
  function size(canvas,ctx){
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(devicePixelRatio||1,1.35,Math.sqrt(1750000/(w*h)));
    if(!w||!h)return [0,0];
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
    return [w,h];
  }
  function breeze(t){
    const [w,h]=size(wind,wc);
    const portrait=w<h;
    // Highlights and contrails follow the open sky and leave the title clear.
    wc.save();
    for(let i=0;i<14;i++){
      const f=wrap(t*.115+hash(i),1),alpha=clamp(sin(f*PI)*1.25);
      const x=w*(portrait?.066+hash(i+33)*.84:.42+hash(i+5)*.61)-f*w*.19;
      const y=h*(portrait?.44+hash(i+21)*.28:.04+hash(i+1)*.62)+f*h*.035;
      wc.globalAlpha=alpha*.72;
      star(wc,x,y,Math.max(2,w*.0035)*(1+sin(t*2+i)*.6),'#fffde7');
      if(i%5===0&&!reduced.matches){
        wc.globalAlpha=alpha*.44;wc.lineWidth=1.3;wc.strokeStyle='#fffae3';
        wc.beginPath();wc.moveTo(x,y);wc.quadraticCurveTo(x+w*.04,y+h*.023,x+w*.117,y-h*.046);wc.stroke();
      }
    }
    wc.restore();
  }
  function trick(t,life){
    const [w,h]=size(sky,sc);sc.save();
    const f=reduced.matches?1:Math.min(1,life*2.5,(11.5-life)*1.65);
    sc.globalAlpha=clamp(f);
    if(occasion===1){
      sc.fillStyle='#05355825';sc.fillRect(0,0,w,h);
      for(let i=0;i<161;i++){
        const u=hash(i+10),v=hash(i+350),d=u*.46+.73;
        const x=wrap(v*w-t*125*d,w),y=wrap(u*h+t*606*d,h+50)-25;
        rod(sc,x,y,x+5*d,y-19*d,1.6,'#fffae4a1');
        if(i%16===2)star(sc,x,y,4*d,'#f8ffff');
      }
    }else if(occasion===2&&images.friends){
      for(let j=0;j<5;j++){
        const len=Math.min(w*(.18+hash(j+61)*.27),410);
        const x=wrap((1.2-j*.17)*(w+len)-t*(93+j*33),w+len)-len*.47;
        const y=h*(.13+(j%4)*.208)+Math.sin(t+j)*Math.min(50,h*.046);
        creature(sc,j===0||j===4?2:1,x,y,len,t+j,j?.83:.98);
      }
    }else{
      sc.lineWidth=Math.max(4,w*.008);
      const colors=['#fc425f','#ff8934','#ffce15','#70ea9b','#31cfff','#8377f1'];
      for(let [i,col] of colors.entries()){
        sc.beginPath();sc.arc(w*.38,h*.59,w*.54+i*sc.lineWidth,PI*1.17,TAU);
        sc.strokeStyle=col+'77';sc.stroke();
      }
      for(let j=0;j<94;j++){
        const x=wrap(w*hash(j)+32*sin(t+j),w),y=wrap(h*hash(j+11)+t*(72+hash(j)*48),h);
        star(sc,x,y,3+(2+sin(t*2+j))*3,colors[j%6]+'bb');
      }
    }
    sc.restore();
  }
  function display(t,dt){
    if(!images.sails)return;
    c.clearRect(0,0,900,610);c.save();
    c.beginPath();c.setLineDash([6,17]);c.lineCap='round';
    c.ellipse(463,292,365,240,-.16,0,TAU);
    c.lineWidth=3;c.strokeStyle='#fff4d247';c.stroke();c.setLineDash([]);
    shine(c,461,265,378,'#73dfe545');
    for(let i=0;i<16;i++){
      const v=hash(i+20)*TAU;
      star(c,463+cos(v)*(340+hash(i+50)*48),271+sin(v)*228,5+hash(i+3)*9+sin(t+i)*3,'#fbd57d');
    }
    const w=[339,404,305,301][wing];
    kite.draw(c,{x:420+sin(t*1.2)*22,y:220+cos(t*2)*15,w,t,dt,wing,air:false,vy:0,burst:0,
      anchor:[90,534],tailLength:wing===1?.55:.61,shield:0,gust:0,opts:{motion:reduced.matches,economy:false}});
    c.restore();
  }
  function step(now){
    request=null;
    if((!visible&&!cover&&!occasion)||document.hidden)return;
    if(now-old<32&&!reduced.matches)return paint();
    const t=reduced.matches?2.13:now*.001,dt=Math.min(.054,(now-old)*.001);
    if(cover)breeze(t);
    if(visible)display(t,dt);
    if(occasion)trick(t,(now-started)*.001);
    old=now;
    if(!reduced.matches)paint();
  }
  preload(['laundry']).then(clothes).catch(()=>{forecast.hidden=true;});
  preload(['sails']).then(paint).catch(()=>{canvas.hidden=true;});
  reduced.addEventListener('change',paint);
  window.addEventListener('resize',paint);
  document.addEventListener('visibilitychange',paint);
  return {select(id){wing=id;kite.clear();paint();}};
}
