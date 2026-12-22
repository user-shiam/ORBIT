import {Simulation,STEP,W,H,clamp} from './physics.js';
import {campaignLevels as levels} from './campaign-levels.js';
import {FlightView} from './flight-view.js';
import {Renderer} from './renderer.js';
import {Sound,Haptics} from './audio.js';
import {lessons,lessonState,coachIssue} from './lessons.js';
import {STAR_GOALS,sanitizeStars,starCount,award,totals} from './stars.js';
import {GenesisView,universeProgress} from './genesis-view.js';
import {LifeView,lifeProgress,lifeHasRoom} from './life-view.js';
import {livingContext} from './genesis-view.js';
import {CORE_COUNT,journeyState,CHAPTER_COUNT} from './journey.js';
import {chapterMap} from './chapter-map.js';
import {pullNotes,speedTag} from './speed-tags.js';
import {MissionView} from './navigator-view.js';
import {MISSIONS} from './navigator-data.js';
import {loadNavigator,saveNavigator,completeMission,navigatorState} from './navigator-save.js';
import {skyState,skySvg,SKY_GROUPS,newMotionDiscoveries} from './sky.js';
import {UniverseLibrary} from './universe-library.js';
import {LifeLibrary} from './life-library.js';
import {XRBoard,xrModes} from './xr.js';
import {dateKey,dailyFor,sanitizeDaily,completeDaily,currentStreak} from './daily.js';

