// Native 3D scenes for the headset: every chapter is built from its own game state, never from a picture of the page.
// Each builder adds geometry to a Geo list and can answer "what did this pointer ray touch?".
import {makeBoard,planePoint,rayHit,sheetDepth,dot} from './xr-math.js';
import {MU} from './physics.js';
import {abundance} from './life.js';

export const CYAN=[.5,.93,.84],CORAL=[1,.52,.42],GOLD=[.94,.79,.49],WHITE=[.93,.94,1],GREEN=[.56,.96,.58],BLUE=[.45,.66,1],VIOLET=[.72,.55,1];
const TAU=Math.PI*2,noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];

// Geometry lists for one frame: back (far sky, no depth), tris (solid, depth-tested), lines and points (glowing).
export class Geo{
  constructor(){this.back=[];this.tris=[];this.spheres=[];this.lines=[];this.points=[];}
  // A lit solid ball (diameter in metres), optionally with a soft glow around it.
  sphere(p,c,size,glow=0){this.spheres.push([...p,...c.slice(0,3),1,-size]);if(glow)this.points.push([...p,...c.slice(0,3),glow,size*2.4]);}
  line(a,b,c1,c2=c1){this.lines.push([...a,...c1,0],[...b,...c2,0]);}
  point(p,c,size){this.points.push([...p,...c,size]);}
  tri(a,b,c,col,col2=col,col3=col){this.tris.push([...a,...col,0],[...b,...col2,0],[...c,...col3,0]);}
  quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
  path(points,c,fade=false){for(let i=1;i<points.length;i++){const k=fade?i/points.length:1;this.line(points[i-1],points[i],[...c.slice(0,3),c[3]*(fade?(i-1)/points.length:1)],[...c.slice(0,3),c[3]*k]);}}
}

// A flat world rectangle (vb = the game's own coordinates) laid out as a table in front of the player.
export function makeTable(anchor,vb,{width=1.2,distance=1,drop=.28,tilt=.38}={}){
  const t=makeBoard(anchor.pos,anchor.fwd,{width,distance,drop,tilt});t.height=width*vb.height/vb.width;t.vb=vb;return t;
}
export function tablePoint(t,x,y,d=0){const vb=t.vb;return planePoint(t,((x-vb.x)/vb.width-.5)*t.width,(.5-(y-vb.y)/vb.height)*t.height,d);}
export function tableHit(t,origin,dir){
  const h=rayHit(t,origin,dir);if(!h)return null;const vb=t.vb,x=vb.x+(h.u/t.width+.5)*vb.width,y=vb.y+(.5-h.v/t.height)*vb.height;
  return {...h,x,y,onBoard:x>=vb.x&&x<=vb.x+vb.width&&y>=vb.y&&y<=vb.y+vb.height};
}
function tableFrame(g,t,col=[.02,.03,.07,.92]){
  const c=(u,v)=>planePoint(t,u,v,-.12),hw=t.width/2+.025,hh=t.height/2+.025;
  g.quad(c(-hw,hh),c(hw,hh),c(hw,-hh),c(-hw,-hh),col);
  const e=[c(-hw,hh),c(hw,hh),c(hw,-hh),c(-hw,-hh)];for(let k=0;k<4;k++)g.line(e[k],e[(k+1)%4],[...GOLD,.3]);
}
function sheet(g,t,depth,{cols=24,rows=16,col=[.45,.55,.9,.26]}={}){
  const vb=t.vb,P=(x,y)=>tablePoint(t,x,y,depth(x,y));
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){const y=vb.y+j*vb.height/rows;g.line(P(vb.x+i*vb.width/cols,y),P(vb.x+(i+1)*vb.width/cols,y),col);}
  for(let i=0;i<=cols;i++)for(let j=0;j<rows;j++){const x=vb.x+i*vb.width/cols;g.line(P(x,vb.y+j*vb.height/rows),P(x,vb.y+(j+1)*vb.height/rows),col);}
}
const ringOn=(g,P,x,y,r,c,seg=40,lift=.004)=>{for(let k=0;k<seg;k++){const a0=k/seg*TAU,a1=(k+1)/seg*TAU;g.line(P(x+Math.cos(a0)*r,y+Math.sin(a0)*r,lift),P(x+Math.cos(a1)*r,y+Math.sin(a1)*r,lift),c);}};

