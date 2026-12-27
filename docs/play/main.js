import {Engine,TICK} from './engine.js';
import {Scene} from './scene.js';
import {sampler,sampleSky} from './sampler.js';
import {images,preload,skyNames,clamp,postage,useCompactArt} from './art.js';
import {Controls} from './input.js';
import {Sound} from './audio.js';
import {Saves,inspect,slots} from './save.js';
import * as L from './layout.js';
import * as V from './views.js';
import {work,stitches,wings} from './stitches.js';
import {routes,goals,patterns,ribbons} from './story.js';
import {icon} from '../icons.js';
import {forecastLink,readForecast} from './forecast.js';

const $=id=>document.getElementById(id);
const {min,max,floor,round,ceil}=Math;
const basics=['valley','sails','bus','ridge','pilot','laundry','clouds','pickups'];
const saveData=!!navigator.connection?.saveData;
const compactArt=saveData||matchMedia('(max-width: 960px)').matches;
useCompactArt(compactArt);
document.body.classList.toggle('compact-art',compactArt);
// Read only the current route from Blood. Do not fetch the rest of the
// campaign to display the first roof. A saved flight needs its own sky
// before the first frame, including a forecast or a carried letter.
function skyArt(s){
 const air=s[L.MODE]===1;
 const route=air?s[L.START_ROUTE]:s[L.MODE]===3?5:s[L.ROUTE];
 const keys=[air&&route===5?patterns[s[L.WEATHER]][2]:skyNames[route]];
 if(route>0||s[L.ENDING]===3)keys.push('friends');
 if(route===4&&air)keys.push('bloom');
 if(s[L.PIN]||s[L.POST]&&[1,2].includes(s[L.MODE]))keys.push('post');
 return keys;
}
function notice(msg) {
 const element=$('toast');
 element.textContent=msg;element.classList.add('visible');
 clearTimeout(notice.timeout);clearTimeout(notice.clear);
 notice.timeout=setTimeout(()=>{
   element.classList.remove('visible');
   notice.clear=setTimeout(()=>element.textContent='',290);
 },3000);
}
class Game {
  constructor(engine,vault,info) {
    this.e=engine;this.s=engine.s;this.vault=vault;
    this.opts=this.vault.prefs(matchMedia('(prefers-reduced-motion:reduce)').matches);
    this.scene=new Scene($('sky'),engine,this.opts);
    this.inputs=new Controls(this);
    this.sound=new Sound(this.opts,line=>this.caption(line));
    this.stack=[];this.ui=$('ui');this.view='';this.branch=0;this.node=0;this.page=0;
    this.accum=0;this.prev=0;this.drawn=0;this.lastCheck=0;this.lastSave=0;this.inactive=document.hidden;
    this.toast=notice;
    this.ui.addEventListener('input',ev=>this.modify(ev.target));
    this.ui.addEventListener('change',ev=>{
      if(ev.target.id==='file')this.importFile(ev.target.files[0]);
      else if(ev.target.id==='seed')this.updateSeed();
    });
    addEventListener('pagehide',()=>this.sleep());
    addEventListener('pageshow',()=>this.wake());
    document.addEventListener('visibilitychange',()=>document.hidden?this.sleep():this.wake());
    addEventListener('storage',event=>{
      if(event.key===slots.live&&event.newValue!==this.vault.tracked)this.conflict();
    });
    this.invite=readForecast(location.hash);
    addEventListener('hashchange',()=>{
      this.invite=readForecast(location.hash);
      this.offerSky();
    });
    this.loadView(true);
    if(info.gain>0&&info.elapsed>=30||info.recovered){this.recap=info;this.show('recap');}
    else if(info.gain>0&&info.elapsed>=5)notice('Condenser +'+V.fmt(info.gain)+' rain · '+round(info.elapsed)+'s away');
    if(info.damaged)notice('The saved flight was unreadable. You can import a backup.');
    this.setStyle();
    this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
  }
  loadView(resuming=false){
    const s=this.s;
    this.stack=[];this.resuming=resuming;
    this.scene.reset();
    this.show(['home','pause','receipt','choice','epilogue'][s[L.MODE]],false);
    this.offerSky();
  }
  offerSky(){
    if(!this.invite||this.vault.conflict)return;
    if(!this.s[L.ENDING]){
      notice('Forecast links open after the story. Keep this link for later.');
      return;
    }
    if(!['home','receipt','routes'].includes(this.view))return;
    this.letter=this.invite;
    this.invite=null;
    this.show('inbox');
  }
  clearLink(){
    try{history.replaceState(history.state,'',location.pathname+location.search);}catch{}
  }
  async copySky(){
    const field=$('permalink');
    if(!field)return;
    try{
      await navigator.clipboard.writeText(field.value);
      notice('Forecast link copied');
    }catch{
      if(field.isConnected){
        field.focus();field.select();field.setSelectionRange(0,field.value.length);
        notice('Copy the selected link, or share the seed and weather.');
      }
    }
  }
  sleep(){
    if(this.inactive)return;
    if(this.view==='flight')this.pause();
    this.inputs.clear();this.sound.suspend();this.save();
    this.inactive=true;this.prev=0;
  }
  wake(){
    if(document.hidden||!this.inactive)return;
    this.inactive=false;this.prev=0;
    const info=this.vault.away();
    this.sound.resume();
    if(this.vault.conflict)this.conflict();
    else if(info.gain>0&&info.elapsed>=30){this.recap=info;this.show('recap');}
    else if(info.gain>0&&info.elapsed>=5)notice('Condenser +'+V.fmt(info.gain)+' rain · '+round(info.elapsed)+'s away');
  }
  unlock(){
    if(this.inactive)return;
    this.sound.unlock();
    if(!this.awake){
      this.awake=true;
      if(this.view==='home'&&this.s[L.RUNS]===0)this.sound.voice('pip0');
    }
  }
  conflict(){
    if(this.view==='conflict')return;
    this.vault.conflict=true;this.inputs.clear();
    this.show('conflict',false);
  }
  save(){
    const ok=this.vault.write();
    if(this.vault.conflict)this.conflict();
    else if(!ok&&this.vault.error&&!this.saveWarned){notice(this.vault.error);this.saveWarned=true;}
    return ok;
  }
  setStyle(){
    document.body.classList.toggle('reduce',this.opts.motion);
    document.body.classList.toggle('contrast',this.opts.contrast);
    this.sound.levels();
  }
  caption(line){
    $('captions').innerHTML=line?`${V.face(['Pip','Bram','Marlo'].indexOf(line[0]))}<span><strong>${line[0]}</strong> ${line[1]}</span>`:'';
  }
  show(name,push=true,keep=null){
    const s=this.s;
    if(push&&this.view&&this.view!==name)this.stack.push(this.view);
    if(this.view!==name){
      this.sound.stopVoice();
      this.inputs.clear();
    }
    this.view=name;document.body.dataset.view=name;
    document.body.classList.toggle('flying',s[L.MODE]===1);
    this.accum=0;
    if(name==='routes'&&!keep){this.route=s[L.ROUTE];this.wing=s[L.WING];}
    if(name==='flight'){
      this.hud();
      this.sound.cue(s[L.START_ROUTE]>=3&&s[L.START_ROUTE]<=4?'eye':'spool',s[L.START_ROUTE]===3||s[L.START_ROUTE]===5&&s[L.WEATHER]===5);
    }else{
      this.render(keep);
      if(name!=='pause'&&s[L.MODE]!==1)this.sound.cue('rooftop',s[L.MODE]===4);
    }
    this.prepareSky();
  }
  prepareSky(){
    const s=this.s,keys=skyArt(s);
    this.loading=null;this.ui.removeAttribute('aria-busy');
    if(!saveData&&s[L.CHAPTER]<20&&s[L.CHAPTER]%5===4){
      // Warm the next patch only on its last contract. A failed prefetch
      // will be retried on demand, so it must never block this flight.
      const next=skyNames[1+floor(s[L.CHAPTER]/5)];
      if(!images[next]||!images.friends)preload([next,'friends']).catch(()=>{});
    }
    if(keys.every(k=>images[k]))return;
    const job=this.loading=preload(keys);
    if(this.view==='flight'){
      this.ui.setAttribute('aria-busy','true');
      $('prompt').textContent='Unfolding the sky…';
    }
    const done=()=>{
      if(this.loading!==job)return false;
      this.loading=null;this.prev=0;this.ui.removeAttribute('aria-busy');
      return true;
    };
    job.then(()=>{
      if(done()&&this.view==='flight')this.instruments();
    }).catch(()=>{
      if(!done())return;
      if(this.view==='flight')this.pause();
      notice('Sky unavailable. Check the connection and try again.');
    });
  }
  render(keep=null){
    const {e,s,opts,view}=this;
    const scrolls={};
    if(keep)for(const name of ['panel-body','branches','road','branch-body','map-grid','location','wardrobe','details']){
      const el=this.ui.querySelector('.'+name);
      if(el)scrolls[name]=[el.scrollTop,el.scrollLeft];
    }
    const screen={
      home:()=>V.home(e,opts,this.inputs.mode,this.vault.storage),
      receipt:()=>V.receipt(e),
      chapter:()=>V.chapterView(e),
      pause:()=>V.pause(e,this.resuming),
      shop:()=>V.shop(e,this.branch,this.node),
      routes:()=>V.atlas(e,this.route,this.wing),
      post:()=>V.postOffice(e,this.stop,this.postWing),
      share:()=>V.postcard(this.letter,true),inbox:()=>V.postcard(this.letter,false),
      book:()=>V.book(e,this.page),postmarks:()=>V.stamps(e),
      settings:()=>V.settings(opts,this.inputs.padId!==null),
      choice:()=>V.choice(e),redirect:()=>V.choice(e,true),
      epilogue:()=>V.epilogue(e),credits:()=>V.credits(e,s[L.MODE]===4),
      saves:()=>V.savesPage(e,this.vault),recap:()=>V.recap(e,this.recap),
      confirm:()=>V.confirmView(...this.confirm),
      conflict:()=>V.shell('A newer flight is open','Another tab saved',`<p>To keep both copies safe, this tab has stopped saving. Export this flight first if you want it, then reload the newer one.</p>`,V.btn('export','Export','cream','save')+V.btn('reload','Reload','','replay','data-first'),{style:'compact',back:null})
    };
    this.ui.classList.toggle('same-view',this.mounted===view);
    this.mounted=view;
    this.ui.innerHTML=screen[view]();
    this.illustrate();
    if(view==='share'){
      const link=$('permalink');
      link.value=forecastLink(location.href,this.letter.weather,this.letter.seed);
      link.onclick=()=>link.select();
    }
    if(view==='shop'){
      const paint=()=>sampler($('sampler'),this.node,s,this.scene.skyTime,opts);
      paint();
      const keys=saveData?[]:[sampleSky(this.branch)];
      if(this.branch===7)keys.push('friends');
      if(keys.some(k=>!images[k]))preload(keys).then(paint).catch(()=>{});
    }
    if(view==='home'||view==='shop')this.available=V.available(e);
    if(keep)for(const [name,[top,left]] of Object.entries(scrolls)){
      if(name==='branch-body'&&keep.includes('branch:')||name==='details'&&keep!=='refresh'||
        (name==='location'||name==='map-grid')&&keep.includes('route:'))continue;
      const el=this.ui.querySelector('.'+name);
      if(el){el.scrollTop=top;el.scrollLeft=left;}
    }
    this.inputs.focus(keep);
    if(view==='shop'||view==='routes'){
      const el=this.ui.querySelector('.branch.chosen,.road-stop.chosen');
      if(el){
        const nav=el.parentNode, box=nav.getBoundingClientRect(), r=el.getBoundingClientRect();
        if(r.left<box.left||r.right>box.right)nav.scrollLeft+=r.left+r.width*.5-box.left-box.width*.5;
        if(r.top<box.top||r.bottom>box.bottom)nav.scrollTop+=r.top+r.height*.5-box.top-box.height*.5;
      }
    }
  }
  illustrate(){
    const stickers=this.ui.querySelectorAll('[data-sticker]');
    if(stickers.length&&!images.stamps){
      preload(['post']).then(()=>this.illustrate()).catch(()=>{});
      return;
    }
    for(const sticker of stickers){
      const c=sticker.getContext('2d'),n=+sticker.dataset.sticker;
      c.clearRect(0,0,182,144);
      postage(c,n,91,72,n===0||n===2?181:155);
    }
  }
  back(){
    const v=this.view;
    if(v==='flight')return this.pause();
    if(v==='crossing')return this.landed();
    if(v==='pause')return this.action('resume');
    if(v==='receipt')return this.action('home');
    if(v==='chapter')return this.action('receipt');
    if(v==='credits'&&this.s[L.MODE]===4)return this.action('afterrain');
    if(['choice','epilogue','conflict','home'].includes(v))return;
    if(v==='inbox')this.clearLink();
    const prev=this.stack.pop();
    if(prev==='routes'&&['share','postmarks','redirect','inbox','shop','post'].includes(v)){
      if(v==='shop')this.wing=this.s[L.WING];
      return this.show('routes',false,'route:'+this.route);
    }
    if(prev)this.show(prev,false);else this.loadView();
  }
  ask(...args){
    this.confirm=args;this.show('confirm');
  }
  pause(){
    if(this.view!=='flight')return;
    this.resuming=false;
    this.show('pause',false);this.save();
  }
  launch(post=-1){
    const s=this.s;
    if(!(post<0?this.e.cmd(1):this.e.cmd(13,post)))return;
    this.stack=[];this.scene.reset();this.resuming=false;this.fired={};
    $('toast').classList.remove('visible');
    this.show('flight',false);this.save();
    this.sound.fx('launch',.76);
    if(s[L.POST])$('announcer').textContent='Airmail. Catch a letter, then hold Pull at its mailbox.';
    else if(s[L.RUNS]===0)this.sound.voice('pip0');
    else if(s[L.ROUTE]===4)this.sound.voice('bram12');
    else if(s[L.RUNS]%6===3)this.sound.voice('pip14','bram14');
    else if(s[L.RUNS]%6===2)this.sound.voice('pip1','bram0');
    if(!s[L.POST])$('announcer').textContent='Flying over '+routes[s[L.ROUTE]][0]+'.';
  }
  crossing(){
    const isEye=this.s[L.FINISH]===4;
    if(this.opts.motion||![1,4].includes(this.s[L.FINISH]))return this.landed();
    if(!this.save()&&this.vault.conflict)return;
    this.view='crossing';document.body.dataset.view=this.view;
    this.inputs.clear();this.arrived=0;this.arrivalTime=isEye?3.5:.7;
    this.ui.innerHTML=isEye?'<button type="button" data-first data-act="skip" class="skip-scene">Skip '+icon('go')+'</button>':'';
    if(isEye)this.sound.cue('eye',true);
  }
  landed(){
    const {s}=this;
    this.stack=[];this.save();
    if(this.vault.conflict)return;
    if(s[L.MODE]===3){
      this.show('choice',false);this.sound.voice('marlo5');
    }else if(s[L.MET]&&s[L.CHAPTER]%5===0&&s[L.CHAPTER]<=20){
      this.show('chapter',false);this.action('listen');
    }else{
      this.show('receipt',false);
      if(s[L.POST]&&s[L.NEW_REPLY])this.sound.fx('bank',.65);
      else if(s[L.MET]&&s[L.CHAPTER]<20)this.sound.voice(...goals[s[L.CHAPTER]].slice(4));
      else if(s[L.FINISH]===1&&s[L.RUNS]%3!==0)this.sound.voice('pip5');
      else if(s[L.FINISH]===2&&s[L.RUNS]%3!==1)this.sound.voice('pip4','bram4');
      this.offerSky();
    }
  }
  event(k){
    const {s,sound}=this;
    sound.event(k,s[L.COMBO]);
    this.fired??={};
    if(!this.fired[k]){
      if(k===6&&s[L.BRUSHES]===0&&!sound.speaking)sound.voice('pip3','bram3');
      if(k===8&&s[L.FRIENDS]===0&&!sound.speaking)sound.voice('pip8','bram8');
      if(k===11&&s[L.RUNS]%5===0&&!sound.speaking)sound.voice('pip7');
      if(k===20)$('announcer').textContent='Letter caught. Pull at the mailbox.';
      if(k===21)$('announcer').textContent=s[L.MAILED]+' delivered.';
      if(k===19)$('announcer').textContent='Route goal reached. Land to start your next goal.';
      if(k===13)notice(s[L.DOORS]+s[L.EYE_START]===3?'Last seal · Pull inside the ring':'Seal opened · '+(s[L.DOORS]+s[L.EYE_START])+' / 4');
      this.fired[k]=true;
    }
  }
  modify(input){
    if(input.dataset.volume){
      const k=input.dataset.volume;
      this.opts[k]=+input.value;
      input.nextElementSibling.value=input.value;
      this.sound.levels();this.sound.sync();this.vault.setPrefs(this.opts);
    }
  }
  updateSeed(){
    const input=$('seed');
    if(!input)return;
    const n=Number(input.value);
    if(!Number.isInteger(n)||n<1||n>999999){input.value=this.s[L.SEED];notice('Choose a number from 1 to 999999');return;}
    this.e.cmd(8,n);this.save();
  }
  async importFile(file){
    if(!file)return;
    try{
      if(file.size>160000)throw Error('This file is too large for a flight save.');
      const raw=await file.text(),{data}=inspect(raw,this.e);
      this.file=raw;
      this.ask('Load this flight?',routes[data[L.ROUTE]][0]+' · '+V.fmt(data[L.RUNS])+' flights · '+V.fmt(data[L.RAIN])+' rain. Your current save will become the undo copy.','replace','Load flight');
    }catch(err){notice(err.message);if($('file'))$('file').value='';}
  }
  pick(branch) {
    this.branch=branch;
    const ids=stitches.filter(a=>floor(a.id/10)===branch).map(a=>a.id);
    this.node=ids.find(i=>!this.e.quote(i,1))??ids.find(i=>!this.e.owned(i))??(branch+90);
  }
  action(action) {
    const [act,raw]=action.split(':'),n=+raw;
    const {s,e,opts,sound}=this;
    if(this.vault.conflict&&act!=='reload'&&act!=='export')return this.conflict();
    if(act==='reload'){location.reload();return;}
    if(act==='skip'&&this.view==='crossing')return this.landed();
    if(act==='launch')return this.launch();
    if(act==='pause')return this.pause();
    if(act==='resume'){this.stack=[];this.prev=0;this.show('flight',false);return;}
    if(act==='land'){if(e.cmd(2))this.landed();return;}
    if(act==='back')return this.back();
    if(act==='home'){
      if(s[L.MODE]===2)e.cmd(3);
      if(s[L.MODE]!==0)return;
      this.stack=[];this.show('home',false);this.save();return;
    }
    if(act==='receipt'){this.stack=[];this.show('receipt',false);return;}
    if(act==='help-goal')return this.ask('Let Bram help?','Bram will finish this goal and secure its rain bonus. The next flight starts with a new goal.','assist-goal','Accept help');
    if(act==='assist-goal'){
      if(e.cmd(11)){
        this.action('home');
        notice('Bram finished the route goal. Check the journal for the story.');
      }
      return;
    }
    if(act==='listen'){
      if(this.view==='chapter')sound.voice(...goals[s[L.CHAPTER]].slice(4));
      else if(this.view==='epilogue')sound.voice('marlo7');
      return;
    }
    if(act==='line'){sound.voice(...goals[n].slice(4));return;}
    if(act==='shop'){
      this.node=Number.isInteger(n)?n:V.suggest(e);
      this.branch=this.node>=90?this.node-90:floor(this.node/10);
      this.show('shop');return;
    }
    if(act==='cycle-branch'){this.pick((this.branch+n+work.length)%work.length);return this.render(action);}
    if(act==='cycle-route'){this.route=(this.route+n+routes.length)%routes.length;return this.render(action);}
    if(act==='ribbon'){
      if(e.cmd(12,n)){this.save();this.render(action);sound.fx('sew',.48);notice(ribbons[n][0]+' tails equipped');}
      return;
    }
    if(act==='post'){
      if(s[L.MODE]===1||!s[L.ENDING])return;
      this.updateSeed();
      this.postWing=this.view==='routes'&&(this.wing===0||e.owned(49+this.wing))?this.wing:s[L.WING];
      this.stop=Number.isInteger(n)?n:s[L.WEATHER];this.show('post');return;
    }
    if(act==='post-stop'){this.stop=n;this.render(action);return;}
    if(act==='dispatch'){
      if(this.view==='post'&&!e.cmd(7,this.postWing))return;
      return this.launch(n);
    }
    if(act==='wear-pin'){
      if(e.cmd(14,1-s[L.PIN])){this.save();this.render(action);sound.fx('sew',.55);}
      return;
    }
    if(act==='share'){
      const last=raw==='last';
      if(!last)this.updateSeed();
      this.letter={weather:s[last?L.LAST_WEATHER:L.WEATHER],seed:s[last?L.LAST_SEED:L.SEED]};
      this.show('share');return;
    }
    if(act==='copy')return this.copySky();
    if(act==='open-sky'&&this.view==='inbox'){
      if(e.cmd(9,this.letter.weather)&&e.cmd(8,this.letter.seed)){
        this.clearLink();this.save();if(this.vault.conflict)return;
        if(this.stack.at(-1)==='routes')this.stack.pop();
        this.route=5;this.wing=s[L.WING];this.show('routes',false,'route:5');
      }
      return;
    }
    if(act==='revisit'){
      if(e.cmd(9,n)&&e.cmd(8,s[L.BEST_SEED+n])){
        this.save();this.stack=[];this.show('home',false);this.show('routes');this.route=5;this.render('route:5');
      }
      return;
    }
    if(act==='branch'){this.pick(n);return this.render(action);}
    if(act==='node'){this.node=n;this.render(action);return;}
    if(act==='buy'){
      const id=this.node;
      if(e.buy(id)){
        sound.fx('sew',.72);
        if(id===30)sound.voice('pip6','bram6');
        if(id===40)sound.voice('pip7','bram7');
        if(id>=50&&id<=52)notice('Equipped · '+wings[id-49][0]);
        else notice(id<90?stitches[id].name+' stitched':work[id-90][0]+' mastery +1');
        this.save();this.render('node:'+id);
      }
      return;
    }
    if(act==='train'){
      if(e.train(this.node,n)){
        sound.fx('sew',.72);this.save();
        notice(work[this.branch][0]+' mastery +'+n);
        this.render('node:'+this.node);
      }
      return;
    }
    if(act==='refund'){
      this.ask('Unpick '+work[this.branch][0]+'?','Recover '+V.fmt(e.quote(this.branch,5))+' rain from this entire branch, including mastery. Your route, records and other stitches stay with you.','unpick','Refund');
      return;
    }
    if(act==='unpick'){
      e.refund(this.branch);this.pick(this.branch);this.save();this.back();notice('Returned every drop');return;
    }
    if(act==='route'){this.route=n;this.render(action);return;}
    if(act==='wing'){this.wing=n;this.render(action);return;}
    if(act==='weather'){e.cmd(9,(s[L.WEATHER]+n+6)%6);this.save();return this.render(action);}
    if(act==='seed'||act==='shuffle'){
      e.cmd(8,act==='shuffle'?1+floor(Math.random()*999999):1+((s[L.SEED]-1+n+999999)%999999));
      this.save();return this.render(action);
    }
    if(act==='select'||act==='fly-route'){
      this.updateSeed();
      if(e.cmd(6,this.route)&&e.cmd(7,this.wing)){
        this.save();this.action(act==='select'?'home':'launch');
      }return;
    }
    if(act==='end'){
      if(this.view==='choice'){
        if(!e.cmd(4,n))return;
        this.stack=[];this.show('epilogue',false);
        sound.fx('bank');sound.voice('pip13','bram13','marlo7');
      }else if(e.cmd(10,n)){this.back();notice('The valley has a new route');}
      this.save();return;
    }
    if(act==='afterrain'){
      if(e.cmd(5)){this.stack=[];this.save();this.show('home',false);this.show('routes');this.offerSky();}return;
    }
    if(act==='mute'||act==='toggle'){
      const k=act==='mute'?'mute':raw;
      opts[k]=!opts[k];
      this.vault.setPrefs(opts);this.setStyle();
      if(k==='economy')this.scene.resize();
      if(k==='mute'&&!opts.mute){sound.unlock();sound.fx('bead',.36);}
      if(act==='toggle'){
        this.ui.querySelector('[data-act="'+action+'"]')?.setAttribute('aria-checked',String(opts[k]));
      }else if(this.view!=='flight')this.render('mute');
      else notice(opts.mute?'Muted':'Sound on');
      return;
    }
    if(act==='book')this.page=0;
    if(act==='page'){
      this.page=n;this.render(action);this.ui.querySelector('.panel-body').scrollTop=0;return;
    }
    if(act==='export'){this.vault.download();return;}
    if(act==='import'){$('file')?.click();return;}
    if(act==='reset')return this.ask('Start over?','A new kite will replace the current journey. Your previous flight will become the undo copy in Save & restore.','new','New game');
    if(act==='undo')return this.ask('Restore the undo copy?','Swap the previous flight with your current one. You can swap them again later.','swap','Restore');
    if(['swap','new','replace'].includes(act)){
      try{
        this.vault.replace(act==='swap'?this.vault.undoCopy():act==='new'?null:this.file);
        this.file=null;this.loadView(true);notice(act==='new'?'New journey started':'Save restored');
      }catch(err){notice(err.message);}
      return;
    }
    if(['book','routes','settings','credits','saves','redirect','postmarks'].includes(act)){this.show(act);return;}
  }
  hud(){
    this.mounted='flight';
    this.ui.innerHTML=V.hud(this.e);
    this.controls=[...this.ui.querySelectorAll('[data-hold]')];
    this.nodes=Object.fromEntries([...this.ui.querySelectorAll('[data-value]')].map(el=>[el.dataset.value,el]));
    this.controlHints();
    this.instruments();
  }
  controlHints(){
    // A pointer can arrive while the previous device is still connected.
    // Keep the target button alive from pointerdown through click.
    const mode=this.inputs.mode,pad=mode==='pad';
    const labels={up:'↑',down:'↓',pull:pad?'A':'Space',ride:pad?'B':'Shift'};
    this.ui.querySelector('.instrument').dataset.pad=mode;
    for(const b of this.controls){
      const hint=b.querySelector('kbd');
      hint.hidden=mode==='touch';
      hint.textContent=mode==='touch'?'':labels[b.dataset.hold];
    }
  }
  hint(){
    const {s,inputs}=this;
    const pad=inputs.mode==='pad',touch=inputs.mode==='touch';
    const pull=pad?'A':touch?'Pull':'Space';
    if(s[L.POST]){
      if(s[L.WATCH]>0)return pull+' · Deliver!';
      const missed=s[L.X]>s[L.STOPS]*800+233;
      return s[L.CARRY]?'Hold '+pull+' at the mailbox':missed?'Watch for the next letter':'Catch a winged letter';
    }
    if(s[L.WATCH]>0)return pull+' · Open the eye!';
    if(s[L.GUST]>0)return pull+' · Slingshot!';
    const left=1593-s[L.X]%1600;
    if(s[L.ROUTE]===4){
      if(s[L.EYE_START]+s[L.DOORS]===3)return 'Pull inside the last seal';
      return 'Thread the gold rings';
    }
    if(left<246&&left>0)return inputs.hold('ride')?'Riding on · Release to bank':'Hoop · '+V.fmt(this.e.estimate(true))+' rain · Hold Ride to pass';
    if(s[L.ROUTE]===5)return 'Forecast · '+max(0,ceil(45-s[L.TIME]))+'s left · '+V.fmt(this.e.score())+' pts';
    if(s[L.STREAM+57]&&this.opts.prompts)return 'Goal met · Find a hoop or fly on';
    if(s[L.LINE]<4)return 'Low line · Keep what you caught';
    if(!this.opts.prompts)return '';

    if(s[L.RUNS]<2&&s[L.TIME]<2.1)return pad?'Stick ↑ ↓ to steer':touch?'Tap a height to steer':'↑ ↓ or point to steer';
    if(s[L.LINK]>0)return pull+' · Use the charge';
    if(s[L.SLINGS]>0&&s[L.BURST]>.4)return 'Wind in the sails!';
    if(s[L.RUNS]<3||s[L.SLINGS]<1&&s[L.CHAPTER]===2)return 'Dive for the arrows · '+pull+' to pull';
    if(s[L.COMBO]>=6)return s[L.COMBO]+' linked · Keep it going';
    return '';
  }
  instruments(){
    const {s,e,opts,inputs}=this;
    const set=(k,val)=>{const el=this.nodes[k];if(el&&el.textContent!==String(val))el.textContent=val;};
    const compact=this.scene.w<425||this.scene.w<900&&this.scene.h<550;
    const numeric=n=>compact?V.short(n):V.fmt(n);
    set('alt',numeric(s[L.ALT]));
    const clock=s[L.START_ROUTE]===5?max(0,45-s[L.TIME]):Infinity;
    const left=min(clock,s[L.LINE]);
    set('line',ceil(left)+(clock<=s[L.LINE]+.001?'s left':'s line'));
    set('charge',round(s[L.CHARGE]*100)+'%');
    set('haul',numeric(e.estimate()));
    set('combo',s[L.COMBO]>1?'×'+numeric(s[L.COMBO]):'');
    const task=s[L.CHAPTER]<21&&s[L.ROUTE]===floor(s[L.CHAPTER]/5);
    this.ui.classList.toggle('goal-met',!!s[L.STREAM+57]);
    set('goal',s[L.POST]?s[L.MAILED]+'/4':s[L.ROUTE]===5?V.fmt(e.score())+' pts':task?V.fmt(e.goal(1))+'/'+V.fmt(e.goal()):V.fmt(s[L.X])+' m');
    const prompt=this.hint();if($('prompt').textContent!==prompt)$('prompt').textContent=prompt;
    $('filled').style.width=clamp(s[L.CHARGE]/(1+.5*e.owned(1)))*100+'%';
    $('left-line').style.width=clamp(left/s[L.MAX_LINE])*100+'%';
    this.ui.classList.toggle('charged',s[L.GUST]>0||s[L.WATCH]>0);
    this.ui.classList.toggle('low',left<4);
    for(const b of this.controls){
      const pressed=inputs.hold(b.dataset.hold);
      b.classList.toggle('pressed',pressed);
      if(b.getAttribute('aria-pressed')!==String(pressed))b.setAttribute('aria-pressed',String(pressed));
    }
  }
  frame(now){
    requestAnimationFrame(this.frame);
    if(this.inactive)return;
    const {s,e,inputs}=this;
    const dt=this.prev?clamp((now-this.prev)/1000,0,.15):0;
    this.prev=now;
    inputs.poll(now);
    if(this.view==='flight'){
      // While a new sky decodes, a player may still pause or leave. The
      // line clock and collision checks wait for visible targets.
      if(this.loading)return;
      this.accum+=dt*(this.opts.slow?.7:1);
      const args=inputs.values();
      while(this.accum>=TICK&&s[L.MODE]===1) {
        e.step(...args);inputs.trigger=false;
        this.accum-=TICK;
      }
      this.scene.scan(k=>this.event(k));
      if(s[L.MODE]!==1){this.crossing();return;}
      if(now-this.lastCheck>42){this.instruments();this.lastCheck=now;}
    }else if(this.view==='crossing'){
      this.arrived+=dt;
      if(this.arrived>=this.arrivalTime){this.landed();return;}
    }else if(s[L.MODE]!==1&&this.view!=='conflict'){
      const gain=e.wait(dt);
      if(gain){
        for(let el of this.ui.querySelectorAll('[data-value="rain"]'))el.textContent=V.fmt(s[L.RAIN]);
        if(this.view==='shop'||this.view==='home'){
          const count=V.available(e);
          if(this.view==='shop'&&e.quote(this.node,1)===4)this.ui.querySelector('.need').textContent='Need '+V.fmt(e.quote(this.node)-s[L.RAIN])+' more rain';
          const train=this.view==='shop'&&this.node>=90&&Number(this.ui.querySelector('.details').dataset.quantity)!==e.quote(this.node,6);
          if(count!==this.available||train||this.view==='shop'&&e.quote(this.node,1)===0&&this.ui.querySelector('[data-act=buy]:disabled')){
            this.render(document.activeElement?.dataset.act||'refresh');
          }
        }
      }
    }
    if(now-this.lastSave>4000&&!this.vault.conflict){this.save();this.lastSave=now;}
    const arriving=this.view==='crossing';
    const air=arriving||s[L.MODE]===1;
    const full=arriving||this.view==='flight'||this.view==='home';
    const fps=!full?14:this.opts.economy?30:60;
    if(now-this.drawn>=1000/fps-1.7) {
      const t=clamp((now-this.drawn)/1000,0,.071);
      this.drawn=now;
      this.scene.draw(air&&!full?0:t,air,inputs.aim,arriving?this.arrived/this.arrivalTime:-1);
      if(this.view==='shop'&&!this.opts.motion)sampler($('sampler'),this.node,s,this.scene.skyTime,this.opts);
    }
  }
}
async function boot(){
 const loadGame=async()=>{
   const e=await Engine.load();
   const vault=new Saves(e),info=vault.restore();
   await preload(skyArt(e.s));
   return {e,vault,info};
 };
 const [{e,vault,info}]=await Promise.all([loadGame(),preload(basics)]);
 new Game(e,vault,info);
}
await boot();
