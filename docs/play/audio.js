import {lines} from './lines.js';
import {assetBytes} from './assets.js';

const volume=x=>Math.pow(x/100,1.38);
const pans={bead:.12,whizz:-.16,whale:.18,sew:-.09};
const fx=['bead','bank','launch','rumble','snap','sew','whale','whizz','breeze','storm'];
export class Sound {
  constructor(opts,show){
    this.opts=opts;this.show=show;this.cache=new Map();this.jobs=new Map();this.active=true;
    this.cooldown=new Map();
    window.addEventListener('online',()=>{this.cooldown.clear();this.sync();});
    this.mode='rooftop';this.rain=false;this.intensity=0;this.generation=0;this.topic=0;this.bag=[];
  }
  unlock(){
    if(!this.ctx) {
      try{
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        this.ctx=new Audio();
        const master=this.ctx.createGain();master.connect(this.ctx.destination);
        const bus=()=>{const node=this.ctx.createGain();node.connect(master);return node};
        this.master=master;this.effects=bus();this.speech=bus();this.music=bus();this.duck=this.ctx.createGain();this.duck.connect(this.music);
        this.levels();
      }catch{this.ctx=null;return;}
    }
    if(!this.active)return;
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
    this.sync();
  }
  async load(key){
    if(!this.ctx)return null;
    if(this.cache.has(key))return this.cache.get(key);
    if(this.jobs.has(key))return this.jobs.get(key);
    if(this.cooldown.get(key)>performance.now())return null;
    const folder=lines[key]?'speech':fx.includes(key)?'sound':'music';
    const priority=folder==='speech'||key==='bead'||key==='launch'?'high':folder==='music'?'low':'auto';
    const job=assetBytes(new URL('../'+folder+'/'+key+'.mp3',import.meta.url),priority)
      .then(bytes=>this.ctx.decodeAudioData(bytes))
      .then(buffer=>{this.cache.set(key,buffer);return buffer;})
      .catch(()=>{this.cooldown.set(key,performance.now()+12000);return null;})
      .finally(()=>this.jobs.delete(key));
    this.jobs.set(key,job);
    return job;
  }
  gain(node,value,seconds=.045){
    if(!node)return;
    node.gain.cancelScheduledValues(this.ctx.currentTime);
    node.gain.setTargetAtTime(value,this.ctx.currentTime,seconds);
  }
  levels(){
    const opts=this.opts;
    this.gain(this.master,opts.mute?0:.86,.01);
    this.gain(this.music,volume(opts.music)*.91);
    this.gain(this.effects,volume(opts.effects));
    this.gain(this.speech,volume(opts.speech));
  }
  cue(mode,wet=false){
    this.mode=mode;this.rain=wet;this.sync();
  }
  sync(){
    if(!this.ctx||!this.active||this.opts.mute)return;
    if(this.opts.music&&this.request!==this.mode){
      clearTimeout(this.opening);
      const key=this.request=this.mode,gen=++this.generation;
      // The first gesture also unlocks audio. Let a direct launch finish
      // selecting its music before downloading a whole rooftop track.
      if(key==='rooftop'&&!this.track){
        this.opening=setTimeout(()=>{
          if(!this.active||this.opts.mute||!this.opts.music){this.request=null;return;}
          this.switchMusic(key,gen);
        },220);
      }else this.switchMusic(key,gen);
    }
    if(!this.opts.effects)return;
    if(!this.primed){
      this.primed=true;
      for(const f of fx)if(f!=='breeze'&&f!=='storm')this.load(f);
    }
    const air=this.rain?'storm':'breeze';
    if(this.air!==air){
      this.air=air;
      this.load(air).then(buf=>{
        if(this.air!==air)return;
        if(!buf){this.air=null;return;}
        this.retire(this.ambient);
        this.ambient=this.play(buf,this.effects,0,1,true);
        this.gain(this.ambient.gain,this.rain?.47:.24,.4);
      });
    }
  }
  retire(voice){
    if(!voice)return;
    this.gain(voice.gain,0,.17);
    try{voice.node.stop(this.ctx.currentTime+1.15)}catch{}
  }
  async switchMusic(key,gen){
    const buf=await this.load(key);
    if(gen!==this.generation)return;
    if(!buf){this.request=null;return;}
    this.positions??={};
    if(this.track)this.positions[this.trackKey]=(this.ctx.currentTime-this.at)%this.track.node.buffer.duration;
    this.retire(this.track);
    this.trackKey=key;
    const offset=this.positions[key]||0;
    this.at=this.ctx.currentTime-offset;
    this.track=this.play(buf,this.duck,0,1,true,0,offset);
    this.gain(this.track.gain,1,.27);
  }
  play(buf,to,vol=1,pitch=1,loop=false,pan=0,offset=0){
    const ctx=this.ctx;
    let node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=buf;node.loop=loop;node.playbackRate.value=pitch;gain.gain.value=vol;
    node.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(to);
    }else gain.connect(to);
    node.start(0,offset);
    return {node,gain};
  }
  fx(key,vol=.7,pitch=1){
    if(!this.ctx||!this.active||this.opts.mute||!this.opts.effects)return;
    if(!this.cache.has(key)){
      const mark=performance.now(),mode=this.mode;
      this.load(key).then(buf=>{if(buf&&this.mode===mode&&performance.now()-mark<380)this.fx(key,vol,pitch);});
      return;
    }
    const now=this.ctx.currentTime;
    if(key==='bead'&&now<(this.nextBead||0))return;
    if(key==='bead')this.nextBead=now+.078;
    const live=this.play(this.cache.get(key),this.effects,vol,pitch,false,pans[key]||0);
    if(key==='whizz'){
      live.gain.gain.setValueAtTime(vol,now+.16);
      live.gain.gain.exponentialRampToValueAtTime(.001,now+.76);
      live.node.stop(now+.8);
    }
    return live;
  }
  voice(...ids){
    this.stopVoice();
    const task=++this.topic;
    if(!this.opts.mute&&this.opts.speech)for(const id of ids)this.load(id);
    const read=async()=>{
      if(!ids.length||task!==this.topic)return;
      const id=ids.shift(),line=lines[id];if(!line)return;
      const speak=!this.opts.mute&&this.opts.speech>0;
      const buf=speak?await this.load(id):null;
      if(task!==this.topic||!this.active)return;
      this.show(this.opts.captions?line:null);
      this.speaking=true;
      if(buf){
        this.gain(this.duck,.34,.04);
        const talk=this.play(buf,this.speech,.97);this.talk=talk;
      }
      this.timer=setTimeout(()=>{
        if(task!==this.topic)return;
        this.show(null);this.speaking=false;this.talk=null;
        if(!ids.length)this.gain(this.duck,1,.26);
        else read();
      },(buf?.duration??line[2])*1000+65);
    };
    read();
  }
  stopVoice(){
    this.topic++;this.speaking=false;clearTimeout(this.timer);this.show(null);
    if(this.talk){this.retire(this.talk);this.talk=null;}
    this.gain(this.duck,1,.18);
  }
  suspend(){this.active=false;this.stopVoice();this.ctx?.suspend().catch(()=>{});}
  resume(){this.active=true;if(this.ctx)this.unlock();}
  event(k,combo){
    if(k===0||k===11||k===12)this.fx('bead',.47,.89+Math.min(11,combo%12)*.047);
    else if(k===1)this.fx('bead',.65,1.45);
    else if(k===2)this.fx('launch',.44,1.16);
    else if(k===3||k===4){this.fx('whizz',.43,k===4?1.15:1);this.fx('launch',.63,k===4?.79:1);}
    else if(k===5||k===6){this.fx('rumble',k===5?.86:.48,1.12);this.fx('snap',.75,k===5?.84:1.16);}
    else if(k===7||k===10)this.fx('sew',.5,1.12);
    else if(k===8)this.fx('whale',.45,1.15);
    else if(k===9||k===13||k===14||k===18)this.fx('bank',k===18?.33:.77,1.04);
    else if(k===15)this.fx('launch',.54,.67);
    else if(k===19)this.fx('bank',.55,1.25);
    else if(k===20)this.fx('sew',.57,1.26);
    else if(k===21)this.fx('bank',.78,1.17);
    else if(k===22)this.fx('whizz',.34,.71);
  }
}