// ---------- Gravity as a landscape: a nearly level sheet at table height; every mass sinks a deep funnel into it.
export const FUNNEL=3.0;
export function gravityTable(anchor,vb,width=1.15){return makeTable(anchor,vb,{width,distance:1.05+(vb.height>vb.width*.8?.1:0),drop:.3,tilt:1.05});}
export const funnelDepth=sources=>(x,y)=>sheetDepth(sources,x,y,MU)*FUNNEL;
// Where a ray meets the curved sheet (not just its flat plane), so a grab lands on what the player sees.
export function surfaceHit(t,origin,dir,depth){
  const flat=tableHit(t,origin,dir);if(!flat)return null;
  const vb=t.vb,rel=p=>sub(p,t.center),toXY=p=>{const r=rel(p);return [vb.x+(dot(r,t.right)/t.width+.5)*vb.width,vb.y+(.5-dot(r,t.up)/t.height)*vb.height];};
  const above=s=>{const p=add(origin,mul(dir,s)),[x,y]=toXY(p);return dot(rel(p),t.normal)-depth(x,y);};
  // March along the ray to the first place it dips below the sheet, then refine.
  let a=0,fa=above(0);if(fa<=0)return flat;const end=flat.t+1.2,step=.01;
  for(let s=step;s<=end;s+=step){const fs=above(s);if(fs<=0){let lo=a,hi=s;for(let k=0;k<20;k++){const m=(lo+hi)/2;if(above(m)>0)lo=m;else hi=m;}const p=add(origin,mul(dir,hi)),[x,y]=toXY(p);return {...flat,point:p,t:hi,x,y,onBoard:x>=vb.x&&x<=vb.x+vb.width&&y>=vb.y&&y<=vb.y+vb.height};}a=s;fa=fs;}
  return flat;
}
export function funnel(g,t,depth,{cols=30,rows=20,tint=[.3,.5,1]}={}){
  const vb=t.vb,V=[];
  for(let j=0;j<=rows;j++){V[j]=[];for(let i=0;i<=cols;i++){const x=vb.x+i*vb.width/cols,y=vb.y+j*vb.height/rows,d=depth(x,y),deep=Math.min(1,-d/.2),edge=Math.min(1,Math.min(i,cols-i,j,rows-j)/2.5);
    V[j][i]={p:tablePoint(t,x,y,d),q:tablePoint(t,x,y,d+.002),c:[.03+tint[0]*.25*deep,.05+tint[1]*.3*deep,.12+tint[2]*.35*deep,.62*edge],l:[.35+.5*deep,.5+.4*deep,.95,(.2+.45*deep)*edge]};}}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=V[j][i],b=V[j][i+1],c=V[j+1][i+1],d=V[j+1][i];g.tri(a.p,b.p,c.p,a.c,b.c,c.c);g.tri(a.p,c.p,d.p,a.c,c.c,d.c);}
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++)g.line(V[j][i].q,V[j][i+1].q,V[j][i].l,V[j][i+1].l);
  for(let i=0;i<=cols;i++)for(let j=0;j<rows;j++)g.line(V[j][i].q,V[j+1][i].q,V[j][i].l,V[j+1][i].l);
}

