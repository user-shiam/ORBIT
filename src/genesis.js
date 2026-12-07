import {MU,SOFT,integrate,orbitState,clamp} from './physics.js';
import {DISCOVERIES} from './discoveries.js';

export const STAR_TYPES={
  red:{name:'Red dwarf',color:'#ff9d78',mu:MU*1.25,zone:[140,215]},
  yellow:{name:'Yellow star',color:'#ffd389',mu:MU*1.8,zone:[160,235]},
  blue:{name:'Blue giant',color:'#a9d8ff',mu:MU*2.6,zone:[205,280]}
};
const TOTAL_MASS=1600,TAU=Math.PI*2;
const circular=(mu,r)=>Math.sqrt(mu*r*r/(r*r+SOFT*SOFT)**1.5);
const finite=(...n)=>n.every(Number.isFinite);
const particle=(x,y,vx=0,vy=0,mass=0)=>({x,y,vx,vy,mass,age:0,alive:true,trail:[]});

export class Genesis {
  constructor(type='yellow',seed=7321){
    this.genesis=true;this.index=-2;this.level={kind:'genesis',name:'Genesis',centers:[]};
    this.starType=STAR_TYPES[type]?type:'yellow';this.seed=seed>>>0;this.nextId=1;
    this.name='Asteria';this.time=0;this.status='ready';this.fields=[];this.planets=[];this.moons=[];this.comets=[];this.belt=[];
    this.formation=null;this.harmony=0;this.completed=false;this.event=null;this.ignitedAt=null;this.trailClock=0;this.discovered=[];
    this.core={...particle(500,320),id:'star',kind:'celestial',bodyType:'star',name:'Asteria',mu:0};
    this.dust=Array.from({length:80},()=>{const a=this.random()*TAU,r=80+this.random()*220;return particle(500+Math.cos(a)*r,320+Math.sin(a)*r,-Math.sin(a)*15,Math.cos(a)*15,20);});
  }
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  get spec(){return STAR_TYPES[this.starType];}
  get mature(){return this.core.mass>=1000;}
  get stage(){return this.core.mass<100?'Cosmic dust':this.core.mass<250?'Energy cluster':this.core.mass<500?'Protostar':this.core.mass<1000?'Young star':this.spec.name;}
  get material(){return this.dust.reduce((n,p)=>n+p.mass,0);}
  get sources(){return [...(this.core.mass?[this.core]:[]),...this.planets,...this.fields];}
  get particles(){
    const forming=this.formation?this.formation.fragments.map(p=>({...p,x:p.x+this.formation.body.x,y:p.y+this.formation.body.y,trail:[]})):[];
    return [...this.dust,...this.planets,...this.moons,...this.comets,...this.belt,...forming];
  }
  get stability(){return this.planets.length?Math.round((this.planets.filter(p=>this.isBalanced(p)).length+this.moons.filter(m=>this.isMoonBalanced(m)).length)/(this.planets.length+this.moons.length)*100):0;}
  get phase(){
    if(this.completed)return 5;
    if(!this.mature)return 0;if(this.planets.length<4)return 1;if(this.moons.length<2)return 2;
    if(!this.belt.length||!this.planets.some(p=>p.ringMass))return 3;
    if(!this.planets.some(p=>p.surface==='habitable'))return 4;return 5;
  }
  get objective(){
    return [
      {title:'Let there be light',text:`Gather dust into a star · ${this.core.mass.toFixed(0)} / 1000 mass`,action:'gather',label:'Gather cosmic dust',progress:this.core.mass/1000},
      {title:'Worlds from dust',text:`Form four orbiting planets · ${this.planets.length} / 4`,action:'planet',label:this.formation?'Accreting material…':'Form a planet',progress:this.planets.length/4},
      {title:'A little company',text:`Grow two moons from debris · ${this.moons.length} / 2`,action:'moon',label:this.formation?'Accreting material…':'Grow a moon',progress:this.moons.length/2},
      {title:'Rings & wandering rocks',text:'Shape a planetary ring and an asteroid belt.',action:this.planets.some(p=>p.ringMass)?'belt':'ring',label:this.planets.some(p=>p.ringMass)?'Form asteroid belt':'Shape a planetary ring',progress:(Number(!!this.belt.length)+Number(this.planets.some(p=>p.ringMass)))/2},
      {title:'A world comes alive',text:this.comets.length?'Ice comet inbound. Watch it deliver water.':this.planets.some(p=>p.waterMass/p.mass>=.25)?'Oceans are settling. A biosphere needs a few seconds.':'Send an ice comet to a world in the green zone.',action:'comet',label:this.comets.length?'Comet travelling…':'Send an ice comet',progress:this.planets.some(p=>p.waterMass/p.mass>=.25)?.6:0},
      {title:this.completed?'Your living universe':'Solar harmony',text:this.completed?'Your system is saved. Keep exploring, or create another star.':this.fields.length?'Release your artificial fields, then prove five seconds of natural balance.':this.stability<85?'Orbits are drifting. Adjust speed in Inspect, or use Stabilize.':`Natural balance · ${this.harmony.toFixed(1)} / 5s · no artificial fields`,action:'release',label:'Release & prove',progress:this.completed?1:this.harmony/5}
    ][this.phase];
  }
  chooseStar(type){if(this.core.mass||!STAR_TYPES[type])return false;this.starType=type;return true;}
  gather(){if(this.mature)return false;this.fields=[{id:'gather',x:500,y:320,mu:MU*2.4,type:'attract',strength:100}];this.status='running';return true;}
  setForce(x,y,type='attract'){
    if(!finite(x,y)||!['attract','repel','vortex','paint'].includes(type))return false;
    x=clamp(x,30,970);y=clamp(y,30,610);if(!this.completed)this.harmony=0;
    if(type==='paint'){
      if(this.fields.filter(f=>f.type==='paint').length>=16)this.fields.splice(this.fields.findIndex(f=>f.type==='paint'),1);
      this.fields.push({id:'paint-'+this.nextId++,x,y,mu:MU*.08,type,ttl:8,strength:8});
      if(this.fields.filter(f=>f.type==='paint').length>=8)this.discover('artist');
    }else this.fields=[...this.fields.filter(f=>f.type==='paint'),{id:'force',x,y,type,mu:type==='repel'?-MU*.65:MU*1.8,strength:100}];
    return true;
  }
  takeMass(amount){
    if(!Number.isFinite(amount)||amount<=0||this.material+1e-6<amount)return false;
    let remaining=amount;
    for(let i=this.dust.length-1;i>=0&&remaining>0;i--){const p=this.dust[i],take=Math.min(p.mass,remaining);p.mass-=take;remaining-=take;if(p.mass<1e-6)this.dust.splice(i,1);}
    return true;
  }
  orbitRadius(zone){return {hot:105,temperate:(this.spec.zone[0]+this.spec.zone[1])/2,cold:Math.min(295,this.spec.zone[1]+35)}[zone];}
  climate(p){const r=Math.hypot(p.x-500,p.y-320);return r<this.spec.zone[0]?'hot':r>this.spec.zone[1]?'cold':'temperate';}
  discover(id){if(DISCOVERIES.some(d=>d.id===id)&&!this.discovered.includes(id))this.discovered.push(id);}
  recordDiscoveries(){for(const d of DISCOVERIES)if(d.test?.(this))this.discover(d.id);}
  movePlanet(id,zone){
    const p=this.planets.find(p=>p.id===id),r=this.orbitRadius(zone);
    if(!p||!r||this.formation||this.comets.length)return false;
    const a=Math.atan2(p.y-320,p.x-500),v=circular(this.core.mu,r),old=this.climate(p);
    p.radius=r;p.x=500+Math.cos(a)*r;p.y=320+Math.sin(a)*r;p.vx=-Math.sin(a)*v;p.vy=Math.cos(a)*v;p.trail=[];
    for(const m of this.moons.filter(m=>m.parentId===id)){m.x=p.x+m.local.x;m.y=p.y+m.local.y;}
    p.surface=this.classify(p);if(!this.completed)this.harmony=0;if(old!==zone)this.discover('architect');this.recordDiscoveries();return true;
  }
  orbitalSpeed(p){const r=Math.hypot(p.x-500,p.y-320);return r>0?Math.round(Math.hypot(p.vx,p.vy)/circular(this.core.mu,r)*100):0;}
  tunePlanet(id,delta){
    const p=this.planets.find(p=>p.id===id);
    if(!p||![-10,10].includes(delta)||this.formation||this.comets.length)return false;
    const dx=p.x-500,dy=p.y-320,r=Math.hypot(dx,dy);if(r<1)return false;
    const v=circular(this.core.mu,r),tx=-dy/r,ty=dx/r,current=p.vx*tx+p.vy*ty;
    const direction=current<0?-1:1,target=direction*clamp(Math.abs(current)+delta*v/100,v*.3,v*1.7),change=target-current;
    p.vx+=tx*change;p.vy+=ty*change;p.trail=[];if(!this.completed)this.harmony=0;return true;
  }
  release(){if(!this.mature)return false;this.fields=[];if(!this.completed)this.harmony=0;this.status='running';return true;}
  beginPlanet(zone='recommended'){
    if(zone!=='recommended'&&!this.orbitRadius(zone))return false;
    if(!this.mature||this.formation||this.planets.length>=4||!this.takeMass(60))return false;
    const slot=this.planets.length,r=zone==='recommended'?[105,190,255,280][slot]:this.orbitRadius(zone),a=slot*2.4+.3,v=circular(this.core.mu,r);
    const body={...particle(500+Math.cos(a)*r,320+Math.sin(a)*r,-Math.sin(a)*v,Math.cos(a)*v),id:'planet-'+this.nextId++,kind:'celestial',bodyType:'planet',name:['Ember','Pelago','Boreal','Zephyr'][slot],radius:r,waterMass:6,gas:slot===3?.8:.05,lifeAge:0,ringMass:0,mu:0,variant:this.random()};
    this.formation={kind:'planet',body,target:60,fragments:this.fragments(60)};this.status='running';return true;
  }
  fragments(mass){return Array.from({length:mass/5},()=>{const a=this.random()*TAU,r=15+this.random()*28;return particle(Math.cos(a)*r,Math.sin(a)*r,-Math.sin(a)*20,Math.cos(a)*20,5);});}
  get temperatePlanet(){return this.planets.find(p=>p.gas<.5&&this.temperate(p));}
  temperate(p){const r=Math.hypot(p.x-500,p.y-320);return r>=this.spec.zone[0]&&r<=this.spec.zone[1];}
  beginMoon(parentId){
    const parent=this.planets.find(p=>p.id===parentId)||this.temperatePlanet||this.planets[0];
    if(!parent||this.formation||this.moons.length>=2||!this.takeMass(20))return false;
    const r=32+this.moons.filter(m=>m.parentId===parent.id).length*12,a=this.moons.length*2.7,v=circular(parent.mu,r);
    const body={...particle(parent.x+Math.cos(a)*r,parent.y+Math.sin(a)*r),id:'moon-'+this.nextId++,kind:'celestial',bodyType:'moon',name:'Companion '+(this.moons.length+1),parentId:parent.id,radius:r,local:particle(Math.cos(a)*r,Math.sin(a)*r,-Math.sin(a)*v,Math.cos(a)*v)};
    this.formation={kind:'moon',body,target:20,fragments:this.fragments(20)};this.status='running';return true;
  }
  addRing(parentId){
    const p=this.planets.find(p=>p.id===parentId)||this.planets.at(-1);
    if(!p||p.ringMass||!this.takeMass(20))return false;p.ringMass=20;this.event='ring';return true;
  }
  addBelt(){
    if(!this.mature||this.belt.length||!this.takeMass(60))return false;
    this.belt=Array.from({length:120},()=>{const a=this.random()*TAU,r=218+this.random()*14,v=circular(this.core.mu,r);return particle(500+Math.cos(a)*r,320+Math.sin(a)*r,-Math.sin(a)*v,Math.cos(a)*v,.5);});this.event='belt';return true;
  }
  sendComet(){
    const p=this.temperatePlanet;if(!p||this.comets.length||p.waterMass/p.mass>=.25||!this.takeMass(20))return false;
    const r=Math.hypot(p.x-500,p.y-320),nx=(p.x-500)/r,ny=(p.y-320)/r;
    this.comets.push({...particle(p.x+nx*55,p.y+ny*55,p.vx-nx*70,p.vy-ny*70,20),targetId:p.id,ice:true});this.status='running';return true;
  }
  stabilize(){
    if(!this.mature)return false;this.fields=[];if(!this.completed)this.harmony=0;
    for(const p of this.planets){const a=Math.atan2(p.y-320,p.x-500),v=circular(this.core.mu,p.radius);p.x=500+Math.cos(a)*p.radius;p.y=320+Math.sin(a)*p.radius;p.vx=-Math.sin(a)*v;p.vy=Math.cos(a)*v;}
    for(const m of this.moons){const p=this.planets.find(p=>p.id===m.parentId),a=Math.atan2(m.local.y,m.local.x),v=circular(p.mu,m.radius);m.local.x=Math.cos(a)*m.radius;m.local.y=Math.sin(a)*m.radius;m.local.vx=-Math.sin(a)*v;m.local.vy=Math.cos(a)*v;}
    this.status='running';return true;
  }
  isBalanced(p){return orbitState(p,this.core,p.radius,.45,[.65,1.5]);}
  isMoonBalanced(m){const p=this.planets.find(p=>p.id===m.parentId);return !!p&&orbitState(m.local,{x:0,y:0,mu:p.mu},m.radius,.45,[.65,1.5]);}
  classify(p){
    const r=Math.hypot(p.x-500,p.y-320);
    if(p.gas>.5)return 'gas';if(r<this.spec.zone[0]*.78)return 'lava';
    if(r>this.spec.zone[1])return 'ice';
    if(r>=this.spec.zone[0]&&p.waterMass/p.mass>=.25)return p.lifeAge>=5?'habitable':'ocean';return 'rocky';
  }
  step(dt){
    if(this.status!=='running'||!finite(dt)||dt<=0||dt>.1)return;
    this.time+=dt;this.fields=this.fields.filter(f=>{if(f.ttl!==undefined)f.ttl-=dt;return f.ttl===undefined||f.ttl>0;});
    const sources=this.sources,wasMature=this.mature;
    for(const p of this.dust){
      integrate(p,sources,dt);
      if(!this.mature){p.vx*=Math.exp(-dt*.7);p.vy*=Math.exp(-dt*.7);}
      for(const f of this.fields.filter(f=>f.type==='vortex')){const dx=p.x-f.x,dy=p.y-f.y,r=Math.hypot(dx,dy)+20;p.vx-=dy/r*35*dt;p.vy+=dx/r*35*dt;}
      if(!this.mature&&Math.hypot(p.x-500,p.y-320)<23){
        this.core.mass+=p.mass;p.mass=0;
        if(this.core.mass>=500&&this.ignitedAt===null){this.ignitedAt=this.time;this.event='ignite';}
        this.core.mu=this.spec.mu*Math.min(1,this.core.mass/1000);
        if(this.mature){this.core.mass=1000;this.fields=[];this.event='star';}
      }
    }
    this.dust=this.dust.filter(p=>p.mass>0);
    if(!wasMature&&this.mature){for(const p of this.dust){const dx=p.x-500,dy=p.y-320,r=Math.max(1,Math.hypot(dx,dy)),v=circular(this.core.mu,r);p.vx=-dy/r*v;p.vy=dx/r*v;}}
    for(const p of [...this.planets,...this.belt])integrate(p,[this.core,...this.fields],dt);
    for(const m of this.moons)this.moveMoon(m,dt);
    if(this.formation){
      const f=this.formation,b=f.body;
      if(f.kind==='planet')integrate(b,[this.core],dt);else this.moveMoon(b,dt);
      for(const p of f.fragments){integrate(p,[{x:0,y:0,mu:250000}],dt);p.vx*=Math.exp(-dt*1.7);p.vy*=Math.exp(-dt*1.7);if(Math.hypot(p.x,p.y)<8){b.mass+=p.mass;p.mass=0;}}
      f.fragments=f.fragments.filter(p=>p.mass>0);
      if(!f.fragments.length){b.mu=120000*b.mass/60;if(f.kind==='planet'){b.surface=this.classify(b);this.planets.push(b);}else this.moons.push(b);this.formation=null;this.event='formed';this.recordDiscoveries();}
    }
    for(const comet of this.comets){
      const target=this.planets.find(p=>p.id===comet.targetId);integrate(comet,[this.core,target],dt);
      if(Math.hypot(comet.x-target.x,comet.y-target.y)<15){target.mass+=comet.mass;target.waterMass+=comet.mass;target.mu=120000*target.mass/60;comet.mass=0;this.event='water';}
      else if(Math.hypot(comet.x-500,comet.y-320)>1000){this.dust.push({...comet,x:500,y:100,trail:[]});comet.mass=0;}
    }
    this.comets=this.comets.filter(p=>p.mass>0);
    for(const p of this.planets){const wet=p.waterMass/p.mass>=.25;if(wet&&this.temperate(p)&&this.isBalanced(p))p.lifeAge+=dt;p.surface=this.classify(p);}
    if(this.phase===5&&this.stability>=85&&!this.fields.length){this.harmony+=dt;if(this.harmony>=5&&!this.completed){this.completed=true;this.event='complete';this.recordDiscoveries();}}else if(!this.completed)this.harmony=0;
    this.trailClock+=dt;if(this.trailClock>=1/25){this.trailClock=0;this.recordDiscoveries();for(const p of [...this.planets,...this.comets]){p.trail.push([p.x,p.y]);if(p.trail.length>80)p.trail.shift();}}
  }
  moveMoon(m,dt){const p=this.planets.find(p=>p.id===m.parentId);integrate(m.local,[{x:0,y:0,mu:p.mu}],dt);m.x=p.x+m.local.x;m.y=p.y+m.local.y;}
  massBalance(){return this.core.mass+this.material+this.planets.reduce((n,p)=>n+p.mass+p.ringMass,0)+this.moons.reduce((n,p)=>n+p.mass,0)+this.belt.reduce((n,p)=>n+p.mass,0)+this.comets.reduce((n,p)=>n+p.mass,0)+(this.formation?this.formation.body.mass+this.formation.fragments.reduce((n,p)=>n+p.mass,0):0);}
  snapshot(){const keys=['starType','seed','nextId','name','time','core','dust','planets','moons','comets','belt','formation','harmony','completed','ignitedAt','discovered'];return {version:1,...Object.fromEntries(keys.map(k=>[k,structuredClone(this[k])]))};}
  static restore(data){
    if(!data||data.version!==1||!STAR_TYPES[data.starType])return null;
    function valid(value,depth=0){if(depth>9)return false;if(typeof value==='number')return Number.isFinite(value);if(Array.isArray(value))return value.length<=300&&value.every(v=>valid(v,depth+1));if(value&&typeof value==='object')return Object.keys(value).length<35&&Object.entries(value).every(([k,v])=>!['__proto__','constructor','prototype'].includes(k)&&valid(v,depth+1));return value===null||typeof value==='string'||typeof value==='boolean';}
    if(!valid(data))return null;
    try{
      const g=new Genesis(data.starType);for(const key of Object.keys(g.snapshot()))if(key!=='version'){if(data[key]===undefined){if(key!=='discovered')return null;}else g[key]=structuredClone(data[key]);}
      if(!Array.isArray(g.discovered)||g.discovered.some(id=>!DISCOVERIES.some(d=>d.id===id)))return null;g.discovered=[...new Set(g.discovered)];
      if(!Array.isArray(g.planets)||g.planets.length>4||g.moons.length>2||g.core.mass<0||g.core.mass>1000||Math.abs(g.massBalance()-TOTAL_MASS)>.01)return null;
      const bodies=[g.core,...g.dust,...g.planets,...g.moons,...g.comets,...g.belt,...(g.formation?[g.formation.body,...g.formation.fragments]:[])];
      if(bodies.some(p=>![p.x,p.y,p.vx,p.vy,p.mass].every(Number.isFinite)||Math.abs(p.x)>100000||Math.abs(p.y)>100000||Math.abs(p.vx)>1000000||Math.abs(p.vy)>1000000||p.mass<0||p.mass>1600))return null;
      if(g.planets.some(p=>!finite(p.waterMass,p.gas,p.radius,p.mu)||p.waterMass<0||p.waterMass>p.mass||p.gas<0||p.gas>1||p.radius<30||p.radius>500))return null;
      if(!finite(g.time,g.harmony,g.nextId)||g.time<0||g.harmony<0||g.nextId<1)return null;
      if(g.moons.some(m=>!g.planets.some(p=>p.id===m.parentId)))return null;
      if(g.comets.some(c=>!g.planets.some(p=>p.id===c.targetId)))return null;
      if(g.completed&&(!g.mature||g.planets.length!==4||g.moons.length!==2||!g.belt.length||!g.planets.some(p=>p.ringMass)||!g.planets.some(p=>p.lifeAge>=5)||g.harmony<5))return null;
      g.status='paused';g.fields=[];if(!g.completed)g.harmony=0;g.recordDiscoveries();return g;
    }catch{return null;}
  }
}
