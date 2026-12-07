import {STAR_TYPES} from './genesis.js';
import {UniverseLibrary} from './universe-library.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
import {DISCOVERIES} from './discoveries.js';
let library;
export function universeProgress(){
  library||=new UniverseLibrary();const current=library.current();
  return {started:library.systems.some(s=>s.snapshot.core.mass>0),phase:current?.phase||0,
    done:library.systems.reduce((n,s)=>{const g=GenesisProgress(s.snapshot);return Math.max(n,g);},0),name:current?.name||'Your first star'};
}
function GenesisProgress(snapshot){return snapshot.completed?6:snapshot.core.mass<1000?0:snapshot.planets.length<4?1:snapshot.moons.length<2?2:!snapshot.belt.length||!snapshot.planets.some(p=>p.ringMass)?3:!snapshot.planets.some(p=>p.surface==='habitable')?4:5;}
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ub=(action,label,cls='')=>`<button class="${cls}" data-universe-action="${action}">${label}</button>`;
export class GenesisView{
  constructor(root,{modal,closeModal,toast,sound}){
    this.root=root;this.modal=modal;this.closeModal=closeModal;this.toast=toast;this.sound=sound;
    library||=new UniverseLibrary();this.model=library.current()||library.create();
    this.tool='inspect';this.selected='star';this.accumulator=0;this.savedAt=0;this.notice=false;this.pointers=new Map();this.blueprint='recommended';this.seen=new Set(this.model.discovered);
    root.querySelector('#genesis-host').innerHTML=`<main class="genesis-screen"><section class="genesis-heading"><div><p class="eyebrow">YOUR JOURNEY · A LIVING UNIVERSE</p><h1 id="universe-name"></h1></div>${ub('map','My systems','universe-map')}</section><section class="genesis-quest"><div><span id="genesis-chapter"></span><strong id="genesis-objective"></strong></div><div class="thin-track"><i id="genesis-progress"></i></div><div class="genesis-stats"><span>STAR MASS <b id="star-mass">0</b></span><span>MATERIAL <b id="cosmic-material">1600</b></span><span>BALANCE <b id="system-balance">—</b></span></div></section><div class="genesis-arena"><canvas id="genesis-particles" aria-hidden="true"></canvas><canvas id="genesis-overlay" tabindex="0" aria-label="Living universe. Tap bodies to select them; use the controls below to form stars and planets."></canvas><div class="genesis-selected"><span id="selected-body">Cosmic dust</span>${ub('inspect','Inspect')}</div><div class="genesis-camera">${ub('zoom-in','+','zoom-control')}${ub('zoom-out','−','zoom-control')}${ub('system-view','System','system-view')}</div><div id="formation-caption"></div></div><section class="genesis-controls"><div class="star-presets" id="star-presets">${Object.entries(STAR_TYPES).map(([k,s])=>ub('star-'+k,s.name,'star-preset')).join('')}</div><div class="creation-action-row">${ub('primary','Gather cosmic dust','primary genesis-primary')}${ub('blueprint','Choose orbit','blueprint-toggle')}</div><div class="universe-tools">${ub('forces','Forces')}${ub('pause','Run / pause')}${ub('stabilize','Stabilize')}${ub('journal','Discoveries')}</div></section></main>`;
    this.renderer=new Renderer(this.$('#genesis-particles'),this.$('#genesis-overlay'),{allowPortrait:true,viewBox:{x:180,y:0,width:640,height:640}});
    this.handler=e=>{const b=e.target.closest('[data-universe-action]');if(b)this.action(b.dataset.universeAction,b);};root.addEventListener('click',this.handler);
    this.visibility=()=>{if(document.hidden)this.pause();};document.addEventListener('visibilitychange',this.visibility);
    this.beforeUnload=()=>library.save(this.model);window.addEventListener('pagehide',this.beforeUnload);
    this.bindCanvas();this.refresh();
  }
  $(selector){return this.root.querySelector(selector);}
  pause(){if(this.model.status==='running')this.model.status='paused';library.save(this.model);this.refresh();}
  bindCanvas(){
    const canvas=this.$('#genesis-overlay');let paintLast=null,pinch=null;
    canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();this.sound.unlock();this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
      if(this.pointers.size===2){const [a,b]=[...this.pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),box:{...this.renderer.viewBox}};return;}
      if(!e.isPrimary)return;const p=this.renderer.world(e.clientX,e.clientY);
      if(this.tool==='inspect'){
        const bodies=[...this.model.planets,...this.model.moons,this.model.core],r=24/this.renderer.scale;
        const body=bodies.filter(b=>b.mass>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(body&&Math.hypot(body.x-p.x,body.y-p.y)<r)this.selected=body.id;
      }else{this.model.setForce(p.x,p.y,this.tool);this.model.status='running';paintLast=p;}
      this.refresh();
    });
    canvas.addEventListener('pointermove',e=>{
      if(!this.pointers.has(e.pointerId))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===2&&pinch){const [a,b]=[...this.pointers.values()],ratio=pinch.distance/Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),size=Math.max(150,Math.min(800,pinch.box.width*ratio));this.setCamera(size,pinch.box.x+pinch.box.width/2,pinch.box.y+pinch.box.height/2);return;}
      if(!e.isPrimary||this.tool==='inspect')return;const p=this.renderer.world(e.clientX,e.clientY);
      if(this.tool!=='paint'||!paintLast||Math.hypot(p.x-paintLast.x,p.y-paintLast.y)>20){this.model.setForce(p.x,p.y,this.tool);paintLast=p;}
    });
    const up=e=>{this.pointers.delete(e.pointerId);if(this.pointers.size<2)pinch=null;paintLast=null;};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY<0?.85:1.15);},{passive:false});canvas.addEventListener('dblclick',()=>this.focus());
  }
  setCamera(size,x=500,y=320){this.renderer.setViewBox({x:x-size/2,y:y-size/2,width:size,height:size});}
  zoom(factor){const b=this.renderer.viewBox;this.setCamera(Math.max(150,Math.min(800,b.width*factor)),b.x+b.width/2,b.y+b.height/2);}
  focus(){const b=this.body();if(b.mass){this.pause();this.setCamera(b.bodyType==='star'?380:170,b.x,b.y);this.closeModal();}}
  body(){return [this.model.core,...this.model.planets,...this.model.moons].find(b=>b.id===this.selected)||this.model.core;}
  action(action,button){
    const g=this.model;this.sound.unlock();
    if(action.startsWith('star-')){g.chooseStar(action.slice(5));}
    else if(action==='primary'){
      const a=g.objective.action;let ok=false;
      if(a==='gather')ok=g.gather();if(a==='planet'){ok=g.beginPlanet(this.blueprint);if(ok)this.blueprint='recommended';}if(a==='moon')ok=g.beginMoon();if(a==='ring')ok=g.addRing();if(a==='belt')ok=g.addBelt();if(a==='comet')ok=g.sendComet();if(a==='release')ok=g.release();
      if(!ok)this.toast(g.formation?'Let this body finish accreting first.':g.comets.length?'The ice comet is on its way.':'The current task is already in progress.');
      this.tool='inspect';
    }
    else if(action==='pause'){g.status=g.status==='running'?'paused':'running';}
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
      this.pause();this.modal(`<p class="eyebrow">SHAPE YOUR UNIVERSE</p><h2>Invisible forces.</h2><p>Choose a force, then touch space. Paint leaves small attraction fields that fade after eight simulation seconds. Vortex adds a rotating push to the dust. Stabilize clears temporary forces and restores circular starting velocities.</p><div class="force-choices">${['inspect','attract','repel','vortex','paint'].map(t=>ub('tool-'+t,t[0].toUpperCase()+t.slice(1),'quiet')).join('')}</div>`);return;
    }
    else if(action.startsWith('tool-')){this.tool=action.slice(5);this.closeModal();if(this.tool!=='inspect')this.toast('Touch space to use '+this.tool+'.');}
    else if(action==='zoom-in')this.zoom(.75);else if(action==='zoom-out')this.zoom(1.3);else if(action==='system-view')this.setCamera(640);
    else if(action==='map'){
      this.pause();this.modal(`<p class="eyebrow">YOUR LOCAL UNIVERSE · ${library.systems.length}/8 SYSTEMS</p><h2>Small worlds, kept.</h2><div class="system-list">${library.systems.map(s=>ub('load-'+s.id,`${esc(s.snapshot.name)}<small>${esc(STAR_TYPES[s.snapshot.starType].name)} · ${s.snapshot.planets.length} planets${s.snapshot.completed?' · Complete':''}</small>`)).join('')}</div>${ub('new','Create another system','primary')}`);return;
    }
    else if(action.startsWith('load-')){library.save(g);const next=library.select(action.slice(5));if(next){this.model=next;this.seen=new Set(next.discovered);this.blueprint='recommended';this.savedAt=next.time;this.selected='star';this.setCamera(640);this.closeModal();}}
    else if(action==='new'){
      library.save(g);const next=library.create();if(!next){this.toast('All eight saved slots are in use. Your existing systems are kept.');return;}this.model=next;this.seen=new Set();this.blueprint='recommended';this.savedAt=next.time;this.selected='star';this.tool='inspect';this.setCamera(640);this.closeModal();
    }
    else if(action==='help'){
      this.pause();this.modal(`<p class="eyebrow">ORBIT · CHAPTERS 06–11</p><h2>From dust to life.</h2><p>Gather dust to form a cluster, protostar, and permanent star. Then condense four planets, grow two moons, form rings and an asteroid belt, and send an ice comet to a world in the green zone. Oceans and a simple biosphere develop over time.</p><p>The main button always shows your next step. Bodies grow by consuming finite material; they do not appear fully grown. Tap a body to select it, then Inspect to rename or focus it. Pinch or use +/− to zoom. Your systems save locally in this browser.</p><p>These are simplified, playful models of accretion, climate, and orbital hierarchies. Paint, repulsion, and Stabilize are fictional tools.</p>${ub('close','Let me create','primary')}`);return;
    }else if(action==='close'){this.closeModal();}
    library.save(this.model);this.refresh();
  }
  inspect(){
    this.pause();const b=this.body(),g=this.model,star=b.id==='star';
    this.modal(`<p class="eyebrow">CELESTIAL INSPECTOR</p><h2>${esc(b.name)}</h2><div class="body-facts"><span>Type <b>${star?esc(g.stage):esc(b.bodyType==='moon'?'Moon':b.surface)}</b></span><span>Mass <b>${b.mass.toFixed(0)} units</b></span>${!star&&b.bodyType!=='moon'?`<span>Water <b>${Math.round(b.waterMass/b.mass*100)}%</b></span><span>Environment <b>${g.temperate(b)?'Temperate':Math.hypot(b.x-500,b.y-320)<g.spec.zone[0]?'Hot':'Cold'}</b></span>`:''}</div><label class="rename-label" for="body-name">Name</label><input id="body-name" class="body-name" maxlength="28"/><div class="modal-actions">${ub('rename','Save name','primary')}${ub('focus','Focus on body','quiet')}</div>`);this.$('#body-name').value=b.name;
    const d=this.$('#modal');
    if(b.bodyType==='planet')d.querySelector('.body-facts').insertAdjacentHTML('beforebegin',`<section class="world-options"><p class="eyebrow">SHAPE · RELEASE · OBSERVE</p><p>Change sideways speed, then release your fields and watch the orbit. These controls change velocity, not position. Stabilize can help you recover.</p><div class="orbit-tuning">${ub('speed-down','−10%','speed-adjust')}<strong id="orbital-speed">${g.orbitalSpeed(b)}%<small>of circular speed here</small></strong>${ub('speed-up','+10%','speed-adjust')}</div>${ub('release','Release & observe','release-observe')}</section>`);
    if(b.bodyType==='planet')d.insertAdjacentHTML('beforeend',`<section class="world-options"><p class="eyebrow">CHANGE THIS WORLD</p><p>Move its orbit to change the climate. Moons come along. Your material is kept.</p><div class="orbit-options">${['hot','temperate','cold'].map(z=>ub('orbit-'+z,z==='hot'?'Sunward':z==='temperate'?'Green zone':'Outer frost',g.climate(b)===z?'chosen':'')).join('')}</div>${g.formation||g.comets.length?'<p>Orbit changes wait until accretion and comet delivery finish.</p>':''}<div class="world-extras">${g.moons.length<2&&!g.formation&&g.material>=20?ub('body-moon','Grow a moon · 20 mass'):''}${!b.ringMass&&g.material>=20?ub('body-ring','Shape a ring · 20 mass'):''}</div></section>`);
    if(g.planets.length)d.insertAdjacentHTML('beforeend',`<section class="world-options"><p class="eyebrow">MEET YOUR WORLDS</p><div class="world-list">${g.planets.map(p=>ub('visit-'+p.id,`${esc(p.name)}<small>${esc(p.surface)} · ${g.climate(p)} · ${g.moons.filter(m=>m.parentId===p.id).length} moons</small>`)).join('')}</div></section>`);
  }
  design(){
    this.pause();this.modal(`<p class="eyebrow">CHOOSE AN ORBIT · 60 MASS</p><h2>What kind of world?</h2><p>Distance from your star changes the environment. Try an orbit, then form your planet. You can move it later through Inspect. The fourth planet grows into a gas world.</p><div class="blueprint-options">${[['recommended','Follow the natural order','A safe default for this chapter.'],['hot','Sunward','A hot world, close to the star.'],['temperate','The green zone','Warm enough for liquid water. Deliver ice to a rocky world to grow oceans.'],['cold','Outer frost','A cold frontier beyond the green zone.']].map(([id,title,detail])=>ub('blueprint-'+id,`<strong>${title}</strong><small>${detail}</small>`,this.blueprint===id?'chosen':'')).join('')}</div><p>One shared supply of dust. Different worlds from the same material.</p>`);
  }
  journal(){
    this.pause();const g=this.model;g.recordDiscoveries();library.save(g);
    this.modal(`<p class="eyebrow">FIELD NOTES · ${g.discovered.length} / ${DISCOVERIES.length}</p><h2>A universe of firsts.</h2><p>Optional discoveries, kept with this system. Follow a clue, try something different, and make this universe your own. No countdown.</p><div class="discovery-list">${DISCOVERIES.map(d=>`<article class="discovery ${g.discovered.includes(d.id)?'found':''}"><span aria-hidden="true">${g.discovered.includes(d.id)?'✧':'◇'}</span><div><strong>${d.name}</strong><p>${d.hint}</p><small>${g.discovered.includes(d.id)?'DISCOVERED':'TRY THIS'}</small></div></article>`).join('')}</div><div class="modal-actions">${ub('inspect','Meet your worlds','primary')}${ub('help','How to play','quiet')}</div>`);
  }
  tick(dt){
    this.accumulator+=Math.min(dt,.05);while(this.accumulator>=STEP){this.model.step(STEP);this.accumulator-=STEP;}
    this.renderer.draw(this.model,{fields:true,prediction:false,selected:this.selected});
    const event=this.model.event;if(event){this.model.event=null;this.sound.tone(event==='complete'||event==='star'?'win':event==='water'?'collect':'orbit');if(event==='star')this.toast('A star is born. Now build its worlds.');if(event==='complete'){this.toast('Solar harmony achieved. Your living universe is saved.');library.save(this.model);}}
    const fresh=this.model.discovered.filter(id=>!this.seen.has(id));if(fresh.length){for(const id of fresh)this.seen.add(id);if(!event)this.toast('Discovery · '+DISCOVERIES.find(d=>d.id===fresh.at(-1)).name);library.save(this.model);}
    if(this.model.time-this.savedAt>3){this.savedAt=this.model.time;if(!library.save(this.model)&&!this.notice){this.notice=true;this.toast('Storage is unavailable. This universe lasts for this session.');}}
    this.refresh();
  }
  refresh(){
    const g=this.model,o=g.objective;
    this.$('.genesis-screen').dataset.phase=g.phase;this.$('.genesis-screen').dataset.complete=String(g.completed);
    this.$('#universe-name').textContent=g.name;this.$('#genesis-chapter').textContent=`CHAPTER ${String(g.phase+6).padStart(2,'0')} / 11 · ${o.title}`;
    this.$('#genesis-objective').textContent=o.text;this.$('#genesis-progress').style.width=Math.min(100,o.progress*100)+'%';
    this.$('#star-mass').textContent=g.core.mass.toFixed(0);this.$('#cosmic-material').textContent=g.material.toFixed(0);this.$('#system-balance').textContent=g.planets.length?g.stability+'%':'—';
    const b=this.$('[data-universe-action="primary"]');b.textContent=o.label;b.disabled=!!g.formation||g.phase===4&&(g.comets.length>0||g.planets.some(p=>p.waterMass/p.mass>=.25));
    this.$('[data-universe-action="blueprint"]').hidden=g.phase!==1;this.$('[data-universe-action="blueprint"]').disabled=!!g.formation;this.$('[data-universe-action="blueprint"]').textContent=this.blueprint==='recommended'?'Choose orbit':'Orbit: '+this.blueprint;
    this.$('[data-universe-action="journal"]').textContent=`Discoveries ${g.discovered.length}/${DISCOVERIES.length}`;
    this.$('#selected-body').textContent=this.body().mass?this.body().name+' · '+(this.body().id==='star'?g.stage:this.body().bodyType):'Cosmic dust · choose a star seed';
    this.$('[data-universe-action="pause"]').textContent=g.status==='running'?'Pause':'Resume';this.$('[data-universe-action="pause"]').disabled=g.core.mass===0&&!g.fields.length;this.$('[data-universe-action="stabilize"]').disabled=!g.mature;
    this.$('#star-presets').hidden=g.core.mass>0;for(const [type]of Object.entries(STAR_TYPES))this.$(`[data-universe-action="star-${type}"]`).setAttribute('aria-pressed',String(g.starType===type));
    this.$('#formation-caption').textContent=g.formation?`Accreting ${g.formation.kind} · ${Math.round(g.formation.body.mass/g.formation.target*100)}%`:g.completed?'Solar harmony · keep exploring':this.tool!=='inspect'?this.tool.toUpperCase()+' · touch space':'';
  }
  dispose(){library.save(this.model);this.renderer.dispose();this.root.removeEventListener('click',this.handler);document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pagehide',this.beforeUnload);}
}