// ---------- Flights (chapters 6–11): a star sinks the sheet; grab your world and pull to set its launch.
export function flightTable(anchor,model){
  const wide=['escape','flyby'].includes(model.definition.mode);
  return gravityTable(anchor,wide?{x:0,y:-180,width:1000,height:1000}:{x:0,y:0,width:1000,height:640},wide?.95:1.15);
}
export const flightDepth=model=>funnelDepth([model.star]);
export function flightScene(g,t,model,{time,aim}){
  const star=model.star,hole=star.type==='black-hole',depth=flightDepth(model),P=(x,y,l=0)=>tablePoint(t,x,y,depth(x,y)+l);
  funnel(g,t,depth,{rows:t.vb.height>700?30:20,tint:hole?[.7,.4,1]:[.3,.5,1]});
  const pulse=.5+.5*Math.sin(time/300);
  if(hole){g.sphere(P(500,320,.05),[.02,.01,.04],.08);ringOn(g,P,500,320,star.captureRadius||70,[...VIOLET,.6+.3*pulse],48,.03);ringOn(g,P,500,320,(star.captureRadius||70)*.7,[...VIOLET,.4],40,.05);g.point(P(500,320,.05),[...VIOLET,.45],.3);}
  else{g.sphere(P(500,320,.07),[1,.84,.5],.12);g.point(P(500,320,.07),[1,.7,.35,.5],.4);}
  for(const gate of model.gates){ringOn(g,P,gate.x,gate.y,gate.r||30,[...(gate.passed?GREEN:GOLD),.95],32,.03);g.line(P(gate.x,gate.y,.03),P(gate.x,gate.y,.16),[...(gate.passed?GREEN:GOLD),.7],[...GOLD,0]);}
  model.paths.forEach((path,i)=>g.path(path.slice(-160).map(([x,y])=>P(x,y,.03)),[...(model.definition.mode==='race'&&i===0?GOLD:GREEN),.8],true));
  if(model.status==='ready'&&model.definition.mode!=='race'){
    const p=model.particles[0];
    const pred=model.predict(p,8);for(let i=1;i<pred.length;i+=2)g.line(P(...pred[i-1],.03),P(...pred[i],.03),[...WHITE,.5]);
    const end=[p.x+p.vx/.45,p.y+p.vy/.45];g.line(P(p.x,p.y,.04),P(...end,.04),[...GOLD,.95]);
    const a=Math.atan2(p.vy,p.vx);for(const s of [-1,1])g.line(P(...end,.04),P(end[0]-Math.cos(a+s*.5)*22,end[1]-Math.sin(a+s*.5)*22,.04),[...GOLD,.95]);
    ringOn(g,P,p.x,p.y,30+pulse*6,[...GOLD,aim?.9:.55],28,.035);
  }
  model.particles.forEach((p,i)=>{if(p.alive===false)return;g.sphere(P(p.x,p.y,.032),model.definition.mode==='race'&&i===0?GOLD:CYAN,.05,.35);
    if(model.definition.mode==='race'&&model.status==='ready')ringOn(g,P,p.x,p.y,28+pulse*6,[...(model.bet?GOLD:WHITE),.8],28,.035);});
  if(model.status==='running'){const done=Math.min(1,model.progress||0);for(let k=0;k<Math.round(48*done);k++){const a0=-Math.PI/2+k/48*TAU,a1=a0+TAU/48;g.line(P(500+Math.cos(a0)*62,320+Math.sin(a0)*62,.09),P(500+Math.cos(a1)*62,320+Math.sin(a1)*62,.09),[...GREEN,.95]);}}
}
// Pointer actions on a flight: grab the world (or choose a lap bet), pull to set the launch, let go to fly.
export class FlightHands{
  constructor(){this.drag=null;}
  press(view,x,y){
    const g=view.model;if(g.status!=='ready')return false;
    const near=g.particles.findIndex(p=>Math.hypot(p.x-x,p.y-y)<45);if(near<0)return false;
    view.sound?.unlock?.();
    if(g.definition.mode==='race'){g.tag(near);view.refresh();return false;}
    this.drag={x,y,vx:g.particles[0].vx,vy:g.particles[0].vy};return true;
  }
  move(view,x,y){if(!this.drag)return;view.model.vectorLaunch((x-this.drag.x)*.45,(y-this.drag.y)*.45);view.refresh();}
  release(view){const d=this.drag;this.drag=null;if(!d)return;const p=view.model.particles[0];if(Math.hypot(p.vx-d.vx,p.vy-d.vy)>.5)view.launch();view.refresh();}
}

