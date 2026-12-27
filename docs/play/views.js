import * as L from './layout.js';
import {icon,patch} from '../icons.js';
import {stitches,work,wings} from './stitches.js';
import {routes,goals,mission,endings,patterns,ribbons,post} from './story.js';
import {skyNames} from './art.js';
import {lines} from './lines.js';

const {floor,min,max,round}=Math;
export const fmt=v=>Math.floor(v).toLocaleString('en-US');
const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});
export const short=n=>n>=1000?compact.format(n).toLowerCase():fmt(n);
const pad=n=>String(n).padStart(2,'0');
const drop=()=>'<i class="drop" aria-hidden="true"></i>';
const tiny=(action,svg,label,cls='')=>`<button type="button" class="coin ${cls}" aria-label="${label}" title="${label}" data-act="${action}">${icon(svg)}</button>`;
export const btn=(act,label,style='',svg='',attr='')=>`<button type="button" data-act="${act}" class="kite-btn ${style}" ${attr}>${svg?icon(svg):''}${label}</button>`;
const link=(act,label,svg,extra='')=>`<button type="button" data-act="${act}" class="text-btn ${extra}">${icon(svg)} ${label}</button>`;
const rail=(name,kind,label,buttons)=>`<div class="rail">
 <button class="prev" data-act="cycle-${kind}:-1" aria-label="Previous ${kind}">${icon('left')}</button>
 <nav class="${name}" aria-label="${label}">${buttons}</nav>
 <button class="next" data-act="cycle-${kind}:1" aria-label="Next ${kind}">${icon('right')}</button>
</div>`;
const badge=(txt,kind='')=>`<span class="eyebrow badge ${kind}">${txt}</span>`;
const who=name=>['Pip','Bram','Marlo'].indexOf(name);
export const face=(id,joy=false)=>`<div class="face" aria-hidden="true" style="--col:${id*50}%;--row:${joy?100:0}%"></div>`;
const quilt=pages=>`<div class="quilt" role="img" aria-label="Marlo’s quilt · ${pages} of 4 patches recovered">
  ${[0,1,2,3].map(i=>`<span class="${i<pages?'sewn':''}" style="--u:${(i%2)*100}%;--v:${floor(i/2)*100}%">${i>=pages?icon('star'):''}</span>`).join('')}</div>`;
