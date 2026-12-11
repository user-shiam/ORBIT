import {creationGuide} from './creation-guide.js';
import {INTRO_COUNT,CHAPTER_COUNT} from './journey.js';
import {STAR_TYPES} from './genesis.js';
import {UniverseLibrary} from './universe-library.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
import {DISCOVERIES} from './discoveries.js';
import {savePostcard} from './postcard.js';
import {lifeContextFor} from './life-context.js';
let library;
export function universeProgress(){
  library||=new UniverseLibrary();const current=library.current();
  return {started:library.systems.some(s=>s.snapshot.core.mass>0),phase:current?.phase||0,
    done:library.systems.reduce((n,s)=>{const g=GenesisProgress(s.snapshot);return Math.max(n,g);},0),name:current?.name||'Your first star'};
}
function GenesisProgress(snapshot){return snapshot.completed?6:snapshot.core.mass<1000?0:snapshot.planets.length<4?1:snapshot.moons.length<2?2:!snapshot.belt.length||!snapshot.planets.some(p=>p.ringMass)?3:!snapshot.planets.some(p=>p.surface==='habitable')?4:5;}
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ub=(action,label,cls='')=>`<button class="${cls}" data-universe-action="${action}">${label}</button>`;
export function livingContext(){
  library||=new UniverseLibrary();let g=library.current();if(!g?.completed){const system=library.systems.find(s=>s.snapshot.completed);if(!system)return null;g=library.select(system.id);}if(!g)return null;
  return lifeContextFor(g,library.activeId);
}
export class GenesisView{
  constructor(root,{modal,closeModal,toast,sound,reduced=()=>false}){
    this.reduced=reduced;this.root=root;this.modal=modal;this.closeModal=closeModal;this.sound=sound;this.noticeText='';this.noticeUntil=0;this.toast=message=>{this.noticeText=message;this.noticeUntil=performance.now()+2400;};
    library||=new UniverseLibrary();this.model=library.current()||library.create();
    this.tool='inspect';this.selected='star';this.accumulator=0;this.savedAt=0;this.notice=false;this.pointers=new Map();this.blueprint='recommended';this.seen=new Set(this.model.discovered);this.speed=1;this.lab=false;this.dragImpulse=null;this.preview=null;this.heldForce=false;this.tool=this.model.mature?'inspect':'attract';
    root.querySelector('#genesis-host').innerHTML=`<main class="genesis-screen"><section class="genesis-heading"><div><p class="eyebrow">YOUR JOURNEY · A LIVING UNIVERSE</p><h1 id="universe-name"></h1></div>${ub('map','My systems','universe-map')}</section><section class="genesis-quest"><div><span id="genesis-chapter"></span><strong id="genesis-objective"></strong></div><div class="thin-track"><i id="genesis-progress"></i></div><div class="intervention-meter"><span>INTERVENTION <b id="intervention-value">120</b></span><div class="thin-track"><i id="intervention-fill"></i></div><small id="force-status">Natural gravity is free.</small></div><div class="genesis-stats" hidden><span>STAR MASS <b id="star-mass">0</b></span><span>MATERIAL <b id="cosmic-material">1600</b></span><span>BALANCE <b id="system-balance">—</b></span></div></section><div class="genesis-arena"><canvas id="genesis-particles" aria-hidden="true"></canvas><canvas id="genesis-overlay" tabindex="0" aria-label="Living universe. Tap bodies to select them; use the controls below to form stars and planets."></canvas><div class="genesis-selected"><span id="selected-body">Cosmic dust</span><div>${ub('inspect','Inspect')}${ub('lab','Lab')}</div></div><div class="genesis-camera">${ub('zoom-in','+','zoom-control')}${ub('zoom-out','−','zoom-control')}${ub('system-view','Fit','system-view')}${ub('speed','1×','time-control')}</div><div id="formation-caption"></div></div><section class="genesis-controls"><div class="direct-tools">${ub('tool-attract','Pull')}${ub('tool-repel','Push')}${ub('tool-impulse','Impulse')}</div><div class="creation-action-row">${ub('primary','Gather cosmic dust','primary genesis-primary')}${ub('blueprint','Choose orbit','blueprint-toggle')}</div><div class="universe-tools">${ub('forces','Forces')}${ub('pause','Run / pause')}${ub('rewind','Rewind 3s')}${ub('stabilize','Stabilize')}${ub('journal','Discoveries')}</div></section></main>`;
    this.renderer=new Renderer(this.$('#genesis-particles'),this.$('#genesis-overlay'),{allowPortrait:true,viewBox:{x:180,y:0,width:640,height:640}});
    this.handler=e=>{const b=e.target.closest('[data-universe-action]');if(b)this.action(b.dataset.universeAction,b);};root.addEventListener('click',this.handler);
    this.visibility=()=>{if(document.hidden)this.pause();};document.addEventListener('visibilitychange',this.visibility);
    this.beforeUnload=()=>library.save(this.model);window.addEventListener('pagehide',this.beforeUnload);
    this.$('.genesis-controls').insertAdjacentHTML('beforeend','<button class="life-next-entry" data-action="life" hidden>Explore your living world →</button>');this.bindCanvas();this.refresh();
  }
  $(selector){return this.root.querySelector(selector);}
  cancelGesture(){this.dragImpulse=null;this.preview=null;this.heldForce=false;this.pendingForce=null;}
  applyPendingForce(){if(!this.pendingForce)return;const f=this.pendingForce;this.pendingForce=null;if(!this.model.setForce(f.point.x,f.point.y,f.type))this.toast('Intervention used. Rewind, or let natural gravity work.');this.model.status='running';}
  pause(){this.cancelGesture();if(this.model.status==='running')this.model.status='paused';library.save(this.model);this.refresh();}
  bindCanvas(){
    const canvas=this.$('#genesis-overlay');let paintLast=null,pinch=null;
    canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();this.sound.unlock();this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
      if(this.pointers.size===2){if(this.pendingForce)this.model.status=this.pendingForce.status;this.cancelGesture();const [a,b]=[...this.pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),box:{...this.renderer.viewBox}};return;}
      if(!e.isPrimary)return;const p=this.renderer.world(e.clientX,e.clientY);
      this.speed=1;
      if(this.tool==='inspect'||this.tool==='impulse'){
        const bodies=this.tool==='impulse'?[...this.model.planets,...this.model.comets]:[...this.model.planets,...this.model.moons,this.model.core],r=24/this.renderer.scale;
        const body=bodies.filter(b=>b.mass>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(body&&Math.hypot(body.x-p.x,body.y-p.y)<r)this.selected=body.id;
        if(this.tool==='impulse'&&body&&Math.hypot(body.x-p.x,body.y-p.y)<r){this.model.status='paused';this.dragImpulse={id:body.id,start:p,dx:0,dy:0};}
        else if(this.tool==='impulse')this.toast('Drag a planet or ice comet. The arrow shows your push.');
      }else{this.pendingForce={point:p,type:this.tool,since:performance.now(),status:this.model.status};if(e.pointerType!=='touch')this.applyPendingForce();paintLast=p;this.heldForce=true;}
      this.refresh();
    });
    canvas.addEventListener('pointermove',e=>{
      if(!this.pointers.has(e.pointerId))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===2&&pinch){const [a,b]=[...this.pointers.values()],ratio=pinch.distance/Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),size=Math.max(150,Math.min(800,pinch.box.width*ratio));this.setCamera(size,pinch.box.x+pinch.box.width/2,pinch.box.y+pinch.box.height/2);return;}
      if(!e.isPrimary||this.tool==='inspect')return;const p=this.renderer.world(e.clientX,e.clientY);
      if(this.tool==='impulse'){if(this.dragImpulse){const d=this.dragImpulse;d.dx=(p.x-d.start.x)*.35;d.dy=(p.y-d.start.y)*.35;this.preview=this.model.previewImpulse(d.id,d.dx,d.dy);}return;}
      this.applyPendingForce();this.model.status='running';
      if(this.tool!=='paint'||!paintLast||Math.hypot(p.x-paintLast.x,p.y-paintLast.y)>20){this.model.setForce(p.x,p.y,this.tool);paintLast=p;}
    });
    const up=e=>{if(e.type==='pointerup'&&this.pointers.size===1)this.applyPendingForce();if(e.type==='pointerup'&&this.dragImpulse&&this.pointers.size===1){const d=this.dragImpulse;if(this.model.impulse(d.id,d.dx,d.dy)){library.save(this.model);this.sound.tone('orbit');}else this.toast('Drag sideways to change its orbit.');}this.cancelGesture();this.pointers.delete(e.pointerId);if(this.pointers.size<2)pinch=null;paintLast=null;};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY<0?.85:1.15);},{passive:false});canvas.addEventListener('dblclick',()=>this.focus());
  }
  setCamera(size,x=500,y=320){this.renderer.setViewBox({x:x-size/2,y:y-size/2,width:size,height:size});}
  zoom(factor){const b=this.renderer.viewBox;this.setCamera(Math.max(150,Math.min(800,b.width*factor)),b.x+b.width/2,b.y+b.height/2);}
  focus(){const b=this.body();if(b.mass){this.pause();this.setCamera(b.bodyType==='star'?380:170,b.x,b.y);this.closeModal();}}
  body(){return [this.model.core,...this.model.planets,...this.model.moons,...this.model.comets].find(b=>b.id===this.selected)||this.model.core;}
  action(action,button){
    const g=this.model;this.sound.unlock();
    if(action.startsWith('star-')){g.chooseStar(action.slice(5));}
    else if(action==='primary'){
      const guide=creationGuide(g),a=guide.action;let ok=false;
      if(guide.disabled)return;
      if(a==='life'){this.$('[data-action="life"]').click();return;}
      if(a==='resume'){g.status='running';ok=true;}
      if(a==='stabilize')ok=g.stabilize();
      if(a==='temperate')ok=g.movePlanet(guide.target,'temperate');
      if(a==='gather')ok=g.gather();if(a==='planet'){ok=g.beginPlanet(this.blueprint);if(ok)this.blueprint='recommended';}if(a==='moon')ok=g.beginMoon();if(a==='ring')ok=g.addRing();if(a==='belt')ok=g.addBelt();if(a==='comet')ok=g.sendComet();if(a==='release')ok=g.release();
      if(!ok)this.toast(g.formation?'Let this body finish accreting first.':g.comets.length?'The ice comet is on its way.':'The current task is already in progress.');
      this.tool='inspect';
    }
    else if(action==='pause'){this.cancelGesture();g.status=g.status==='running'?'paused':'running';}
    else if(action==='rewind'){this.cancelGesture();const before=g.time;if(g.rewind()){this.savedAt=g.time;this.accumulator=0;this.speed=1;if(this.tool==='impulse'&&!g.impulseBody(this.selected))this.tool=g.mature?'inspect':'attract';this.toast(`Rewound ${(before-g.time).toFixed(1)}s. Paused so you can try again.`);}else this.toast('Let the system run a little before rewinding.');}
    else if(action==='speed'){const speeds=[1,4,8,32];this.speed=speeds[(speeds.indexOf(this.speed)+1)%speeds.length];if(this.speed>1&&g.risky){this.speed=1;this.toast('Stay at 1× near an unstable orbit or comet encounter.');}else g.status='running';}
    else if(action==='lab'){this.openLab();return;}
    else if(action==='vectors'){this.lab=!this.lab;this.closeModal();this.toast(this.lab?'Lab vectors on. Velocity is mint; gravity is gold.':'Lab vectors off.');}
    else if(action==='stabilize'){if(!g.stabilize())this.toast('Create your star first.');this.tool='inspect';}
    else if(action==='inspect'){this.inspect();return;}
    else if(action==='blueprint'){this.design();return;}
    else if(action.startsWith('blueprint-')){this.blueprint=action.slice(10);this.closeModal();this.toast('Orbit chosen. Form your planet when ready.');}
    else if(action==='journal'){this.journal();return;}
    else if(action.startsWith('visit-')){this.selected=action.slice(6);this.inspect();return;}
    else if(action.startsWith('orbit-')){
      if(g.movePlanet(this.selected,action.slice(6))){library.save(g);this.inspect();this.toast('Orbit changed. Resume to watch the new climate.');}else this.toast('Wait for accretion or the comet to finish first.');return;
    }
    else if(action==='speed-up'||action==='speed-down'){
      if(g.tunePlanet(this.selected,action==='speed-up'?10:-10)){library.save(g);this.inspect();}else this.toast('Wait for accretion or the comet to finish first.');return;
    }
    else if(action==='release'){g.release();this.tool='inspect';this.closeModal();this.toast('Fields released. Natural gravity takes over.');}
    else if(action==='body-moon'||action==='body-ring'){
      const ok=action==='body-moon'?g.beginMoon(this.selected):g.addRing(this.selected);
      if(ok){this.closeModal();library.save(g);}else this.toast('Not enough material, or this body is already forming.');
    }
    else if(action==='focus'){this.focus();return;}
    else if(action==='rename'){
      const name=this.$('#body-name').value.trim().slice(0,28);if(name){const b=this.body();b.name=name;if(b.id==='star')g.name=name;library.save(g);this.closeModal();}
    }
    else if(action==='forces'){
      this.pause();this.modal(`<p class="eyebrow">SHAPE YOUR UNIVERSE</p><h2>A little intervention.</h2><p>Pull or Push while touching space. After you lift your finger, those fields fade in three simulation seconds. Paint lasts eight. Fields spend Intervention while active; natural gravity is free. Impulse lets you drag a planet or comet and preview its new trajectory.</p><div class="force-choices">${['inspect','attract','repel','impulse','vortex','paint'].map(t=>ub('tool-'+t,t[0].toUpperCase()+t.slice(1),'quiet')).join('')}</div>`);return;
    }
    else if(action.startsWith('tool-')){this.cancelGesture();this.tool=action.slice(5);this.speed=1;this.closeModal();if(this.tool!=='inspect')this.toast(this.tool==='impulse'?'Drag a planet sideways, then let go.':'Touch space to use '+this.tool+'.');}
    else if(action==='postcard'){this.closeModal();requestAnimationFrame(()=>savePostcard([this.$('#genesis-particles'),this.$('#genesis-overlay')],g,{starName:STAR_TYPES[g.starType]?.name||''}).then(ok=>this.toast(ok?'Postcard saved to your downloads.':'This browser could not create the image.')).catch(()=>this.toast('This browser could not create the image.')));return;}
    else if(action==='zoom-in')this.zoom(.75);else if(action==='zoom-out')this.zoom(1.3);else if(action==='system-view')this.setCamera(640);
    else if(action==='map'){
      this.pause();this.modal(`<p class="eyebrow">YOUR LOCAL UNIVERSE · ${library.systems.length}/8 SYSTEMS</p><h2>Small worlds, kept.</h2><div class="system-list">${library.systems.map(s=>ub('load-'+s.id,`${esc(s.snapshot.name)}<small>${esc(STAR_TYPES[s.snapshot.starType].name)} · ${s.snapshot.planets.length} planets${s.snapshot.completed?' · Complete':''}</small>`)).join('')}</div><div class="modal-actions">${ub('new','Create another system','primary')}${g.core.mass>0?ub('postcard','Save a postcard','quiet postcard-button'):''}</div>`);return;
    }
    else if(action.startsWith('load-')){library.save(g);const next=library.select(action.slice(5));if(next){this.model=next;this.seen=new Set(next.discovered);this.blueprint='recommended';this.savedAt=next.time;this.selected='star';this.tool=next.mature?'inspect':'attract';this.speed=1;this.setCamera(640);this.closeModal();}}
    else if(action==='new'){
      library.save(g);const next=library.create();if(!next){this.toast('All eight saved slots are in use. Your existing systems are kept.');return;}this.model=next;this.seen=new Set();this.blueprint='recommended';this.savedAt=next.time;this.selected='star';this.tool='attract';this.speed=1;this.setCamera(640);this.closeModal();
    }
    else if(action==='help'){
      this.pause();this.modal(`<p class="eyebrow">ORBIT · CHAPTERS ${INTRO_COUNT+1}–${CHAPTER_COUNT}</p><h2>From dust to life.</h2><p>Gather dust to form a cluster, protostar, and permanent star. Then condense four planets, grow two moons, form rings and an asteroid belt, and send an ice comet to a world in the green zone. Oceans and a simple biosphere develop over time.</p><p>Pull and Push spend Intervention while active, then fade when you let go. Drag a body with Impulse to preview a new orbit. Rewind returns up to three seconds and pauses. The time control cycles 1×, 4×, 8× and 32× using small physics steps; it returns to 1× when an orbit or encounter becomes risky. Lab reveals numbers and vectors. The main button always shows your next step. Bodies grow by consuming finite material; they do not appear fully grown. Tap a body to select it, then Inspect to rename or focus it. Pinch or use +/− to zoom. Your systems save locally in this browser.</p><p>These are simplified, playful models of accretion, climate, and orbital hierarchies. Paint, repulsion, and Stabilize are fictional tools.</p>${ub('close','Let me create','primary')}`);return;
    }else if(action==='close'){this.closeModal();}
    library.save(this.model);this.refresh();
  }
  inspect(){
    this.pause();const b=this.body(),g=this.model,star=b.id==='star',comet=b.bodyType==='comet';
    this.modal(`<p class="eyebrow">CELESTIAL INSPECTOR</p><h2>${esc(b.name)}</h2><div class="body-facts"><span>Type <b>${star?esc(g.stage):comet?'Ice comet':esc(b.bodyType==='moon'?'Moon':b.surface)}</b></span><span>Mass <b>${b.mass.toFixed(0)} units</b></span>${b.bodyType==='planet'?`<span>Water <b>${Math.round(b.waterMass/b.mass*100)}%</b></span><span>Environment <b>${g.temperate(b)?'Temperate':Math.hypot(b.x-500,b.y-320)<g.spec.zone[0]?'Hot':'Cold'}</b></span>`:''}</div><label class="rename-label" for="body-name">Name</label><input id="body-name" class="body-name" maxlength="28"/><div class="modal-actions">${ub('rename','Save name','primary')}${ub('focus','Focus on body','quiet')}</div>`);this.$('#body-name').value=b.name;
    const d=this.$('#modal');
    if(b.bodyType==='planet')d.querySelector('.body-facts').insertAdjacentHTML('beforebegin',`<section class="world-options"><p class="eyebrow">SHAPE · RELEASE · OBSERVE</p><p>Change sideways speed, then release your fields and watch the orbit. These controls change velocity, not position. Stabilize can help you recover.</p><div class="orbit-tuning">${ub('speed-down','−10%','speed-adjust')}<strong id="orbital-speed">${g.orbitalSpeed(b)}%<small>of circular speed here</small></strong>${ub('speed-up','+10%','speed-adjust')}</div>${ub('release','Release & observe','release-observe')}</section>`);
    if(b.bodyType==='planet')d.insertAdjacentHTML('beforeend',`<section class="world-options"><p class="eyebrow">CHANGE THIS WORLD</p><p>Move its orbit to change the climate. Moons come along. Your material is kept.</p><div class="orbit-options">${['hot','temperate','cold'].map(z=>ub('orbit-'+z,z==='hot'?'Sunward':z==='temperate'?'Green zone':'Outer frost',g.climate(b)===z?'chosen':'')).join('')}</div>${g.formation||g.comets.length?'<p>Orbit changes wait until accretion and comet delivery finish.</p>':''}<div class="world-extras">${g.moons.length<2&&!g.formation&&g.material>=20?ub('body-moon','Grow a moon · 20 mass'):''}${!b.ringMass&&g.material>=20?ub('body-ring','Shape a ring · 20 mass'):''}</div></section>`);
    if(g.planets.length)d.insertAdjacentHTML('beforeend',`<section class="world-options"><p class="eyebrow">MEET YOUR WORLDS</p><div class="world-list">${g.planets.map(p=>ub('visit-'+p.id,`${esc(p.name)}<small>${esc(p.surface)} · ${g.climate(p)} · ${g.moons.filter(m=>m.parentId===p.id).length} moons</small>`)).join('')}</div></section>`);
  }
  design(){
    this.pause();this.modal(`<p class="eyebrow">CHOOSE AN ORBIT · 60 MASS</p><h2>What kind of world?</h2><p>Distance from your star changes the environment. Try an orbit, then form your planet. You can move it later through Inspect. The fourth planet grows into a gas world.</p><div class="blueprint-options">${[['recommended','Follow the natural order','A safe default for this chapter.'],['hot','Sunward','A hot world, close to the star.'],['temperate','The green zone','Warm enough for liquid water. Deliver ice to a rocky world to grow oceans.'],['cold','Outer frost','A cold frontier beyond the green zone.']].map(([id,title,detail])=>ub('blueprint-'+id,`<strong>${title}</strong><small>${detail}</small>`,this.blueprint===id?'chosen':'')).join('')}</div><p>One shared supply of dust. Different worlds from the same material.</p>`);
  }
  openLab(){
    this.pause();const g=this.model;
    this.modal(`<p class="eyebrow">LAB · OPTIONAL DETAIL</p><h2>Look a little closer.</h2><div class="body-facts"><span>Star mass<b>${g.core.mass.toFixed(0)}</b></span><span>Free material<b>${g.material.toFixed(0)}</b></span><span>Simulation time<b>${g.time.toFixed(1)}s</b></span><span>Natural balance<b>${g.planets.length?g.stability+'%':'Not formed'}</b></span></div>${g.core.mass===0?`<p>Choose a seed if you want to explore a different star.</p><div class="star-presets" id="star-presets">${Object.entries(STAR_TYPES).map(([k,s])=>ub('star-'+k,s.name,'star-preset')).join('')}</div>`:''}<p>Mint arrows show velocity. Gold arrows show acceleration from the star. These are visual scales, not measurements in real astronomical units. Player-created fields, repulsion, Stabilize and rewind are fictional tools. The simulation uses softened gravity and a fixed-star hierarchy.</p><div class="modal-actions">${ub('vectors',this.lab?'Hide vectors':'Show vectors','primary')}${ub('help','How to play','quiet')}</div>`);this.refresh();
  }
  journal(){
    this.pause();const g=this.model;g.recordDiscoveries();library.save(g);
    this.modal(`<p class="eyebrow">FIELD NOTES · ${g.discovered.length} / ${DISCOVERIES.length}</p><h2>A universe of firsts.</h2><p>Optional discoveries, kept with this system. Follow a clue, try something different, and make this universe your own. No countdown.</p><div class="discovery-list">${DISCOVERIES.map(d=>`<article class="discovery ${g.discovered.includes(d.id)?'found':''}"><span aria-hidden="true">${g.discovered.includes(d.id)?'✧':'◇'}</span><div><strong>${d.name}</strong><p>${d.hint}</p><small>${g.discovered.includes(d.id)?'DISCOVERED':'TRY THIS'}</small></div></article>`).join('')}</div><div class="modal-actions">${ub('inspect','Meet your worlds','primary')}${g.core.mass>0?ub('postcard','Save a postcard','quiet postcard-button'):''}${ub('help','How to play','quiet')}</div>`);
  }
  tick(dt){
    const g=this.model;
    if(this.pendingForce&&this.pointers.size===1&&performance.now()-this.pendingForce.since>=80)this.applyPendingForce();
    if(this.heldForce){const f=g.fields.find(f=>f.id==='force');if(f){f.ttl=3;f.mu=f.baseMu;}}
    this.accumulator+=Math.min(dt,.05)*this.speed;let steps=0;
    while(this.accumulator>=STEP&&steps++<192){if(this.speed>1&&g.risky){this.speed=1;this.accumulator=Math.min(this.accumulator,.05);this.toast('Back to 1×. An orbit or encounter needs attention.');}g.step(STEP);this.accumulator-=STEP;}
    this.renderer.draw(g,{fields:this.lab,prediction:false,selected:this.selected,impulsePreview:this.preview,lab:this.lab,reduced:this.reduced()});
    if(g.status==='running')this.sound.universe?.(g);
    const event=this.model.event;if(event){this.model.event=null;this.sound.tone(event==='complete'||event==='star'?'win':event==='water'?'collect':'orbit');if(event==='star')this.toast('A star is born. Now build its worlds.');if(event==='complete'){this.toast('Solar harmony achieved. Your living universe is saved.');library.save(this.model);}}
    const fresh=this.model.discovered.filter(id=>!this.seen.has(id));if(fresh.length){for(const id of fresh)this.seen.add(id);if(!event)this.toast('Discovery · '+DISCOVERIES.find(d=>d.id===fresh.at(-1)).name);library.save(this.model);}
    if(this.model.time-this.savedAt>3){this.savedAt=this.model.time;if(!library.save(this.model)&&!this.notice){this.notice=true;this.toast('Storage is unavailable. This universe lasts for this session.');}}
    this.refresh();
  }
  refresh(){
    const g=this.model,o=g.objective;
    this.$('.genesis-screen').dataset.phase=g.phase;this.$('.genesis-screen').dataset.complete=String(g.completed);this.$('[data-action="life"]').hidden=true;
    this.$('.genesis-screen').dataset.gestureTool=this.tool;this.$('.genesis-screen').dataset.preview=String(!!this.preview);
    this.$('#universe-name').textContent=g.name;this.$('#genesis-chapter').textContent=`CHAPTER ${String(g.phase+INTRO_COUNT+1).padStart(2,'0')} / ${CHAPTER_COUNT} · ${o.title}`;
    this.$('#genesis-objective').textContent=creationGuide(g).text;this.$('#genesis-progress').style.width=Math.min(100,o.progress*100)+'%';
    this.$('#star-mass').textContent=g.core.mass.toFixed(0);this.$('#cosmic-material').textContent=g.material.toFixed(0);this.$('#system-balance').textContent=g.planets.length?g.stability+'%':'—';
    this.$('#intervention-value').textContent=Math.ceil(g.intervention);this.$('#intervention-fill').style.width=g.intervention/120*100+'%';
    this.$('#force-status').textContent=this.noticeUntil>performance.now()?this.noticeText:g.intervention<=0?'Used up · rewind, or use guided assistance.':this.heldForce?'Shaping · lift your finger to let the field fade.':g.fields.some(f=>f.id==='gather')?'Guided pull · gathering dust.':g.fields.length?`Fields fading · ${Math.max(...g.fields.map(f=>f.ttl||0)).toFixed(1)}s`:'Natural gravity is free.';
    this.$('[data-universe-action="rewind"]').disabled=g.rewindSeconds<.5;this.$('[data-universe-action="rewind"]').textContent=g.rewindSeconds<3?`Rewind ${g.rewindSeconds.toFixed(1)}s`:'Rewind 3s';this.$('[data-universe-action="speed"]').textContent=this.speed+'×';
    for(const t of ['attract','repel','impulse'])this.$(`.direct-tools [data-universe-action="tool-${t}"]`).setAttribute('aria-pressed',String(this.tool===t));this.$('.direct-tools [data-universe-action="tool-impulse"]').disabled=!g.planets.length&&!g.comets.length;
    const b=this.$('[data-universe-action="primary"]');const guide=creationGuide(g);b.textContent=guide.label;b.disabled=guide.disabled;
    this.$('[data-universe-action="blueprint"]').hidden=g.phase!==1;this.$('[data-universe-action="blueprint"]').disabled=!!g.formation;this.$('[data-universe-action="blueprint"]').textContent=this.blueprint==='recommended'?'Choose orbit':'Orbit: '+this.blueprint;
    this.$('[data-universe-action="journal"]').textContent=`Discoveries ${g.discovered.length}/${DISCOVERIES.length}`;
    this.$('#selected-body').textContent=this.body().mass?this.body().name+' · '+(this.body().id==='star'?g.stage:this.body().bodyType):'Cosmic dust · pull toward the light';
    this.$('[data-universe-action="pause"]').textContent=g.status==='running'?'Pause':'Resume';this.$('[data-universe-action="pause"]').disabled=g.time===0&&g.core.mass===0&&!g.fields.length;this.$('[data-universe-action="stabilize"]').disabled=!g.mature;
    for(const [type]of Object.entries(STAR_TYPES))this.$(`[data-universe-action="star-${type}"]`)?.setAttribute('aria-pressed',String(g.starType===type));
    this.$('#formation-caption').textContent=g.formation?`Accreting ${g.formation.kind} · ${Math.round(g.formation.body.mass/g.formation.target*100)}%`:g.completed?'Solar harmony · keep exploring':this.tool==='impulse'?(this.preview?'Release to launch':'Drag a world sideways'):this.tool!=='inspect'?this.tool.toUpperCase()+' · touch space':'';
  }
  dispose(){library.save(this.model);this.renderer.dispose();this.root.removeEventListener('click',this.handler);document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pagehide',this.beforeUnload);}
}
