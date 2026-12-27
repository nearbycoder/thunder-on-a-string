import * as L from './layout.js';
const held={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'brake',ArrowRight:'fast',KeyW:'up',KeyS:'down',KeyA:'brake',KeyD:'fast',Space:'pull',ShiftLeft:'ride',ShiftRight:'ride'};
const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const actionable=':is(button:not(:disabled),a[href],input:not([hidden]),[data-reader][tabindex="0"])';
const choices=()=>[...document.querySelectorAll('#ui '+actionable)].filter(b=>b.offsetWidth&&b.offsetHeight);
function updateReaders(){
  // Long descriptions can end up in their own scroller on a short screen.
  // Give those panes a Tab stop when no control inside can get focus.
  for(const el of [...document.querySelectorAll('[data-reader]')].reverse()){
    const scrollable=el.scrollHeight>el.clientHeight+1&&['scroll','auto'].includes(getComputedStyle(el).overflowY);
    if(scrollable&&![...el.querySelectorAll(actionable)].some(b=>b.offsetWidth&&b.offsetHeight))el.tabIndex=0;
    else el.removeAttribute('tabindex');
  }
}
const focus=(b)=>{if(!b)return;b.focus({preventScroll:true});b.scrollIntoView({block:'nearest',inline:'nearest'});};
function adjustSlider(el,change) {
  el.value=Number(el.value)+change;
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
function readingPane(){
  const owner=document.activeElement?.closest('.details,.wardrobe,.location,.road,.branches,.branch-body,.panel-body');
  const areas=[owner,...document.querySelectorAll('.map-grid,.panel-body,.details,.branch-body,.location,.wardrobe,.mission')];
  return areas.find(el=>el&&el.scrollHeight>el.clientHeight+2&&!['hidden','clip'].includes(getComputedStyle(el).overflowY));
}
function next(dir,step=1){
  const buttons=choices(),active=document.activeElement;
  let idx=buttons.indexOf(active);
  if(!buttons.length)return;
  if(idx<0)return focus(document.querySelector('[data-first]')||buttons[0]);
  if(!dir)return focus(buttons[(idx+step+buttons.length)%buttons.length]);
  const [dx,dy]=dir;
  if(active.matches('input[type=range]')&&dx)return adjustSlider(active,dx*5);
  if(dy&&active.matches('[data-reader]')){
    const start=active.scrollTop;
    active.scrollTop+=dy*46;
    if(active.scrollTop!==start)return;
  }
  const box=active.getBoundingClientRect();
  let best=null,value=Infinity;
  for(let el of buttons) {
    if(active===el)continue;
    const r=el.getBoundingClientRect(),x=r.left+r.width/2-box.left-box.width/2,y=r.top+r.height/2-box.top-box.height/2;
    const along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);
    if(along<3)continue;
    const cost=along+.5*side+2.8*side*side/(along+1);
    if(cost<value){value=cost;best=el;}
  }
  if(best)focus(best);
  else focus(buttons[(idx+dx+dy+buttons.length)%buttons.length]);
}
const ordinary=b=>b?.pressed||b?.value>.52;
const readStick=v=>Math.abs(v||0)<.2?0:Math.sign(v)*Math.min(1,(Math.abs(v)-.2)/.8);
export class Controls {
  constructor(game) {
    this.game=game;this.mode=matchMedia('(pointer:coarse)').matches?'touch':'keys';
    this.keys=new Set();this.pointers=new Map();this.locks=new Set();
    this.axis=0;this.throttle=0;this.padId=null;this.padButtons=[];this.buttonsDown=false;this.aim=-1;
    this.wasPad=[];this.trigger=false;this.lastMotion=0;this.edge=0;
    window.addEventListener('resize',updateReaders);
    document.fonts.ready.then(updateReaders);
    window.addEventListener('keydown',ev=>this.keydown(ev));
    window.addEventListener('keyup',ev=>this.keys.delete(ev.code));
    window.addEventListener('blur',()=>{this.clear();if(game.view==='flight')game.pause();});
    const root=document.body;
    root.addEventListener('pointerdown',ev=>this.start(ev));
    root.addEventListener('pointermove',ev=>{
      if(this.pointers.get(ev.pointerId)==='aim'){
        this.point(ev);
      }
    });
    for(let n of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(n,ev=>{
      if(this.pointers.get(ev.pointerId)==='aim'&&n==='pointercancel')this.aim=-1;
      this.pointers.delete(ev.pointerId);
    });
    root.addEventListener('contextmenu',ev=>{if(game.view==='flight')ev.preventDefault();});
    root.addEventListener('click',ev=>{
      // Switch and speech tools can send a single activation without a
      // pointer press or release. Use a second activation to let go.
      const hold=ev.target.closest('[data-hold]');
      if(hold&&game.view==='flight'&&ev.detail===0&&!ev.pointerType){
        if(ev.isTrusted)game.unlock();
        const name=hold.dataset.hold;
        if(name==='up'||name==='down'){
          this.aim=-1;this.locks.delete(name==='up'?'down':'up');
        }
        this.toggleHold(name);
        return;
      }
      const b=ev.target.closest('[data-act]');
      if(!b||b.disabled)return;
      if(ev.isTrusted)game.unlock();
      game.action(b.dataset.act);
    });
    window.addEventListener('gamepaddisconnected',ev=>{if(this.padId===ev.gamepad.index)this.disconnect();});
  }
  toggleHold(name){
    if(this.locks.has(name))this.locks.delete(name);
    else{
      this.locks.add(name);
      if(name==='pull')this.trigger=true;
    }
  }
  focus(previous=null){
    updateReaders();
    let b=previous?choices().find(el=>el.dataset.act===previous):null;
    b=b||document.querySelector('[data-first]')||choices()[0];
    if(this.mode==='pad'||this.mode==='keys'&&(document.body.classList.contains('kb')||!previous))focus(b);
  }
  type(mode) {
    if(mode===this.mode)return;
    if(this.mode==='pad'){
      this.axis=0;this.throttle=0;this.padButtons=[];
    }
    this.mode=mode;
    document.body.classList.toggle('stick',mode==='pad');
    if(this.game.view==='flight')this.game.controlHints();
    if(mode==='pad'&&!document.querySelector('#ui :focus'))this.focus();
  }
  point(e){
    this.aim=this.game.scene.aim(e.clientY);
    this.lastMotion=performance.now();
    const rel=e.clientX/Math.max(1,this.game.scene.w);
    this.edge=rel<.17?Math.max(-1,(rel-.17)*6.8):rel>.82?Math.min(1,(rel-.82)*6.5):0;
  }
  clear(){
    this.keys.clear();this.pointers.clear();this.locks.clear();
    this.aim=-1;this.axis=0;this.throttle=0;this.edge=0;this.trigger=false;
    // A held Pull must not buy a stitch on landing. A neutral controller
    // can select immediately, even on the first frame of the next menu.
    this.padButtons=[];this.ignorePad=this.buttonsDown;this.dir=null;
  }
  hold(name){return this.keys.has(name)||Array.from(this.keys).some(k=>held[k]===name)||
    this.locks.has(name)||[...this.pointers.values()].includes(name)||this.padButtons.includes(name);}
  keydown(e){
    const g=this.game;
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    document.body.classList.add('kb');
    if(!e.repeat)g.unlock();
    this.type('keys');
    if(g.view==='flight'){
      if(e.code==='Escape'||e.code==='KeyP'||e.key==='Tab'){e.preventDefault();if(!e.repeat)g.pause();return;}
      if(e.code==='KeyM'){if(!e.repeat)g.action('mute');return;}
      if(held[e.code]){
        e.preventDefault();
        this.keys.add(e.code);
        if(['up','down'].includes(held[e.code])){
          this.aim=-1;this.locks.delete('up');this.locks.delete('down');
        }
        if(held[e.code]==='pull'&&!e.repeat)this.trigger=true;
      }
      return;
    }
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)g.back();return;}
    if(e.target.matches('input:not([type=range])')){
      if(e.key==='Enter'){e.preventDefault();g.updateSeed();e.target.blur();this.focus();}
      return;
    }
    if(['PageUp','PageDown','Home','End'].includes(e.key)&&!e.target.matches('input')){
      const reader=readingPane();
      if(reader){
        e.preventDefault();
        if(e.key==='Home'||e.key==='End')reader.scrollTop=e.key==='Home'?0:reader.scrollHeight;
        else reader.scrollTop+=reader.clientHeight*.76*(e.key==='PageUp'?-1:1);
      }
      return;
    }
    if(e.key==='Tab'){e.preventDefault();next(null,e.shiftKey?-1:1);return;}
    if(dir[e.key]){e.preventDefault();next(dir[e.key]);return;}
    if(e.key==='Enter'||e.code==='Space'){
      e.preventDefault();if(e.repeat)return;
      if(!document.querySelector('#ui :focus'))this.focus();
      document.activeElement?.click();
    }
  }
  start(e) {
    const g=this.game;
    document.body.classList.remove('kb');
    if(e.pointerType==='touch'||e.pointerType==='pen')this.type('touch');
    else this.type('keys');
    g.unlock();
    if(g.view!=='flight'||e.target.closest('[data-act]'))return;
    let b=e.target.closest('[data-hold]'),name=b?.dataset.hold;
    if(!name&&e.button===2)name='pull';
    if(!name&&e.target===g.scene.canvas){
      name='aim';this.point(e);
      this.locks.delete('up');this.locks.delete('down');
    }
    if(!name)return;
    e.preventDefault();
    if(name==='up'||name==='down'){
      this.aim=-1;this.locks.delete(name==='up'?'down':'up');
    }
    if(name!=='aim'&&g.opts.latch){
      this.toggleHold(name);
      return;
    }else{
      this.pointers.set(e.pointerId,name);
      try{e.target.setPointerCapture(e.pointerId);}catch{}
    }
    if(name==='pull')this.trigger=true;
  }
  values(){
    if(this.aim>=0&&![...this.pointers.values()].includes('aim')){
      if(Math.abs(this.game.e.s[L.Y]-this.aim)<3.6||performance.now()-this.lastMotion>2200)this.aim=-1;
    }
    const axis=this.hold('up')?1:this.hold('down')?-1:this.axis;
    const throttle=this.hold('fast')?1:this.hold('brake')?-1:[...this.pointers.values()].includes('aim')?this.edge:this.throttle;
    if(axis)this.aim=-1;
    const o=this.game.opts;
    const bits=(this.hold('pull')||this.trigger?1:0)|(this.hold('ride')?2:0)|(o.wide?4:0)|(o.sling?8:0)|(o.guide?16:0);
    return [axis,this.aim,throttle,bits];
  }
  disconnect(){
    const active=this.mode==='pad';
    this.padId=null;this.wasPad=[];this.buttonsDown=false;this.clear();
    if(active) {
      this.type(matchMedia('(pointer:coarse)').matches?'touch':'keys');
      if(this.game.view==='flight')this.game.pause();
      this.game.toast('Controller disconnected · Touch or use keys');
    }
  }
  poll(now) {
    let pads;
    try{pads=navigator.getGamepads?.();}catch{return;}
    if(!pads)return;
    let p=this.padId===null?null:pads[this.padId];
    if(!p&&this.padId!==null){this.disconnect();return;}
    if(!p)p=Array.from(pads).find(v=>v?.connected&&v.mapping==='standard'&&v.buttons.some(ordinary));
    if(!p)return;
    const pressed=p.buttons.map(ordinary);
    this.buttonsDown=pressed.some(Boolean);
    let x=readStick(p.axes[0]),y=readStick(p.axes[1]);
    const hit=k=>pressed[k]&&!this.wasPad[k];
    if(this.padId===null){
      this.padId=p.index;this.game.toast('Controller ready · A select · B back');this.ignorePad=false;
    }
    if(this.ignorePad){
      if(!this.buttonsDown)this.ignorePad=false;
      this.wasPad=pressed;return;
    }
    if(pressed.some(Boolean)||Math.abs(x)+Math.abs(y)>.4) {
      this.type('pad');if(pressed.some((down,i)=>down&&!this.wasPad[i]))this.game.unlock();
    }
    if(this.mode!=='pad'){this.wasPad=pressed;return;}
    const game=this.game;
    if(game.view==='flight'){
      this.axis=-y;this.throttle=x;
      this.padButtons=['pull','ride',null,null,null,null,null,'pull',null,null,null,null,'up','down','brake','fast'].filter((n,i)=>n&&pressed[i]);
      if(hit(0)||hit(7))this.trigger=true;
      if(hit(9))game.pause();
    }else{
      const cmd=pressed[12]||y<-.55?'ArrowUp':pressed[13]||y>.55?'ArrowDown':
       pressed[14]||x<-.55?'ArrowLeft':pressed[15]||x>.55?'ArrowRight':null;
      if(cmd&&(!this.dir||this.dir!==cmd||now>=this.again)){
        next(dir[cmd]);this.again=now+(this.dir===cmd?155:370);
      }
      this.dir=cmd;
      if(hit(4))next(null,-1);if(hit(5))next(null,1);
      if(hit(1))game.back();
      else if(hit(9)&&game.view==='pause')game.action('resume');
      else if(hit(0)||hit(9)){
        if(!document.querySelector('#ui :focus'))this.focus();
        document.activeElement?.click();
      }
      if(Math.abs(p.axes[3])>.3){
        const list=readingPane();
        if(list)list.scrollTop+=p.axes[3]*14;
      }
    }
    this.wasPad=pressed;
  }
}
