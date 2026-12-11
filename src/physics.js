export const W = 1000, H = 640, STEP = 1 / 120, MU = 1000000, SOFT = 14;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function acceleration(x, y, sources) {
  let ax = 0, ay = 0;
  for (const s of sources) {
    const dx = s.x - x, dy = s.y - y;
    const d2 = dx * dx + dy * dy + SOFT * SOFT;
    const force = s.mu / (d2 * Math.sqrt(d2));
    ax += dx * force; ay += dy * force;
  }
  return [ax, ay];
}

export function integrate(p, sources, dt) {
  const [ax, ay] = acceleration(p.x, p.y, sources);
  p.x += p.vx * dt + .5 * ax * dt * dt;
  p.y += p.vy * dt + .5 * ay * dt * dt;
  const [bx, by] = acceleration(p.x, p.y, sources);
  p.vx += .5 * (ax + bx) * dt;
  p.vy += .5 * (ay + by) * dt;
  p.age += dt;
}

export function orbitState(p, source, radius, tolerance = .2, radialRange = [.7,1.35]) {
  if (!source || source.mu <= 0) return false;
  const dx = p.x - source.x, dy = p.y - source.y;
  const r = Math.hypot(dx, dy), v2 = p.vx ** 2 + p.vy ** 2;
  const energy = v2 / 2 - source.mu / Math.max(r, 1);
  const h = dx * p.vy - dy * p.vx;
  const eccentricity = Math.sqrt(Math.max(0, 1 + 2 * energy * h * h / source.mu ** 2));
  return energy < 0 && eccentricity < tolerance && r > radius * radialRange[0] && r < radius * radialRange[1];
}

// Explains why orbitState is false. Diagnostic only: it never changes success criteria.
export function orbitIssue(p, source, radius, tolerance = .2, radialRange = [.7,1.35]) {
  if (!source || source.mu <= 0) return 'unbound';
  const dx = p.x - source.x, dy = p.y - source.y;
  const r = Math.hypot(dx, dy), v2 = p.vx ** 2 + p.vy ** 2;
  const energy = v2 / 2 - source.mu / Math.max(r, 1);
  if (energy >= 0) return 'unbound';
  const h = dx * p.vy - dy * p.vx;
  const eccentricity = Math.sqrt(Math.max(0, 1 + 2 * energy * h * h / source.mu ** 2));
  if (eccentricity >= tolerance) return 'stretched';
  if (r <= radius * radialRange[0]) return 'close';
  if (r >= radius * radialRange[1]) return 'far';
  return null;
}

function orbiter(cx, cy, r, angle, mass = 1, group = 0) {
  const speed = Math.sqrt(MU * mass * r * r / (r * r + SOFT * SOFT) ** 1.5);
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r,
    vx: -Math.sin(angle) * speed, vy: Math.cos(angle) * speed, radius: r, group, age: 0, trail: [], alive: true };
}