// ---------- Creation (chapters 12–17): the solar system floats around the player at room scale.
export function makeDisc(anchor){
  const f=anchor.fwd,right=[-f[2],0,f[0]],center=[anchor.pos[0]+f[0]*1.15,anchor.pos[1]-.4,anchor.pos[2]+f[2]*1.15];
  return {center,right,toward:mul(f,-1),scale:.6/330,normal:[0,1,0],up:mul(f,-1)};
}
export const discPoint=(d,x,y,h=0)=>add(add(add(d.center,mul(d.right,(x-500)*d.scale)),mul(d.toward,(y-320)*d.scale)),[0,h,0]);
export function discHit(d,origin,dir){
  if(Math.abs(dir[1])<1e-6)return null;const t=(d.center[1]-origin[1])/dir[1];if(t<=0||t>20)return null;
  const p=add(origin,mul(dir,t)),rel=sub(p,d.center),x=500+dot(rel,d.right)/d.scale,y=320+dot(rel,d.toward)/d.scale;
  return {t,point:p,x,y,onBoard:Math.hypot(x-500,y-320)<=360};
}
const planetColor=p=>p.lifeAge>0?GREEN:p.gas>.5?[.95,.72,.45]:p.mass&&p.waterMass/p.mass>=.25?BLUE:[.85,.5,.38];
export function genesisScene(g,d,model,view,{time}){
  const P=(x,y,h=0)=>discPoint(d,x,y,h),orbit=(r,c,seg=72,h=0)=>{for(let k=0;k<seg;k++){const a0=k/seg*TAU,a1=a0+TAU/seg;g.line(P(500+Math.cos(a0)*r,320+Math.sin(a0)*r,h),P(500+Math.cos(a1)*r,320+Math.sin(a1)*r,h),c);}};
  for(let r=60;r<=330;r+=45)orbit(r,[.45,.55,.9,.12]);
  const zone=model.spec?.zone;if(zone&&model.core.mass>=250)for(let r=zone[0];r<=zone[1];r+=6)orbit(r,[...GREEN,.1],72,.001);
  const m=model.core.mass,lit=m>=250,size=.035+Math.min(1,m/1000)*.1;
  g.sphere(P(500,320,.07),lit?[1,.86,.55]:[.75,.5,.38],size*1.3);g.point(P(500,320,.07),lit?[1,.7,.35,.45]:[.6,.4,.3,.25],size*3);
  if(lit)g.line(P(500,320,0),P(500,320,.06),[...GOLD,.35]);
  for(const p of model.dust)g.point(P(p.x,p.y,.02+noise(p.x)*.03),[.8,.7,.55,.55],.012+Math.min(.02,p.mass*.0006));
  for(const p of model.belt)g.point(P(p.x,p.y,.04),[.75,.75,.8,.7],.009);
  for(const f of model.fields||[])g.point(P(f.x,f.y,.05),[...(f.type==='repel'||f.mu<0?CORAL:CYAN),.8],.07);
  const sel=view?.selected;
  for(const p of model.planets){
    const r=Math.hypot(p.x-500,p.y-320),h=.06,c=planetColor(p),s=.03+Math.min(.04,p.mass*.0006);
    orbit(r,[...c,.18]);g.line(P(p.x,p.y,0),P(p.x,p.y,h),[...c,.3]);
    g.sphere(P(p.x,p.y,h),c,s*1.4);g.point(P(p.x,p.y,h),[...c,.18],s*2.6);
    if(p.ringMass)for(let k=0;k<32;k++){const a0=k/32*TAU,a1=a0+TAU/32,q=(a)=>add(P(p.x,p.y,h),[Math.cos(a)*s*.9,Math.sin(a)*s*.25,Math.sin(a)*s*.9]);g.line(q(a0),q(a1),[.9,.85,.7,.7]);}
    if(p.id===sel)for(let k=0;k<24;k++){const a0=k/24*TAU,a1=a0+TAU/24;g.line(add(P(p.x,p.y,h),[Math.cos(a0)*s*1.5,0,Math.sin(a0)*s*1.5]),add(P(p.x,p.y,h),[Math.cos(a1)*s*1.5,0,Math.sin(a1)*s*1.5]),[...WHITE,.9]);}
  }
  for(const moon of model.moons)g.sphere(P(moon.x,moon.y,.06),[.8,.82,.9],.018);
  for(const c of model.comets){const dx=c.x-500,dy=c.y-320,l=Math.hypot(dx,dy)||1;g.point(P(c.x,c.y,.06),[...WHITE,1],.02);g.line(P(c.x,c.y,.06),P(c.x+dx/l*45,c.y+dy/l*45,.06),[...CYAN,.8],[...CYAN,0]);}
  const f=model.formation;if(f){const b=f.body,h=.06,grow=Math.min(1,b.mass/f.target);
    for(const q of f.fragments||[])g.point(P(b.x+q.x,b.y+q.y,h),[.85,.72,.55,.7],.01);
    g.sphere(P(b.x,b.y,h),[.85,.7,.5],.02+grow*.035);g.point(P(b.x,b.y,h),[...GOLD,.4*grow],.08);
    for(let k=0;k<Math.round(32*grow);k++){const a0=k/32*TAU,a1=a0+TAU/32;g.line(add(P(b.x,b.y,h),[Math.cos(a0)*.05,0,Math.sin(a0)*.05]),add(P(b.x,b.y,h),[Math.cos(a1)*.05,0,Math.sin(a1)*.05]),[...GOLD,.9]);}}
  const pulse=.5+.5*Math.sin(time/320);if(model.status==='paused')orbit(345+pulse*6,[...GOLD,.25]);
}
export function genesisPress(view,x,y){
  const g=view.model;view.sound?.unlock?.();
  if(view.tool==='attract'||view.tool==='repel'||view.tool==='paint'){if(!g.setForce(x,y,view.tool))view.toast?.('Intervention used. Rewind, or let natural gravity work.');else g.status='running';view.refresh();return;}
  const bodies=[g.core,...g.planets,...g.moons].filter(b=>b.mass>0).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  if(bodies[0]&&Math.hypot(bodies[0].x-x,bodies[0].y-y)<40){view.selected=bodies[0].id;view.refresh();}
}