const $=(s)=>document.querySelector(s);
const icons={
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="3"/><circle cx="20" cy="6" r="1"/>',
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>', play:'<path d="m9 5 11 7-11 7z"/>', pause:'<path d="M8 5v14M16 5v14"/>',
  attract:'<circle cx="12" cy="12" r="3"/><path d="m2 12 4 0m-2-2 2 2-2 2m18-2h-4m2-2-2 2 2 2M12 2v4m-2-2 2 2 2-2m-2 18v-4m-2 2 2-2 2 2"/>',
  repel:'<circle cx="12" cy="12" r="3"/><path d="M6 12H2m2-2-2 2 2 2m14-2h4m-2-2 2 2-2 2M12 6V2m-2 2 2-2 2 2m-2 14v4m-2-2 2 2 2-2"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>', help:'<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 1 1 4 3c-1 0-1 1-1 2m0 3h.01"/>',
  settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  sound:'<path d="m4 10 5 0 5-5v14l-5-5H4zM18 8a6 6 0 0 1 0 8"/>',mute:'<path d="m3 10 5 0 5-5v14l-5-5H3zM17 9l5 6m0-6-5 6"/>',
  back:'<path d="M19 12H5m5-5-5 5 5 5"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7"/>',
  particle:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  field:'<path d="M3 6c6 7 12-7 18 0M3 12c6 7 12-7 18 0M3 18c6 7 12-7 18 0"/>',
  path:'<path d="M3 19C3 3 21 3 21 16" stroke-dasharray="3 3"/><circle cx="21" cy="19" r="2"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};
const icon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.orbit}</svg>`;
let saved={completed:[],mastery:{},stars:{},sound:false,haptics:true,textSize:0,contrast:false,leftHanded:false,daily:sanitizeDaily(null),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
try{const data=JSON.parse(localStorage.getItem('orbit-v1'));if(data&&typeof data==='object'){saved.completed=Array.isArray(data.completed)?[...new Set(data.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<levels.length))].sort((a,b)=>a-b):[];if(data.mastery&&typeof data.mastery==='object')for(const [key,r]of Object.entries(data.mastery)){if(!/^(0|[1-9]\d*)$/.test(key)||Number(key)<5||Number(key)>=levels.length||!r||typeof r!=='object')continue;saved.mastery[key]={failures:Number.isInteger(r.failures)?Math.max(0,Math.min(999,r.failures)):0,helps:Number.isInteger(r.helps)?Math.max(0,Math.min(999,r.helps)):0,completed:r.completed===true,firstSpeed:Number.isFinite(r.firstSpeed)&&r.firstSpeed>=0&&r.firstSpeed<=160?r.firstSpeed:null,lastSpeed:Number.isFinite(r.lastSpeed)&&r.lastSpeed>=0&&r.lastSpeed<=160?r.lastSpeed:null,lastAngle:Number.isFinite(r.lastAngle)?r.lastAngle:0,leastSpeed:Number.isFinite(r.leastSpeed)&&r.leastSpeed>0&&r.leastSpeed<=160?r.leastSpeed:null};}saved.stars=sanitizeStars(data.stars,levels.length);if(typeof data.haptics==='boolean')saved.haptics=data.haptics;saved.daily=sanitizeDaily(data.daily);if([0,1,2].includes(data.textSize))saved.textSize=data.textSize;if(typeof data.contrast==='boolean')saved.contrast=data.contrast;if(typeof data.leftHanded==='boolean')saved.leftHanded=data.leftHanded;if(typeof data.sound==='boolean')saved.sound=data.sound;if(typeof data.reduced==='boolean')saved.reduced=data.reduced;}}catch{}
for(const i of saved.completed)saved.stars[i]={...(saved.stars[i]||{own:false,first:false}),complete:true};
const sound=new Sound(saved.sound),haptics=new Haptics(saved.haptics);
function applyPrefs(){const c=document.documentElement.classList;c.toggle('reduce-motion',saved.reduced);c.toggle('text-large',saved.textSize===1);c.toggle('text-largest',saved.textSize===2);c.toggle('high-contrast',saved.contrast);c.toggle('left-handed',saved.leftHanded);}
applyPrefs();
let storageNotice=false;
function save(){try{localStorage.setItem('orbit-v1',JSON.stringify(saved));}catch{if(!storageNotice){toast('Browser storage is unavailable. Progress lasts for this session.');storageNotice=true;}}}
let xrBoard=null,xrAvailable=[];
let screen='home',sim=null,renderer=null,tool='attract',selected=null,prediction=true,showFields=true,hint=false,speed=1,accumulator=0,lastTime=0,lastTrail=0,lastTone=0,resultShown=false,drag=null,toastTimer,attempt={own:true,first:true},celebrate=null,wasBalanced=false,daily=null,dailyHeld=0,dailySimTime=0;
const app=$('#app');
let universeView=null,flightView=null,lifeView=null,missionView=null,navigator=loadNavigator();
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3200);}
function button(name,label,cls='',attrs=''){return `<button class="${cls}" ${label?`aria-label="${label}"`:''} ${attrs}>${icon(name)}${label?`<span>${label}</span>`:''}</button>`;}
function header(){return `<header class="topbar"><button class="brand" data-action="home" aria-label="ORBIT home">${icon('orbit')}<span>ORBIT<span class="brand-sub">GRAVITATIONAL PLAYGROUND</span></span></button><nav aria-label="Main navigation">${(screen==='game'||screen==='genesis'||screen==='flight'||screen==='life'||screen==='mission')?button('back','Chapters','quiet nav-map','data-action="campaign"'):(screen==='campaign'||screen==='genesis')?button('back','Back to space','quiet','data-action="home"'):'<span class="edition"><i></i> A PLAYGROUND FOR THE CURIOUS</span>'}${button(sound.enabled?'sound':'mute','','icon-button','data-action="sound" aria-label="'+(sound.enabled?'Mute sound':'Enable sound')+'" title="Sound"')}${button('help','','icon-button','data-action="help" aria-label="How to play"')}${button('settings','','icon-button','data-action="settings" aria-label="Settings"')}</nav></header>`;}
function canvases(){return '<canvas id="universe" aria-hidden="true"></canvas><canvas id="overlay" aria-label="Gravitational simulation. Use Attract or Repel, then click or touch to place a field." tabindex="0"></canvas>';}
function mount(content){if(missionView){missionView.dispose();missionView=null;}if(lifeView){lifeView.dispose();lifeView=null;}if(flightView){flightView.dispose();flightView=null;}clearTimeout(toastTimer);$('#toast').classList.remove('visible');if(universeView){universeView.dispose();universeView=null;}if(renderer)renderer.dispose();renderer=null;app.innerHTML=header()+content+'<dialog id="modal"></dialog>';$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});}
function progress(){const state=universeProgress();if(universeView){const g=universeView.model;state.started=state.started||g.core.mass>0;state.phase=g.phase;state.done=Math.max(state.done,g.completed?6:g.phase);}return journeyState(saved.completed,state,lifeProgress());}
function openUniverse(){if(!progress().creationUnlocked){start(progress().nextLesson??0);toast('Learn the gravity tools first. Star Birth opens after chapter '+CORE_COUNT+'.');return;}screen='genesis';sim=null;mount('<div id="genesis-host"></div>');universeView=new GenesisView(app,{modal,closeModal,toast,sound,reduced:()=>saved.reduced});}
function openLife(index=null){const p=progress();if(!p.lifeUnlocked){toast('Reach Solar Harmony to explore living worlds.');return;}if(index!==null&&index>0&&!p.lifeCompleted.includes(['seeds','variation','drift','selection','islands','web','collapse','recovery','minds','commons','two-futures','exodus'][index-1]))return;const context=livingContext();if(!context){toast('Open a completed system with a living world first.');return;}if(!lifeHasRoom(context)){toast('Eight living-world experiments are saved. Revisit one of those worlds to continue.');return;}screen='life';sim=null;mount('<div id="life-host"></div>');lifeView=new LifeView(app,context,{modal,closeModal,sound,onMap:finished=>{campaign();if(finished===true)finale();},mission:index,reduced:()=>saved.reduced});window.scrollTo(0,0);}
function initRenderer(){renderer=new Renderer($('#universe'),$('#overlay'),{allowPortrait:screen==='game'});}
function home(){homeScreen();addXrButtons();}
function homeScreen(){screen='home';sim=new Simulation(-1);sim.fields[0].x=520;selected=null;mount(`<main class="home"><div class="hero"><p class="eyebrow"><span class="small-line"></span> MAKE SPACE FOR WONDER</p><h1>A little gravity.<br><em>Infinite</em><br>possibility.</h1><p class="hero-copy">You don’t control the stars.<br>You control the forces that move them.</p><p class="hero-how">Tap to place gravity, press Run, and bend moving stars into orbits.</p><div class="hero-actions">${button('arrow',progress().done>=progress().total?'Journey complete · Replay':progress().done||universeProgress().started?'Continue journey':'Play ORBIT','primary','data-action="begin"')}${button('orbit','Chapter map','text-button','data-action="campaign"')}${button('orbit','Playground','text-button','data-action="sandbox"')}</div><div class="hero-meta"><span>${CHAPTER_COUNT} connected chapters</span><b>·</b><span>Endless ways to play</span></div></div><div class="home-universe">${canvases()}<div class="universe-label"><span class="live-dot"></span> A SMALL UNIVERSE, WAITING FOR YOU</div><div class="diagram-label label-one"><span>01</span> ATTRACTION</div><div class="diagram-label label-two"><span>∞</span> POSSIBILITY</div><div class="art-caption">EVERYTHING IS CONNECTED.<br>CHANGE ONE THING.</div></div><footer class="home-footer"><span>OBSERVE <b>→</b> INFLUENCE <b>→</b> DISCOVER</span><span>Made of motion. Guided by you.</span><span class="version">ORBIT / EXPERIMENTAL V.01</span></footer></main>`);initRenderer();}
function unlocked(i){return i===0||saved.completed.includes(i-1)||saved.completed.includes(i);}
function begin(){const p=progress();if(p.done>=p.total){campaign();return;}if(p.route==='life')openLife();else if(p.route==='creation')openUniverse();else start(p.nextLesson??0);}
function campaign(){
  // Coming back from a chapter returns to that chapter's row; from the title screen the map starts at the top.
  const played=screen==='flight'?flightView?.index:screen==='game'&&sim&&!sim.sandbox?sim.index:null,focus=Number.isInteger(played)?played:null,mission=screen==='mission'?missionView?.index:null;
  screen='campaign';const s=skyState(skyInput());mount(chapterMap(levels,progress(),icon,saved.stars,{found:s.found,total:s.discoveries.length,lit:s.lit},focus,navigatorState(navigator,saved.completed),Number.isInteger(mission)));
  window.scrollTo(0,0);if(focus!==null)$(`[data-level="${focus}"]`)?.scrollIntoView({block:'center'});
  if(Number.isInteger(mission))$(`.level-card[data-mission="${mission}"]`)?.scrollIntoView({block:'center'});
}
function skyInput(){
  const p=progress();let creationFound=[],worlds=[];
  try{creationFound=[...new Set(new UniverseLibrary().systems.flatMap(s=>Array.isArray(s.snapshot?.discovered)?s.snapshot.discovered:[]))];}catch{}
  if(universeView)creationFound=[...new Set([...creationFound,...universeView.model.discovered])];
  try{worlds=new LifeLibrary().entries.flatMap(e=>[e.world,...(e.branches||[]).map(b=>b.world)]);}catch{}
  return {completed:saved.completed,stars:saved.stars,creationDone:p.creationDone,lifeCompleted:p.lifeCompleted||[],creationFound,worlds};
}
// The end of the last life chapter: celebrate the whole journey and point to what is left to do.
function finale(){const left=CHAPTER_COUNT-progress().done,s=skyState(skyInput()),t=totals(saved.stars,levels.length);modal(`<div class="result-orbit">${icon('orbit')}</div><p class="eyebrow">Journey complete</p><h2>From one pull to a living world.</h2><p>${left?`You learned gravity, built a star system of your own, and grew life on it. ${left} ${left===1?'chapter is':'chapters are'} still waiting on the map.`:`You finished all ${CHAPTER_COUNT} chapters: gravity, a star system of your own, and the life that grew on it.`}</p><div class="result-stats"><div><span>Orbit stars</span><strong>${t.got} <small>/ ${t.max}</small></strong></div><div><span>Discoveries</span><strong>${s.found} <small>/ ${s.discoveries.length}</small></strong></div></div><p class="dialog-note">There is more to find: replay chapters for missing stars, look for new discoveries in Your sky, or try today’s challenge in the Playground.</p><div class="modal-actions">${button('star','Open your sky','primary','data-action="sky"')}${button('orbit','Playground','quiet','data-action="sandbox"')}${button('back','Chapter map','quiet','data-action="close"')}</div>`,'result-modal finale-modal');}
function sky(){
  const p=progress(),s=skyState(skyInput()),names=[...levels.map(l=>l.name)];
  modal(`<p class="eyebrow">YOUR SKY · ${s.lit} / ${s.chapters.length} STARS LIT</p><h2>Every chapter <em>leaves a light.</em></h2><p>Finished chapters light a star. Discoveries are optional things to try along the way. Nothing here is required.</p>${skySvg(s,names,p.done<p.total?p.nextChapter:null)}<div class="sky-groups">${SKY_GROUPS.map(g=>{const list=s.discoveries.filter(d=>d.group===g.id);return `<section><h3>${g.name}<small>${g.chapters} · ${list.filter(d=>d.found).length} / ${list.length} discoveries</small></h3><ul class="sky-discoveries">${list.map(d=>`<li class="${d.found?'found':''}"><span aria-hidden="true">${d.found?'✧':'◇'}</span><div><strong>${d.name}</strong><small>${d.found?'Discovered':d.hint}</small></div></li>`).join('')}</ul></section>`;}).join('')}</div>${button('check','Back to the chapters','primary','data-action="close"')}`,'sky-modal');
}
function motionSnapshot(){return {completed:[...saved.completed],stars:structuredClone(saved.stars)};}
function discoveryNote(before){const fresh=newMotionDiscoveries(before,motionSnapshot());return fresh.length?`<p class="discovery-note">${icon('star')}<span>New discovery · ${fresh.map(d=>d.name).join(' · ')}<small>See it in Your sky on the chapter map.</small></span></p>`:'';}
function start(index){
  if(index>=0&&!unlocked(index)){toast('Complete the previous experiment first.');return;}
  if(levels[index]?.kind==='flight'){startFlight(index);return;}
  screen='game';sim=new Simulation(index);tool='attract';selected=sim.fields[0]?.id??null;hint=false;prediction=index<0||index>=2;showFields=index<0||index>=2;speed=1;accumulator=0;lastTrail=0;resultShown=false;drag=null;attempt={own:true,first:true};celebrate=null;wasBalanced=false;
  const l=sim.level,sandbox=sim.sandbox;daily=sandbox?{key:dateKey(),...dailyFor(dateKey())}:null;dailyHeld=0;dailySimTime=0;if(daily?.id==='off-centre')sim.dailyZone={x:500,y:320,r:150};
  mount(`<main class="game"><section class="mission"><div class="mission-name"><span class="experiment-number">${sandbox?'∞':String(index+1).padStart(2,'0')}</span><div><p class="eyebrow">${sandbox?'FREE EXPLORATION':l.category}</p><h1>${l.name}<span class="mini-tag">${sandbox?'PLAYGROUND':'CHAPTER'}</span></h1></div></div><div class="objective"><span class="micro-label">${sandbox?'TODAY’S CHALLENGE · OPTIONAL':'YOUR OBJECTIVE'}</span><p>${sandbox?`<strong class="daily-title">${daily.title}.</strong> ${daily.goal}`:l.objective}</p><div class="objective-progress"><span class="thin-track"><i id="progress-fill"></i></span><span id="progress-text">${sandbox?'UNLIMITED':'WAITING FOR YOUR FIRST MOVE'}</span></div></div><div class="telemetry"><div><span class="micro-label">${sandbox?'PARTICLES':'ENERGY'}</span><strong id="energy">${sandbox?sim.particles.length:l.budget}<small>${sandbox?'':' / '+l.budget}</small></strong></div><div><span class="micro-label" id="time-label">TIME LEFT</span><strong id="time">00:00</strong></div></div></section><div class="play-layout"><div class="arena" id="arena">${canvases()}<div class="arena-caption"><span><i class="live-dot"></i><span id="sim-state">COMPOSE YOUR SYSTEM</span></span><span class="arena-coords" id="coords">X — &nbsp; Y —</span></div><div class="arena-bottom"><span>+ NORMALIZED SPACE / ${renderer?.gl?'WEBGL2':'ORBIT ENGINE'}</span><span id="body-count">${sim.particles.length} PARTICLES</span></div><div class="paused-pill" id="paused-pill" hidden>${icon('pause')} SIMULATION PAUSED · EDIT FREELY</div></div><aside class="side-note"><p class="eyebrow">FIELD NOTES</p><p id="instruction">${sandbox?'Tap to place a field. Drag it to reshape the system. Choose Particle to release a new body.':l.instruction}</p><button class="hint-link" data-action="hint">${icon('help')} ${sandbox?'Interaction guide':'Need a nudge?'}</button><div class="legend"><span><i class="cyan-dot"></i> Attraction</span><span><i class="coral-dot"></i> Repulsion</span><span><i class="gold-dot"></i> ${l.kind==='orbit'?'Predicted path':'Objective'}</span></div><div class="note-bottom">SMALL CHANGES.<br>NEW POSSIBILITIES.</div></aside></div><section class="dock" aria-label="Simulation controls"><div class="tools"><span class="micro-label">SHAPE THE FIELD</span><div class="tool-buttons">${button('attract','Attract','tool active','data-tool="attract" aria-pressed="true" title="Attraction (Q)"')}${button('repel','Repel','tool','data-tool="repel" aria-pressed="false" title="Repulsion (E)"')}${sandbox?button('particle','Particle','tool','data-tool="particle" aria-pressed="false"'):''}</div></div><div class="inspector"><div class="strength-label"><label for="strength">STRENGTH</label><span id="strength-value">100%</span></div><div class="slider-row"><input id="strength" type="range" min="30" max="180" step="5" value="100" aria-label="Field strength"/><button class="icon-button delete" id="delete-field" data-action="delete" aria-label="Remove selected field and refund energy" title="Remove selected field" disabled>${icon('trash')}</button></div><span class="inspector-tip" id="selection-tip">Place a field to tune its strength</span></div><div class="transport"><div class="transport-actions">${button('reset','','icon-button','data-action="restart" aria-label="Restart particles" title="Restart particles (R)"')}${button('play','Run simulation','primary run-button','data-action="run"') }<button class="speed-button" data-action="speed" aria-label="Simulation speed">1×</button></div><span class="transport-hint">${sandbox?'YOUR RULES. YOUR PACE.':'PLACE FIELDS, THEN PRESS RUN'} <kbd>SPACE</kbd></span></div></section><footer class="game-footer"><span id="interaction-tip">TAP TO PLACE · DRAG TO MOVE · SCROLL TO TUNE</span><div>${button('path','Trajectories','toggle active','data-action="prediction" aria-pressed="true" title="Trajectory preview (T)"')}${button('field','Fields','toggle active','data-action="fields" aria-pressed="true" title="Field visualization (F)"')}</div></footer></main>`);
  installLesson();addXrButtons();
  initRenderer();bindCanvas();$('#strength').addEventListener('input',e=>{const f=sim.fields.find(f=>f.id===selected);if(f){const requested=Number(e.target.value),actual=sim.setStrength(f,requested);if(actual<requested-.1)toast('Energy limit reached. Remove a field to free energy.');$('#strength').value=actual;$('#strength-value').textContent=Math.round(actual)+'%';sim.recovered=false;updateSelection();}});
  updateSelection();updateHUD();
}
function startFlight(index){
  screen='flight';sim=null;mount('<div id="flight-host"></div>');
  const base={failures:saved.mastery[index]?.failures||0,helps:saved.mastery[index]?.helps||0};
  flightView=new FlightView(app,index,{modal,closeModal,sound,reduced:()=>saved.reduced,record:saved.mastery[index]||{},onRecord:record=>{const old=saved.mastery[index];saved.mastery[index]={...record,completed:record.completed||old?.completed===true,leastSpeed:old?.leastSpeed??null};save();},onComplete:(model,{guided})=>{
    const before=motionSnapshot();if(!saved.completed.includes(index))saved.completed.push(index);
    const least=model.definition.leastSpeed?leastSpeedNote(index,model,guided):null;
    const stars=recordStars(index,{own:(flightView?.helps??0)<=base.helps,first:(flightView?.failures??0)<=base.failures});save();haptics.buzz('win');
    modal(`<div class="result-orbit">${icon('orbit')}</div><p class="eyebrow">CHAPTER COMPLETE</p><h2>${index===CORE_COUNT-1?'Ready to create.':'You found the motion.'}</h2>${least?least.html:''}<p>${model.definition.reveal}</p>${starPanel(stars)}${discoveryNote(before)}<div class="modal-actions">${index===CORE_COUNT-1?button('arrow',progress().creationDone?'Continue journey':'Create your first star','primary','data-action="begin"')+button('orbit','Try the optional puzzles','quiet','data-action="next"'):button('arrow','Next chapter','primary','data-action="next"')}${least?.replay?button('reset','Try with less speed','quiet','data-action="less-speed"'):''}${button('back','Chapter map','quiet','data-action="campaign"')}</div>`,'result-modal');
  }});
}
// Optional goal: escape with the least launch speed. The best own launch is kept; it never gates progress.
function leastSpeedNote(index,model,guided){
  const goal=model.definition.leastSpeed,used=Math.ceil(model.speed),record=saved.mastery[index]||{},old=record.leastSpeed??null;
  const best=guided?old:Math.min(old??Infinity,used);if(!guided)saved.mastery[index]={...record,leastSpeed:best};
  const found=best!==null&&best<=goal,tag=guided?'':used<=goal?'You found the lowest speed that escapes!':`Your best: ${best}. Can you go lower?`;
  return {replay:!found,html:`<p class="rule-note"><strong>You left at ${used}: ${model.speedRatio.toFixed(2)}× circle speed.</strong> The limit is about 1.42×, in any direction. ${tag}</p>`};
}
// After a speed-tag puzzle, show the player's own pulls beside the rule.
function pullNote(){
  const notes=pullNotes(sim.level,sim.fields);if(!notes.length)return '';
  return `<div class="rule-note"><strong>Pull = speed × speed</strong><ul>${notes.map(n=>`<li>${speedTag(n.pace)} star: rule ${n.rule}%, you used ${n.used}%</li>`).join('')}</ul></div>`;
}
function startMission(index){
  const state=navigatorState(navigator,saved.completed);if(!state.available[index]){toast(state.open?'Finish the previous mission first.':'Navigator opens after chapter 11.');return;}
  screen='mission';sim=null;mount('<div id="mission-host"></div>');window.scrollTo(0,0);
  missionView=new MissionView(app,index,{modal,closeModal,sound,reduced:()=>saved.reduced,onComplete:(model,{first,summary})=>{
    const d=model.definition,last=index===MISSIONS.length-1;navigator=completeMission(navigator,d.id,first);if(!saveNavigator(navigator))toast('Browser storage is unavailable. Progress lasts for this session.');haptics.buzz('win');
    modal(`<div class="result-orbit">${icon('path')}</div><p class="eyebrow">Mission complete</p><h2>${last?'You can navigate space.':'Right on target.'}</h2><p class="rule-note"><strong>${summary}</strong>${first?'<br>Solved on your first try.':''}</p><p>${d.real}</p><details class="mission-maths"><summary>Show the maths</summary><p>${d.maths}</p></details><div class="modal-actions">${last?button('back','Chapter map','primary','data-action="campaign"'):button('arrow','Next mission','primary',`data-mission="${index+1}"`)+button('back','Chapter map','quiet','data-action="campaign"')}</div>`,'result-modal');
  }});
}
function installLesson(){
  const index=sim.index;
  if(index>=0){
    $('#arena').classList.add('has-lesson');
    $('#arena').insertAdjacentHTML('beforeend','<div class="touch-coach" id="touch-coach" role="status" aria-live="polite"><div class="coach-head"><span id="lesson-title"></span><div id="lesson-steps"></div></div><strong id="lesson-coach"></strong></div>');
    $('#instruction').insertAdjacentHTML('afterend',button('attract',index===1?'Center well':'Place it for me','genesis-guide','data-action="place-target"'));
    const help=$('[data-action="hint"]');help.dataset.action='lesson';help.innerHTML=icon('help')+'<span>How it works</span>';
  }
  // The first three chapters teach one idea each: hide counters, view switches and the only-tool button until they matter.
  const intro=index>=0&&index<3;
  $('.telemetry').hidden=intro;$('.objective-progress').hidden=intro;$('.dock .tools').hidden=intro;
  for(const b of document.querySelectorAll('[data-tool]')){const allowed=sim.sandbox||sim.level.tools.includes(b.dataset.tool);b.hidden=!allowed;b.disabled=!allowed;}
  // A chapter without Attract (Repel Only) starts on its first allowed tool, so the first tap places a field.
  if(!sim.sandbox&&!sim.level.tools.includes(tool))selectTool(sim.level.tools[0]);
  $('.inspector').hidden=index===0;
  $('.dock').classList.toggle('first-lesson',index===0);
  $('[data-action="speed"]').hidden=intro;
  $('.game-footer').hidden=intro;
  $('#delete-field').hidden=index>=0&&index<4;
  $('#strength').min=sim.level.strengthMin||30;$('#strength').max=sim.level.strengthMax||180;
  if(index!==0){
    $('.strength-label label').classList.add('sr-only');
    $('.strength-label').insertAdjacentHTML('afterbegin',button('back','','strength-step','data-action="strength-down" aria-label="Decrease strength by 5 percent"'));
    $('.strength-label').insertAdjacentHTML('beforeend',button('close','','strength-step increase','data-action="strength-up" aria-label="Increase strength by 5 percent"'));
    $('[data-action="strength-down"]').textContent='−';$('[data-action="strength-up"]').textContent='+';
    if(index===1)$('.inspector').insertAdjacentHTML('beforeend','<span class="strength-goal">GREEN RANGE · 110–150%</span>');
  }
  for(const action of ['prediction','fields']){const enabled=action==='prediction'?prediction:showFields,b=$(`[data-action="${action}"]`);b.classList.toggle('active',enabled);b.setAttribute('aria-pressed',String(enabled));}
}
// Headset view (WebXR): offered on headsets, glasses and AR-capable phones; the flat game stays the default.
// Switched off for now: set XR_ENABLED to true to offer VR and AR again.
const XR_ENABLED=false;
if(XR_ENABLED)xrModes().then(modes=>{xrAvailable=modes;addXrButtons();});
function addXrButtons(){
  const host=screen==='home'?$('.hero-actions'):screen==='game'?$('.side-note'):null;
  if(!xrAvailable.length||!host||$('.xr-actions'))return;
  const verb=screen==='home'?'Play':'View';
  host.insertAdjacentHTML(screen==='home'?'afterend':'beforeend',`<div class="xr-actions${screen==='home'?' xr-home':''}">${xrAvailable.map(m=>button('orbit',m==='immersive-ar'?verb+' in AR':verb+' in VR','xr-enter',`data-action="xr" data-mode="${m}"`)).join('')}${screen==='home'?'<small>Headset or AR glasses: the whole journey, every chapter.</small>':''}</div>`);
}
async function enterXR(mode){
  if(xrBoard?.session)return;
  xrBoard=xrBoard||new XRBoard({
    sim:()=>screen==='game'?sim:null,
    boardReady:()=>screen==='game'&&!!sim,
    views:()=>({screen,flight:flightView,universe:universeView,life:lifeView}),
    tick:(dt,t)=>pageFrame(t),
    journey:()=>{const p=progress(),t=totals(saved.stars,levels.length);return {done:p.done,total:p.total,stars:t.got,starTotal:t.max};},
    press:(x,y)=>{sound.unlock();pressAt({x,y});},
    drag:(x,y)=>dragTo({x,y}),
    release:releaseDrag,
    selected:()=>selected,
    action:xrAction,buttons:xrButtons,coach:xrCoach,status:xrStatus,
    ended:()=>{drag=null;if(screen==='game'&&sim?.status==='running')sim.status='paused';accumulator=0;lastTime=performance.now();if(screen==='game')updateHUD();toast(`Back from the ${xrBoard.modeName} view. Your progress is kept.`);}
  });
  globalThis.__orbitXR=xrBoard; // lets the automated headset test aim at controls
  try{await sound.unlock();await xrBoard.start(mode);}
  catch(err){toast(`The ${mode==='immersive-ar'?'AR':'VR'} view could not start: ${err?.message||err}`);}
}
function xrButtons(){
  const st=sim.status,won=st==='won';
  const list=[{id:'run',label:st==='running'?'Pause':st==='ready'?'Run':st==='paused'?'Resume':won?'Replay':'Try again',primary:!won},{id:'reset',label:'Reset'}];
  const tools=sim.sandbox?['attract','repel']:sim.level.tools;
  if(tools.length>1)for(const t of tools)list.push({id:t,label:t==='attract'?'Attract':'Repel',active:tool===t});
  if(sim.index!==0){const f=sim.fields.find(f=>f.id===selected);list.push({id:'minus',label:'−',disabled:!f},{id:'plus',label:'+',disabled:!f});}
  if(won&&!sim.sandbox&&sim.index<4)list.push({id:'next',label:'Next',primary:true});
  list.push({id:'menu',label:'More controls'});
  return list;
}
function xrAction(id){
  if(id==='run')run();else if(id==='reset')restart();else if(id==='attract'||id==='repel')selectTool(id);
  else if(id==='minus'||id==='plus'){const f=sim.fields.find(f=>f.id===selected);if(f){sim.setStrength(f,f.strength+(id==='plus'?5:-5));sim.recovered=false;updateSelection();}}
  else if(id==='next'){if(sim.status==='won'&&sim.index<4)start(sim.index+1);}
  else if(id==='exit')xrBoard?.end();
  sound.tone();
}
function xrStatus(){
  const record=saved.stars[sim.index];
  return {progress:sim.sandbox?0:clamp(sim.progress||0,0,1),held:sim.held||0,collected:sim.collected||0,status:sim.status,
    stars:sim.sandbox?null:STAR_GOALS.map(g=>({label:g.label,lit:!!record?.[g.id]}))};
}
function xrCoach(){
  const f=sim.fields.find(f=>f.id===selected),hint=f&&sim.index!==0?`${f.mu<0?'Repel':'Attract'} strength ${Math.round(f.strength)}%`:'Point, then pinch or pull the trigger';
  const vr=t=>String(t).replace(/\bTap\b/g,'Pinch').replace(/\btap\b/g,'pinch').replace(/\bDrag\b/g,'Pinch and move').replace(/\bdrag\b/g,'pinch and move');
  if(sim.sandbox)return {title:'Playground',instruction:'Point at the board and pinch (or pull the trigger) to place gravity. Then choose Run.',hint};
  if(sim.status==='won')return {title:'Chapter complete!',instruction:'Well done! Your stars and the next chapter appear in a moment.',hint};
  const l=lessonState(sim);if(!l)return {title:sim.level.name,instruction:sim.level.instruction,hint};
  return {title:vr(`Step ${l.active+1} of ${l.steps.length} · ${l.steps[l.active]}`),instruction:l.instruction.replace(/\bTap\b/g,'Point and pinch on').replace(/\btap\b/g,'point and pinch on').replace(/\bDrag\b/g,'Pinch and move').replace(/\bdrag\b/g,'pinch and move'),hint};
}
function showLesson(){
  if(sim.status==='running'){sim.status='paused';updateHUD();}
  const lesson=lessons[sim.index];
  if(!lesson){if(!sim.level.hint){help();return;}modal(`<p class="eyebrow">PRACTICE PUZZLE</p><h2>${sim.level.name}</h2><p>${sim.level.instruction}</p><p><strong>Hint:</strong> ${sim.level.hint}</p><div class="modal-actions">${button('check','Let me try','primary','data-action="close"')}${button('play','Watch a demonstration','quiet','data-action="demo"')}</div>`,'lesson-modal');return;}
  modal(`<p class="eyebrow">${sim.level.practice?'UNTIMED PRACTICE':'YOUR NEXT TOOL'}</p><h2>${lesson.title}</h2><p>${lesson.detail}</p><ol class="lesson-list">${lesson.steps.map(step=>`<li>${step}</li>`).join('')}</ol><div class="modal-actions">${button('check','Let me try','primary','data-action="close"')}${button('play','Watch a demonstration','quiet','data-action="demo"')}</div>`,'lesson-modal');
}
function placeTarget(){
  if(sim.sandbox||sim.status==='won')return;
  if(sim.status==='failed')restart();
  if(sim.status==='running'){sim.status='paused';accumulator=0;}
  const slot=sim.level.maxFields===1?0:Math.min(sim.fields.length,sim.level.solution.length-1),target=sim.level.solution[slot];
  if(sim.index===3&&tool!=='repel'){toast('Choose Repel first. Coral fields push outward.');return;}
  let f=sim.fields[slot];
  if(f&&f.type!==target.type){sim.fields=sim.fields.filter(item=>item!==f);f=null;}
  if(f){f.x=target.x;f.y=target.y;if(sim.index>=5)sim.setStrength(f,target.strength);}else f=sim.index>=5?sim.addField(target.x,target.y,target.type,target.strength):addAffordable(target.x,target.y,target.type);
  if(f){attempt.own=false;selected=f.id;selectTool(target.type);sim.recovered=false;updateSelection();updateHUD();}
  closeModal();
}
function demonstration(){
  if(sim.sandbox)return;const index=sim.index;sim.reset(index);sim.fields=[];attempt.own=false;celebrate=null;
  for(const f of sim.level.solution){const made=sim.addField(f.x,f.y,f.type,f.strength);if(made)selected=made.id;}
  resultShown=false;accumulator=0;drag=null;selectTool(sim.level.solution[0].type);updateSelection();closeModal();run();toast('Demonstration running through the real physics.');
}
function snapPlacement(p){
  if(sim.status==='running')return;
  const radius=Math.max(32,(sim.index===0?40:26)/renderer.scale);
  const center=sim.level.centers.find(c=>Math.hypot(p.x-c.x,p.y-c.y)<radius);
  if(center){p.x=center.x;p.y=center.y;}
}
function bindCanvas(){
  const canvas=$('#overlay');
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',async e=>{
    if(!e.isPrimary||(e.button!==0&&e.button!==2))return;
    if(e.button===2&&!sim.sandbox&&!sim.level.tools.includes('repel')){toast('Repel is introduced in experiment 4.');return;}
    e.preventDefault();sound.unlock();canvas.focus({preventScroll:true});
    if(pressAt(renderer.world(e.clientX,e.clientY),e.button===2?'repel':tool))canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{const p=renderer.world(e.clientX,e.clientY);$('#coords').textContent=`X ${Math.round(clamp(p.x,0,W)).toString().padStart(3,'0')}   Y ${Math.round(clamp(p.y,0,H)).toString().padStart(3,'0')}`;dragTo(p);});
  const stop=releaseDrag;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  canvas.addEventListener('wheel',e=>{const f=sim.fields.find(f=>f.id===selected);if(f){e.preventDefault();sim.setStrength(f,f.strength+(e.deltaY<0?5:-5));updateSelection();}},{passive:false});
}
// One press on the board, from a finger, mouse or XR pointer. Returns true when a field is being dragged.
function pressAt(p,type=tool){
  if(!sim||p.x<0||p.x>W||p.y<0||p.y>H)return false;
  if(sim.status==='won'||sim.status==='failed')return false;
  snapPlacement(p);sim.recovered=false;
  const f=sim.fields.find(f=>Math.hypot(f.x-p.x,f.y-p.y)<Math.max(32,22/(renderer?.scale||1)));
  if(f){selected=f.id;drag={id:f.id,dx:p.x-f.x,dy:p.y-f.y};updateSelection();return true;}
  if(type==='particle'){sim.spawn(p.x,p.y,renderer.portrait?-80:0,renderer.portrait?0:-80);sound.tone();toast('Particle released with upward momentum.');return false;}
  let made;
  if(sim.level.maxFields===1&&sim.fields.length===1){made=sim.fields[0];made.x=p.x;made.y=p.y;}
  else made=addAffordable(p.x,p.y,type);
  if(!made){toast(sim.sandbox?'Field limit reached (8). Remove one to make space.':'Not enough energy. Remove a field to reclaim its energy.');return false;}
  selected=made.id;drag={id:made.id,dx:0,dy:0};sound.tone();haptics.buzz('place');updateSelection();return true;
}
// New fields start at 100%; when energy is short, start at the strongest strength that still fits.
// Practice chapters have no fixed steps: the coach shows the puzzle, live progress, and the orbit nudge when it applies.
function puzzleCoach(){
  const running=sim.status==='running',won=sim.status==='won',nudge=coachIssue(sim);
  const live=sim.level.kind==='orbit'?`${sim.stable} of ${sim.particles.length} circling · ${sim.held.toFixed(1)} of ${sim.level.hold} s`:sim.level.kind==='delivery'?`${sim.collected} of ${sim.level.required} stars collected.`:'Watch for the gold gate.';
  const instruction=won?'Solved! Your result appears in a moment.':sim.status==='failed'?'Not this time. Reset ↺, change your setup, and try again.':sim.recovered&&sim.status==='paused'?'A star flew off, so the stars were reset. Change your setup, then press Run.':running?(nudge||live):(sim.level.coach||sim.level.instruction);
  return {title:won?'Puzzle solved':`Puzzle · ${sim.level.name}`,steps:[],done:[],active:0,instruction,spot:!running&&!won&&sim.fields.length?'run':null};
}
function addAffordable(x,y,type){
  const made=sim.addField(x,y,type,100);if(made||sim.sandbox)return made;
  const room=(sim.level.budget-sim.spent)/sim.cost(type,100)*100,strength=Math.floor(room/5)*5;
  if(strength<(sim.level.strengthMin||30))return null;
  const fit=sim.addField(x,y,type,strength);if(fit)toast(`Placed at ${strength}% to fit your energy.`);return fit;
}
function dragTo(p){if(!drag||!sim)return;const f=sim.fields.find(f=>f.id===drag.id);if(f){f.x=clamp(p.x-drag.dx,25,W-25);f.y=clamp(p.y-drag.dy,25,H-25);}}
function releaseDrag(){const f=sim?.fields.find(f=>f.id===drag?.id);if(f)snapPlacement(f);drag=null;}
function updateSelection(){
  const f=sim?.fields.find(f=>f.id===selected);if(!$('#strength'))return;
  $('#strength').disabled=!f||sim.index===0;$('#delete-field').disabled=!f;$('#strength').value=f?.strength||100;$('#strength-value').textContent=Math.round(f?.strength||100)+'%';
  $('#selection-tip').textContent=f?`${f.type==='repel'?'Repulsion':'Attraction'} selected · tap or drag to move`:'Place a field to tune its strength';
  for(const name of ['strength-down','strength-up']){const b=$(`[data-action="${name}"]`);if(b)b.disabled=!f||(name==='strength-down'?f.strength<=Number($('#strength').min):f.strength>=Number($('#strength').max));}
  const goal=sim.level.strengthGoal;$('.inspector').classList.toggle('in-range',!!f&&!!goal&&f.strength>=goal[0]&&f.strength<=goal[1]);
}
function selectTool(t){
  if(!sim.sandbox&&!sim.level.tools.includes(t)){toast('Repel is introduced in experiment 4.');return;}
  tool=t;document.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('active',b.dataset.tool===t);b.setAttribute('aria-pressed',String(b.dataset.tool===t));});$('#interaction-tip').textContent=t==='particle'?'TAP TO RELEASE A PARTICLE WITH UPWARD MOMENTUM':'TAP TO PLACE · DRAG TO MOVE · SCROLL TO TUNE';
  if(sim.fields.length===1&&sim.level.maxFields===1&&sim.fields[0].type!==t&&['attract','repel'].includes(t)){
    const f=sim.fields[0],x=f.x,y=f.y;sim.fields=[];const made=sim.addField(x,y,t,100);selected=made?.id??null;updateSelection();
  }
}
function restart(){if(sim.time>0||sim.status!=='ready')attempt.first=false;celebrate=null;wasBalanced=false;const fields=sim.fields.map(f=>({...f})),index=sim.index,ghost=!sim.sandbox&&sim.time>0?sim.particles.map(p=>p.trail.slice()).filter(t=>t.length>1):sim.ghost;sim.reset(index);if(!sim.sandbox){sim.fields=fields;sim.nextId=Math.max(2,...fields.map(f=>f.id+1));sim.ghost=ghost||null;}selected=sim.fields.length===1?sim.fields[0].id:null;resultShown=false;accumulator=0;lastTrail=0;drag=null;updateSelection();closeModal();updateHUD();toast(sim.ghost?.length?'Particles reset. The dashed line shows your last path.':'Particles reset. Your wells and completed levels are kept.');}
function run(){
  if(sim.status==='won'||sim.status==='failed'){restart();return;}
  if(sim.status==='running'){sim.status='paused';}
  else{if(!sim.sources.length&&!sim.sandbox){toast('First tap the gold circle to place a well.');return;}sim.status='running';sim.recovered=false;}
  accumulator=0;updateHUD();
}
function updateHUD(){
  if(screen!=='game')return;
  const sandbox=sim.sandbox,running=sim.status==='running',ready=sim.status==='ready';
  const simple=!sandbox&&sim.index<4;
  $('#energy').previousElementSibling.textContent=sandbox?'PARTICLES':simple?'WELLS':'ENERGY';
  $('#energy').innerHTML=sandbox?String(sim.particles.filter(p=>p.alive).length):simple?`${sim.fields.length}<small> / ${sim.level.maxFields}</small>`:`${Math.max(0,Math.floor(sim.level.budget-sim.spent))}<small> / ${sim.level.budget}</small>`;
  const timed=Number.isFinite(sim.level.time),t=sandbox?Math.floor(sim.time):timed?Math.max(0,Math.ceil(sim.level.time-sim.time)):0;
  $('#time').textContent=!sandbox&&!timed?'∞':`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;$('#time-label').textContent=sandbox?'SIM TIME':timed?'TIME LEFT':'NO LIMIT';
  const dailyDone=sandbox&&saved.daily.last===daily?.key;
  $('#progress-fill').style.width=clamp((sandbox?(dailyDone?1:dailyHeld/daily.hold):sim.progress)*100,0,100)+'%';
  $('#progress-text').textContent=sandbox?(dailyDone?`DONE TODAY ✓ · ${currentStreak(saved.daily,daily.key)}-DAY STREAK`:`${dailyHeld.toFixed(1)} / ${daily.hold}s · STREAK ${currentStreak(saved.daily,daily.key)}`):sim.level.kind==='orbit'?`${sim.stable} / ${sim.particles.length} circling · ${sim.held.toFixed(1)} / ${sim.level.hold}s`:sim.level.kind==='delivery'?`${sim.collected} / ${sim.level.required} collected`:`${sim.status==='won'?'Star released':'Reach the gold gate'}`;
  $('#sim-state').textContent=running?'SIMULATION LIVE':ready?'COMPOSE YOUR SYSTEM':sim.status==='paused'?'PAUSED':sim.status==='won'?'HARMONY ACHIEVED':'TRY ANOTHER APPROACH';
  if($('#touch-coach')){
    const lesson=lessonState(sim)||puzzleCoach();
    if(lesson.spot==='repel'&&tool==='repel'){lesson.instruction='Repel is ready. Now tap the gold circle.';lesson.spot=null;}
    const won=sim.status==='won',title=lesson.title||(won?`All ${lesson.steps.length} steps done`:`Step ${lesson.active+1} of ${lesson.steps.length} · ${lesson.steps[lesson.active]}`);
    let changed=false;
    if($('#lesson-title').textContent!==title){$('#lesson-title').textContent=title;changed=true;}
    if($('#lesson-coach').textContent!==lesson.instruction){$('#lesson-coach').textContent=lesson.instruction;changed=true;}
    // Keep the playfield below the coach, however many lines its text needs (it only grows, so the board never jumps back).
    if(changed){const coach=$('#touch-coach'),now=parseFloat($('#arena').style.getPropertyValue('--coach-space'))||76,space=Math.max(now,Math.ceil(coach.offsetTop+coach.offsetHeight+8));if(space>now)$('#arena').style.setProperty('--coach-space',space+'px');}
    const steps=lesson.steps.map((label,i)=>`<i class="${lesson.done[i]?'done':lesson.active===i?'current':''}"></i>`).join('');
    if($('#lesson-steps').innerHTML!==steps){$('#lesson-steps').innerHTML=steps;$('#lesson-steps').setAttribute('aria-label',lesson.steps.map((l,i)=>`${l}${lesson.done[i]?' (done)':''}`).join(', '));}
    // Outline the one control the player needs next.
    const target={run:'[data-action="run"]',restart:'[data-action="restart"]',repel:'[data-tool="repel"]','place-target':'[data-action="place-target"]','strength-up':'[data-action="strength-up"]','strength-down':'[data-action="strength-down"]'}[lesson.spot];
    const spot=target?$(target):null;
    for(const el of document.querySelectorAll('.coach-spot'))if(el!==spot)el.classList.remove('coach-spot');
    if(spot&&!spot.hidden)spot.classList.add('coach-spot');
  }
  $('#paused-pill').hidden=sim.status!=='paused';
  const b=$('[data-action="run"]'),runLabel=running?'Pause':ready?'Run simulation':sim.status==='paused'?'Resume':'Reset attempt';b.innerHTML=icon(running?'pause':'play')+`<span>${runLabel}</span>`;b.setAttribute('aria-label',runLabel);
  $('#body-count').textContent=`${sim.particles.filter(p=>p.alive).length} PARTICLES · ${sim.fields.length} FIELDS`;
  if(!sandbox && (sim.status==='won'||sim.status==='failed')&&!resultShown){
    resultShown=true;
    if(sim.status==='failed'){attempt.first=false;haptics.buzz('lost');result();}
    else{
      const alive=sim.particles.filter(p=>p.alive).map(p=>[p.x,p.y]),r=sim.level.receiver;
      celebrate={start:performance.now(),duration:1100,points:r?[[r.x,r.y]]:alive.length?alive:sim.level.centers.map(c=>[c.x,c.y])};
      haptics.buzz('win');sound.tone('win');
      const current=sim;setTimeout(()=>{if(sim===current&&screen==='game'&&sim.status==='won')result();},saved.reduced?350:1000);
    }
  }
}
function modal(content,cls=''){if(screen==='life')lifeView?.pause();if(screen==='flight')flightView?.pause();if(screen==='mission')missionView?.pause();if(screen==='genesis')universeView?.pause();const d=$('#modal');d.className=cls;d.innerHTML=`<button class="modal-close icon-button" data-action="close" aria-label="Close dialog">${icon('close')}</button>${content}`;if(!d.open)d.showModal();}
function closeModal(){const d=$('#modal');if(d?.open)d.close();}
function result(){
  const won=sim.status==='won',i=sim.index;
  let stars=null;const before=motionSnapshot();
  if(won){if(!saved.completed.includes(i))saved.completed.push(i);stars=recordStars(i,attempt);save();}
  const titles=['Your first orbit!','You balanced the pull!','Receiver powered!','Your star is free!','Ready to fly.'];
  modal(`<div class="result-orbit ${won?'':'failed-orbit'}">${icon(won?'orbit':'reset')}</div><p class="eyebrow">${won?'CHAPTER COMPLETE':'A DIFFERENT KIND OF DISCOVERY'}</p><h2>${won?(titles[i]||levels[i].winTitle||'Chapter complete!'):'Try a new path.'}</h2><p>${won?(levels[i].reveal||levels[i].description):(sim.time>=sim.level.time?'The time limit was reached. Reset the particles, then adjust your fields.':'The particle left the system or touched a source. Reset, move the field, and try a new path.')}</p>${won?pullNote()+starPanel(stars)+discoveryNote(before):''}<div class="result-stats"${won&&i<3?' hidden':''}><div><span>SIM TIME</span><strong>${sim.time.toFixed(1)}s</strong></div><div><span>${i<4?'WELLS USED':'ENERGY RESERVED'}</span><strong>${i<4?sim.fields.length:`${Math.round(sim.spent)} <small>/ ${sim.level.budget}</small>`}</strong></div></div><div class="modal-actions">${won?button('arrow',i<levels.length-1?'Next chapter':progress().creationDone?'Continue journey':'Create your first star','primary',`data-action="${i<levels.length-1?'next':'begin'}"`):button('reset','Reset & adjust','primary','data-action="restart"')}${button(won?'back':'help',won?'Chapter map':'Review this lesson','quiet',`data-action="${won?'campaign':'lesson'}"`)}</div>`,'result-modal');
}
function recordStars(index,attemptResult){
  const {record,earned,result}=award(saved.stars[index],attemptResult);saved.stars[index]=record;return {record,earned,result};
}
function starPanel({record,earned,result}){
  const n=starCount(record);
  return `<div class="star-panel" role="group" aria-label="${n} of ${STAR_GOALS.length} stars earned for this chapter"><div class="star-icons" aria-hidden="true">${STAR_GOALS.map((g,k)=>`<span class="star ${k<n?'lit':''} ${k<n&&k>=n-earned.length?'new':''}" style="--delay:${k*.16}s">${icon('star')}</span>`).join('')}</div><ul class="star-goals">${STAR_GOALS.map(g=>`<li class="${record[g.id]?'lit':''}">${icon(record[g.id]?'check':'star')}<span>${g.label}</span>${earned.includes(g.id)?'<b>NEW</b>':!result[g.id]&&record[g.id]?'':!record[g.id]?'<small>Replay to earn</small>':''}</li>`).join('')}</ul></div>`;
}
function help(){if(screen==='life'){lifeView.showHelp();return;}
  if(screen==='flight'){flightView.showHelp();return;}
  if(screen==='mission'){missionView.action('rule');return;}
  if(screen==='genesis'){universeView.action('help');return;}
  const wasRunning=screen==='game'&&sim.status==='running';if(wasRunning){sim.status='paused';updateHUD();}
  modal(`<p class="eyebrow">A GUIDE TO SMALL UNIVERSES</p><h2>Move the forces.<br><em>Watch what follows.</em></h2><div class="help-steps"><div><b>01</b><p><strong>Compose your system</strong>Select Attract or Repel, then tap the simulation to place a field. Drag a field to move it.</p></div><div><b>02</b><p><strong>Find a little balance</strong>Select a field to change its strength. Energy is reserved while a field exists; deleting it refunds that energy.</p></div><div><b>03</b><p><strong>Let the universe move</strong>Press Run and observe. You can adjust fields while running or paused. Dotted lines predict the next few seconds.</p></div></div><div class="key-list"><span><kbd>SPACE</kbd> Pause / run</span><span><kbd>R</kbd> Restart particles</span><span><kbd>Q / E</kbd> Attract / repel</span><span><kbd>T / F</kbd> Paths / fields</span><span><kbd>DEL</kbd> Remove field</span><span>Scroll to tune strength</span></div><p class="dialog-note">On touch screens, use the tool buttons and strength slider. Restart keeps your fields and resets the particles. Repulsion is a fictional gravity tool.</p>${button('check','Got it','primary','data-action="close"')}`,'help-modal');
}
function settings(){if(screen==='game'&&sim.status==='running'){sim.status='paused';updateHUD();}modal(`<p class="eyebrow">YOUR CORNER OF THE COSMOS</p><h2>A space that <em>feels right.</em></h2><label class="setting-row"><span>Sound<small>Soft procedural tones for interactions and discoveries.</small></span><input id="sound-setting" type="checkbox" ${sound.enabled?'checked':''}/></label><label class="setting-row"><span>Reduce decorative motion<small>Reduce decorative field effects and keep the title artwork still. Gameplay continues normally.</small></span><input id="motion-setting" type="checkbox" ${saved.reduced?'checked':''}/></label><div class="setting-row setting-choice" role="radiogroup" aria-label="Text size"><span>Text size<small>Makes the smallest labels larger across the game.</small></span><div class="segmented">${['Standard','Large','Largest'].map((label,i)=>`<label><input type="radio" name="text-size" value="${i}" ${saved.textSize===i?'checked':''}/><span>${label}</span></label>`).join('')}</div></div><label class="setting-row"><span>High contrast<small>Brighter secondary text and borders.</small></span><input id="contrast-setting" type="checkbox" ${saved.contrast?'checked':''}/></label><label class="setting-row"><span>Left-handed controls<small>Puts Run on the left in lessons, puzzles and the Playground.</small></span><input id="hand-setting" type="checkbox" ${saved.leftHanded?'checked':''}/></label>${haptics.supported?`<label class="setting-row"><span>Vibration<small>Short taps when you place a well, balance an orbit, or finish a chapter.</small></span><input id="haptics-setting" type="checkbox" ${haptics.enabled?'checked':''}/></label>`:''}<p class="dialog-note">Campaign progress saves automatically in this browser. No accounts, ads, or analytics. This prototype uses no external artwork or audio.</p>${button('check','Back to the universe','primary','data-action="close"')}`);$('#sound-setting').addEventListener('change',async e=>{sound.enabled=e.target.checked;await sound.unlock();saved.sound=sound.enabled;e.target.checked=sound.enabled;save();refreshSound();sound.tone();});$('#motion-setting').addEventListener('change',e=>{saved.reduced=e.target.checked;applyPrefs();save();});for(const r of document.querySelectorAll('[name="text-size"]'))r.addEventListener('change',e=>{saved.textSize=Number(e.target.value);applyPrefs();save();});$('#contrast-setting').addEventListener('change',e=>{saved.contrast=e.target.checked;applyPrefs();save();});$('#hand-setting').addEventListener('change',e=>{saved.leftHanded=e.target.checked;applyPrefs();save();});$('#haptics-setting')?.addEventListener('change',e=>{haptics.enabled=saved.haptics=e.target.checked;save();haptics.buzz('tap');});}
function refreshSound(){const b=$('[data-action="sound"]');if(b){b.innerHTML=icon(sound.enabled?'sound':'mute');b.setAttribute('aria-label',sound.enabled?'Mute sound':'Enable sound');}}
app.addEventListener('click',async e=>{
  const life=e.target.closest('[data-life-chapter]');if(life&&!life.disabled){openLife(Number(life.dataset.lifeChapter));return;}
  const creation=e.target.closest('[data-creation-step]');if(creation&&!creation.disabled){openUniverse();return;}
  const level=e.target.closest('[data-level]');if(level){start(Number(level.dataset.level));return;}
  const mission=e.target.closest('[data-mission]');if(mission&&!mission.disabled){startMission(Number(mission.dataset.mission));return;}
  const tb=e.target.closest('[data-tool]');if(tb){selectTool(tb.dataset.tool);return;}
  const b=e.target.closest('[data-action]');if(!b)return;
  const action=b.dataset.action;
  if(action==='home')home();else if(action==='begin')begin();else if(action==='campaign')campaign();else if(action==='sandbox')start(-1);
  else if(action==='universe')openUniverse();else if(action==='life')openLife();
  else if(action==='help')help();else if(action==='sky')sky();else if(action==='settings')settings();else if(action==='close')closeModal();
  else if(action==='sound'){sound.enabled=!sound.enabled;await sound.unlock();saved.sound=sound.enabled;save();refreshSound();sound.tone();}
  else if(action==='run'){await sound.unlock();run();}else if(action==='restart')restart();
  else if(action==='less-speed'){closeModal();flightView?.action('reset');}
  else if(action==='place-target')placeTarget();
  else if(action==='lesson')showLesson();
  else if(action==='xr')enterXR(b.dataset.mode);
  else if(action==='demo'||action==='guide-genesis'||action==='guide-firstlight'){await sound.unlock();demonstration();}
  else if(action==='strength-up'||action==='strength-down'){const f=sim.fields.find(f=>f.id===selected);if(f){sim.setStrength(f,f.strength+(action==='strength-up'?5:-5));sim.recovered=false;updateSelection();}}
  else if(action==='next')start(Math.min((flightView?.index??sim.index)+1,levels.length-1));
  else if(action==='delete'){sim.fields=sim.fields.filter(f=>f.id!==selected);selected=null;updateSelection();sound.tone();}
  else if(action==='speed'){speed=speed===1?.5:speed===.5?2:1;b.textContent=speed+'×';b.setAttribute('aria-label',`Simulation speed ${speed} times`);}
  else if(action==='prediction'||action==='fields'){if(!sim.sandbox&&sim.index<2)return;if(action==='prediction')prediction=!prediction;else showFields=!showFields;const enabled=action==='prediction'?prediction:showFields;b.classList.toggle('active',enabled);b.setAttribute('aria-pressed',String(enabled));}
  else if(action==='hint'||action==='result-hint'){
    if(sim.sandbox){help();return;}
    if(action==='result-hint')restart();
    if(matchMedia('(orientation:portrait), (min-width:901px)').matches){if(sim.status==='running'){sim.status='paused';updateHUD();}modal(`<p class="eyebrow">A LITTLE NUDGE</p><h2>${sim.level.name}</h2><p>${sim.level.hint}</p>${sim.index<=1?button('orbit',sim.index===0?'Guide my first orbit':'Guide this level','primary',`data-action="${sim.index===0?'guide-genesis':'guide-firstlight'}"`):button('check','Got it','primary','data-action="close"')}`);return;}
    hint=!hint;$('#instruction').textContent=hint?sim.level.hint:sim.level.instruction;b.textContent=hint?'Hide hint':'Need a nudge?';
  }
});
document.addEventListener('keydown',e=>{
  if(screen!=='game'||$('#modal')?.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(e.code==='Space'){e.preventDefault();sound.unlock();run();}
  else if(e.key.toLowerCase()==='r')restart();else if(e.key.toLowerCase()==='q')selectTool('attract');else if(e.key.toLowerCase()==='e')selectTool('repel');
  else if(e.key.toLowerCase()==='t')$('[data-action="prediction"]').click();else if(e.key.toLowerCase()==='f')$('[data-action="fields"]').click();
  else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();$('[data-action="delete"]').click();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!xrBoard?.session&&screen==='game'&&sim.status==='running'){sim.status='paused';accumulator=0;updateHUD();}});