const bank=s=>`<span class="wallet">${drop()}<b data-value="rain">${fmt(s[L.RAIN])}</b><span class="sr"> rain</span></span>`;
const sentence=(s)=>`<div class="overline">${icon('map')} ${routes[s[L.ROUTE]][0]} <span class="dot">✦</span> ${s[L.ROUTE]===5?'Seed '+s[L.SEED]:'Stop '+pad(s[L.ROUTE]+1)}</div>`;
const gear=opts=>tiny('mute',opts.mute?'mute':'volume',opts.mute?'Unmute':'Mute','sound-toggle')+tiny('settings','gear','Settings');
const flag=n=>`<span class="count-pin">${n}</span>`;
const numOf=e=>stitches.filter(a=>e.owned(a.id)).length;
export function available(e){
  let count=0;
  for(let id=0;id<99;id++)if(!e.quote(id,1))count++;
  return count;
}
export function mastery(e,ready=true){
 const low=Array.from({length:9},(_,i)=>i+90).filter(n=>e.quote(n,1)===0||(!ready&&e.quote(n,1)===4));
 return low.sort((a,b)=>e.quote(a)-e.quote(b))[0];
}
export function suggest(e){
  const s=e.s, ch=s[L.CHAPTER];
  let likely=[0,30,20,10,40,50,51,52,80,11,1,2,3,4,22,21,31];
  if(ch>=12)likely=[50,56,60,62,51,55,63,71,72,80,15,...likely];
  else if(ch>=6)likely=[40,50,20,24,70,71,72,80,...likely];
  else if(ch>=2)likely=[30,50,40,15,80,...likely];
  return [...likely,...stitches.map(a=>a.id)].find(i=>!e.quote(i,1))??mastery(e)??stitches.find(a=>!e.owned(a.id)&&e.quote(a.id,1)===4)?.id??mastery(e,false)??0;
}
export function home(e,o,padMode,canSave){
  const s=e.s, [task,how]=mission(s,L), ch=s[L.CHAPTER], amt=available(e);
  const on=s[L.ROUTE]===floor(ch/5)&&ch<21, post=s[L.ROUTE]===5;
  const rate=e.roof();
  const launch=post?'Fly forecast':s[L.RUNS]===0?'Launch kite':'Fly again';
  return `<div class="roof-ui">
    <h1 class="brand"><picture><source media="(max-width: 960px)" srcset="../art/compact/wordmark.webp"><img src="../art/wordmark.webp" alt="Thunder on a String"></picture></h1>
    <div class="top-actions">
      <div class="funds" title="Rain in the tank">${bank(s)}${rate>0?`<small>+${rate.toFixed(1)}/s</small>`:''}</div>
      ${gear(o)}
    </div>
    <section class="ticket" aria-label="Flight plan">
      <div class="mission">
        ${sentence(s)}
        <h2>${task}</h2>
        <p>${how}</p>
        ${on&&s[L.PROGRESS]>0?`<div class="progress"><span style="width:${s[L.PROGRESS]/e.goal()*100}%"></span></div><strong class="mission-score">${fmt(s[L.PROGRESS])} / ${fmt(e.goal())}</strong>`:''}
      </div>
      ${btn('launch',launch,'big','kite', 'data-first')}
      <div class="quick">
        <button data-act="shop">${icon('wrench')}<span>Workshop</span>${amt?flag(amt):''}</button>
        <button data-act="routes">${icon('map')}<span>Routes</span></button>
        <button data-act="book">${icon('book')}<span>Guide</span></button>
      </div>
    </section>
    <div class="foot-tag">${icon('kite')}${wings[s[L.WING]][0]} <i>·</i> ${fmt(s[L.RECORD])} m best</div>
    ${!canSave?'<div class="alert">No local storage · Export to keep your game</div>':''}
  </div>`;
}
export function hud(e){
  const s=e.s,ch=s[L.CHAPTER],route=s[L.START_ROUTE],free=ch>20||floor(ch/5)!==route;
  let obj=mission(s,L)[0];
  if(route===5)obj=s[L.POST]?'Airmail':patterns[s[L.WEATHER]][0];
  const timed=route===5;
  const press=(key,label,svg)=>`<button type="button" data-hold="${key}" class="ctrl ctrl-${key}">${icon(svg)}<span>${label}</span><kbd hidden></kbd></button>`;
  return `<div class="instrument">
   <div class="flight-top">
    <div class="gauge">
      <div class="gauge-icon">${icon('kite')}</div>
      <div class="alt-read"><b data-value="alt">0</b><small>m</small></div>
      <div class="line"><div><i id="left-line"></i></div><span data-value="line"></span></div>
    </div>
    <div class="objective"><span class="eyebrow">${s[L.POST]?post[s[L.POST_SKY]][0]:timed?'Forecast '+s[L.SEED]:routes[route][0]}</span>
      <strong>${obj} <b data-value="goal"></b></strong>
    </div>
    <div class="flight-menu">
     <div class="haul">${drop()}<b data-value="haul">0</b><small data-value="combo"></small></div>
     ${tiny('pause','pause','Pause flight')}
    </div>
   </div>
   <div class="flight-bottom">
      <div class="steer">${press('up','Rise','up')}${press('down','Dive','down')}</div>
      <div class="ticker"><div id="prompt"></div>
        <div class="spool"><span>${icon('bolt')}<b data-value="charge">0%</b></span><div class="cord"><i id="filled"></i></div></div>
      </div>
      <div class="maneuver">${press('ride',route===4||s[L.POST]?'Brake':'Ride','wind')}${press('pull','Pull','pull')}</div>
   </div>
  </div>`;
}
export function shell(title,sub,body,foot,opts={}){
  const {style='',back='back',side='',first=''}=opts;
  return `<div class="shade"><section class="panel ${style}" role="dialog" aria-labelledby="panel-title" aria-modal="true">
    <header>${sub?`<div class="eyebrow">${sub}</div>`:''}<h2 id="panel-title">${title}</h2>${side}${back?tiny(back,'close','Back','close'):''}</header>
    <div class="panel-body" data-reader role="region" aria-label="${title} details">${body}</div>${foot?`<footer>${foot}</footer>`:''}
    ${first}
  </section></div>`;
}
export function receipt(e){
  if(e.s[L.POST])return delivery(e);
  const s=e.s,ch=s[L.BEGIN],stage=s[L.START_ROUTE],banked=s[L.FINISH]===1,done=s[L.MET]===1;
  const first=s[L.RUNS]===1,timed=stage===5, story=ch<20&&stage===floor(ch/5);
  const n=suggest(e),st=stitches[n], seen=!!s[L.PROOF]&&e.owned(83);
  const title=banked?(seen?'Bullseye!':'In the hoop!'):s[L.FINISH]===4?'The eye is open':s[L.FINISH]===5?'Forecast complete':s[L.FINISH]===3?'Back on the roof':'Out of line!';
  const letter=done&&story&&(ch+1)%5!==0?goals[ch+1]:null;
  const current=mission(s,L);
  const lower=timed?`<div class="seed-result">${badge(['Try another route','Bronze stamp','Silver stamp','Gold stamp'][s[L.MEDAL]])}<h3>${fmt(s[L.CHECKS])} points</h3><p>${patterns[s[L.LAST_WEATHER]][0]} · Seed ${s[L.LAST_SEED]} · Best in this weather ${fmt(s[L.BEST_SKY+s[L.LAST_WEATHER]])}</p>
      <div class="forecast-actions"><button class="text-btn" data-act="postmarks">${icon('flag')} Stamp book · ${s[L.STAMP_COUNT]}/18</button>${link('share:last','Share sky','mail')}</div></div>`:
    `<div class="after"><div class="eyebrow">${done?'Goal complete · next flight':story?'Route goal':routes[stage][0]}</div><h3>${current[0]}</h3>
     ${story&&!done?`<b>${fmt(s[L.PROGRESS])} / ${fmt(e.goal())}</b>`:''}
     <p>${current[1]}</p></div>`;
  let comment=banked?'Hoop bonus included.':'Your kite is mended. The rain you recovered is safe.';
  if(timed)comment=patterns[s[L.LAST_WEATHER]][1];
  const isNew=s[L.PEAK]>s[L.LAST_HEIGHT];
  return shell(title,'Flight '+pad(s[L.RUNS])+' · '+routes[stage][0],
    `<div class="haul-paper">
       <div class="rain-gain">${drop()}+${fmt(s[L.AWARD])}<span>rain</span></div>
       <p>${comment} ${s[L.EXTRA]?`Includes ${fmt(s[L.EXTRA])} for the ${timed?'stamp':'goal'}.`:''}</p>
       <div class="trip-stats">
       <span>${isNew?'New best':'Height'}<b>${fmt(s[L.PEAK])} m</b></span>
       <span>Beads<b>${fmt(s[L.BEADS])}</b></span>
       <span>Slings<b>${fmt(s[L.SLINGS])}</b></span>
       <span>${s[L.ECHO_HAUL]?'Helpers':'Chain'}<b>${s[L.ECHO_HAUL]||s[L.BEST_COMBO]}</b></span></div>
     </div>
     ${letter?`<div class="log-note">${face(who(lines[letter[4]][0]),true)}<div><b>${letter[2]}</b> ${letter[3]}</div></div>`:''}
     ${lower}
     ${st&&!e.quote(n,1)?`<button class="recommend" data-act="shop:${n}">${patch(floor(n/10),45)}<span><b>${first?'First upgrade':'Try '+st.name}${first?' · '+st.name:''}</b><small>${st.text}</small></span><strong>${drop()}${fmt(e.quote(n))}</strong>${icon('right')}</button>`:''}
     ${story&&!done&&s[L.GOAL_TRIES]>=3?`<button class="text-btn help-goal" data-act="help-goal">${icon('star')} Ask Bram to finish this goal</button>`:''}`,
    `${link('home','Roof','home')}${timed?btn('routes','Forecast','cream','map'):btn('shop','Workshop',first?'gold':'cream','wrench',first?'data-first':'')}${btn('launch','Fly again','','kite',first?'':'data-first')}`,
    {style:'receipt',back:'home',side:bank(s)});
}
export function chapterView(e,old=false){
  const s=e.s,ch=s[L.CHAPTER],route=floor(ch/5),g=goals[ch];
  const square=['Cistern','Orchard','Shoal','Storm'];
  const ids=g.slice(4);
  const talk=ids.map(id=>`<p class="quote"><b>${lines[id][0]}</b> ${lines[id][1]}</p>`).join('');
  const speaker=who(lines[ids[0]][0]);
  return shell(g[2],(ch===20?'Finale':'Stop '+pad(route+1))+' · '+routes[route][0],
    `<div class="postcard" style="background-image:url(../art/${skyNames[route]}.webp)">${face(speaker,ch===5||ch===10)}<div class="new-square">${quilt(route)}${badge('Patch '+route+' / 4 · '+square[route-1])}</div></div>
    <p class="story-copy">${g[3]}</p>${talk}`,
    `${link('listen','Listen','volume')}${btn(old?'back':'receipt','Continue','','go','data-first')}`,{style:'story-panel',back:null});
}
export function pause(e,restored=false) {
 const s=e.s,route=s[L.START_ROUTE], [title,tip]=s[L.POST]?['Airmail · '+s[L.MAILED]+' / 4',post[s[L.POST_SKY]][1]+' Catch each letter and hold Pull over the mailbox.']:mission(s,L);
 return shell(restored?'Your line is safe':'Flight paused',routes[route][0],
 `<div class="pause-body"><div class="after"><h3>${title}</h3><p>${tip}</p></div>
   <p>Return now for <b>${fmt(e.estimate())} rain</b>. ${route===4?'Gold seals stay open.':route===5?'The forecast clock is paused.':'A copper hoop brings home more.'}</p>
   <div class="toolbar">${link('settings','Settings','gear')}${link('book','How to fly','book')}${link('saves','Save','save')}</div></div>`,
 `${btn('land','Reel home','cream')}${btn('resume','Resume','','play','data-first')}`,{style:'compact',back:'resume'});
}
export function shop(e,category,id){
 const s=e.s,owned=numOf(e), price=e.quote(id), reason=e.quote(id,1);
 const list=work.map(([name],i)=>{
  const a=stitches.slice(i*10,i*10+10), count=a.filter(o=>e.owned(o.id)).length;
  const can=a.some(o=>e.quote(o.id,1)===0)||e.quote(90+i,1)===0;
  return `<button data-act="branch:${i}" aria-pressed="${i===category}" class="branch ${i===category?'chosen':''}">${patch(i,41)}<span>${name}<small>${count}/10</small></span>${can?'<i role="img" aria-label="Affordable stitch"></i>':''}</button>`;
 }).join('');
 const [name,purpose,,per]=work[category];
 const lvl=s[L.REPEAT+category], repeat=id>=90;
 const st=repeat?{name:name+' mastery',text:per+' per level. '+(lvl<25?'Train from level '+lvl+' to '+(lvl+1)+'.':'All 25 levels learned.')}:stitches[id];
 const node=j=>{
   let n=category*10+j, a=stitches[n],why=e.quote(n,1);
   return `<button data-act="node:${n}" data-why="${why}" class="stitch ${id===n?'picked':''}" aria-pressed="${id===n}" aria-label="${a.name}, ${why===1?'sewn':why===0?'ready':'inspect'}"><b>${why===1?icon('check'):why===2||why===3?icon('lock'):icon(why===0?'star':'drop')}</b><span>${a.name}</span></button>`;
 };
 const need=[e.quote(id,2),e.quote(id,3)].filter(k=>k!==99&&!e.owned(k)).map(k=>stitches[k].name);
 const points=[[210,26],[106,84],[313,84],[52,142],[368,142],[156,142],[264,142],[108,199],[313,199],[210,256]];
 const joins=points.map(([x,y],j)=>{
   const key=category*10+j;
   return [e.quote(key,2),e.quote(key,3)].filter(n=>n!==99).map(n=>{
     const [a,b]=points[n%10];
     return `<path class="${e.owned(key)?'strung':key===id?'tracing':''}" d="M${a} ${b}L${x} ${y}"/>`;
   }).join('');
 }).join('');
 const next=e.quote(id,4), stop=routes[floor(next/5)]?.[0];
 const missing=need.length?`Sew ${need.join(" and ")}`:"";
 const note=reason===1?(repeat?'Level limit reached':'Stitched in'):(reason===2?`Reach ${stop}, goal ${next%5+1}${missing?" · "+missing:""}`:reason===3?missing+' first':reason===4?`Need ${fmt(price-s[L.RAIN])} more rain`:repeat?'Repeatable training':'Ready to stitch');
 const active=repeat?`Level ${lvl} / 25`:(reason===1?'Stitched':'Preview');
 const amount=fmt(e.quote(category,5));
 const many=repeat?e.quote(id,6):0;
 const nextReady=stitches.slice(category*10,category*10+10).find(a=>e.quote(a.id,1)===0)?.id??suggest(e);
 const hasNext=reason===1&&nextReady!==id&&e.quote(nextReady,1)===0;
 return shell('Workshop',owned+' of 90 stitched',
  `<div class="atelier">${rail('branches','branch','Workshop branches',list)}
   <article class="branch-body">
     <div class="branch-head"><h3>${name}</h3><span>${purpose}</span>
     <button class="rank ${repeat?'picked':''}" data-act="node:${90+category}">${icon('loop')} Mastery ${lvl}</button></div>
     <div class="pattern">
       <svg class="seams" viewBox="0 0 420 285" preserveAspectRatio="none" aria-hidden="true">
        ${joins}
       </svg>
       <div class="tier">${node(0)}</div><div class="tier">${node(1)}${node(2)}</div>
       <div class="tier">${node(3)}${node(5)}${node(6)}${node(4)}</div><div class="tier">${node(7)}${node(8)}</div><div class="tier">${node(9)}</div>
     </div>
   </article>
   <aside class="details" data-reader aria-label="Stitch preview" aria-live="polite" data-quantity="${many}">
     <div class="emblem" aria-hidden="true"><canvas id="sampler" width="488" height="192"></canvas>${patch(category,54)}</div><div class="eyebrow">${active}</div>
     <h3>${st.name}</h3><p>${st.text}</p>
     <div class="spacer"></div>
     <div class="price">${repeat&&reason===1?icon('check')+' Complete':`${drop()} ${fmt(price)} <small>rain</small>`}</div>
     <small class="need">${note}</small>
     ${hasNext?btn('shop:'+nextReady,'Next stitch','blue','go'):btn('buy',reason===1?(repeat?'Mastered':'Stitched'):(repeat?'Train':'Stitch it'),reason===1?'blue':'',reason===1?'check':'wrench',reason!==0?'disabled':'data-first')}
     ${many>1?`<button class="bundle" data-act="train:${many}">Train ${many} levels · ${fmt(e.quote(id,7))} rain</button>`:''}
     <button class="unpick" data-act="refund" ${amount==='0'?'disabled':''}>${icon('replay')} Refund ${name} · ${amount}</button>
   </aside></div>`,
   `${link('home','Roof','home')}${link('routes','Change kite','kite')}${btn('launch','Fly','','go')}`,
   {style:'shop',side:`<div class="shop-funds">${bank(s)}${e.roof()?`<small>+${e.roof().toFixed(1)}/s</small>`:''}</div>`});
}

