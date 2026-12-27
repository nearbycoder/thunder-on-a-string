import {icon} from './icons.js';
import {photos,photoPath} from './photos.js';
import {wings} from './play/stitches.js';
import {lines} from './play/lines.js';
import {weatherStation} from './clothesline.js';

const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const node of all('[data-icon]'))node.innerHTML=icon(node.dataset.icon);
const audio=$('banter'),movie=$('movie'),cinema=$('cinema'),viewer=$('viewer');
const close=el=>el?.closest('dialog')?.close();
for(const button of all('[data-close]'))button.onclick=()=>close(button);
for(const modal of all('dialog')){
  modal.addEventListener('click',e=>{
    const rect=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<rect.x||e.clientY<rect.y||e.clientX>=rect.right||e.clientY>=rect.bottom))modal.close();
  });
}
const open=modal=>{stopVoice();if(!modal.open)modal.showModal();};
$('credits').onclick=()=>open($('roll'));
let firstPlay=true;
function toggleCaptions(enabled){
  const t=movie.textTracks[0];
  if(!t)return;
  t.mode=enabled?'showing':'disabled';
  $('cc').setAttribute('aria-pressed',String(enabled));
}
$('cc').onclick=()=>toggleCaptions(movie.textTracks[0]?.mode!=='showing');
movie.textTracks.addEventListener('change',()=>{
  $('cc').setAttribute('aria-pressed',String(movie.textTracks[0]?.mode==='showing'));
});
$('watch').onclick=e=>{
  if(!cinema.showModal||e.ctrlKey||e.shiftKey||e.metaKey)return;
  e.preventDefault();open(cinema);
  if(movie.ended)movie.currentTime=0;
  if(firstPlay){toggleCaptions(true);firstPlay=false;}
  movie.play().catch(()=>{});
};
cinema.addEventListener('close',()=>movie.pause());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopVoice();movie.pause();}
});

let slide=0;
function showSlide(change=0){
  slide=(slide+change+photos.length)%photos.length;
  const entry=photos[slide],path=photoPath(entry);
  $('count').textContent=('0'+(slide+1)).slice(-2)+' / '+String(photos.length).padStart(2,'0');
  $('place').textContent=entry[1];$('expand').href=path;
  $('picture').src=path;$('picture').alt=entry[3];
  if(viewer.open){
    $('full-name').textContent=entry[1];$('details').textContent=entry[2];
    $('full').src=path;$('full').alt=entry[3];
  }
}
$('expand').onclick=e=>{
  if(!viewer.showModal||e.ctrlKey||e.shiftKey||e.metaKey)return;
  e.preventDefault();open(viewer);showSlide();
};
$('next').onclick=$('next-full').onclick=()=>showSlide(1);
$('previous').onclick=$('prev-full').onclick=()=>showSlide(-1);
document.addEventListener('keydown',e=>{
 if(!viewer.open&&!$('log').contains(e.target))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showSlide(e.key==='ArrowLeft'?-1:1);}
});
function swipe(el){
 let from;
 el.addEventListener('touchstart',e=>{from=e.touches.length===1?e.touches[0]:null;},{passive:true});
 el.addEventListener('touchend',e=>{
   if(!from||!e.changedTouches[0])return;
   const dx=e.changedTouches[0].clientX-from.clientX,dy=e.changedTouches[0].clientY-from.clientY;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)showSlide(dx>0?-1:1);
   from=null;
 },{passive:true});
}
swipe($('full'));swipe($('picture'));showSlide();

const methods={
 touch:[
  ['Steer','Tap a height or hold Rise or Dive. Press near either side to slow down or speed up.'],
  ['Slingshot','Dive toward the double arrows. Hold Pull as you enter the gust. A right-click also pulls.'],
  ['Bank','Fly through the copper hoop to land. Hold Ride to keep flying.'],
  ['Pause','Tap the pause button at the top right.']
 ],
 keys:[
  ['Steer','Use ↑ and ↓ or W and S. Use ← and → or A and D to brake or speed up.'],
  ['Slingshot','Dive toward the double arrows. Hold Space as you enter the gust.'],
  ['Bank','Thread the copper hoop to land. Hold Shift to fly past it.'],
  ['Menus','Esc pauses or goes back. Tab or the arrow keys move focus. Enter selects.']
 ],
 pad:[
  ['Steer','Press a button to connect. Use the left stick or D-pad to steer and change speed.'],
  ['Slingshot','Dive toward the double arrows. Hold A or the right trigger to pull through the gust.'],
  ['Bank','Thread the copper hoop to land. Hold B to keep flying.'],
  ['Menus','Start pauses. A selects and B goes back. LB and RB cycle actions. The right stick scrolls.']
 ]
};
function scheme(mode){
 for(const el of all('[data-input]'))el.setAttribute('aria-pressed',el.dataset.input===mode);
 $('moves').innerHTML=methods[mode].map(([label,line])=>'<dt>'+label+'</dt><dd>'+line+'</dd>').join('');
}
for(const b of all('[data-input]'))b.onclick=()=>scheme(b.dataset.input);
scheme(matchMedia('(pointer:coarse)').matches?'touch':'keys');

