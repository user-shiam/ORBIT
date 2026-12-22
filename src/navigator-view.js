import {Mission} from './navigator.js';
import {MISSIONS} from './navigator-data.js';
import {Renderer} from './renderer.js';
import {STEP} from './physics.js';
const btn=(a,t,c='')=>`<button data-mission-action="${a}" class="${c}">${t}</button>`;
// These boards have a real up and sideways, so they never turn on a phone.
const UPRIGHT=['echo','globe','parallax','transit','quiet','rocket','eclipse','fill','aim','decay','pulse','landing','flip'];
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
  if(o.kind==='echo')return m.status==='won'?`The echo came back from ${o.at}, right at your mark.`:o.at*2===m.value?`The rock is closer. ${m.value} is the whole trip, there and back.`:`You marked ${m.value}. The rock is ${o.at>m.value?'farther':'closer'}.`;
  if(o.kind==='globe')return m.status==='won'?`You walked ${m.value},000 km and came back to where you began.`:`You walked ${m.value},000 km and ${o.over>0?'went past your start. The planet is smaller.':'did not get back to your start. The planet is bigger.'}`;
  if(o.kind==='parallax')return m.status==='won'?'Both sight lines cross at your mark.':`The sight lines cross ${o.at>m.value?'farther away than':'closer than'} your mark. Move it ${o.at>m.value?'farther':'closer'}.`;
  if(o.kind==='dip')return `Your planet hid ${o.dip.toFixed(1)}% of the light. ${m.status==='won'?'That matches.':`You need ${d.dip}%. Make it ${o.dip>d.dip?'smaller':'bigger'}.`}`;
  if(o.kind==='quiet')return m.status==='won'?`Your probe stayed for ${d.hold} seconds. The pulls cancel here.`:`The ${o.moved<0?'big star pulled harder. Move away from it.':'small star pulled harder. Move closer to the big one.'}`;
  if(o.kind==='wheel')return `The crew feel ${Math.round(o.percent)}% of the push at home. ${m.status==='won'?'They can walk normally.':o.percent>100?'Too heavy. Turn slower.':'Too light. Turn faster.'}`;
  if(o.kind==='boost')return m.status==='won'?`You pushed at speed ${Math.round(o.speed)} and left for good.`:`You pushed at speed ${Math.round(o.speed)}. That was too slow for a small push to free you. Push ${m.value<180?'later':'earlier'}, nearer the low point.`;
  if(o.kind==='rocket')return `Your rocket reached speed ${Math.round(o.speed)}. ${m.status==='won'?'That is just enough.':o.speed>d.goal?`You need only ${d.goal}. Carry less fuel.`:`You need ${d.goal}. Carry more fuel.`}`;
  if(o.kind==='cover')return m.status==='won'?'The moon hides the star perfectly.':`The moon looks ${Math.round(o.cover)}% as wide as the star. Move it ${o.cover<100?'closer':'farther away'}.`;
  if(o.kind==='fill')return m.status==='won'?`${m.value} small worlds fill it exactly.`:m.value===d.wide**2?`${m.value} makes one flat layer. The giant is also ${d.wide} layers high.`:`${m.value} is ${m.value<o.need?'not enough. The giant is not full.':'too many. The giant overflows.'}`;
  if(o.kind==='aim')return m.status==='won'?'You flew through the gate.':`You passed ${Math.round(Math.abs(o.over))} ${o.over>0?'above the gate. Push less.':'below the gate. Push more.'}`;
  if(o.kind==='decay')return m.status==='won'?'1 in 8 atoms still glow. That matches the rock.':`After ${m.value} million years, ${o.percent.toFixed(1)}% still glow. The rock has 12.5%, so it is ${o.percent>12.5?'older':'younger'}.`;
  if(o.kind==='pulse')return m.status==='won'?`The ship flies at ${d.ship}, just as you said.`:`The ship is ${o.off>0?'slower':'faster'} than ${m.value}.`;
  if(o.kind==='twin'){const gap=Math.round(Math.abs(o.gap));return m.status==='won'?`They finished the lap ${gap<1?'together':`within ${gap}° of each other`}.`:`The moon ended ${gap}° ${o.gap>0?'ahead. Move it farther out.':'behind. Move it closer.'}`;}
  if(o.kind==='landing')return m.status==='won'?'You touched the ground softly.':o.speed>0?`You hit the ground at speed ${Math.round(o.speed)}. Start the engine higher.`:`You stopped ${Math.round(o.height)} above the ground. Start the engine lower.`;
  if(o.kind==='flip')return m.status==='won'?'You stopped right at the station.':`You stopped after ${Math.round(o.went)}. The station is ${d.road} away. Turn round ${o.went<d.road?'later':'sooner'}.`;
  if(o.kind==='reach'){const past=(o.reached-d.to)*(d.to-d.from)>0;return `You reached distance ${Math.round(o.reached)}. The target is ${d.to}. Use a ${past?'smaller':'bigger'} first ${d.to>d.from?'push':'slow-down'}.`;}
  if(o.kind==='round')return m.status==='won'?`A round orbit at distance ${d.to}, with ${o.fuel} fuel left.`:`Your orbit went from ${Math.round(o.low)} to ${Math.round(o.high)}. The target is ${d.to} all the way round. Change the second ${d.to>d.from?'push':'slow-down'}.`;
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
    this.renderer=new Renderer(this.$('#mission-particles'),this.$('#mission-overlay'),{allowPortrait:!UPRIGHT.includes(d.mode),viewBox:['slingshot','escape','boost'].includes(d.mode)?{x:0,y:-180,width:1000,height:1000}:{x:170,y:d.mode==='landing'?55:-10,width:660,height:660}});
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
    else if(m.mode==='echo'){list.push({x:220,y:320,r:14,color:'#7ed6d0',width:2},{line:[220,320,220+m.value,320],color:'#7ed6d055',dash:true},{x:220+m.value,y:320,r:16,color:'#7ed6d0',dash:true,width:2});if(p[1].alive)list.push({x:p[1].x,y:320,r:9,color:'#e7c787',fill:'#e7c78755',width:2});}
    else if(m.mode==='globe'){
      const t=d.angle*Math.PI/180,x=Math.cos(t),y=-Math.sin(t);ring(200,'#7ed6d0',{fill:'#12303a',width:2});
      for(const h of [0,1])list.push({line:[830,320-h*200*Math.sin(t),700-h*2,320-h*200*Math.sin(t)],color:'#e7c78777',dash:true});
      list.push({line:[500,320,700,320],color:'#e7c78766'},{line:[500,320,500+x*200,320+y*200],color:'#e7c78766'},{line:[700,320,730,320],color:'#e7c787',width:3},{line:[500+x*200,320+y*200,500+x*230,320+y*230],color:'#e7c787',width:3});
      const w=(m.walked||0)/m.girth*Math.PI*2;if(m.status!=='ready'&&w)ring(208,'#ffb19b',{from:-Math.min(w,Math.PI*2),to:0,width:3});
    }
    else if(m.mode==='parallax'){
      const e=p[0],s=p[1],sight=x=>{const k=500/(600-s.y);return [x,600,x+(500-x)*k,600+(s.y-600)*k];};
      list.push({x:500,y:600,r:9,color:'#e7c787',fill:'#e7c787'},{line:[500-d.side,600,500+d.side,600],color:'#8fa3b888'},{line:sight(500-d.side),color:'#e7c787aa'},{x:500,y:600-m.value,r:14,color:'#7ed6d0',dash:true,width:2},{line:[500,585,500,614-m.value],color:'#7ed6d044',dash:true});
      if(m.status!=='ready')list.push({line:s.alive?sight(500+d.side):[e.x,e.y,...sight(e.x).slice(2)],color:'#ffb19baa'});
      if(s.alive)list.push({x:s.x,y:s.y,r:7,color:'#e7c787',fill:'#fff2cf'});
    }
    else if(m.mode==='transit'){ring(d.star,'#e7c787',{fill:'#e7c78799',width:2});list.push({x:p[0].x,y:320,r:m.value,color:'#7ed6d0',fill:'#07111b',width:2});}
    else if(m.mode==='quiet')list.push({line:[350,320,650,320],color:'#8fa3b855',dash:true},{x:350,y:320,r:26,color:'#e7c787',width:2},{x:650,y:320,r:15,color:'#e7c787',width:2},{x:m.home,y:320,r:12,color:'#7ed6d0aa',dash:true});
    else if(m.mode==='wheel'){ring(208,'#7ed6d0',{width:4});ring(168,'#7ed6d055');ring(26,'#7ed6d0',{width:2});const a=m.value/d.at*(m.status==='ready'?0:m.time);for(let i=0;i<6;i++){const b=a+i*Math.PI/3,x=Math.cos(b),y=Math.sin(b);list.push({line:[500+x*26,320+y*26,500+x*168,320+y*168],color:'#7ed6d055'});}}
    else if(m.mode==='boost'){ring(d.edge,'#e7c787aa',{dash:true});ring(d.near,'#7ed6d033');if(m.pushedAt===null){const a=m.value*Math.PI/180;list.push({line:[500,320,500+Math.cos(a)*d.far,320+Math.sin(a)*d.far],color:'#e7c787aa',dash:true});}}
    else if(m.mode==='rocket'){
      const {x,y}=p[0],h=20+m.value*1.3,left=20+m.fuelLeft*1.3;list.push({line:[x,y,x,y-h],color:'#7ed6d055',width:22},{line:[x,y,x,y-left],color:'#e7c787',width:16},{line:[x,y-h,x,y-h-24],color:'#e8f4f2',width:22});
      if(m.status==='running')list.push({line:[x,y+4,x,y+36],color:'#ffb19b',width:9});
    }
    else if(m.mode==='eclipse'){
      const x=200+m.value,slide=m.status==='ready'?1:Math.max(0,1-m.time/2),y=320+slide*170,k=d.far/m.value*d.moon;
      list.push({x:200+d.far,y:320,r:d.star,color:'#e7c787',fill:'#e7c78799',width:2},{x:200,y:320,r:7,color:'#7ed6d0',fill:'#7ed6d0'});
      for(const h of [-1,1]){list.push({line:[200,320,200+d.far,320+h*d.star],color:'#e7c78755',dash:true});if(!slide)list.push({line:[200,320,200+d.far,320+h*k],color:'#ffb19bcc'});}
      list.push({line:[x,320,x,470],color:'#7ed6d033',dash:true},{x,y,r:d.moon,color:'#7ed6d0',fill:'#12303a',width:2});
    }
    else if(m.mode==='fill'){
      const n=m.poured,R=135,full=d.wide**3;list.push({x:430,y:190,r:R*Math.cbrt(n/full),color:n>full?'#ffb19b':'#7ed6d0',fill:n>full?'#ffb19b44':'#7ed6d055'},{x:430,y:190,r:R,color:'#e7c787',width:2},{x:690,y:190,r:R/d.wide,color:'#7ed6d0',fill:'#7ed6d055',width:2});
      for(let i=0;i<n;i++)list.push({x:230+(i%15)*38,y:430+Math.floor(i/15)*40,r:13,color:i<full?'#7ed6d0':'#ffb19b',fill:i<full?'#7ed6d055':'#ffb19b55'});
    }
    else if(m.mode==='aim'){const x=220+d.across,y=520-d.up;list.push({line:[x,y-d.tolerance-14,x,y-d.tolerance],color:'#e7c787',width:5},{line:[x,y+d.tolerance,x,y+d.tolerance+14],color:'#e7c787',width:5},{line:[220,520,x,520],color:'#8fa3b866',dash:true},{line:[x,520,x,y+d.tolerance+14],color:'#8fa3b866',dash:true});}
    else if(m.mode==='decay'){
      const lit=Math.round(64*m.glowing/100);ring(270,'#8fa3b888',{fill:'#1a2230'});
      for(let i=0;i<64;i++){const on=(i*37+11)%64<lit;list.push({x:500+(i%8-3.5)*46,y:320+(Math.floor(i/8)-3.5)*46,r:on?13:7,color:on?'#e7c787':'#8fa3b855',...(on?{fill:'#e7c787aa'}:{})});}
    }
    else if(m.mode==='pulse'){
      const x=p[0].x,mark=300+m.value*m.time;list.push({x:220,y:320,r:14,color:'#7ed6d0',width:2},{line:[220,320,820,320],color:'#8fa3b833',dash:true},{x:mark,y:320,r:20,color:'#7ed6d0',dash:true,width:2},{x,y:320,r:9,color:'#e7c787',width:2});
      for(const b of m.beeps)list.push({x:b+60,y:320,r:60,from:Math.PI-.5,to:Math.PI+.5,color:'#e7c787cc',width:2});
    }
    else if(m.mode==='twin')ring(m.value,'#e7c787aa',{dash:true});
    else if(m.mode==='landing'){const {x,y}=p[0];list.push({line:[200,612,800,612],color:'#e7c787',width:3},{line:[380,600-m.value,620,600-m.value],color:'#7ed6d0aa',dash:true},{line:[x-14,y+10,x,y-16],color:'#e8f4f2',width:3},{line:[x+14,y+10,x,y-16],color:'#e8f4f2',width:3});if(m.status==='running'&&m.height<=m.value)list.push({line:[x,y+8,x,Math.min(610,y+40)],color:'#ffb19b',width:6});}
    else if(m.mode==='flip'){const x=p[0].x,back=m.time>m.value,s=back?-1:1;list.push({line:[190,320,190+d.road,320],color:'#8fa3b855',dash:true},{x:190+d.road,y:320,r:20,color:'#e7c787',width:2},{line:[190+d.road/2,300,190+d.road/2,340],color:'#8fa3b855'},{line:[x-12*s,308,x+16*s,320],color:'#e8f4f2',width:3},{line:[x-12*s,332,x+16*s,320],color:'#e8f4f2',width:3});if(m.status==='running')list.push({line:[x-14*s,320,x-40*s,320],color:'#ffb19b',width:5});}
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
    this.$('#mission-live').textContent=m.mode==='comet'?`Speed ${Math.round(Math.hypot(p.vx,p.vy))} · distance ${Math.round(Math.hypot(p.x-500,p.y-320))}`:m.mode==='clock'?`Time ${m.time.toFixed(1)} s · alarm ${m.value} s`:m.mode==='light'?`Light ${m.status==='ready'?'?':Math.round(m.warmth)+'%'} · need 100%`:m.mode==='signal'?`Signal at ${Math.round(Math.hypot(p.x-500,p.y-320))} of ${d.at}`:m.mode==='chase'?`Station ahead by ${Math.round(d.lead0-(Math.abs(m.turns[0])-Math.abs(m.turns[1]))*180/Math.PI)}°`:m.mode==='balance'?`Drift ${Math.round(m.drift||0)}`:m.mode==='echo'?`Time ${m.time.toFixed(1)} s · mark ${m.value}`:m.mode==='globe'?`Walked ${m.status==='ready'?0:Math.round((m.walked||0)*1000).toLocaleString('en')} km`:m.mode==='parallax'?`Mark at ${m.value}`:m.mode==='transit'?`${m.outcome?'Lowest light':'Light'} ${(100-(m.outcome?m.dip:m.hidden)).toFixed(1)}% · need ${100-d.dip}%`:m.mode==='quiet'?`Moved ${Math.round(Math.abs(p.x-m.home))} · hold ${d.hold} s`:m.mode==='wheel'?`Push ${m.status==='ready'?'?':Math.round(m.weight)+'%'} · need 100%`:m.mode==='boost'?`Speed ${Math.round(Math.hypot(p.vx,p.vy))} · turned ${Math.round(Math.abs(m.turns[0])*180/Math.PI)}°`:m.mode==='rocket'?`Fuel ${Math.round(m.fuelLeft)} t · speed ${Math.round(-p.vy)}`:m.mode==='eclipse'?(m.outcome?`Looks ${Math.round(m.cover)}% as wide`:`Moon at ${m.value}`):m.mode==='fill'?`Melted ${m.poured} of ${m.value}`:m.mode==='aim'?`Up ${Math.round(520-p.y)} · across ${Math.round(p.x-220)}`:m.mode==='decay'?`${Math.round(m.years)} million years · ${m.glowing.toFixed(1)}% glow`:m.mode==='pulse'?`Time ${m.time.toFixed(1)} s · your guess ${m.value}`:m.mode==='twin'?`Comet at ${Math.round(Math.hypot(p.x-500,p.y-320))} · moon at ${m.value}`:m.mode==='landing'?`Height ${Math.round(m.height)} · speed ${Math.round(m.outcome?.speed??p.vy)}`:m.mode==='flip'?`Gone ${Math.round(p.x-190)} · speed ${Math.round(p.vx)}`:m.mode==='rhythm'?`Inner ${m.laps[0].toFixed(2)} laps · gold ${m.laps.at(-1).toFixed(2)}`:m.mode==='window'?(m.stage?'Climbing to meet it':`Ahead by ${Math.round(m.lead)}°`.replace('Ahead',d.behind?'Behind':'Ahead')):m.mode==='ring'?`Distance ${Math.round(Math.hypot(p.x-500,p.y-320))} · keep ${d.at}`:m.mode==='escape'?`Distance ${Math.round(Math.hypot(p.x-500,p.y-320))} · edge ${d.edge}`:m.mode==='weigh'?`Gap ${Math.round(Math.abs(m.turns[1]-m.turns[0])*180/Math.PI)}°`:m.mode==='hover'?`Day ${Math.round(m.time/m.day*100)}% · drift ${Math.round((Math.abs(m.turns[0])-m.spin)*180/Math.PI)}°`:m.mode==='voyage'&&!m.stage?`Station ${d.behind?'behind':'ahead'} by ${Math.round(m.lead)}°`:m.mode==='slingshot'?`Speed ${Math.round(f.now)}`:`Distance ${Math.round(Math.hypot(m.particles[0].x-500,m.particles[0].y-320))} · target ${d.to}`;
    const waiting=(m.mode==='window'||m.mode==='voyage')&&!m.stage;
    this.$('#mission-feedback').textContent=m.status==='failed'?missionFeedback(m):m.status==='running'?(waiting?`Waiting until it is ${m.value}° ${d.behind?'behind':'ahead'}…`:m.mode==='signal'?'The signal is on its way.':({echo:'Listening for the echo.',globe:'Walking round the planet.',parallax:'Moving to the other side of the orbit.',transit:'The planet is crossing the star.',quiet:'Hold still…',wheel:'The ring is turning.',rocket:'The engine is burning.',eclipse:'The moon slides in front of the star.',fill:'Melting small worlds into the giant.',decay:'The atoms are fading.',pulse:'Listening to the beeps.',flip:m.time>m.value?'Turned round. Slowing down.':'Speeding up.',landing:m.height<=m.value?'The engine is slowing you.':'Falling.'}[m.mode])||(m.mode==='boost'&&m.pushedAt===null)&&'Waiting for the right place to push…'||'Coasting. Gravity does the work.'):m.status==='paused'?'Paused.':m.mode==='voyage'&&m.stage===1?`Time to go. Plan the first ${d.to>d.from?'push':'slow-down'}. ${this.ruleText}`:m.stage?`You arrived. Plan the second ${d.to>d.from?'push':'slow-down'}. ${this.ruleText}`:this.misses||this.nudged?`The rule: ${this.ruleText}`:'Make your best guess, then press Go. A miss shows you the rule.';
    this.$('#mission-label').textContent=label;s.setAttribute('aria-label',label.toLowerCase());this.$('#mission-value').textContent=m.value+unit;s.min=lo;s.max=hi;s.value=m.value;s.disabled=!deciding;s.setAttribute('aria-valuetext',m.value+unit);
    this.$('[data-mission-action="less"]').disabled=!deciding||m.value<=lo;this.$('[data-mission-action="more"]').disabled=!deciding||m.value>=hi;
    this.$('[data-mission-action="run"]').textContent=m.status==='running'?'Pause':m.status==='failed'?'Try again':m.status==='paused'?'Resume':['signal','echo'].includes(m.mode)?'Send':m.mode==='rocket'?'Launch':m.mode==='chase'?'Slow down':m.mode==='escape'?'Push':m.mode==='transfer'||(m.mode==='voyage'&&m.stage)?(d.to>d.from?'Push':'Slow down'):'Go';
    this.$('[data-mission-action="speed"]').textContent=this.speed+'×';this.$('[data-mission-action="speed"]').setAttribute('aria-label',`Playback speed ${this.speed}×`);
    const still=this.$('[data-mission-action="still"]');if(still){still.setAttribute('aria-pressed',String(m.still));still.disabled=m.status!=='ready';still.textContent=m.still?'Planet held still':'Hold planet still';}
  }
  dispose(){this.renderer.dispose();this.root.removeEventListener('click',this.click);document.removeEventListener('visibilitychange',this.visibility);}
}