export function atlas(e,route,wing) {
  const s=e.s,top=e.roof(5),locked=route>top,seed=route===5,selected=s[L.ROUTE]===route;
  const pages=routes.map(([name],i)=>`<button class="road-stop ${i===route?'chosen':''}" data-act="route:${i}" aria-pressed="${i===route}">
    <img src="../art/${skyNames[i]}.webp" alt=""><span>${name}</span>${i>top?icon('lock'):s[L.ROUTE]===i?icon('check'):''}</button>`).join('');
  const designs=wings.map(([name],i)=>`<button class="wing-choice ${i===wing?'chosen':''}" data-act="wing:${i}" aria-pressed="${wing===i}">
    <span class="swatch sw${i}"></span>${name}${i>0&&!e.owned(i+49)?icon('lock'):s[L.WING]===i?icon('check'):''}</button>`).join('');
  const rules=seed&&!locked?`<div class="forecast">
    <div class="pattern-select">${tiny('weather:-1','left','Previous forecast')}<b>${patterns[s[L.WEATHER]][0]}</b>${tiny('weather:1','right','Next forecast')}</div>
    <p>${patterns[s[L.WEATHER]][1]} Earn stamps at ${[1,2,3].map(k=>fmt(e.stamp(k))).join(' / ')} points. Hold Ride to stay out for the full 45 seconds.</p>
    <div class="seed"><label for="seed">Seed</label>${tiny('seed:-1','left','Previous seed')}<input type="text" inputmode="numeric" id="seed" value="${s[L.SEED]}" maxlength="6" aria-label="Seed · forecast number" autocomplete="off">${tiny('seed:1','right','Next seed')}${tiny('shuffle','replay','Random seed')}</div>
    <small>Weather best · ${fmt(s[L.BEST_SKY+s[L.WEATHER]])} &nbsp; All-time · ${fmt(s[L.SKY_SCORE])}</small>
    <div class="forecast-actions"><button class="text-btn" data-act="postmarks">${icon('flag')} Stamp book · ${s[L.STAMP_COUNT]} / 18</button>${link('share','Share sky','mail')}</div>
    ${postLink(s)}
   </div>`:'';
  const wingReady=wing===0||e.owned(49+wing);
  return shell('Sky routes','Pilot log · '+s[L.PAGES]+' / 4 patches',
    `<div class="map-grid">
    ${rail('road','route','Sky routes',pages)}
    <div class="location" data-reader role="region" aria-label="Route details"><div class="destination" style="background-image:url(../art/${seed&&!locked?patterns[s[L.WEATHER]][2]:skyNames[route]}.webp)">
      ${badge(locked?'Locked':selected?'Flying here':'Choose stop')}
      <h3>${routes[route][0]}</h3></div>
      <p>${routes[route][1]}</p>
      ${rules||`<div class="record">${icon(locked?'lock':'kite')} ${locked?'Finish '+routes[route-1][0]:fmt(s[L.RECORDS+route])+' m best · '+fmt(s[L.VISITS+route])+' flights'}</div>`}
      ${!seed&&!locked&&route===top&&s[L.CHAPTER]<21?`<div class="map-goal"><div class="eyebrow">Next goal</div><b>${goals[s[L.CHAPTER]][0]}</b></div>`:''}
      ${s[L.ENDING]?`<button class="text-btn" data-act="redirect">${icon('drop')} Change where the rain falls</button>`:''}
    </div>
    <div class="wardrobe"><h3>Pick your kite</h3><div class="wings">${designs}</div><p>${wings[wing][1]}</p>
    ${wingReady?'':`<button data-act="shop:${49+wing}" class="text-btn">${icon('wrench')} Build in Workshop</button>`}</div>
    </div>`,
    `${link('back','Back','back')}${btn('select','Equip','cream','check',locked||!wingReady?'disabled':'')}${btn('fly-route','Fly','','go',locked||!wingReady?'disabled':'data-first')}`,
    {style:'atlas',side:bank(s)});
}
export function postcard({weather,seed},sending){
 const [name,tip,sky]=patterns[weather];
 return shell(sending?'Share a sky':'A sky in the post','Afterrain · Forecast',
   `<div class="destination" style="background-image:url(../art/${sky}.webp)">${badge('Seed '+seed)}<h3>${name}</h3></div>
    <p>${tip}</p>${sending?
    '<input type="text" aria-label="Link to this forecast" readonly id="permalink" spellcheck="false"><p class="aside">This link carries just the weather and seed. Anyone who’s finished the story can fly it with their own kite and stitches.</p>':
    '<p class="aside">Preview this forecast in Routes. You can choose your kite before launching. Your flight records and stitches stay with you.</p>'}`,
    sending?link('back','Done','back')+btn('copy','Copy link','','mail','data-first'):
      link('back','Dismiss','back')+btn('open-sky','View in Routes','','map','data-first'),
    {style:'compact weather-letter'});
}
export function stamps(e){
 const s=e.s, total=s[L.STAMP_COUNT];
 const rows=ribbons.map(([name,a,b],i)=>{
   const level=i>0&&i<7?s[L.BADGES+i-1]:i===7?total===18?3:0:1;
   const title=i>0&&i<7?patterns[i-1][0]:i?'All six skies':'Original';
   const best=i&&i<7?s[L.BEST_SKY+i-1]:0;
   const rating=[0,1,2].map(j=>' <i class="star '+(j<level?'marked':'')+'">'+icon('star')+'</i>').join('');
   return `<div class="stamp-entry">
     <button data-act="ribbon:${i}" aria-pressed="${i===s[L.RIBBON]}" ${!level?'disabled':''} style="--a:${a};--b:${b}">
     <i class="silk"></i><span><b>${name}</b><small>${title}</small></span>
     ${!level?icon('lock'):i===s[L.RIBBON]?icon('check'):icon('flag')}</button>
     ${i&&i<7?`<div class="marks" role="img" aria-label="${level} of 3 stamps">${rating}</div>`:''}
     ${best?`<button class="best-seed" data-act="revisit:${i-1}"><b>${fmt(best)} pts</b><small>Seed ${s[L.BEST_SEED+i-1]} ${icon('right')}</small></button>`:''}
    </div>`;
 }).join('');
 return shell('Stamp book',`Afterrain · ${total} of 18`,
  `<div class="brief"><h3>${total===18?'Every sky sewn together':'A new ribbon for each sky'}</h3>
    <p>${[1,2,3].map(k=>fmt(e.stamp(k))).join(' / ')} points earn bronze, silver and gold. A first stamp unlocks a ribbon. Collect six golds to weave the rainbow.</p>
   </div>
   ${s[L.MODE]===1?'':postLink(s)}
   <div class="postmarks">${rows}</div>
   <p class="aside">Choose a ribbon to change the tails of your kite. Select a score to revisit your best seed in that weather.</p>`,
   btn('back','Done','','check','data-first'),{style:'stamp-book'});
}
export function choice(e,again=false){
 return shell(again?'Reroute the rain':'Where should it fall?',again?'Your choice can change':'The last valve',
  `<p class="story-copy">${again?'Give another corner of the valley its turn.':'The quilt lifts like a sail. For a heartbeat every drop in the tank hangs in the air, waiting for you.'}</p>
   <div class="decisions">${endings.map(([n,h,p,effect],i)=>`<button data-act="end:${i+1}"><img src="../art/${['orchard','bloom','shoal'][i]}.webp" alt=""><h3>${n}</h3><p>${effect}</p>${icon('right')}</button>`).join('')}</div>
   <p class="aside">You can change the route of the rain later from Sky routes.</p>`,
  '',{style:'decision',back:again?'back':null});
}
export function epilogue(e) {
  const [n,title,text,effect]=endings[e.s[L.ENDING]-1];
  return shell(title,'The end · '+n,`
    <div class="postcard bloom">${face(2,true)}<div class="new-square">${quilt(4)}</div></div>
    <p class="story-copy">${text}</p>
    <p class="quote"><b>Pip</b> ${lines.pip13[1]} <b>Bram</b> ${lines.bram13[1]}</p>
    <p class="quote"><b>Marlo</b> ${lines.marlo7[1]}</p>
    <p class="aside">The quilt dries on the line. For the first time in years, someone complains about the weather.</p>`,
    `${link('listen','Listen','volume')}${btn('credits','Roll credits','','go','data-first')}`,{style:'story-panel',back:null});
}
export function credits(e,finished=false) {
  return shell('The roof crew',finished?'After the rain':'A NearbyCoder game',`
   <div class="credits">
    <img src="../art/compact/wordmark.webp" alt="Thunder on a String" class="mini-brand">
    <div class="cast-line">${face(1,true)}${face(0,true)}${face(2)}</div>
    <p><b>Pip</b> · pilot and scarf donor<br><b>Bram</b> · mechanic and sandwich supplier<br><b>Marlo</b> · keeper of the old routes</p>
    <p>Created by <b>NearbyCoder</b> with OpenAI Codex.<br>Blood and WebAssembly · Canvas and Web Audio</p>
    <p>Painted assets with ImageGen. Original music, sound and character voices with OpenAI Sound.</p>
    <p><b>Music</b> · Boiler on the Roof, Catch a Thread, The Long Eye<br>Type · Lilita One, Barlow Condensed, Fraunces and Nunito Sans</p>
    ${finished?'<h3>Afterrain is open</h3><p>Six weather patterns, numbered skies and three stamp colors. Open Airmail in Routes to deliver letters across the valley. Your kite and stitches stay with you.</p>':''}
    <p>Thanks for flying with us.</p>
    <div class="outlinks"><a href="https://github.com/nearbycoder/thunder-on-a-string" rel="noopener" target="_blank">Source &amp; licenses</a><a href="https://buymeacoffee.com/nearbycoder" rel="noopener" target="_blank">Buy me a coffee</a></div>
   </div>`,btn(finished?'afterrain':'back',finished?'Fly Afterrain':'Back','','go','data-first'),{style:'compact',back:finished?null:'back'});
}
const keyRows=[
 ['Steer','Point or tap in the sky. Hold Rise or Dive for a continuous turn.','↑ ↓ or W S','Stick or D-pad'],
 ['Pull','Click Pull or right-click. Hold for automatic gusts.','Space','A / south'],
 ['Stay aloft','Hold Ride to pass a hoop, or fly around it.','Shift','B / east'],
 ['Pace','Hold near the left or right edge to slow down or speed up.','← → or A D','Stick left or right'],
 ['Pause','Select pause at top right.','Esc or P','Start'],
 ['Menus','Tap a choice.','Tab or arrows · Enter','D-pad · A / LB RB'],
 ['Back','Select the cross.','Esc','B']
];
export function book(e,page){
  const s=e.s;
  let text='';
  if(page===0)text=`<div class="manual"><div class="brief"><h3>Read the wind</h3><p>The kite flies forward by itself. Aim for the beads and dive just before the double arrows. Pull when the spool glows gold to slingshot. You can hold Pull as you enter the wind.</p></div>
  <div class="moves">${[
   [2,'Rain beads','Blue and gold beads fill the tank and charge the spool. Link them quickly to grow a chain.'],
   [0,'Line and spool','White line time runs down. Dive to charge a pull. Without a gust, pulling still gives a short kick.'],
   [8,'Copper hoop','Thread it for +50% or better. To fly on, steer past it or hold Ride. Running out still pays at least 75%.'],
   [6,'Close shave','Catch the gold near a purple bolt. Grazes charge you. A direct hit usually costs three seconds.'],
   [7,'Friends and scraps','Touch creatures for a lift, shield or charge. Stitch orange scraps back into the old pilot’s map.'],
   [3,'On the roof','Open Workshop and select a branch. Buy the Dew kettle for automatic rain. Whole branches can be refunded for every drop.']
  ].map(([n,title,desc])=>`<div>${patch(n,50)}<p><b>${title}</b> ${desc}</p></div>`).join('')}</div>
  <p>Need a gentler flight? Turn on guided flight, automatic pulls, wide catches or slower wind in Settings. After three tries, Bram can help with a contract.</p></div>`;
  if(page===1)text=`<div class="controls-list">${keyRows.map(([name,touch,key,pad])=>`<div><b>${name}</b><p>${touch}</p><span>${key}</span><span>${pad}</span></div>`).join('')}</div>
   <p class="aside">The two columns show keyboard and standard gamepad controls. In Airmail and the Eye, Ride becomes Brake. A stick moves through menus. Use the shoulder buttons to cycle, the right stick or Page Up and Page Down to scroll. Some browsers need a tap or keypress for audio. On touchscreens, one tap sets your course. Switch on sticky controls to toggle a hold. The game pauses if a controller in use disconnects.</p>`;
  if(page===2)text=`<div class="journal"><div class="quilt-log">
      ${quilt(s[L.PAGES])}<div><h3>Marlo’s quilt</h3><p>${s[L.PAGES]} / 4 squares sewn</p>
      ${s[L.ENDING]?`<button data-act="postmarks" class="text-btn">${icon('flag')} Stamp book · ${s[L.STAMP_COUNT]} / 18</button>`:''}</div></div><div class="trip-stats"><span>Flights<b>${fmt(s[L.RUNS])}</b></span><span>Hoops<b>${fmt(s[L.BANKS])}</b></span><span>Chain<b>${fmt(s[L.HIGH_COMBO])}</b></span><span>Stamps<b>${fmt(s[L.STAMPS])}</b></span></div>
   <div class="stat-row">Caught ${fmt(s[L.COLLECTED])} beads · Launched ${fmt(s[L.SHOTS])} times · Made ${fmt(s[L.BRUSHES])} close passes</div>
   <p class="aside">Total rain · ${fmt(s[L.TOTAL])} &nbsp; From the roof · ${fmt(s[L.PASSIVE])}</p>
   ${goals.slice(0,min(s[L.CHAPTER]+1,21)).map((g,k)=>`<div class="entry"><div class="eyebrow">${pad(k+1)} · ${routes[floor(k/5)][0]}</div><h3>${g[2]}</h3><p>${g[3]}</p><button data-act="line:${k}">${icon('volume')} Hear scene</button></div>`).reverse().join('')}
  </div>`;
  return shell('Pilot’s book','Keep this copy dry',`<nav class="tabs">${['Flying','Controls','Journal'].map((label,i)=>`<button data-act="page:${i}" aria-pressed="${i===page}">${label}</button>`).join('')}</nav>`+text,
   `${link('settings','Settings','gear')}${btn('back','Done','','check','data-first')}`,{style:'guide'});
}

