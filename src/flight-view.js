import {FlightLesson,BETS} from './flight.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
const btn=(a,t,c='')=>`<button data-flight-action="${a}" class="${c}">${t}</button>`;
const reasons={captured:'The probe crossed the capture boundary. Reset and try a faster launch along the entry direction.', 'missed-exit':'The probe missed the exit. Compare the gray path, then adjust the launch speed.',impact:'The path reached the star. Reset and try more sideways speed.', 'close-pass':'A close pass. Give the world a little more sideways speed.',escape:'The world escaped. Reset and try a gentler launch.',stretched:'Still bound, but too stretched for this goal. Adjust the launch speed.', 'wrong-bet':'Not that many laps. Check the two lap counters, change your bet, and race again.', 'still-bound':'A long loop, but still bound. Try more speed to escape.', 'missed-gate':'The path missed a gate. Try a little less sideways speed.', 'try-another':'Try a different launch. The previous path stays as a guide.'};
export class FlightView{
  constructor(root,index,{modal,closeModal,onComplete,onRecord,record={},sound,reduced=()=>false}){
    this.reduced=reduced;this.root=root;this.index=index;this.model=new FlightLesson(index);this.modal=modal;this.closeModal=closeModal;this.onComplete=onComplete;this.onRecord=onRecord;this.sound=sound;this.failures=record.failures||0;this.helps=record.helps||0;this.firstSpeed=Number.isFinite(record.firstSpeed)?record.firstSpeed:null;this.accumulator=0;this.speed=this.model.definition.mode==='race'?2:1;this.stepSize=this.model.definition.step||5;this.guided=false;this.drag=null;this.scienceHeld=false;this.sciencePinned=false;this.reported=false;this.failReported=false;
    const d=this.model.definition;
    root.querySelector('#flight-host').innerHTML=`<main class="flight-screen"><section class="flight-heading"><p class="eyebrow">CHAPTER ${String(index+1).padStart(2,'0')} · ${d.category.split('·').at(-1).trim()}</p><h1>${d.name}</h1><p>${d.objective}</p><div class="thin-track"><i id="flight-progress"></i></div></section><div class="flight-arena"><canvas id="flight-particles" aria-hidden="true"></canvas><canvas id="flight-overlay" tabindex="0" aria-label="Orbital challenge. Drag the world to set launch velocity. Arrow keys tune speed and direction; Space runs or pauses."></canvas><div class="flight-arena-top"><span id="flight-state">Choose a launch.</span>${btn('science','Science','science-control')}</div><div class="flight-science" id="flight-science" hidden></div><div class="flight-arena-bottom"><span id="flight-observation">Gravity bends velocity.</span>${btn('speed','1×','flight-speed')}</div></div><section class="flight-controls"><p id="flight-feedback" role="status">${d.mode==='race'?'Choose your bet, then run the race.':'Drag the world, or tune its speed and direction below.'}</p>${d.mode==='race'?`<div class="flight-tag" role="group" aria-label="Laps the inner world will make">${BETS.map(n=>btn('bet-'+n,n+' laps')).join('')}</div>`:`<div class="flight-launch">${btn('slower','−','launch-step')}<div><span>LAUNCH SPEED</span><strong id="launch-speed"></strong></div>${btn('faster','+','launch-step')}${btn('direction','Sideways','launch-direction')}</div>`}<div class="flight-actions">${btn('reset','Reset','quiet')}${btn('run',d.mode==='race'?'Run race':'Launch','primary')}${btn('help','A nudge','quiet')}</div></section></main>`;
    this.renderer=new Renderer(this.$('#flight-particles'),this.$('#flight-overlay'),{allowPortrait:true,viewBox:['escape','flyby'].includes(d.mode)?{x:0,y:-180,width:1000,height:1000}:null});
    this.$('[data-flight-action="slower"]')?.setAttribute('aria-label','Decrease launch speed by '+this.stepSize);this.$('[data-flight-action="faster"]')?.setAttribute('aria-label','Increase launch speed by '+this.stepSize);
    this.click=e=>{const b=e.target.closest('[data-flight-action]');if(!b)return;if(this.repeated&&e.detail&&b.classList.contains('launch-step')){this.repeated=false;return;}this.action(b.dataset.flightAction,e);};root.addEventListener('click',this.click);
    this.visibility=()=>{if(document.hidden)this.pause();};document.addEventListener('visibilitychange',this.visibility);
    this.key=e=>{if(this.$('#modal')?.open)return;if(e.code==='KeyS'&&!e.repeat){this.scienceHeld=true;this.refresh();return;}if(e.target.closest?.('button,input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
      if(e.code==='Space'){e.preventDefault();this.action('run');}else if(e.key.toLowerCase()==='r')this.action('reset');else if(this.model.status==='ready'&&this.model.definition.mode!=='race'){if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.model.setLaunch(this.model.speed+(e.key==='ArrowUp'?this.stepSize:-this.stepSize));}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.model.setLaunch(this.model.speed,this.model.angle+(e.key==='ArrowLeft'?.1:-.1));}this.refresh();}};
    this.keyUp=e=>{if(e.code==='KeyS'){this.scienceHeld=false;this.refresh();}};document.addEventListener('keydown',this.key);document.addEventListener('keyup',this.keyUp);
    const science=this.$('[data-flight-action="science"]');science.addEventListener('pointerdown',e=>{this.scienceStart=performance.now();this.scienceHeld=true;science.setPointerCapture(e.pointerId);this.refresh();});const stop=e=>{if(e.type==='pointerup'&&performance.now()-this.scienceStart<250)this.sciencePinned=!this.sciencePinned;this.scienceHeld=false;this.refresh();};science.addEventListener('pointerup',stop);science.addEventListener('pointercancel',stop);science.addEventListener('lostpointercapture',()=>{this.scienceHeld=false;});
    // Hold − or + to keep changing the speed.
    this.stopRepeat=()=>{clearInterval(this.repeatTimer);this.repeatTimer=null;};
    for(const b of root.querySelectorAll('.launch-step')){
      b.addEventListener('pointerdown',()=>{this.repeated=false;this.stopRepeat();const from=performance.now();this.repeatTimer=setInterval(()=>{if(performance.now()-from<400)return;this.repeated=true;this.action(b.dataset.flightAction);},70);});
      for(const type of ['pointerup','pointercancel','pointerleave'])b.addEventListener(type,this.stopRepeat);b.addEventListener('contextmenu',e=>e.preventDefault());
    }
    this.bindCanvas();this.refresh();
  }
  $(s){return this.root.querySelector(s);}
  pause(){this.drag=null;this.scienceHeld=false;if(this.model.status==='running')this.model.status='paused';this.refresh();}
  record(){this.onRecord({failures:this.failures,helps:this.helps,firstSpeed:this.firstSpeed,lastSpeed:Math.round(this.model.speed),lastAngle:this.model.angle,completed:this.model.status==='won'});}
  launch(){if(this.model.status==='ready'&&this.firstSpeed===null)this.firstSpeed=Math.round(this.model.speed);if(this.model.start())this.record();}
  bindCanvas(){
    const c=this.$('#flight-overlay');c.addEventListener('pointerdown',e=>{if(!e.isPrimary||this.model.status!=='ready')return;e.preventDefault();c.focus({preventScroll:true});this.sound.unlock();const q=this.renderer.world(e.clientX,e.clientY),near=this.model.particles.findIndex(p=>Math.hypot(p.x-q.x,p.y-q.y)<26/this.renderer.scale);if(near<0)return;if(this.model.definition.mode==='race')return;this.drag={x:q.x,y:q.y,id:e.pointerId,vx:this.model.particles[0].vx,vy:this.model.particles[0].vy};c.setPointerCapture(e.pointerId);});
    c.addEventListener('pointermove',e=>{if(!this.drag||e.pointerId!==this.drag.id)return;const q=this.renderer.world(e.clientX,e.clientY);this.model.vectorLaunch((q.x-this.drag.x)*.45,(q.y-this.drag.y)*.45);this.refresh();});
    c.addEventListener('pointerup',e=>{if(!this.drag||e.pointerId!==this.drag.id)return;const changed=Math.hypot(this.model.particles[0].vx-this.drag.vx,this.model.particles[0].vy-this.drag.vy)>.5;this.drag=null;if(changed)this.launch();this.refresh();});
    const cancel=()=>{if(this.drag)this.model.vectorLaunch(this.drag.vx,this.drag.vy);this.drag=null;this.refresh();};c.addEventListener('pointercancel',cancel);c.addEventListener('lostpointercapture',cancel);
  }
  action(a,e={}){
    const g=this.model;this.sound.unlock();
    if(a==='run'){if(g.status==='failed'){g.retry();this.guided=false;this.failReported=false;}else if(g.status==='running')g.status='paused';else this.launch();}
    else if(a==='reset'){if(g.status!=='failed')this.closestPass=null;g.retry();this.guided=false;this.failReported=false;this.reported=false;this.drag=null;this.accumulator=0;}
    else if(a==='slower'||a==='faster')g.setLaunch(g.speed+(a==='faster'?this.stepSize:-this.stepSize));
    else if(a==='direction')g.setLaunch(g.speed,Math.abs(g.angle)<.1?Math.PI/2:0);
    else if(a.startsWith('bet-'))g.setBet(Number(a.slice(4)));
    else if(a==='science'&&e.detail===0)this.sciencePinned=!this.sciencePinned;
    else if(a==='speed')this.speed=this.speed===1?2:this.speed===2?4:1;
    else if(a==='help'){this.showHelp();return;}
    else if(a==='demo'){this.closeModal();this.helps++;g.demonstrate();this.guided=true;this.failReported=false;this.reported=false;this.record();}
    this.refresh();
  }
  showHelp(){
    this.pause();this.helps++;this.record();const g=this.model,d=g.definition,hint=d.hints[Math.min(2,Math.max(0,this.failures-1))];
    this.modal(`<p class="eyebrow">A LITTLE EVIDENCE · ${d.category}</p><h2>${d.name}</h2><p>${hint}</p><p>${this.failures?'Your previous path stays gray. After repeated attempts, prediction and vectors appear to help you see what changed.':'Try a launch first. Speed, direction and gravity decide the path.'}</p><p>Science shows an instantaneous two-body estimate around a fixed source. Gravity is softened near the centre. The arrows use visual scales; these are model units. ${d.mode==='flyby'?'The capture boundary is enlarged for play. This is a Newtonian schematic, without relativity, light bending or time dilation.':''}</p><div class="modal-actions">${btn('demo','Watch a real launch','primary')}<button data-action="close" class="quiet">Let me try</button></div><p>Launch choices and attempt counts stay in this browser. They are never sent anywhere.</p>`);
  }
  tick(dt){
    this.accumulator+=Math.min(.05,dt)*this.speed;while(this.accumulator>=STEP){this.model.step(STEP);this.accumulator-=STEP;}
    const science=this.scienceHeld||this.sciencePinned;
    this.renderer.draw(this.model,{fields:science,prediction:science||!!this.drag||this.failures>=3,lab:science||this.failures>=4,ghostMarker:this.failures>=2?this.closestPass:null,reduced:this.reduced()});
    if(this.model.status==='failed'&&!this.failReported){this.failReported=true;this.failures++;this.closestPass=['impact','close-pass','stretched'].includes(this.model.failure)?this.model.paths[0].reduce((best,p)=>!best||Math.hypot(p[0]-500,p[1]-320)<Math.hypot(best[0]-500,best[1]-320)?p:best,null):null;this.record();this.sound.tone('lost');}
    if(this.model.status==='won'&&!this.reported){this.reported=true;this.record();this.sound.tone('win');this.onComplete(this.model,{guided:this.guided});}
    this.refresh();
  }
  refresh(){
    const g=this.model,ready=g.status==='ready',race=g.definition.mode==='race',science=this.scienceHeld||this.sciencePinned;
    this.$('.flight-screen').dataset.status=g.status;this.$('.flight-screen').dataset.science=String(science);this.$('.flight-screen').dataset.guidance=String(Math.min(5,this.failures));this.$('#flight-progress').style.width=Math.min(100,g.progress*100)+'%';
    this.$('#flight-state').textContent=g.status==='running'?'Natural gravity · '+g.time.toFixed(1)+'s':g.status==='failed'?'A path to learn from.':ready?(g.definition.mode==='flyby'?'Black hole · schematic':race?'Place your bet.':'Choose a launch.'):g.status==='won'?'Path complete.':'Paused · observe the path.';
    this.$('#flight-feedback').textContent=g.status==='failed'?reasons[g.failure]:this.failures>=5&&ready?'Vectors are visible. A demonstration is available in A nudge.':this.failures>=4&&ready?'Mint arrow: velocity. Gold arrow: gravity. Science shows the model.':this.failures>=2&&ready&&this.closestPass?'Gray: previous path. Coral ring: closest recorded pass.':g.status==='running'?'Lift your finger. Gravity keeps changing the velocity.':race?'Choose your bet, then run the race.':g.definition.mode==='escape'?'Tap − or + for small steps, or hold to go faster. You can also drag the world.':g.definition.mode==='flyby'?'Drag the probe, or tune its entry speed below.':'Drag the world, or tune its speed and direction below.';
    this.$('#flight-observation').textContent=race?`Inner ${(Math.abs(g.turns[0])/Math.PI/2).toFixed(2)} laps · outer ${(Math.abs(g.turns[1])/Math.PI/2).toFixed(2)} laps`:g.definition.mode==='escape'?`Launch speed: ${g.speedRatio.toFixed(2)}× circle speed`:g.definition.mode==='flyby'?`Coral: capture · Gold: exit ${g.status==='won'?'reached':'ahead'}`:g.definition.mode==='ellipse'?`${Number(g.innerGate)+Number(g.outerGate)} / 2 gates visited`:`${(Math.abs(g.turns[0])/Math.PI/2).toFixed(2)} revolutions`;
    const run=this.$('[data-flight-action="run"]');run.textContent=g.status==='running'?'Pause':g.status==='failed'?'Adjust & try again':g.status==='paused'?'Resume':race?'Run race':'Launch';run.disabled=ready&&race&&g.bet===null;
    for(const a of ['slower','faster','direction',...BETS.map(n=>'bet-'+n)]){const b=this.$(`[data-flight-action="${a}"]`);if(b)b.disabled=!ready;}
    if(!race){this.$('#launch-speed').textContent=Math.round(g.speed)+' units/s';this.$('[data-flight-action="direction"]').textContent=Math.abs(g.angle-Math.PI/2)<.1?'Sideways':Math.abs(g.angle)<.1?(g.definition.mode==='flyby'?'Entry line':'Outward'):'Custom direction';}else for(const n of BETS)this.$(`[data-flight-action="bet-${n}"]`).setAttribute('aria-pressed',String(g.bet===n));
    this.$('[data-flight-action="speed"]').textContent=this.speed+'×';this.$('[data-flight-action="science"]').setAttribute('aria-pressed',String(science));
    const panel=this.$('#flight-science'),a=g.analysis;panel.hidden=!science;panel.textContent=a?`${a.bound?'Bound estimate':'Unbound estimate'} · e ≈ ${a.eccentricity.toFixed(2)}\nEnergy ${a.energy.toFixed(0)} · period ${a.period?a.period.toFixed(1)+'s':'open path'}\nMint: velocity · Gold: gravity\n${g.definition.mode==='flyby'?'Black hole':'Star'} ${(g.definition.mu/1000000).toFixed(1)}× · distance ${a.distance.toFixed(0)}\n${g.definition.mode==='flyby'?'Enlarged capture zone · no relativity':'Fixed star · softened model'}`:'No orbit estimate';
  }
  dispose(){this.stopRepeat();this.renderer.dispose();this.root.removeEventListener('click',this.click);document.removeEventListener('visibilitychange',this.visibility);document.removeEventListener('keydown',this.key);document.removeEventListener('keyup',this.keyUp);}
}
