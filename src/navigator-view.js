import {Mission} from './navigator.js';
import {MISSIONS} from './navigator-data.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
const btn=(a,t,c='')=>`<button data-mission-action="${a}" class="${c}">${t}</button>`;
// What happened, in the player's own numbers.
export function missionFeedback(m){
  const o=m.outcome,d=m.definition;if(!o)return '';
  if(o.kind==='laps')return `The inner moon made ${o.laps.toFixed(2)} laps. ${m.status==='won'?`That keeps the ${d.laps} to 1 beat.`:o.laps>d.laps?`You need ${d.laps}. Move the gold moon closer.`:`You need ${d.laps}. Move the gold moon farther out.`}`;
  if(o.kind==='reach'){const past=(o.reached-d.to)*(d.to-d.from)>0;return `You reached distance ${Math.round(o.reached)}. The target is ${d.to}. Use a ${past?'smaller':'bigger'} first push.`;}
  if(o.kind==='round')return m.status==='won'?`A round orbit at distance ${d.to}, with ${o.fuel} fuel left.`:`Your orbit went from ${Math.round(o.low)} to ${Math.round(o.high)}. The target is ${d.to} all the way round. Change the second push.`;
  if(o.kind==='meet'){const miss=Math.round(Math.abs(o.miss));return m.status==='won'?`You met it ${miss<1?'exactly':`within ${miss}°`}.`:`You arrived ${miss}° ${o.miss>0?'ahead of it. Leave when it is farther ahead.':'behind it. Leave when it is less far ahead.'}`;}
  if(o.kind==='speed')return o.still?`You left at ${Math.round(o.speed)}, the same speed as you came. A still planet gives nothing. Let it move.`:m.status==='won'?`You left at ${Math.round(o.speed)}. You came in at ${Math.round(m.startSpeed)}.`:`You left at ${Math.round(o.speed)}. You need ${d.goal}. Pass closer.`;
  if(o.kind==='crash')return 'Too close. You hit it. Change your choice and try again.';
  if(o.kind==='away')return 'You flew too far away. Use a smaller push.';
  return 'That took too long. Try another choice.';
}
export class MissionView{
  constructor(root,index,{modal,closeModal,onComplete,sound,reduced=()=>false}){
    Object.assign(this,{root,index,modal,closeModal,onComplete,sound,reduced});
    this.model=new Mission(index);this.misses=0;this.nudged=false;this.accumulator=0;this.speed=this.model.mode==='slingshot'?1:2;this.reported=null;
    const d=this.model.definition;
    root.querySelector('#mission-host').innerHTML=`<main class="flight-screen mission-screen"><section class="flight-heading"><p class="eyebrow">Navigator ${index+1} of ${MISSIONS.length}</p><h1>${d.name}</h1><p>${d.objective}</p><div class="thin-track"><i id="mission-progress"></i></div></section><div class="flight-arena"><canvas id="mission-particles" aria-hidden="true"></canvas><canvas id="mission-overlay" role="img" aria-label="Mission board"></canvas><div class="flight-arena-top"><span id="mission-facts"></span>${d.mode==='slingshot'?btn('still','Hold planet still','science-control'):''}</div><div class="flight-arena-bottom"><span id="mission-live"></span>${btn('speed','','flight-speed')}</div></div><section class="flight-controls"><p id="mission-feedback" role="status"></p><div class="mission-choice">${btn('less','−','launch-step')}<label><span>${d.label}</span><strong id="mission-value"></strong><input id="mission-slider" type="range" step="1" aria-label="${d.label.toLowerCase()}"></label>${btn('more','+','launch-step')}</div><div class="flight-actions">${btn('reset','Reset','quiet')}${btn('run','Go','primary')}${btn('rule','The rule','quiet')}</div></section></main>`;
    this.renderer=new Renderer(this.$('#mission-particles'),this.$('#mission-overlay'),{allowPortrait:true,viewBox:d.mode==='slingshot'?{x:0,y:-180,width:1000,height:1000}:{x:170,y:-10,width:660,height:660}});
    this.$('[data-mission-action="less"]').setAttribute('aria-label','Decrease by 1');this.$('[data-mission-action="more"]').setAttribute('aria-label','Increase by 1');
    this.click=e=>{const b=e.target.closest('[data-mission-action]');if(b)this.action(b.dataset.missionAction);};root.addEventListener('click',this.click);
    this.$('#mission-slider').addEventListener('input',e=>{this.model.setValue(Number(e.target.value));this.refresh();});
    this.visibility=()=>{if(document.hidden)this.pause();};document.addEventListener('visibilitychange',this.visibility);
    this.refresh();
  }
  $(s){return this.root.querySelector(s);}
  pause(){if(this.model.status==='running')this.model.status='paused';this.refresh();}
  action(a){
    const m=this.model;this.sound.unlock();
    if(a==='run'){if(m.status==='running')m.status='paused';else if(m.status==='failed'){m.retry();this.reported=null;}else m.start();}
    else if(a==='reset'){m.retry();this.reported=null;this.accumulator=0;}
    else if(a==='less'||a==='more')m.setValue(m.value+(a==='more'?1:-1));
    else if(a==='still')m.setStill(!m.still);
    else if(a==='speed')this.speed=this.speed===1?2:this.speed===2?4:1;
    else if(a==='rule'){this.nudged=true;this.showHelp();return;}
    this.refresh();
  }
  get ruleText(){return this.model.definition.rule(this.model.facts,this.model.stage);}
  showHelp(){const d=this.model.definition;this.modal(`<p class="eyebrow">Navigator ${this.index+1}</p><h2>${d.name}</h2><p>${d.objective}</p><p class="rule-note"><strong>The rule</strong><br>${this.ruleText}</p><div class="modal-actions"><button data-action="close" class="primary">Let me try</button></div>`);}
  guides(){
    const m=this.model,d=m.definition,list=[],p=m.particles;
    if(m.mode==='rhythm'){
      for(const r of d.moons)list.push({x:500,y:320,r,color:'#7ed6d055'});list.push({x:500,y:320,r:m.value,color:'#e7c787aa',dash:true});
      if(m.beat&&m.time-m.beat.time<.6){const q=p[m.beat.i];list.push({x:q.x,y:q.y,r:this.reduced()?26:14+(m.time-m.beat.time)*60,color:m.beat.i===p.length-1?'#e7c787':'#7ed6d0',width:2});}
    }else if(m.mode==='transfer'||m.mode==='window'){
      list.push({x:500,y:320,r:d.from,color:'#7ed6d055'},{x:500,y:320,r:d.to,color:'#e7c787aa',dash:true});
      if(m.mode==='window'&&m.stage===0)list.push({x:500,y:320,r:62,from:m.angles[0],to:m.angles[0]+m.lead/180*Math.PI,color:'#e7c787',width:3},{x:500,y:320,r:50,from:m.angles[0],to:m.angles[0]+m.value/180*Math.PI,color:'#7ed6d0',width:3});
    }else{list.push({x:m.star.x,y:m.star.y,r:d.planet.size,color:'#ffb19b',width:1.5});if(m.status==='ready')list.push({line:[p[0].x,p[0].y,m.star.x,p[0].y],color:'#7ed6d088',dash:true});}
    return list;
  }
  tick(dt){
    const m=this.model;this.accumulator+=Math.min(.05,dt)*this.speed;let beat=null;
    while(this.accumulator>=STEP){const old=m.beat;m.step(STEP);if(m.beat!==old)beat=m.beat;this.accumulator-=STEP;}
    if(beat)this.sound.tone(beat.i===m.particles.length-1?'orbit':'tap');
    if(m.event==='push'||m.event==='choose'){this.sound.tone('tap');m.event=null;}
    m.guides=this.guides();this.renderer.draw(m,{fields:false,prediction:false,reduced:this.reduced()});
    if((m.status==='won'||m.status==='failed')&&this.reported!==m.outcome){
      this.reported=m.outcome;this.sound.tone(m.status==='won'?'win':'lost');
      if(m.status==='won'){this.refresh();this.onComplete(m,{first:this.misses===0&&!this.nudged,summary:missionFeedback(m)});return;}
      if(!m.still)this.misses++;
    }
    this.refresh();
  }
  refresh(){
    const m=this.model,d=m.definition,f=m.facts,deciding=m.status==='ready'||m.status==='choose',[lo,hi]=m.range,s=this.$('#mission-slider');
    this.$('.flight-screen').dataset.status=m.status;this.$('#mission-progress').style.width=m.progress*100+'%';
    this.$('#mission-facts').textContent=d.facts(f,m.stage);
    this.$('#mission-live').textContent=m.mode==='rhythm'?`Inner ${m.laps[0].toFixed(2)} laps · gold ${m.laps.at(-1).toFixed(2)}`:m.mode==='window'?(m.stage?'Climbing to meet it':`Ahead by ${Math.round(m.lead)}°`):m.mode==='slingshot'?`Speed ${Math.round(f.now)}`:`Distance ${Math.round(Math.hypot(m.particles[0].x-500,m.particles[0].y-320))} · target ${d.to}`;
    const waiting=m.mode==='window'&&!m.stage;
    this.$('#mission-feedback').textContent=m.status==='failed'?missionFeedback(m):m.status==='running'?(waiting?`Waiting until it is ${m.value}° ahead…`:'Coasting. Gravity does the work.'):m.status==='paused'?'Paused.':m.stage?`You arrived. Plan the second ${d.to>d.from?'push':'slow-down'}. ${this.ruleText}`:this.misses||this.nudged?`The rule: ${this.ruleText}`:'Make your best guess, then press Go. A miss shows you the rule.';
    this.$('#mission-value').textContent=m.value+d.unit;s.min=lo;s.max=hi;s.value=m.value;s.disabled=!deciding;s.setAttribute('aria-valuetext',m.value+d.unit);
    this.$('[data-mission-action="less"]').disabled=!deciding||m.value<=lo;this.$('[data-mission-action="more"]').disabled=!deciding||m.value>=hi;
    this.$('[data-mission-action="run"]').textContent=m.status==='running'?'Pause':m.status==='failed'?'Try again':m.status==='paused'?'Resume':m.mode==='transfer'?(d.to>d.from?'Push':'Slow down'):'Go';
    this.$('[data-mission-action="speed"]').textContent=this.speed+'×';this.$('[data-mission-action="speed"]').setAttribute('aria-label',`Playback speed ${this.speed}×`);
    const still=this.$('[data-mission-action="still"]');if(still){still.setAttribute('aria-pressed',String(m.still));still.disabled=m.status!=='ready';still.textContent=m.still?'Planet held still':'Hold planet still';}
  }
  dispose(){this.renderer.dispose();this.root.removeEventListener('click',this.click);document.removeEventListener('visibilitychange',this.visibility);}
}
