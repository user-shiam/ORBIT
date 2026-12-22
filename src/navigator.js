// Navigator missions: optional flights that are won by using a number rule. They use the same gravity as the chapters.
import {integrate,SOFT,STEP,MU,clamp} from './physics.js';
import {MISSIONS} from './navigator-data.js';
const TAU=Math.PI*2,CX=500,CY=320,DEG=180/Math.PI;
export const circle=(r,mu=MU)=>Math.sqrt(mu*r*r/(r*r+SOFT*SOFT)**1.5);
const wrap=a=>((a%TAU)+TAU)%TAU;
const orbiter=(r,angle,extra={})=>{const v=circle(r);return {x:CX+Math.cos(angle)*r,y:CY+Math.sin(angle)*r,vx:-Math.sin(angle)*v,vy:Math.cos(angle)*v,age:0,alive:true,trail:[],group:0,...extra};};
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
export class Mission{
  constructor(index){
    this.definition=MISSIONS[index];if(!this.definition)throw Error('Unknown mission');
    this.index=index;this.flight=true;this.level={kind:'mission',centers:[]};this.fields=[];this.gates=[];this.ghost=[];this.value=this.definition.start;this.still=false;this.reset();
  }
  get mode(){return this.definition.mode;}
  get sources(){return [this.star];}
  reset(){
    const d=this.definition;
    this.star={x:CX,y:CY,mu:MU,type:'star'};this.time=0;this.status='ready';this.stage=0;this.progress=0;this.outcome=null;this.previousGap=undefined;this.event=null;this.beat=null;this.fuel=d.tank??0;
    if(d.mode==='rhythm')this.particles=[...d.moons.map(r=>orbiter(r,0,{tag:null})),orbiter(this.value,0,{group:1})];
    else if(d.mode==='transfer')this.particles=[orbiter(d.from,0)];
    else if(d.mode==='window')this.particles=[orbiter(d.from,0),orbiter(d.to,d.lead0/DEG,{group:1})];
    else{this.star={x:d.planet.x,y:d.planet.y,vx:this.still?0:d.planet.vx,vy:0,mu:d.planet.mu,type:'star'};this.particles=[{x:d.probe.x,y:CY+this.value,vx:d.probe.vx,vy:0,age:0,alive:true,trail:[],group:0}];}
    this.startSpeed=speedOf(this.particles[0]);this.turns=this.particles.map(()=>0);this.angles=this.particles.map(p=>Math.atan2(p.y-CY,p.x-CX));this.paths=this.particles.map(()=>[]);this.pathClock=0;this.stageTime=0;this.nearest=Infinity;
  }
  get range(){const d=this.definition;return d.mode==='transfer'?[0,Math.floor(this.fuel)]:[d.min,d.max];}
  setValue(v){
    if(!['ready','choose'].includes(this.status)||!Number.isFinite(v))return false;
    const [lo,hi]=this.range,d=this.definition;this.value=clamp(Math.round(v),lo,hi);
    if(this.status==='ready'&&(d.mode==='rhythm'||d.mode==='slingshot'))this.reset();
    return true;
  }
  setStill(still){if(this.status!=='ready'||this.mode!=='slingshot')return false;this.still=!!still;this.reset();return true;}
  // Numbers the player can read before choosing.
  get facts(){
    const d=this.definition,p=this.particles[0];
    if(d.mode==='transfer'){const r=this.stage?d.to:d.from;return {now:Math.round(speedOf(p)),circle:Math.round(circle(r)),need:this.stage?Math.round(circle(d.to)):Math.round(transferSpeed(d.from,d.to)),ratio:transferSpeed(d.from,d.to)/circle(d.from),fuel:this.fuel};}
    if(d.mode==='window'){const trip=this.trip??=transferTrip(d.from,d.to);return {time:trip.time,rate:circle(d.to)/d.to*DEG,lead:this.lead};}
    if(d.mode==='slingshot')return {start:this.startSpeed,now:this.farSpeed,planet:Math.abs(this.star.vx)};
    return {};
  }
  // Probe speed once it is as far from the planet as it began. Seen from the planet, that speed never changes; only its direction does.
  get farSpeed(){
    const p=this.particles[0],u=this.star.vx,vx=p.vx-u,v=Math.hypot(vx,p.vy),v0=Math.abs(this.definition.probe.vx-u);
    return Math.hypot(u+vx/v*v0,p.vy/v*v0);
  }
  get lead(){return this.mode==='window'?wrap(this.angles[1]-this.angles[0])*DEG:null;}
  get laps(){return this.turns.map(t=>Math.abs(t)/TAU);}
  start(){
    if(this.status==='paused'){this.status='running';return true;}
    if(!['ready','choose'].includes(this.status))return false;
    if(this.mode==='transfer')this.burn();
    this.status='running';return true;
  }
  burn(){
    const d=this.definition,sign=d.to>d.from?1:-1;if(!this.stage)this.firstPush=this.value;this.fuel-=this.value;push(this.particles[0],sign*this.value);
    this.stage++;this.stageTime=0;this.low=Infinity;this.high=0;this.event='push';
  }
  finish(won,outcome){this.status=won?'won':'failed';this.outcome=outcome;if(won)this.progress=1;else this.ghost=this.paths.map(path=>path.map(p=>[...p]));this.event=won?'win':'lost';}
  step(dt=STEP){
    if(this.status!=='running'||!(dt>0)||dt>.1)return;
    const d=this.definition;this.time+=dt;this.stageTime+=dt;
    if(d.mode==='slingshot')this.star.x+=this.star.vx*dt;
    this.particles.forEach((p,i)=>{
      integrate(p,this.sources,dt);const a=Math.atan2(p.y-CY,p.x-CX),before=Math.floor(Math.abs(this.turns[i])/TAU);
      this.turns[i]+=Math.atan2(Math.sin(a-this.angles[i]),Math.cos(a-this.angles[i]));this.angles[i]=a;
      if(d.mode==='rhythm'&&Math.floor(Math.abs(this.turns[i])/TAU)>before)this.beat={i,time:this.time};
    });
    this[d.mode]();
    this.pathClock+=dt;if(this.pathClock>=1/25){this.pathClock=0;this.particles.forEach((p,i)=>{p.trail.push([p.x,p.y]);if(p.trail.length>130)p.trail.shift();this.paths[i].push([p.x,p.y]);if(this.paths[i].length>900)this.paths[i].shift();});}
    if(this.status==='running'&&this.time>90)this.finish(false,{kind:'slow'});
  }
  rhythm(){
    const d=this.definition,last=this.particles.length-1;this.progress=Math.min(1,this.laps[last]);
    if(this.laps[last]>=1){const laps=this.laps[0];this.finish(Math.abs(laps-d.laps)<=d.tolerance,{kind:'laps',laps});}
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
      if((this.previousGap??gap)>0&&gap<=0&&gap>-20){push(p,transferSpeed(d.from,d.to)-circle(d.from));this.stage=1;this.stageTime=0;this.event='push';}
      this.previousGap=gap;return;
    }
    this.progress=clamp((distance(p)-d.from)/(d.to-d.from),0,.99);
    if(this.stageTime>.3&&(up?outward(p)<=0:outward(p)>=0)){
      const miss=wrap(Math.atan2(p.y-CY,p.x-CX)-Math.atan2(s.y-CY,s.x-CX)+Math.PI)*DEG-180;
      push(p,circle(d.to)-speedOf(p));this.finish(Math.abs(miss)<=d.tolerance,{kind:'meet',miss});
    }
  }
  slingshot(){
    const d=this.definition,p=this.particles[0],r=Math.hypot(p.x-this.star.x,p.y-this.star.y);this.nearest=Math.min(this.nearest,r);
    if(r<d.planet.size){this.finish(false,{kind:'crash'});return;}
    const speed=this.farSpeed;this.progress=clamp((speed-this.startSpeed)/(d.goal-this.startSpeed),0,.99);
    if(this.stageTime>1&&r>d.leave&&(p.x-this.star.x)*(p.vx-this.star.vx)+(p.y-this.star.y)*p.vy>0)this.finish(!this.still&&speed>=d.goal,{kind:'speed',speed,still:this.still});
  }
  retry(){const ghost=this.paths.map(path=>path.map(p=>[...p]));if(this.mode==='transfer'&&this.firstPush!==undefined)this.value=this.firstPush;this.reset();this.ghost=ghost;}
}