// ---------- Living worlds (chapters 18–29): a diorama of upland, coast and shallows with living populations.
const LW=720,LH=440,REGIONS=[{x:220,y:280},{x:225,y:90},{x:600,y:245}];
export function lifeTable(anchor){return makeTable(anchor,{x:0,y:0,width:LW,height:LH},{width:1.2,distance:1.08,drop:.34,tilt:.95});}
const peaks=Array.from({length:7},(_,i)=>({x:i*82+30,y:60+noise(i+9)*40,h:.05+noise(i+3)*.05}));
function ground(scene,x,y,phase){
  const h=scene.habitatAt(x,y);
  if(h===2)return {h,z:-.008+Math.sin(x*.03+phase*.8+y*.02)*.003};
  if(h===1){let z=.018;for(const p of peaks){const d=Math.hypot(x-p.x,(y-p.y)*1.6);z=Math.max(z,p.h*(1-d/95));}return {h,z};}
  return {h,z:.008+noise(Math.floor(x/30)*7+Math.floor(y/30))*.004};
}
export function lifeScene(g,t,world,view,{time}){
  const scene=view.scene,phase=scene.phase||0,sel=view.selected,P=(x,y,l=0)=>tablePoint(t,x,y,l);
  const effects=world.environmentEffects||{},wet=world.effectiveDrought||0,living=world.total('producer',0)>0,cold=world.temperature?.(world.habitats?.[1])<.4;
  const base=[wet>.45?[.35,.29,.21]:living?[.14,.3,.23]:[.21,.25,.23],[.17,.24,.27],[.11,.39,.44]];
  const cols=40,rows=24,grid=[];
  for(let j=0;j<=rows;j++){grid[j]=[];for(let i=0;i<=cols;i++){const x=i*LW/cols,y=j*LH/rows,gr=ground(scene,x,y,phase);let c=base[gr.h];
    if(gr.h===1&&gr.z>.05)c=cold&&gr.z>.075?[.85,.9,.95]:[.27,.38,.41];if(gr.h===sel)c=c.map(v=>Math.min(1,v*1.35+.04));grid[j][i]={z:gr.z*1.9,c};}}
  const cw=t.width/cols,ch=t.height/rows,L=[-.5,.55,.67];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const v=grid[j][i],zx=(grid[j][Math.min(cols,i+1)].z-grid[j][Math.max(0,i-1)].z)/(2*cw),zy=(grid[Math.max(0,j-1)][i].z-grid[Math.min(rows,j+1)][i].z)/(2*ch),nl=Math.hypot(zx,zy,1),lit=.5+.6*Math.max(0,(-zx*L[0]-zy*L[1]+L[2])/nl);
    v.p=P(i*LW/cols,j*LH/rows,v.z);v.c=[...v.c.map(q=>Math.min(1,q*lit)),1];}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];g.tri(a.p,b.p,c.p,a.c,b.c,c.c);g.tri(a.p,c.p,d.p,a.c,c.c,d.c);}
  // Shoreline, the selected habitat's beacon, and the migration corridor.
  for(let k=0;k<44;k++){const y0=k*LH/44,y1=(k+1)*LH/44,sx=y=>y<175?470-y/175*20:450+(y-175)/265*70;g.line(P(sx(y0),y0,.012),P(sx(y1),y1,.012),[.76,.86,.73,.5]);}
  const r=REGIONS[sel]||REGIONS[0],pulse=.5+.5*Math.sin(time/300),top=ground(scene,r.x,r.y,phase).z*1.9;
  g.line(P(r.x,r.y,top),P(r.x,r.y,top+.12),[...GOLD,.8],[...GOLD,0]);ringOn(g,(x,y,l)=>P(x,y,ground(scene,x,y,phase).z*1.9+l),r.x,r.y,38+pulse*8,[...GOLD,.8],32,.01);
  if(world.corridor)for(let k=0;k<20;k+=2){const q=s=>{const a=1-s;return [a*a*225+2*a*s*290+s*s*500,a*a*110+2*a*s*270+s*s*260];};const [x0,y0]=q(k/20),[x1,y1]=q((k+1)/20);g.line(P(x0,y0,.03),P(x1,y1,.03),[.84,.85,.63,.6]);}
  for(const pl of scene.pulses||[]){const rr=REGIONS[pl.h];if(rr)ringOn(g,(x,y,l)=>P(x,y,.03+l),rr.x,rr.y,30+pl.age*80,[...(pl.kind==='loss'?CORAL:GREEN),.9*(1-pl.age/1.6)],36,0);}
  // Populations: plants stand on the ground; grazers and predators wander.
  const alive=world.populations.filter(p=>abundance(p)>0),limit=Math.max(1,Math.floor(240/Math.max(1,alive.length)));
  for(const p of alive){const n=abundance(p),count=Math.min(Math.ceil(n),limit,p.role==='producer'?52:20,Math.max(1,Math.ceil(Math.sqrt(n)*(p.role==='producer'?2.1:1.6))));
    for(let i=0;i<count;i++){const seed=p.id*97+i*13,b=scene.point(p.habitat,seed),sp=p.role==='predator'?1.1:.5,move=p.role==='producer'?0:1,x=b.x+Math.sin(phase*sp+seed)*16*move,y=b.y+Math.cos(phase*sp*.8+seed)*9*move,z=Math.max(0,ground(scene,x,y,phase).z*1.9);
      if(p.role==='producer'){const hgt=.012+noise(seed+9)*.014,c=p.habitat===2?[.48,.83,.79]:[.51,.8,.63];g.line(P(x,y,z),P(x,y,z+hgt),[.35,.55,.3,.9]);g.sphere(P(x,y,z+hgt),c,.014);}
      else if(p.role==='predator')g.sphere(P(x,y,z+.012),CORAL,.022);
      else g.sphere(P(x,y,z+.01),[.96,.9,.7],.017);}
  }
  (world.societies||[]).forEach((s,i)=>{const rr=REGIONS[i?0:1],n=Math.min(12,Math.max(2,Math.round(Math.sqrt(s.population||100)/3)));for(let k=0;k<n;k++){const x=rr.x+30+Math.cos(k*2.4)*(8+k*2.2),y=rr.y+20+Math.sin(k*2.4)*(6+k*1.6),z=ground(scene,x,y,phase).z*1.9;g.point(P(x,y,z+.012),[...GOLD,.9],.014);}});
  void effects;
}

