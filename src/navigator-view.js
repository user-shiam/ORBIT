import {Mission} from './navigator.js';
import {MISSIONS} from './navigator-data.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
const btn=(a,t,c='')=>`<button data-mission-action="${a}" class="${c}">${t}</button>`;
// What happened, in the player's own numbers.
export function missionFeedback(m){
  const o=m.outcome,d=m.definition;if(!o)return '';
  if(o.kind==='laps')return `The inner one made ${o.laps.toFixed(2)} laps. ${m.status==='won'?`That keeps the ${d.laps} to ${d.goldLaps||1} beat.`:o.laps>d.laps?`You need ${d.laps}. Move the gold one closer.`:`You need ${d.laps}. Move the gold one farther out.`}`;
  if(o.kind==='off')return m.status==='won'?`You began at distance ${d.at} and reached ${Math.round(o.reached)} on the far side. That is a round orbit.`:`You began at distance ${d.at} but reached ${Math.round(o.reached)}. Use ${o.reached>d.at?'less':'more'} speed.`;
  if(o.kind==='bound')return 'Too slow. The star would pull you back. Push harder.';
  if(o.kind==='left')return m.status==='won'?`You left for good with a push of ${m.value}.`:`You left, but a smaller push would work too. Save ${o.extra} or so.`;
  if(o.kind==='gap'){const gap=Math.round(Math.abs(o.gap));return m.status==='won'?`Your test moon stayed ${gap<1?'exactly beside it':`within ${gap}°`}. The star weighs about ${m.value}%.`:`Your test moon ended ${gap}° ${o.gap>0?'ahead. Choose a lighter star.':'behind. Choose a heavier star.'}`;}
  if(o.kind==='drift'){const drift=Math.round(Math.abs(o.drift));return m.status==='won'?`After a full day you were ${drift<1?'exactly on the line':`within ${drift}° of the line`}.`:`You drifted ${drift}° ${o.drift>0?'ahead. Move farther out to slow down.':'behind. Move closer to speed up.'}`;}
  if(o.kind==='camera')return `It passed at speed ${Math.round(o.speed)}. ${m.status==='won'?'Your camera caught it.':`Your camera was set to ${m.value}. Set it ${o.speed>m.value?'higher':'lower'}.`}`;
  if(o.kind==='time')return `It took ${o.time.toFixed(1)} s. ${m.status==='won'?'Your alarm rang on time.':`Your alarm was set to ${m.value} s, too ${o.time>m.value?'early':'late'}.`}`;
  if(o.kind==='light')return `Your planet gets ${Math.round(o.percent)}% of the light it needs. ${m.status==='won'?'That is just right.':o.percent>100?'Too hot. Move farther out.':'Too cold. Move closer.'}`;
  if(o.kind==='signal'){const miss=Math.round(Math.abs(o.miss));return m.status==='won'?'The planet got your message.':`Your signal passed ${miss}° ${o.miss>0?'ahead of the planet. Aim less far ahead.':'behind the planet. Aim farther ahead.'}`;}
  if(o.kind==='pin')return m.status==='won'?`The pair stayed in place. The still point is ${m.value} from the big star.`:`The pair drifted away. Move the pin ${o.off>0?'closer to':'farther from'} the big star.`;
  if(o.kind==='chase'){const miss=Math.round(Math.abs(o.miss));return m.status==='won'?`You slowed down and still caught it${miss<1?' exactly':`, within ${miss}°`}.`:`You came back ${miss}° ${o.miss>0?'ahead of it. Drop less.':'behind it. Drop more.'}`;}
  if(o.kind==='reach'){const past=(o.reached-d.to)*(d.to-d.from)>0;return `You reached distance ${Math.round(o.reached)}. The target is ${d.to}. Use a ${past?'smaller':'bigger'} first push.`;}
  if(o.kind==='round')return m.status==='won'?`A round orbit at distance ${d.to}, with ${o.fuel} fuel left.`:`Your orbit went from ${Math.round(o.low)} to ${Math.round(o.high)}. The target is ${d.to} all the way round. Change the second push.`;
  if(o.kind==='meet'){const miss=Math.round(Math.abs(o.miss));return m.status==='won'?`You met it ${miss<1?'exactly':`within ${miss}°`}.`:`You arrived ${miss}° ${o.miss>0?'ahead of it':'behind it'}. Leave when it is ${d.behind?(o.miss>0?'less far behind':'farther behind'):(o.miss>0?'farther ahead':'less far ahead')}.`;}
  if(o.kind==='speed')return o.still?`You left at ${Math.round(o.speed)}, the same speed as you came. A still planet gives nothing. Let it move.`:m.status==='won'?`You left at ${Math.round(o.speed)}. You came in at ${Math.round(m.startSpeed)}.`:`You left at ${Math.round(o.speed)}. You need ${d.goal} or ${d.brake?'less':'more'}. Pass closer.`;
  if(o.kind==='crash')return 'Too close. You hit it. Change your choice and try again.';
  if(o.kind==='away')return 'You flew too far away. Use a smaller push.';
  return 'That took too long. Try another choice.';
}
export class MissionView{
  constructor(root,index,{modal,closeModal,onComplete,sound,reduced=()=>false}){
    Object.assign(this,{root,index,modal,closeModal,onComplete,sound,reduced});
    this.model=new Mission(index);this.misses=0;this.nudged=false;this.accumulator=0;this.speed=this.model.definition.pace??(this.model.mode==='slingshot'?1:2);this.reported=null;
    const d=this.model.definition;
    root.querySelector('#mission-host').innerHTML=`<main class="flight-screen mission-screen"><section class="flight-heading"><p class="eyebrow">Navigator ${index+1} of ${MISSIONS.length}</p><h1>${d.name}</h1><p>${d.objective}</p><div class="thin-track"><i id="mission-progress"></i></div></section><div class="flight-arena"><canvas id="mission-particles" aria-hidden="true"></canvas><canvas id="mission-overlay" role="img" aria-label="Mission board"></canvas><div class="flight-arena-top"><span id="mission-facts"></span>${d.mode==='slingshot'?btn('still','Hold planet still','science-control'):''}</div><div class="flight-arena-bottom"><span id="mission-live"></span>${btn('speed','','flight-speed')}</div></div><section class="flight-controls"><p id="mission-feedback" role="status"></p><div class="mission-choice">${btn('less','−','launch-step')}<label><span id="mission-label"></span><strong id="mission-value"></strong><input id="mission-slider" type="range" step="1"></label>${btn('more','+','launch-step')}</div><div class="flight-actions">${btn('reset','Reset','quiet')}${btn('run','Go','primary')}${btn('rule','The rule','quiet')}</div></section></main>`;
    this.renderer=new Renderer(this.$('#mission-particles'),this.$('#mission-overlay'),{allowPortrait:true,viewBox:['slingshot','escape'].includes(d.mode)?{x:0,y:-180,width:1000,height:1000}:{x:170,y:-10,width:660,height:660}});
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
    const ring=(r,color,extra={})=>list.push({x:500,y:320,r,color,...extra});
    if(m.mode==='comet'){ring(d.near,'#e7c787aa',{dash:true});ring(d.far,'#7ed6d033');}
    else if(m.mode==='clock')d.moons.forEach((r,i)=>ring(r,i?'#e7c78766':'#7ed6d066'));
    else if(m.mode==='light'){ring(m.value,'#7ed6d0aa',{dash:true});ring(d.warm,'#e7c78744');}
    else if(m.mode==='signal'){const a=m.value/180*Math.PI;ring(d.at,'#e7c78766');if(m.status==='ready')list.push({line:[500,320,500+Math.cos(a)*d.at,320+Math.sin(a)*d.at],color:'#7ed6d0aa',dash:true});}
    else if(m.mode==='chase'){ring(d.at,'#e7c78766');ring(d.at*(1-m.value/100),'#7ed6d055',{dash:true});}
    else if(m.mode==='balance'){const [a,b]=p;list.push({line:[a.x,a.y,b.x,b.y],color:'#8fa3b855',dash:true},{x:a.x,y:a.y,r:26,color:'#e7c787',width:2},{x:b.x,y:b.y,r:15,color:'#7ed6d0',width:2},{x:500,y:320,r:7,color:'#ffb19b',width:2},{line:[488,320,512,320],color:'#ffb19b'},{line:[500,308,500,332],color:'#ffb19b'});}
    else if(m.mode==='ring'){ring(d.near,'#e7c78755');ring(d.at,'#7ed6d0aa',{dash:true});}
    else if(m.mode==='escape'){ring(d.at,'#7ed6d055');ring(d.edge,'#e7c787aa',{dash:true});}
    else if(m.mode==='weigh')ring(d.at,'#e7c78766',{dash:true});
    else if(m.mode==='hover'){ring(34,'#e7c787',{width:2});ring(d.near,'#e7c78755');ring(m.value,'#7ed6d0aa',{dash:true});const a=m.spin,x=Math.cos(a),y=Math.sin(a);list.push({line:[500+x*34,320+y*34,500+x*315,320+y*315],color:'#e7c787aa',width:1.5});}
    else if(m.mode==='rhythm'){
      for(const r of d.moons)list.push({x:500,y:320,r,color:'#7ed6d055'});list.push({x:500,y:320,r:m.value,color:'#e7c787aa',dash:true});
      if(m.beat&&m.time-m.beat.time<.6){const q=p[m.beat.i];list.push({x:q.x,y:q.y,r:this.reduced()?26:14+(m.time-m.beat.time)*60,color:m.beat.i===p.length-1?'#e7c787':'#7ed6d0',width:2});}
    }else if(['transfer','window','voyage'].includes(m.mode)){
      list.push({x:500,y:320,r:d.from,color:'#7ed6d055'},{x:500,y:320,r:d.to,color:'#e7c787aa',dash:true});
      if(m.lead!==null&&m.stage===0)for(const [r,angle,color] of [[62,m.lead,'#e7c787'],[50,m.value,'#7ed6d0']]){const a=m.angles[0],b=a+(d.behind?-1:1)*angle/180*Math.PI;ring(r,color,{from:Math.min(a,b),to:Math.max(a,b),width:3});}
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
    const m=this.model,d=m.definition,f=m.facts,p=m.particles[0],{label,unit}=m.choice,deciding=m.status==='ready'||m.status==='choose',[lo,hi]=m.range,s=this.$('#mission-slider');
    this.$('.flight-screen').dataset.status=m.status;this.$('#mission-progress').style.width=m.progress*100+'%';
    this.$('#mission-facts').textContent=d.facts(f,m.stage);
    this.$('#mission-live').textContent=m.mode==='comet'?`Speed ${Math.round(Math.hypot(p.vx,p.vy))} · distance ${Math.round(Math.hypot(p.x-500,p.y-320))}`:m.mode==='clock'?`Time ${m.time.toFixed(1)} s · alarm ${m.value} s`:m.mode==='light'?`Light ${m.status==='ready'?'?':Math.round(m.warmth)+'%'} · need 100%`:m.mode==='signal'?`Signal at ${Math.round(Math.hypot(p.x-500,p.y-320))} of ${d.at}`:m.mode==='chase'?`Station ahead by ${Math.round(d.lead0-(Math.abs(m.turns[0])-Math.abs(m.turns[1]))*180/Math.PI)}°`:m.mode==='balance'?`Drift ${Math.round(m.drift||0)}`:m.mode==='rhythm'?`Inner ${m.laps[0].toFixed(2)} laps · gold ${m.laps.at(-1).toFixed(2)}`:m.mode==='window'?(m.stage?'Climbing to meet it':`Ahead by ${Math.round(m.lead)}°`.replace('Ahead',d.behind?'Behind':'Ahead')):m.mode==='ring'?`Distance ${Math.round(Math.hypot(p.x-500,p.y-320))} · keep ${d.at}`:m.mode==='escape'?`Distance ${Math.round(Math.hypot(p.x-500,p.y-320))} · edge ${d.edge}`:m.mode==='weigh'?`Gap ${Math.round(Math.abs(m.turns[1]-m.turns[0])*180/Math.PI)}°`:m.mode==='hover'?`Day ${Math.round(m.time/m.day*100)}% · drift ${Math.round((Math.abs(m.turns[0])-m.spin)*180/Math.PI)}°`:m.mode==='voyage'&&!m.stage?`Station ${d.behind?'behind':'ahead'} by ${Math.round(m.lead)}°`:m.mode==='slingshot'?`Speed ${Math.round(f.now)}`:`Distance ${Math.round(Math.hypot(m.particles[0].x-500,m.particles[0].y-320))} · target ${d.to}`;
    const waiting=(m.mode==='window'||m.mode==='voyage')&&!m.stage;
    this.$('#mission-feedback').textContent=m.status==='failed'?missionFeedback(m):m.status==='running'?(waiting?`Waiting until it is ${m.value}° ${d.behind?'behind':'ahead'}…`:m.mode==='signal'?'The signal is on its way.':'Coasting. Gravity does the work.'):m.status==='paused'?'Paused.':m.mode==='voyage'&&m.stage===1?`Time to go. Plan the first ${d.to>d.from?'push':'slow-down'}. ${this.ruleText}`:m.stage?`You arrived. Plan the second ${d.to>d.from?'push':'slow-down'}. ${this.ruleText}`:this.misses||this.nudged?`The rule: ${this.ruleText}`:'Make your best guess, then press Go. A miss shows you the rule.';
    this.$('#mission-label').textContent=label;s.setAttribute('aria-label',label.toLowerCase());this.$('#mission-value').textContent=m.value+unit;s.min=lo;s.max=hi;s.value=m.value;s.disabled=!deciding;s.setAttribute('aria-valuetext',m.value+unit);
    this.$('[data-mission-action="less"]').disabled=!deciding||m.value<=lo;this.$('[data-mission-action="more"]').disabled=!deciding||m.value>=hi;
    this.$('[data-mission-action="run"]').textContent=m.status==='running'?'Pause':m.status==='failed'?'Try again':m.status==='paused'?'Resume':m.mode==='signal'?'Send':m.mode==='chase'?'Slow down':m.mode==='escape'?'Push':m.mode==='transfer'||(m.mode==='voyage'&&m.stage)?(d.to>d.from?'Push':'Slow down'):'Go';
    this.$('[data-mission-action="speed"]').textContent=this.speed+'×';this.$('[data-mission-action="speed"]').setAttribute('aria-label',`Playback speed ${this.speed}×`);
    const still=this.$('[data-mission-action="still"]');if(still){still.setAttribute('aria-pressed',String(m.still));still.disabled=m.status!=='ready';still.textContent=m.still?'Planet held still':'Hold planet still';}
  }
  dispose(){this.renderer.dispose();this.root.removeEventListener('click',this.click);document.removeEventListener('visibilitychange',this.visibility);}
}
