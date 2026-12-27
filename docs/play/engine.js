// One typed view into Blood's module memory. Nothing runs on a timer here.
// The host advances exactly one model tick at a time, including in tests.
import * as L from './layout.js';
export const TICK = 1/120;
export class Engine {
  static async load(bytes) {
    if(!bytes) {
      const response = await fetch(new URL('game.wasm',import.meta.url));
      if (!response.ok) throw new Error('Flight module unavailable');
      bytes = await response.arrayBuffer();
    }
    const {instance} = await WebAssembly.instantiate(bytes);
    return new Engine(instance.exports);
  }
  constructor(exports) {
    this.api=exports;
    exports.__wasm_call_ctors?.();
    this.ptr=exports.blood_alloc(L.SIZE*8,16);
    if(!this.ptr) throw new Error('Could not allocate the flight table.');
    this.s=new Float64Array(exports.memory.buffer,this.ptr,L.SIZE);
    this.reset();
  }
  call(fn,...args) { return this.api['game_'+fn](this.ptr,L.SIZE,...args); }
  reset(){this.call('init');}
  cmd(action,value=0){ return !!this.call('command',action,value); }
  step(axis=0,aim=-1,throttle=0,flags=0){ this.call('step',axis,aim,throttle,flags); }
  quote(id,field=0){return this.call('shop',BigInt(id),field);}
  owned(id){return this.s[L.LEVELS+id];}
  buy(id){return !!this.call('buy',BigInt(id));}
  train(id,count){return !!this.call('train',BigInt(id),count);}
  refund(branch){return !!this.call('respec',BigInt(branch));}
  roof(field=0){return this.call('roof',field);}
  goal(field=0,chapter=this.s[L.CHAPTER]){return this.call('story',BigInt(chapter),field);}
  wait(seconds,away=false){return this.call('wait',seconds,away?1:0);}
  estimate(bank=false){return this.call('estimate',bank?1:0);}
  stamp(level){return this.api.game_stamp(level);}
  score(){return this.call('score');}
  target(){return this.call('guide');}
  capture(){return Array.from(this.s);}
}