// ---------- Starting page: a star and its worlds hang in front of you.
export function homeScene(g,anchor,{time}){
  const f=anchor.fwd,right=[-f[2],0,f[0]],c=[anchor.pos[0]+f[0]*2.6,anchor.pos[1]+.05,anchor.pos[2]+f[2]*2.6];
  g.point(c,[1,.86,.55,1],.28);g.point(c,[1,.7,.35,.3],.8);
  [[.55,.5,CYAN,.06],[.85,.33,CORAL,.07],[1.2,.22,GREEN,.05],[1.6,.15,BLUE,.08]].forEach(([r,w,col,s],i)=>{
    const tilt=.25+i*.07,at=a=>add(c,add(mul(right,Math.cos(a)*r),add([0,Math.sin(a)*r*tilt,0],mul(f,Math.sin(a)*r*.6))));
    for(let k=0;k<64;k++)g.line(at(k/64*TAU),at((k+1)/64*TAU),[...col,.16]);
    const a=time/1000*w+i*1.7;for(let k=0;k<18;k++)g.line(at(a-k*.04),at(a-(k+1)*.04),[...col,.6*(1-k/18)],[...col,.6*(1-(k+1)/18)]);g.point(at(a),[...col,1],s);
  });
}

// ---------- Chapter map: every chapter is a star in the sky around you, joined by your journey's path.
export function mapStars(anchor,count){
  const f=anchor.fwd,right=[-f[2],0,f[0]],out=[],arcs=[[0,11,-.22,2.3],[11,17,.18,2.5],[17,count,.58,2.7]];
  for(const [a,b,height,dist] of arcs){const n=b-a;for(let i=a;i<b;i++){const k=n===1?0:(i-a)/(n-1),ang=(k-.5)*(n>8?2.1:1.4);
    out.push(add(anchor.pos,add(mul(right,Math.sin(ang)*dist),add([0,height+Math.cos(ang*2.2)*.04,0],mul(f,Math.cos(ang)*dist)))));}}
  return out;
}
export function mapScene(g,stars,cards,{time,hovered}){
  const pulse=.5+.5*Math.sin(time/280);
  for(let i=1;i<stars.length;i++){const done=cards[i-1]?.done;g.line(stars[i-1],stars[i],done?[...GOLD,.45]:[.6,.65,.9,.14]);}
  stars.forEach((p,i)=>{const c=cards[i];if(!c)return;const hot=hovered===i;
    if(c.done){g.point(p,[...GOLD,1],hot?.12:.09);g.point(p,[1,.75,.4,.25],.22);}
    else if(c.current){g.point(p,[...WHITE,1],.1+pulse*.03);g.point(p,[...CYAN,.35],.3+pulse*.08);}
    else if(c.available){g.point(p,[...CYAN,1],hot?.11:.08);}
    else g.point(p,[.45,.5,.65,.6],.045);
    if(hot)g.point(p,[...WHITE,.5],.26);
  });
}
// Which star a ray points at (within about 3 degrees).
export function pickStar(stars,origin,dir){
  const dl=Math.hypot(...dir)||1;dir=dir.map(v=>v/dl);let best=-1,bestAng=.055;
  stars.forEach((p,i)=>{const v=sub(p,origin),l=Math.hypot(...v),cos=dot(v,dir)/l,ang=Math.acos(Math.min(1,cos));if(ang<bestAng){bestAng=ang;best=i;}});
  return best;
}