const teasers=['pip0','bram0','marlo4'];
let speaking=null;
function stopVoice(){
 audio.pause();
 if(speaking)speaking.setAttribute('aria-pressed','false');
 speaking=null;
}
audio.onended=stopVoice;
teasers.forEach((id,i)=>{
 const [name,text]=lines[id],b=document.createElement('button');
 b.type='button';b.setAttribute('aria-label','Hear '+name);b.setAttribute('aria-pressed','false');
 b.innerHTML='<span aria-hidden="true" class="portrait" style="--x:'+(i*50)+'%"></span><span>'+icon('volume')+name+'</span>';
 b.onclick=()=>{
   const stop=speaking===b;stopVoice();if(stop)return;
   $('quote').textContent='“'+text+'”';
   b.setAttribute('aria-pressed','true');speaking=b;
   audio.src='speech/'+id+'.mp3';audio.volume=.83;
   audio.play().catch(()=>{if(speaking===b)stopVoice()});
 };
 $('people').append(b);
});
const wingText=[
 'Pip’s first kite. An even balance of speed and lift makes it a steady choice for threading the copper hoop.',
 'A tireless glider. Each updraft returns four seconds of line. Trade a little height on the pull for a flight that can last forever.',
 'A high-risk diver. Slingshots climb 45% higher and grazes pay double, but a direct hit costs two more seconds.',
 'A slower hauler with a net 42 units behind you. Bank into a turn and watch it sweep up the beads you missed.'
];
const controls=wings.map(([name],id)=>{
 const button=document.createElement('button');
 button.innerText=['Diamond','Glider','Diver','Collector'][id];
 button.onclick=()=>{
   rig.select(id);$('wing-name').textContent=name;$('wing-story').textContent=wingText[id];
   controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===id));
 };
 $('wings').append(button);return button;
});
const rig=weatherStation($('wind'),$('wash'),$('sail'),reduced);
controls[1].click();

// Support the same controller from the landing page through the launch.
let prev=[],active=false;
function pad(){
 let p;
 try{p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');}catch{}
 if(!p){active=false;prev=[];return;}
 const down=p.buttons.map(b=>b.pressed),hit=i=>down[i]&&!prev[i];
 const dialog=document.querySelector('dialog[open]');
 const menu=[...(dialog||document.body).querySelectorAll('button, a[href], video')].filter(b=>b.offsetWidth&&b.offsetHeight&&!b.classList.contains('skip'));
 let next=hit(5)||hit(15)||hit(13)?1:hit(4)||hit(14)||hit(12)?-1:0;
 if(!document.hidden){
   if(hit(1)&&dialog)dialog.close();
   else if((hit(0)||hit(9))&&cinema.open&&(hit(9)||document.activeElement===movie)){
     if(movie.paused)movie.play().catch(()=>{});else movie.pause();
   }else if(viewer.open&&(hit(14)||hit(15)))showSlide(next);
   else if(next){
     const i=menu.indexOf(document.activeElement);
     const el=menu[i<0?0:(i+next+menu.length)%menu.length];
     el?.focus({preventScroll:true});el?.scrollIntoView({behavior:'instant',block:'nearest'});
   }else if(hit(0)||hit(9)){
     const b=menu.includes(document.activeElement)?document.activeElement:menu[0];
     b?.click();
   }
 }
 prev=down;requestAnimationFrame(pad);
}
function connect(){if(active)return;active=true;requestAnimationFrame(pad);}
addEventListener('gamepadconnected',connect);
connect();