export function settings(o,padName){
 const toggles=[
  ['mute','Mute all','Silence every channel.'],['captions','Captions','Show speech with a speaker’s name.'],
  ['slow','Slower wind','Fly at 70% speed for more time to steer.'],['wide','Wide catches','Wider pickup and ring zones, smaller bolt cores.'],
  ['sling','Auto pull','Slingshot after catching an updraft.'],['guide','Guided flight','Follow the course when you release steering. Pull in the last seal yourself.'],
  ['latch','Sticky controls','Tap an on-screen action to hold, tap again to release.'],['prompts','Flight tips','Show context and control reminders.'],
  ['motion','Reduced motion','Steady scenery, limited particles and no camera shake.'],['flashes','Reduced flashes','Remove flashes and lightning flicker.'],
  ['contrast','High contrast','Put a dark backing behind beads and cues.'],['economy','Low power','Fewer particles, 30 fps and lower resolution.']
 ];
 const toggle=([k,title,text])=>`<button class="switch" data-act="toggle:${k}" role="switch" aria-checked="${o[k]}"><span><b>${title}</b><small>${text}</small></span><i></i></button>`;
 return shell('Settings','Tune the ride',`
   <div class="sliders">${['music','effects','speech'].map(k=>`<label>${k}<input type="range" min="0" max="100" step="1" data-volume="${k}" aria-label="${k} volume" value="${o[k]}"><output>${o[k]}</output></label>`).join('')}</div>
   <div class="switches">${toggles.slice(0,2).map(toggle).join('')}</div>
   <div class="section-label">Flight assists</div><div class="switches">${toggles.slice(2,8).map(toggle).join('')}</div>
   <div class="section-label">Display</div><div class="switches">${toggles.slice(8).map(toggle).join('')}</div>
   <p class="aside">${padName?'Standard controller connected. D-pad moves, A selects, B goes back. LB and RB cycle controls. The right stick scrolls.':'Connect a standard controller and press any button to start.'} • Assists keep full rewards.</p>
   <div class="toolbar">${link('saves','Save & restore','save')}${link('credits','Credits','star')}<a class="text-btn" href="../">${icon('external')} Game site</a></div>
  `,btn('back','Done','','check','data-first'),{style:'settings'});
}
export function savesPage(e,storage){
 const s=e.s;
 return shell('Save & restore','On this device',`
  <p>${storage.storage?'The kite autosaves here, including during flights. Export a copy before clearing site data or changing browsers.':'Local storage is unavailable. Export a file before leaving.'}</p>
  <div class="after"><h3>${routes[s[L.ROUTE]][0]}</h3><p>${fmt(s[L.RUNS])} flights · ${fmt(s[L.RAIN])} rain · ${numOf(e)} stitches</p>
   <p>Roof · ${e.roof().toFixed(2)}/s. Away · ${round(e.roof(3)*100)}% for up to ${e.roof(1)/60} minutes, limited to ${fmt(e.roof(2))} rain.</p></div>
  <div class="file-actions">${btn('export','Export','blue','save','data-first')}${btn('import','Import','cream','up')}<input type="file" id="file" hidden accept=".json,application/json"></div>
  <p class="aside">Imports are checked before replacing a game. Your current flight becomes the undo copy. An imported file earns no away time.</p>
  ${storage.undoCopy()?link('undo','Undo last import or reset','replay'):''}
  <button class="reset" data-act="reset">Start a new game</button>`,
  btn('back','Done','','check'),{style:'compact'});
}
export function confirmView(title,description,act,label,style=''){
 return shell(title,'Please check',`<p>${description}</p>`,`${btn('back','Cancel','cream','','data-first')}${btn(act,label,style)}`,{style:'compact confirm'});
}
export function recap(e,info){
 const msg=info.recovered?'The latest save was damaged, so we recovered the last good copy.':'Your condenser kept working while the laundry was out.';
 return shell(info.gain?'Rain on the roof':'Welcome back','While you were away',`
    <div class="rain-gain">${drop()}+${fmt(info.gain)}<span>rain</span></div>
    <p>${msg}</p>
    <p class="aside">Away for ${floor(info.elapsed/60)} min · Counted ${floor(info.seconds/60)} min at ${Math.round(e.roof(3)*100)}% of ${e.roof().toFixed(2)}/s. Cap · ${e.roof(1)/60} minutes or ${fmt(e.roof(2))} rain.</p>`,
    btn('back','Continue','','go','data-first'),{style:'compact',back:null});
}

