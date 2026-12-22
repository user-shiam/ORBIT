import {integrate,SOFT,clamp,STEP} from './physics.js';
import {FLIGHT_LEVELS} from './flight-data.js';
import {orbitAnalysis} from './orbit-analysis.js';
const TAU=Math.PI*2;
export const BETS=[2,3,4];
export const circleSpeed=(r,mu)=>Math.sqrt(mu*r*r/(r*r+SOFT*SOFT)**1.5);
const body=(r,mu,angle=0)=>{const v=circleSpeed(r,mu);return {x:500+Math.cos(angle)*r,y:320+Math.sin(angle)*r,vx:-Math.sin(angle)*v,vy:Math.cos(angle)*v,age:0,alive:true,trail:[],radius:r,group:0};};
export class FlightLesson{
  constructor(index){this.index=index;this.flight=true;this.definition=FLIGHT_LEVELS[index-5];if(!this.definition)throw Error('Unknown flight lesson');this.ghost=[];this.reset();}
  reset(){
    const d=this.definition;this.level={...d,centers:[]};this.star={x:500,y:320,mu:d.mu,type:'star'};this.fields=[];
    this.particles=d.mode==='race'?[body(110,d.mu),{...body(230,d.mu,Math.PI),group:1}]:[body(d.radius,d.mu)];
    this.time=0;this.status='ready';this.progress=0;this.failure=null;this.event=null;this.turns=this.particles.map(()=>0);this.previousAngles=this.particles.map(p=>Math.atan2(p.y-320,p.x-500));this.pathClock=0;this.paths=this.particles.map(()=>[]);this.bet=null;this.innerGate=false;this.outerGate=false;
    this.closestDistance=Infinity;this.star.type=d.mode==='flyby'?'black-hole':'star';this.star.captureRadius=d.captureRadius;
    this.speed=d.startSpeed;this.angle=d.mode==='flyby'?0:Math.PI/2;if(d.mode==='flyby'){Object.assign(this.particles[0],{x:100,y:140});this.previousAngles[0]=Math.atan2(-180,-400);}if(d.mode!=='race')this.setLaunch(this.speed,this.angle);
  }
  get sources(){return [this.star];}
  get gates(){return this.definition.mode==='flyby'?[{...this.definition.exit,passed:this.status==='won'}]:this.definition.mode==='ellipse'?[{x:410,y:320,r:25,passed:this.innerGate},{x:690,y:320,r:25,passed:this.outerGate}]:[];}
  get analysis(){return orbitAnalysis(this.particles[0],this.star);}
  // Launch speed compared with the speed of a circular orbit at the starting distance.
  get speedRatio(){return this.speed/circleSpeed(this.definition.radius,this.definition.mu);}
  setLaunch(speed,angle=this.angle){
    if(this.status!=='ready'||this.definition.mode==='race'||![speed,angle].every(Number.isFinite))return false;
    this.speed=clamp(speed,0,160);this.angle=angle;this.particles[0].vx=Math.cos(angle)*this.speed;this.particles[0].vy=Math.sin(angle)*this.speed;return true;
  }
  vectorLaunch(vx,vy){if(![vx,vy].every(Number.isFinite))return false;return this.setLaunch(Math.hypot(vx,vy),Math.atan2(vy,vx));}
  setBet(laps){if(this.status!=='ready'||!BETS.includes(laps)||this.definition.mode!=='race')return false;this.bet=laps;return true;}
  // Without bet buttons (the 3D view), choosing a world steps through the bets.
  tag(index){return !!this.particles[index]&&this.setBet(BETS[(BETS.indexOf(this.bet)+1)%BETS.length]);}
  start(){if(this.status==='failed'||this.status==='won')return false;if(this.definition.mode==='race'&&this.bet===null)return false;this.status='running';return true;}
  fail(reason){this.status='failed';this.failure=reason;this.ghost=this.paths.map(path=>path.map(p=>[...p]));this.event='lost';}
  step(dt=STEP){
    if(this.status!=='running'||!Number.isFinite(dt)||dt<=0||dt>.1)return;this.time+=dt;
    for(let i=0;i<this.particles.length;i++){
      const p=this.particles[i];integrate(p,this.sources,dt);const angle=Math.atan2(p.y-320,p.x-500),change=Math.atan2(Math.sin(angle-this.previousAngles[i]),Math.cos(angle-this.previousAngles[i]));this.turns[i]+=change;this.previousAngles[i]=angle;
      const a=orbitAnalysis(p,this.star),travel=Math.abs(this.turns[i]),d=this.definition;
      if(d.mode==='flyby'){
        this.closestDistance=Math.min(this.closestDistance,a.distance);
        if(a.distance<=d.captureRadius){this.fail('captured');return;}
        this.progress=Math.min(.95,Math.max(0,(p.x-100)/735));
        if(a.bound===false&&Math.hypot(p.x-d.exit.x,p.y-d.exit.y)<=d.exit.r){this.win();return;}
        if(a.distance>620){this.fail('missed-exit');return;}
      }
      if(d.mode==='escape'&&a.distance>=430&&!a.bound){this.win();return;}
      if(d.mode==='ellipse'){
        if(travel>.5&&Math.hypot(p.x-410,p.y-320)<25)this.innerGate=true;
        if(this.innerGate&&travel>5&&Math.hypot(p.x-690,p.y-320)<25)this.outerGate=true;
        this.progress=(Number(this.innerGate)+Number(this.outerGate))/2;if(this.outerGate&&a.bound){this.win();return;}
      }
      if(d.mode==='orbit'){
        this.progress=Math.min(1,travel/TAU);
        if(a.distance<55){this.fail('close-pass');return;}
        if(travel>=TAU){if(a.bound&&a.eccentricity<.32)this.win();else this.fail('stretched');return;}
      }
      if(d.mode==='race'){
        // The outer world sets the length of the race; count the inner world's laps when it finishes.
        if(i===1){this.progress=Math.min(1,travel/TAU);if(travel>=TAU){if(this.bet===Math.round(Math.abs(this.turns[0])/TAU))this.win();else this.fail('wrong-bet');return;}}
      }
      if(a.distance<20){this.fail('impact');return;}if(a.distance>620){this.fail('escape');return;}
      if(d.mode==='escape')this.progress=Math.min(.99,Math.max(0,(a.distance-d.radius)/(430-d.radius)));
      if(d.mode==='escape'&&travel>TAU){this.fail('still-bound');return;}
      if(d.mode==='ellipse'&&travel>TAU*1.25&&!this.outerGate){this.fail('missed-gate');return;}
    }
    this.pathClock+=dt;if(this.pathClock>=1/25){this.pathClock=0;for(let i=0;i<this.particles.length;i++){const p=this.particles[i];p.trail.push([p.x,p.y]);if(p.trail.length>130)p.trail.shift();this.paths[i].push([p.x,p.y]);if(this.paths[i].length>900)this.paths[i].shift();}}
    if(this.time>70&&this.status==='running')this.fail('try-another');
  }
  win(){this.status='won';this.progress=1;this.event='win';}
  retry(){const ghost=this.paths.map(path=>path.map(p=>[...p])),speed=this.speed,angle=this.angle,bet=this.bet;this.reset();this.ghost=ghost;if(this.definition.mode==='race')this.bet=bet;else this.setLaunch(speed,angle);}
  demonstrate(){this.retry();if(this.definition.mode==='race')this.setBet(this.definition.solutionBet);else this.setLaunch(this.definition.solutionSpeed,['escape','flyby'].includes(this.definition.mode)?0:Math.PI/2);this.start();}
  predict(p,seconds=12){const copy={...p},points=[];for(let i=0;i<seconds*120;i++){integrate(copy,this.sources,STEP);if(i%12===0)points.push([copy.x,copy.y]);if(Math.hypot(copy.x-500,copy.y-320)<(this.definition.captureRadius||20)||Math.hypot(copy.x-500,copy.y-320)>650)break;}return points;}
}