window.addEventListener('blur',()=>drag=null);
// Step the simulation and its sound and feedback. The page loop calls it, or the XR loop while a headset session runs.
function advance(dt,timestamp){
  if(screen==='game'&&sim.status==='running'&&(xrBoard?.session||!document.hidden)){
    accumulator+=dt*speed;
    while(accumulator>=STEP){sim.step(STEP);accumulator-=STEP;}
    if(timestamp-lastTrail>30){for(const p of sim.particles){if(p.alive){p.trail.push([p.x,p.y]);if(p.trail.length>95)p.trail.shift();}}lastTrail=timestamp;}
    if(sim.event){if(sim.event==='recover'){attempt.first=false;toast('Practice path reset safely. Adjust the well, then tap Resume.');updateSelection();}if(sim.event!=='win'){sound.tone(sim.event==='collect'?'collect':sim.event==='lost'?'lost':'tap');haptics.buzz(sim.event==='collect'?'collect':sim.event==='lost'?'lost':'tap');}sim.event=null;}
    if(sim.sandbox&&daily){const d=sim.time-dailySimTime;dailySimTime=sim.time;if(d>=0&&daily.test(sim))dailyHeld+=d;else dailyHeld=0;
      if(dailyHeld>=daily.hold&&saved.daily.last!==daily.key){const {record}=completeDaily(saved.daily,daily.key);saved.daily=record;save();haptics.buzz('win');sound.tone('win');toast(`Daily challenge complete · ${record.streak}-day streak. A new one arrives tomorrow.`);}}
    const balancedNow=sim.level.kind==='orbit'&&!sim.sandbox&&sim.held>0;
    if(balancedNow&&!wasBalanced)haptics.buzz('balanced');wasBalanced=balancedNow;
    if(balancedNow){if(timestamp-lastTone>450){sound.rise(sim.progress);lastTone=timestamp;}}
    else if(sim.stable>0&&timestamp-lastTone>2700){sound.tone('orbit');lastTone=timestamp;}
  }
  if(celebrate&&performance.now()-celebrate.start>celebrate.duration)celebrate=null;
}
// One page update: simulation, canvases and HUD. The browser's loop runs it, or the headset's loop during a VR session
// (headset browsers pause the page's own animation frames while immersive).
function pageFrame(timestamp){
  const dt=Math.min((timestamp-lastTime)/1000,.05)||0;lastTime=timestamp;
  advance(dt,timestamp);
  if(celebrate&&performance.now()-celebrate.start>celebrate.duration)celebrate=null;
  if(renderer)renderer.draw(sim,{home:screen==='home',fields:showFields,prediction,selected,hint:hint||(screen==='game'&&!!coachIssue(sim)),reduced:saved.reduced,celebrate,strengthLabel:!(screen==='game'&&sim.index===0)});
  if(universeView)universeView.tick(dt);
  if(flightView)flightView.tick(dt);
  if(missionView)missionView.tick(dt);
  if(lifeView)lifeView.tick(dt);
  updateHUD();
}
function frame(timestamp){if(!xrBoard?.session)pageFrame(timestamp);requestAnimationFrame(frame);}
home();requestAnimationFrame(frame);