const postal=(n)=>`<canvas width="182" height="144" class="mail-art" aria-hidden="true" data-sticker="${n}"></canvas>`;
function postLink(s){
 return `<button class="air-ticket" data-act="post">${postal(3)}
   <span><b>Airmail</b><small>${s[L.REPLIES]} / 6 replies</small></span>${icon('right')}</button>`;
}
function letter(s,i){
 const [, ,body,name]=post[i];
 const open=s[L.MAIL_BEST+i]>=3;
 return `<section class="reply ${open?'written':'sealed'}">${postal(open?3:0)}
   <h3>${open?'Dear Pip,':'Awaiting a reply'}</h3>
   <p>${open?body:'Deliver three out of four letters in a single run to hear back from '+(name.startsWith('The ')?'the '+name.slice(4):name)+'.'}</p>
   ${open?`<p class="signature">${name}</p>`:''}</section>`;
}
export function postOffice(e,i,wing){
 const s=e.s,[place,detail]=post[i],record=s[L.MAIL_BEST+i];
 const total=e.call('post');
 const ribbon=post.map(([name],j)=>{
   const n=s[L.MAIL_BEST+j];
   return `<button aria-label="${pad(j+1)} · ${name}, ${n} of 4 letters" data-act="post-stop:${j}" class="${n>=3?'delivered':''}" aria-pressed="${i===j}">${n===4?icon('star'):n===3?icon('check'):pad(j+1)}</button>`;
 }).join('');
 return shell('Airmail','Valley post · '+s[L.REPLIES]+' / 6 replies',
  `<div class="mail-layout">
    <section class="parcel"><div class="destination" style="background-image:url(../art/${patterns[i][2]}.webp)">
      ${badge(patterns[i][0]+' · '+s[L.SEED])}<h3>${place}</h3>
    </div>
    <nav class="stops" aria-label="Six postal routes">${ribbon}</nav>
    <p>${detail}</p>
    <div class="parcel-lesson">${postal(0)}<p><b>${wings[wing][0]}</b> · Catch a letter and <b>hold Pull</b> at its mailbox. Four pairs in 45 seconds.</p>${postal(1)}</div>
    <div class="mail-log"><b>Best here · ${record} / 4</b><span>Rain · +750 per delivery</span></div></section>
    <section class="post-side">${letter(s,i)}
      <div class="wings-reward">${postal(2)}<div><h3>Pilot wings · ${total}/24</h3>
        <p>${s[L.REPLIES]===6?total===24?'Every letter home. Your wings now shine.':'Perfect all six runs to make your wings shine.':'Earn all six replies for a gold pin on your kite.'}</p></div>
      </div>
      ${s[L.REPLIES]===6?link('wear-pin',s[L.PIN]?'Take off pilot wings':'Wear pilot wings',s[L.PIN]?'check':'star'):''}
    </section>
  </div>`,
  link('back','Back','back')+btn('dispatch:'+i,'Fly mail','','mail','data-first'),
  {style:'post-office',side:bank(s)});
}
function delivery(e){
 const s=e.s,i=s[L.POST_SKY],n=s[L.MAILED];
 return shell(n===4?'Special delivery!':s[L.NEW_REPLY]?'Mail for Pip!':'Back at the post',
    post[i][0]+' · '+s[L.FLIGHT_SEED],
    `<div class="haul-paper">
      <div class="rain-gain">${drop()}+${fmt(s[L.AWARD])}<span>rain</span></div>
      <p>${n} of 4 delivered. ${s[L.EXTRA]?'Includes '+fmt(s[L.EXTRA])+' from the post office.':'You keep the rain you caught.'}</p>
      <div class="post-tally" role="img" aria-label="${n} delivered">${[0,1,2,3].map(j=>'<i class="'+(j<n?'done':'')+'">'+icon('mail')+'</i>').join('')}</div></div>
    ${s[L.NEW_REPLY]?'<b class="reply-label">A new reply · '+s[L.REPLIES]+' of 6</b>':''}
    ${letter(s,i)}
    <p class="aside">${s[L.REPLIES]===6?'Pilot wings unlocked. Wear them from Airmail.':'Tip · Hold Pull all the way from letter to mailbox.'}</p>`,
    link('home','Roof','home')+btn('post:'+i,'Airmail','cream','mail')+btn('dispatch:'+i,'Retry','','replay','data-first'),
    {style:'compact mail-return',back:'home',side:bank(s)});
}
