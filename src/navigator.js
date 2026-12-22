// Navigator missions: optional flights that are won by using a number rule. They use the same gravity as the chapters.
import {integrate,SOFT,STEP,MU,clamp} from './physics.js';
import {MISSIONS} from './navigator-data.js';
const TAU=Math.PI*2,CX=500,CY=320,DEG=180/Math.PI;
export const circle=(r,mu=MU)=>Math.sqrt(mu*r*r/(r*r+SOFT*SOFT)**1.5);
const wrap=a=>((a%TAU)+TAU)%TAU;
const orbiter=(r,angle,extra={},mu=MU)=>{const v=circle(r,mu);return {x:CX+Math.cos(angle)*r,y:CY+Math.sin(angle)*r,vx:-Math.sin(angle)*v,vy:Math.cos(angle)*v,age:0,alive:true,trail:[],group:0,...extra};};
const distance=p=>Math.hypot(p.x-CX,p.y-CY),speedOf=p=>Math.hypot(p.vx,p.vy);
const outward=p=>(p.x-CX)*p.vx+(p.y-CY)*p.vy;
function push(p,amount){const v=speedOf(p);p.vx+=p.vx/v*amount;p.vy+=p.vy/v*amount;}
// Speed needed at `from` so that the path just reaches `to` on the far side (energy and spin stay the same on the way).
export function transferSpeed(from,to){
  const pot=r=>-MU/Math.sqrt(r*r+SOFT*SOFT);
  return Math.sqrt(2*(pot(to)-pot(from))/(1-(from/to)**2));
}
// The time and the turn (in degrees) of a coast from one distance to the other.
export function transferTrip(from,to){
  const p=orbiter(from,0),up=to>from;push(p,transferSpeed(from,to)-circle(from));let time=0;
  do{integrate(p,[{x:CX,y:CY,mu:MU}],STEP);time+=STEP;}while(time<60&&(time<.2||(up?outward(p)>0:outward(p)<0)));
  return {time,turn:wrap(Math.atan2(p.y-CY,p.x-CX))*DEG};
}
// Missions whose particles depend on the choice, so the board shows it before the start.
const PREVIEW=['rhythm','slingshot','ring','weigh','hover','balance','light','signal'];
export const lapTime=(r,mu=MU)=>TAU*r/circle(r,mu);
export class Mission{
  constructor(index){
    this.definition=MISSIONS[index];if(!this.definition)throw Error('Unknown mission');
    this.index=index;this.flight=true;this.level={kind:'mission',centers:[]};this.fields=[];this.gates=[];this.ghost=[];this.value=this.definition.start;this.still=false;this.reset();
  }
  get mode(){return this.definition.mode;}
  get sources(){return this.mode==='balance'?[]:[this.star];}
  reset(){
    const d=this.definition;
    this.star={x:CX,y:CY,mu:MU,type:'star'};this.time=0;this.status='ready';this.stage=0;this.progress=0;this.outcome=null;this.previousGap=undefined;this.event=null;this.beat=null;this.fuel=d.tank??0;this.meet=null;
    if(d.mode==='rhythm')this.particles=[...d.moons.map(r=>orbiter(r,0,{tag:null})),orbiter(this.value,0,{group:1})];
    else if(d.mode==='transfer')this.particles=[orbiter(d.from,0)];
    else if(d.mode==='window'||d.mode==='voyage')this.particles=[orbiter(d.from,0),orbiter(d.to,(d.behind?-1:1)*d.lead0/DEG,{group:1})];
    else if(d.mode==='ring')this.particles=[orbiter(d.at,0,{vx:0,vy:this.value}),orbiter(d.near,0,{group:1})];
    else if(d.mode==='escape')this.particles=[orbiter(d.at,0)];
    else if(d.mode==='weigh'){this.star.mu=MU*d.mass/100;this.particles=[orbiter(d.at,0,{group:1},this.star.mu),orbiter(d.at,0,{source:{...this.star,mu:MU*this.value/100}},MU*this.value/100)];}
    else if(d.mode==='hover')this.particles=[orbiter(this.value,0),orbiter(d.near,0,{group:1})];
    else if(d.mode==='comet')this.particles=[orbiter(d.far,0,{vx:0,vy:transferSpeed(d.far,d.near)})];
    else if(d.mode==='clock')this.particles=d.moons.map((r,i)=>orbiter(r,0,{group:i}));
    else if(d.mode==='light')this.particles=[orbiter(this.value,0)];
    else if(d.mode==='chase')this.particles=[orbiter(d.at,0),orbiter(d.at,d.lead0/DEG,{group:1})];
    else if(d.mode==='signal'){const a=this.value/DEG;this.particles=[{x:CX,y:CY,vx:Math.cos(a)*d.speed,vy:Math.sin(a)*d.speed,source:{x:CX,y:CY,mu:0},age:0,alive:true,trail:[],group:0},orbiter(d.at,0,{group:1})];}
    else if(d.mode==='balance'){
      // The two stars turn round the pin. Only the true balance point leaves them with no drift.
      const total=d.masses[0]+d.masses[1],w=circle(d.apart,total)/d.apart,star=(x,mu,group)=>({x:CX+x,y:CY,vx:0,vy:x*w,mu,age:0,alive:true,trail:[],group});
      this.particles=[star(-this.value,d.masses[0],1),star(d.apart-this.value,d.masses[1],0)];this.pairTurn=0;this.drift=0;this.pairAngle=0;
    }
    else{this.star={x:d.planet.x,y:d.planet.y,vx:this.still?0:d.planet.vx,vy:0,mu:d.planet.mu,type:'star'};this.particles=[{x:d.probe.x,y:CY+this.value,vx:d.probe.vx,vy:0,age:0,alive:true,trail:[],group:0}];}
    this.startSpeed=speedOf(this.particles[0]);this.turns=this.particles.map(()=>0);this.angles=this.particles.map(p=>Math.atan2(p.y-CY,p.x-CX));this.paths=this.particles.map(()=>[]);this.pathClock=0;this.stageTime=0;this.nearest=Infinity;
  }
  get range(){const d=this.definition;return d.mode==='transfer'||(d.mode==='voyage'&&this.stage)?[0,Math.floor(this.fuel)]:[d.min,d.max];}
  setValue(v){
    if(!['ready','choose'].includes(this.status)||!Number.isFinite(v))return false;
    const [lo,hi]=this.range,d=this.definition;this.value=clamp(Math.round(v),lo,hi);
    if(this.status==='ready'&&PREVIEW.includes(d.mode))this.reset();
    return true;
  }
  setStill(still){if(this.status!=='ready'||this.mode!=='slingshot')return false;this.still=!!still;this.reset();return true;}
  // Numbers the player can read before choosing.
  get facts(){
    const d=this.definition,p=this.particles[0];
    if(d.mode==='transfer'||(d.mode==='voyage'&&this.stage)){const second=d.mode==='voyage'?this.stage>1:!!this.stage, r=second?d.to:d.from;return {now:Math.round(speedOf(p)),circle:Math.round(circle(second?distance(p):r)),need:second?Math.round(circle(d.to)):Math.round(transferSpeed(d.from,d.to)),ratio:transferSpeed(d.from,d.to)/circle(d.from),fuel:this.fuel};}
    if(d.mode==='window'||d.mode==='voyage'){const trip=this.trip??=transferTrip(d.from,d.to);return {time:trip.time,rate:circle(d.to)/d.to*DEG,lead:this.lead};}
    if(d.mode==='slingshot')return {start:this.startSpeed,now:this.farSpeed,planet:Math.abs(this.star.vx)};
    if(d.mode==='ring')return {near:Math.round(circle(d.near)),times:Math.round(d.at/d.near)};
    if(d.mode==='escape')return {now:Math.round(circle(d.at)),ratio:Math.sqrt(2*MU/Math.sqrt(d.at**2+SOFT**2))/circle(d.at)};
    if(d.mode==='weigh')return {normal:lapTime(d.at),here:lapTime(d.at,MU*d.mass/100)};
    if(d.mode==='hover')return {lap:lapTime(d.near),day:this.day};
    if(d.mode==='comet')return {speed:Math.round(transferSpeed(d.far,d.near)),times:Math.round(d.far/d.near)};
    if(d.mode==='clock')return {speed:Math.round(circle(d.moons[0])),rates:d.moons.map(r=>circle(r)/r*DEG)};
    if(d.mode==='signal')return {rate:circle(d.at)/d.at*DEG,time:d.at/d.speed};
    if(d.mode==='chase')return {share:Math.round(d.lead0/3.6)};
    if(d.mode==='balance')return {parts:Math.round((d.masses[0]+d.masses[1])/d.masses[1])};
    return {};
  }
  // Probe speed once it is as far from the planet as it began. Seen from the planet, that speed never changes; only its direction does.
  get farSpeed(){
    const p=this.particles[0],u=this.star.vx,vx=p.vx-u,v=Math.hypot(vx,p.vy),v0=Math.abs(this.definition.probe.vx-u);
    return Math.hypot(u+vx/v*v0,p.vy/v*v0);
  }
  // How far the target is ahead of the craft, or behind it when `behind` is set (the target is then the faster one).
  get lead(){return this.mode==='window'||this.mode==='voyage'?wrap((this.angles[1]-this.angles[0])*(this.definition.behind?-1:1))*DEG:null;}
  get day(){return lapTime(this.definition.day);}
  // The choice being made now: missions with several steps rename it as they go.
  get choice(){const c=this.definition.choices?.[this.stage];return {label:c?.label??this.definition.label,unit:c?.unit??this.definition.unit};}
  get laps(){return this.turns.map(t=>Math.abs(t)/TAU);}
  start(){
    if(this.status==='paused'){this.status='running';return true;}
    if(!['ready','choose'].includes(this.status))return false;
    const d0=this.definition;
    if(this.mode==='transfer'||(this.mode==='voyage'&&this.stage))this.burn();
    if(this.mode==='voyage'&&!this.stage)this.picks=[this.value];
    if(this.mode==='escape'){push(this.particles[0],this.value);this.event='push';}
    if(this.mode==='chase'){push(this.particles[0],transferSpeed(d0.at,d0.at*(1-this.value/100))-circle(d0.at));this.event='push';}
    this.status='running';return true;
  }
  burn(){
    const d=this.definition,sign=d.to>d.from?1:-1;if(d.mode==='voyage')this.picks[this.stage]=this.value;else if(!this.stage)this.firstPush=this.value;this.fuel-=this.value;push(this.particles[0],sign*this.value);
    this.stage++;this.stageTime=0;this.low=Infinity;this.high=0;this.event='push';
  }
  finish(won,outcome){this.status=won?'won':'failed';this.outcome=outcome;if(won)this.progress=1;else this.ghost=this.paths.map(path=>path.map(p=>[...p]));this.event=won?'win':'lost';}
  step(dt=STEP){
    if(this.status!=='running'||!(dt>0)||dt>.1)return;
    const d=this.definition;this.time+=dt;this.stageTime+=dt;
    if(d.mode==='slingshot')this.star.x+=this.star.vx*dt;
    if(d.mode==='balance'){const pull=this.particles.map(({x,y,mu})=>({x,y,mu}));this.particles[0].source=pull[1];this.particles[1].source=pull[0];}
    this.particles.forEach((p,i)=>{
      integrate(p,p.source?[p.source]:this.sources,dt);const a=Math.atan2(p.y-CY,p.x-CX),before=Math.floor(Math.abs(this.turns[i])/TAU);
      this.turns[i]+=Math.atan2(Math.sin(a-this.angles[i]),Math.cos(a-this.angles[i]));this.angles[i]=a;
      if(d.mode==='rhythm'&&Math.floor(Math.abs(this.turns[i])/TAU)>before)this.beat={i,time:this.time};
    });
    this[d.mode]();
    this.pathClock+=dt;if(this.pathClock>=1/25){this.pathClock=0;this.particles.forEach((p,i)=>{p.trail.push([p.x,p.y]);if(p.trail.length>130)p.trail.shift();this.paths[i].push([p.x,p.y]);if(this.paths[i].length>900)this.paths[i].shift();});}
    if(this.status==='running'&&this.time>90)this.finish(false,{kind:'slow'});
  }
  rhythm(){
    const d=this.definition,last=this.particles.length-1,goal=d.goldLaps||1;this.progress=Math.min(1,this.laps[last]/goal);
    if(this.laps[last]>=goal){const laps=this.laps[0];this.finish(Math.abs(laps-d.laps)<=d.tolerance,{kind:'laps',laps});}
  }
  transfer(){
    const d=this.definition,p=this.particles[0],r=distance(p),up=d.to>d.from;
    this.low=Math.min(this.low,r);this.high=Math.max(this.high,r);
    if(r<30){this.finish(false,{kind:'crash'});return;}
    if(r>560){this.finish(false,{kind:'away'});return;}
    if(this.stage===1){
      this.progress=.5*clamp((r-d.from)/(d.to-d.from),0,1);
      if(this.stageTime>.3&&(up?outward(p)<=0:outward(p)>=0)){
        if(Math.abs(r-d.to)>d.tolerance){this.finish(false,{kind:'reach',reached:r});return;}
        this.arrival=speedOf(p);this.status='choose';this.event='choose';this.value=clamp(this.value,...this.range);
        this.turnMark=Math.abs(this.turns[0]);
      }
    }else{
      const turned=Math.abs(this.turns[0])-this.turnMark;this.progress=.5+.5*clamp(turned/TAU,0,1);
      if(turned>=TAU)this.finish(Math.max(Math.abs(this.low-d.to),Math.abs(this.high-d.to))<=d.tolerance*1.4,{kind:'round',low:this.low,high:this.high,fuel:this.fuel});
    }
  }
  window(){
    const d=this.definition,p=this.particles[0],s=this.particles[1],up=d.to>d.from;
    if(this.stage===0){
      const gap=this.lead-this.value;
      if((this.previousGap??gap)>0&&gap<=0&&gap>-20){
        if(d.mode==='voyage'){this.stage=1;this.status='choose';this.event='choose';this.value=clamp(this.saved?.[1]??d.pushStart,...this.range);return;}
        push(p,transferSpeed(d.from,d.to)-circle(d.from));this.stage=1;this.stageTime=0;this.event='push';}
      this.previousGap=gap;return;
    }
    this.progress=clamp((distance(p)-d.from)/(d.to-d.from),0,.99);
    if(this.stageTime>.3&&(up?outward(p)<=0:outward(p)>=0)){
      const miss=wrap(Math.atan2(p.y-CY,p.x-CX)-Math.atan2(s.y-CY,s.x-CX)+Math.PI)*DEG-180;
      push(p,circle(d.to)-speedOf(p));this.finish(Math.abs(miss)<=d.tolerance,{kind:'meet',miss});
    }
  }
  // Fly half a lap: a round path ends at the distance it began.
  ring(){
    const d=this.definition,p=this.particles[0],r=distance(p);this.progress=clamp(Math.abs(this.turns[0])/Math.PI,0,.99);
    if(r<30){this.finish(false,{kind:'crash'});return;}
    if(r>620){this.finish(false,{kind:'off',reached:r});return;}
    if(Math.abs(this.turns[0])>=Math.PI)this.finish(Math.abs(r-d.at)<=d.tolerance,{kind:'off',reached:r});
  }
  escape(){
    const d=this.definition,p=this.particles[0],r=distance(p);this.progress=clamp((r-d.at)/(d.edge-d.at),0,.99);
    const spare=speedOf(p)**2/2-MU/Math.sqrt(r*r+SOFT*SOFT);
    if(this.stageTime>.3&&outward(p)<=0){this.finish(false,{kind:'bound',reached:r});return;}
    if(r>=d.edge){
      const least=Math.sqrt(2*MU/Math.sqrt(d.at**2+SOFT**2))-circle(d.at),extra=this.value-Math.ceil(least);
      this.finish(spare>=0&&extra<=d.tolerance,spare<0?{kind:'bound',reached:r}:{kind:'left',extra});
    }
  }
  // Both moons start together. One circles the real star, the other a star of the weight you chose.
  weigh(){
    const d=this.definition,real=Math.abs(this.turns[0]);this.progress=Math.min(1,real/TAU);
    if(real>=TAU){const gap=(Math.abs(this.turns[1])-real)*DEG;this.finish(Math.abs(gap)<=d.tolerance,{kind:'gap',gap});}
  }
  hover(){
    const d=this.definition;this.progress=Math.min(1,this.time/this.day);
    if(this.time>=this.day){const drift=(Math.abs(this.turns[0])-TAU)*DEG;this.finish(Math.abs(drift)<=d.tolerance,{kind:'drift',drift});}
  }
  get spin(){return this.time/this.day*TAU;}
  // Three choices: when to leave, the push to climb, and the push to stay beside the station.
  voyage(){
    const d=this.definition,p=this.particles[0],s=this.particles[1],r=distance(p),up=d.to>d.from;
    if(this.stage===0){this.window();return;}
    if(r<30){this.finish(false,{kind:'crash'});return;}
    if(r>560){this.finish(false,{kind:'away'});return;}
    this.low=Math.min(this.low,r);this.high=Math.max(this.high,r);
    if(this.stage===2){
      this.progress=.3+.4*clamp((r-d.from)/(d.to-d.from),0,1);
      if(this.stageTime>.3&&(up?outward(p)<=0:outward(p)>=0)){
        if(Math.abs(r-d.to)>d.reach){this.finish(false,{kind:'reach',reached:r});return;}
        const miss=wrap(Math.atan2(p.y-CY,p.x-CX)-Math.atan2(s.y-CY,s.x-CX)+Math.PI)*DEG-180;
        if(Math.abs(miss)>d.tolerance){this.finish(false,{kind:'meet',miss});return;}
        this.meet=miss;this.status='choose';this.event='choose';this.value=clamp(this.saved?.[2]??this.value,...this.range);this.turnMark=Math.abs(this.turns[0]);
      }
    }else{
      const turned=Math.abs(this.turns[0])-this.turnMark;this.progress=.7+.3*clamp(turned/TAU,0,1);
      if(turned>=TAU)this.finish(Math.max(Math.abs(this.low-d.to),Math.abs(this.high-d.to))<=d.reach*1.7,{kind:'round',low:this.low,high:this.high,fuel:this.fuel});
    }
  }
  // The nearest point is where the comet stops coming in.
  comet(){
    const d=this.definition,p=this.particles[0];this.progress=clamp((d.far-distance(p))/(d.far-d.near),0,.99);
    if(this.stageTime>.3&&outward(p)>=0){const speed=speedOf(p);this.finish(Math.abs(speed-this.value)<=d.tolerance,{kind:'camera',speed});}
  }
  // One moon: the time of a lap. Two moons: the time until the quick one laps the slow one.
  clock(){
    const d=this.definition,turned=Math.abs(this.turns[0])-Math.abs(this.turns[1]||0);this.progress=clamp(turned/TAU,0,.99);
    if(turned>=TAU)this.finish(Math.abs(this.time-this.value)<=d.tolerance,{kind:'time',time:this.time});
  }
  get warmth(){const d=this.definition,r=distance(this.particles[0]);return d.bright*(d.warm/r)**2*100;}
  light(){const d=this.definition;this.progress=clamp(Math.abs(this.turns[0])/TAU*4,0,.99);if(Math.abs(this.turns[0])>=TAU/4)this.finish(Math.abs(this.warmth-100)<=d.tolerance,{kind:'light',percent:this.warmth});}
  signal(){
    const d=this.definition,r=distance(this.particles[0]);this.progress=clamp(r/d.at,0,.99);
    if(r>=d.at){const miss=this.value-Math.abs(this.turns[1])*DEG;this.finish(Math.abs(miss)<=d.tolerance,{kind:'signal',miss});}
  }
  // Drop inside, go round once, and come back to the same ring.
  chase(){
    const d=this.definition;this.progress=clamp(Math.abs(this.turns[0])/TAU,0,.99);
    if(distance(this.particles[0])<30){this.finish(false,{kind:'crash'});return;}
    if(Math.abs(this.turns[0])>=TAU){const miss=(Math.abs(this.turns[0])-Math.abs(this.turns[1]))*DEG-d.lead0;this.finish(Math.abs(miss)<=d.tolerance,{kind:'chase',miss});}
  }
  balance(){
    const d=this.definition,[a,b]=this.particles,total=a.mu+b.mu,angle=Math.atan2(b.y-a.y,b.x-a.x);
    this.pairTurn+=Math.atan2(Math.sin(angle-this.pairAngle),Math.cos(angle-this.pairAngle));this.pairAngle=angle;this.progress=clamp(Math.abs(this.pairTurn)/TAU,0,.99);
    this.drift=Math.hypot((a.x*a.mu+b.x*b.mu)/total-CX,(a.y*a.mu+b.y*b.mu)/total-CY);
    if(this.drift>150||Math.abs(this.pairTurn)>=TAU){const off=this.value-d.apart*b.mu/total;this.finish(Math.abs(off)<=d.tolerance,{kind:'pin',off,drift:this.drift});}
  }
  slingshot(){
    const d=this.definition,p=this.particles[0],r=Math.hypot(p.x-this.star.x,p.y-this.star.y);this.nearest=Math.min(this.nearest,r);
    if(r<d.planet.size){this.finish(false,{kind:'crash'});return;}
    const speed=this.farSpeed;this.progress=clamp((speed-this.startSpeed)/(d.goal-this.startSpeed),0,.99);
    if(this.stageTime>1&&r>d.leave&&(p.x-this.star.x)*(p.vx-this.star.vx)+(p.y-this.star.y)*p.vy>0)this.finish(!this.still&&(d.brake?speed<=d.goal:speed>=d.goal),{kind:'speed',speed,still:this.still});
  }
  retry(){const ghost=this.paths.map(path=>path.map(p=>[...p]));if(this.mode==='transfer'&&this.firstPush!==undefined)this.value=this.firstPush;
    if(this.mode==='voyage'&&this.picks){this.saved=[...this.picks];this.value=this.picks[0];}
    this.reset();this.ghost=ghost;}
}
