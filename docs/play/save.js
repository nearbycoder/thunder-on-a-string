import * as L from './layout.js';

export const KEY='thunder-on-a-string.1';
export const slots={live:KEY,backup:KEY+'.lastGood',undo:KEY+'.beforeChange',preferences:KEY+'.preferences'};
export const preferences=(reduce=false)=>({
  music:53,effects:72,speech:88,mute:false,captions:true,
  motion:reduce,flashes:reduce,contrast:false,economy:false,
  slow:false,wide:false,sling:false,guide:false,latch:false,prompts:true
});
function checksum(src){
  // Detect interrupted copies and accidental edits. This is a local game,
  // with no server ladder or integrity claims for user-edited files.
  let n=0;
  for(let i=0;i<src.length;i++)n=(Math.imul(31,n)+src.charCodeAt(i))>>>0;
  return n.toString(36);
}
export function envelope(data,at=Date.now()) {
  const body=JSON.stringify({title:'Thunder on a String',version:1,at,data});
  return JSON.stringify({body,check:checksum(body)});
}
export function inspect(raw,engine) {
  if(typeof raw!=='string'||raw.length>160000)throw Error('Choose a Thunder on a String save under 160 KB.');
  let decoded;
  try{
    const {body,check}=JSON.parse(raw);
    if(typeof body!=='string'||check!==checksum(body))throw Error();
    decoded=JSON.parse(body);
  }catch{throw Error('This file is incomplete or damaged. Your flight is unchanged.');}
  const {title,version,at,data}=decoded??{};
  if(title!=='Thunder on a String'||version!==1)throw Error('This save belongs to a different game or version.');
  if(!Number.isSafeInteger(at)||at<1||at>8640000000000000||!Array.isArray(data)||data.length!==L.SIZE||
     !data.every(Number.isFinite))throw Error('The saved flight has an invalid format.');
  const previous=engine.capture();
  let ok=false;
  try{
    engine.s.set(data);
    ok=engine.call('valid')===1;
  }finally{engine.s.set(previous);}
  if(!ok)throw Error('The kite or workshop data is inconsistent. Your current game is unchanged.');
  return {at,data};
}

export class Saves {
  constructor(engine,storage){
    this.e=engine;
    try{
      this.storage=storage??window.localStorage;
      this.storage.setItem(KEY+'.test','on');
      this.storage.removeItem(KEY+'.test');
    }catch{this.storage=null;}
    this.tracked=null;this.conflict=false;this.error='';
    this.last=0;this.alternate=false;
  }
  get(k){try{return this.storage?.getItem(k)??null;}catch{return null;}}
  prefs(reduce){
    const opts=preferences(reduce);
    try{
      const saved=JSON.parse(this.get(slots.preferences));
      for(const [key,v] of Object.entries(opts)){
        if(typeof v==='boolean' && typeof saved?.[key]==='boolean')opts[key]=saved[key];
        if(typeof v==='number' && Number.isInteger(saved?.[key]))opts[key]=Math.min(100,Math.max(0,saved[key]));
      }
    }catch{/* Damaged preferences do not erase progress. */}
    return opts;
  }
  setPrefs(opts){try{this.storage?.setItem(slots.preferences,JSON.stringify(opts));}catch{/* Session only. */}}
  restore(now=Date.now()){
    const live=this.tracked=this.get(slots.live);
    for (const [i,raw] of [live,this.get(slots.backup)].entries()) {
      if(!raw)continue;
      try{
        const {data,at}=inspect(raw,this.e);
        this.e.s.set(data);
        this.last=at;
        const recap=this.away(now);
        return {...recap,restored:true,recovered:!!i};
      }catch{/* Keep looking for a valid previous copy. */}
    }
    return {restored:false,damaged:!!live};
  }
  away(now=Date.now()){
    const elapsed=Math.max(0,(now-(this.last||now))/1000);
    if(this.tracked!==this.get(slots.live)){this.conflict=true;return {elapsed:0,gain:0};}
    const gain=this.e.wait(elapsed,true);
    this.write(now);
    return {elapsed,gain,seconds:Math.min(this.e.roof(1),elapsed)};
  }
  write(now=Date.now()){
    if(!this.storage){this.error='Storage unavailable. Export to keep your progress.';return false;}
    if(this.conflict||this.tracked!==this.get(slots.live)){this.conflict=true;return false;}
    try{
      if(!this.e.call('valid'))throw Error('Checkpoint not saved. Your previous save is safe.');
      if(this.tracked){
        let valid;
        try{valid=inspect(this.tracked,this.e);}catch{/* Never back up a damaged file. */}
        if(valid)this.storage.setItem(slots.backup,this.tracked);
      }
      const next=envelope(this.e.capture(),now);
      this.storage.setItem(slots.live,next);
      this.tracked=next;this.last=now;this.error='';
      return true;
    }catch(err){
      this.error=err.name==='QuotaExceededError'?'Browser storage full. Export your flight.':err.message;
      return false;
    }
  }
  replace(raw=null){
    const next=raw?inspect(raw,this.e).data:null;
    if(this.conflict || this.get(slots.live)!==this.tracked)throw Error('Another tab has a newer flight. Reload to continue.');
    const old=envelope(this.e.capture());
    if(this.storage)this.storage.setItem(slots.undo,old);
    this.memoryUndo=old;
    if(next)this.e.s.set(next);else this.e.reset();
    // Restoring a file never pays offline time for its age.
    if(this.storage&&!this.write()){
      this.e.s.set(inspect(old,this.e).data);
      throw Error('Could not replace your save. Nothing was changed.');
    }
  }
  undoCopy(){return this.memoryUndo||this.get(slots.undo);}
  download(){
    const data=new Blob([envelope(this.e.capture())],{type:'application/json'});
    const a=document.createElement('a');
    a.download='thunder-flight-'+new Date().toISOString().slice(0,10)+'.json';
    a.href=URL.createObjectURL(data);document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
}