export const levels = [
  { name: 'Genesis', category: 'LEARN 01 · ATTRACTION', kind: 'orbit', budget: 30, hold: 2, time: Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:100,strengthMax:100,tolerance:.45,radialRange:[.6,1.6],
    description: 'A tiny pull. Your first orbit.', objective: 'Place a well. Watch one balanced orbit for 2 seconds.',
    instruction: 'Tap the glowing target, then tap Run. Attract pulls the particle toward the well. No finger holding is needed.',
    hint: 'Tap the gold target or Place on target, then Run. The strength is already correct. There is no time limit.',
    centers: [{x: 500, y: 320}], solution: [{x:500,y:320,strength:100,type:'attract'}],
    particles: () => [orbiter(500, 320, 175, -.7)] },
  { name: 'First Light', category: 'LEARN 02 · STRENGTH', kind: 'orbit', budget:35, hold:3, time:Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:75,strengthMax:150,strengthGoal:[110,150],tolerance:.45,radialRange:[.6,1.6],
    initialFields:[{x:500,y:320,type:'attract',strength:100}],
    description: 'A stronger pull, one small adjustment.', objective: 'Raise strength into 110–150%. Balance two paths for 3s.',
    instruction: 'The well is already placed. Tap + to reach the green strength range, then Run. Try 125%. Pause whenever you want.',
    hint: 'Tap + five times for 125%, then Run. Any value from 110% to 150% is accepted. No time limit or finger holding.',
    centers: [{x:500,y:320}], solution: [{x:500,y:320,strength:125,type:'attract'}],
    particles: () => [orbiter(500,320,140,0,1.25),orbiter(500,320,220,2.6,1.25)] },
  { name: 'Attraction', category: 'LEARN 03 · RECEIVERS', kind: 'delivery', budget:30, required:5, time:Infinity,
    practice:true,maxFields:1,tools:['attract'],strengthMin:75,strengthMax:140,
    description: 'Bend a stream into a waiting receiver.', objective: 'Guide 5 particles into the gold receiver.',
    instruction: 'The emitter sends particles. The gold receiver collects them. Place Attract on the gold target, then Run.',
    hint: 'Tap the gold target or Place on target. Use 100% strength. The dotted path previews the stream; the gold ring receives it.',
    centers: [{x:650,y:200}], receiver: {x:825,y:240,r:60}, solution: [{x:650,y:200,strength:100,type:'attract'}], particles: () => [] },
  { name: 'Escape', category: 'LEARN 04 · REPULSION', kind: 'escape', budget:40, time:90,maxFields:1,tools:['attract','repel'],
    description: 'Sometimes, a push changes everything.', objective: 'Push the particle through the golden escape gate.',
    instruction: 'A fixed star holds this particle. Use Repel behind it to send it beyond the star’s reach.',
    hint: 'Put a repulsion field at (480, 380), below and behind the particle. Use 100% strength, then Run.',
    centers: [{x:480,y:380}], fixed: [{x:300,y:320,mu:MU*.6,type:'star'}], gate: {x:920,y:320,h:500},
    solution: [{x:480,y:380,strength:100,type:'repel'}], particles: () => [orbiter(300,320,240,0,.6)] },
  { name: 'Balance', category: 'LEARN 05 · COMBINED FIELDS', kind: 'orbit', budget:50, hold:5, tolerance:.5,time:120,maxFields:2,tools:['attract','repel'],
    description: 'Bring two small systems together.', objective: 'Keep both systems balanced together for 5 seconds.',
    instruction: 'Create a well at the centre of each pair. The two systems influence each other; tune gently.',
    hint: 'Tap both gold targets with Attract at 100%. Each system needs its own well. Two wells reserve 40 energy; deleting a well refunds it.',
    centers: [{x:175,y:320},{x:825,y:320}], solution: [{x:175,y:320,strength:100,type:'attract'},{x:825,y:320,strength:100,type:'attract'}],
    particles: () => [orbiter(175,320,55,0),orbiter(175,320,85,2.8),orbiter(825,320,55,3.14,1,1),orbiter(825,320,85,5.9,1,1)] }
];

export class Simulation {
  constructor(level = 0) { this.reset(level); }
  reset(level) {
    this.index = level;
    this.sandbox = level === -1;
    this.level = this.sandbox ? { name:'Sandbox',kind:'sandbox',budget:999,time:Infinity,centers:[] } : levels[level];
    this.fields = []; this.particles = this.sandbox ? [orbiter(500,320,150,0),orbiter(500,320,220,2)] : this.level.particles();
    if (this.sandbox) this.fields.push({id:1,x:500,y:320,type:'attract',strength:100,mu:MU});
    this.nextId = 2; this.time = 0; this.held = 0; this.collected = 0; this.lost = 0;this.recoveries=0;this.recovered=false;
    this.spawnClock = 0; this.status = 'ready'; this.progress = 0; this.stable = 0; this.event = null; this.unsettled = 0; this.issue = null;
    for(const f of this.level.initialFields||[])this.addField(f.x,f.y,f.type,f.strength);
  }
  get sources() { return [...(this.level.fixed || []), ...this.fields]; }
  get spent() { return this.fields.reduce((sum,f) => sum + this.cost(f.type, f.strength),0); }
  cost(type,strength=100) { return (type==='repel'?30:20) * strength / 100; }
  addField(x,y,type='attract',strength=100) {
    if(![x,y,strength].every(Number.isFinite)||!['attract','repel'].includes(type))return null;
    if(this.level.tools&&!this.level.tools.includes(type))return null;
    strength=clamp(strength,this.level.strengthMin||30,this.level.strengthMax||180);
    if (this.fields.length >= (this.sandbox?8:this.level.maxFields||3) || (!this.sandbox && this.spent + this.cost(type,strength) > this.level.budget+.001)) return null;
    const f = {id:this.nextId++,x:clamp(x,30,W-30),y:clamp(y,30,H-30),type,strength,mu:MU*strength/100*(type==='repel'?-1:1)};
    this.fields.push(f); return f;
  }
  setStrength(field,strength) {
    if(!field||!this.fields.includes(field)||!Number.isFinite(strength))return field?.strength??100;
    const available = this.level.budget - this.spent + this.cost(field.type,field.strength);
    const upper = this.sandbox ? 180 : Math.min(this.level.strengthMax||180, available / (field.type==='repel'?30:20)*100);
    field.strength = clamp(strength,this.level.strengthMin||30,upper);
    field.mu = MU * field.strength / 100 * (field.type==='repel'?-1:1);
    return field.strength;
  }
  spawn(x,y,vx=0,vy=70) {
    if(![x,y,vx,vy].every(Number.isFinite))return;
    if (this.particles.filter(p=>p.alive).length >= 150) return;
    this.particles.push({x,y,vx,vy,age:0,alive:true,trail:[],radius:150,group:0});
  }
  step(dt=STEP) {
    if (this.status !== 'running'||!Number.isFinite(dt)||dt<=0||dt>.1) return;
    this.time += dt;
    if (this.level.kind === 'delivery') {
      this.spawnClock -= dt;
      if (this.spawnClock <= 0) { this.spawn(70,400,120,0); this.spawnClock += .42; }
    }
    const sources = this.sources;
    for (const p of this.particles) {
      if (!p.alive) continue;
      const oldX = p.x;
      integrate(p,sources,dt);
      const receiver = this.level.receiver;
      if (receiver && Math.hypot(p.x-receiver.x,p.y-receiver.y)<receiver.r) {
        p.alive=false; this.collected++; this.event='collect'; continue;
      }
      const gate = this.level.gate;
      if (gate && oldX < gate.x && p.x >= gate.x && Math.abs(p.y-gate.y)<gate.h/2) { this.win(); return; }
      if (p.x < -80 || p.x > W+80 || p.y < -80 || p.y > H+80 || sources.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<12 && s.mu>0)) {
        p.alive=false; this.lost++; this.event='lost';
      }
    }
    if (this.level.kind === 'orbit') {
      let good = 0;
      for (const p of this.particles) {
        const c = this.level.centers[p.group];
        const primary = this.fields.filter(f=>f.mu>0).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
        const range=this.level.strengthGoal;
        const tuned=!range||(primary&&primary.strength>=range[0]&&primary.strength<=range[1]);
        p.primary = primary || null;
        p.issue = !p.alive ? null : !tuned ? 'strength' : orbitIssue(p,primary,p.radius,this.level.tolerance,this.level.radialRange);
        if (p.alive && tuned && orbitState(p,primary,p.radius,this.level.tolerance,this.level.radialRange)) good++;
      }
      this.unsettled = good === this.particles.length ? 0 : this.unsettled + dt;
      this.issue = this.particles.find(p=>p.issue)?.issue || null;
      this.stable = good;
      this.held = good === this.particles.length ? this.held + dt : 0;
      this.progress = this.held / this.level.hold;
      if (this.progress >= 1) this.win();
      if (!this.particles.every(p=>p.alive)) {
        if(this.level.practice){this.recover();return;}
        this.status='failed';
      }
    } else if (this.level.kind === 'delivery') {
      this.progress = this.collected / this.level.required;
      if (this.progress>=1) this.win();
      this.particles = this.particles.filter(p=>p.alive || p.age<1);
    } else if (this.level.kind === 'escape' && !this.particles.some(p=>p.alive)) this.status='failed';
    if (this.time>=this.level.time && this.status==='running') this.status='failed';
    if (this.sandbox) this.particles=this.particles.filter(p=>p.alive);
  }
  win() { this.status='won'; this.progress=1; this.event='win'; }
  recover(){
    const fields=this.fields.map(f=>({...f})),elapsed=this.time,recoveries=this.recoveries+1;
    this.reset(this.index);this.fields=fields;this.nextId=Math.max(2,...fields.map(f=>f.id+1));
    this.time=elapsed;this.recoveries=recoveries;this.recovered=true;this.status='paused';this.event='recover';
  }
  predict(p,seconds=7) {
    const copy={...p}, points=[];
    for(let i=0;i<seconds*30;i++){integrate(copy,this.sources,1/30); if(i%3===0)points.push([copy.x,copy.y]);}
    return points;
  }
}
