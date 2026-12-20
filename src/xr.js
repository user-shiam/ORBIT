// Immersive ORBIT for WebXR headsets and glasses (VR, or AR passthrough where offered).
// Every chapter is a real 3D scene built from its own game state: the gravity board, flights over a sinking sheet,
// a room-scale solar system, a living diorama, and a sky of chapter stars. Controls are 3D buttons on a console
// in front of you; a caption sign says what to do. The page is never mirrored into the headset.
import {W,H,MU} from './physics.js';
import {makeBoard,worldPoint,planePoint,rayHit,poseRay,sheetDepth,gridCells,buttonAt,GRID_ROW,GRID_GAP} from './xr-math.js';
import {Geo,CYAN,CORAL,GOLD,WHITE,GREEN,flightTable,flightScene,FlightHands,makeDisc,discHit,discPoint,genesisScene,genesisPress,lifeTable,lifeScene,homeScene,mapStars,mapScene,pickStar,tableHit,tablePoint,gravityTable,funnelDepth,funnel,surfaceHit,flightDepth} from './xr-world.js';

export async function xrModes(xr=globalThis.navigator?.xr){
  if(!xr?.isSessionSupported)return [];
  const modes=[];
  for(const mode of ['immersive-vr','immersive-ar']){try{if(await xr.isSessionSupported(mode))modes.push(mode);}catch{}}
  return modes;
}

const COLOR_VS=`#version 300 es
in vec3 aPos;in vec4 aCol;in float aSize;uniform mat4 uProj,uView;uniform float uPx;out vec4 vCol;out float vSolid;
void main(){vec4 p=uProj*uView*vec4(aPos,1.);gl_Position=p;gl_PointSize=clamp(abs(aSize)*uPx/max(p.w,.01),1.,256.);vCol=aCol;vSolid=aSize<0.?1.:0.;}`;
const COLOR_FS=`#version 300 es
precision mediump float;in vec4 vCol;in float vSolid;uniform int uPoint;out vec4 o;
// Points are soft glows, or (negative size) lit solid spheres: a sun-side highlight, shadowed far side and a bright rim.
void main(){if(uPoint==1){vec2 c=gl_PointCoord*2.-1.;float r=dot(c,c);if(r>1.)discard;
  if(vSolid>.5){vec3 n=vec3(c.x,-c.y,sqrt(1.-r)),l=normalize(vec3(-.45,.65,.62));float d=max(dot(n,l),0.),sp=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),24.),rim=pow(1.-n.z,3.);
    o=vec4(vCol.rgb*(.18+.9*d)+vec3(sp*.45)+vCol.rgb*rim*.5,vCol.a);}
  else{float k=(1.-r);o=vec4(vCol.rgb,vCol.a*k*k);}}else o=vCol;}`;
const TEX_VS=`#version 300 es
in vec3 aPos;in vec2 aUv;uniform mat4 uProj,uView;out vec2 vUv;void main(){gl_Position=uProj*uView*vec4(aPos,1.);vUv=aUv;}`;
const TEX_FS=`#version 300 es
precision mediump float;in vec2 vUv;uniform sampler2D uTex;out vec4 o;void main(){o=texture(uTex,vUv);}`;



// Pointer events from the headset use their own id; capture calls for it are skipped (the browser has no such pointer).
export const XR_POINTER=7001;
let captureGuarded=false;
function guardCapture(){
  if(captureGuarded||typeof Element==='undefined')return;captureGuarded=true;
  for(const name of ['setPointerCapture','releasePointerCapture']){const orig=Element.prototype[name];Element.prototype[name]=function(id){if(id===XR_POINTER)return;return orig.call(this,id);};}
  const has=Element.prototype.hasPointerCapture;Element.prototype.hasPointerCapture=function(id){return id===XR_POINTER||has.call(this,id);};
}
const clean=t=>String(t||'').replace(/\s+/g,' ').trim();
// Text as read aloud: line breaks and block children become spaces, so 'Infinite<br>possibility' keeps its gap.
const spoken=el=>{let out='';for(const n of el.childNodes){if(n.nodeType===3)out+=n.data;else if(n.nodeName==='BR')out+=' ';else if(n.nodeType===1){const d=getComputedStyle(n).display;if(d==='none')continue;out+=d==='inline'?spoken(n):' '+spoken(n)+' ';}}return out;};
const shown=el=>{if(!el.getClientRects().length)return false;const s=getComputedStyle(el);return s.visibility!=='hidden'&&+s.opacity>.05;};
function labelOf(el){return (clean(el.innerText)||clean(el.getAttribute('aria-label'))||clean(el.title)).slice(0,46);}
function rangeName(el){return clean(el.getAttribute('aria-label'))||clean(el.closest('label')?.innerText)||clean(el.id&&document.querySelector(`label[for="${el.id}"]`)?.innerText)||'Value';}
const PRIMARY='.primary,[data-life-action="primary"],[data-action="next"],[data-action="begin"],[data-flight-action="run"],[data-universe-action="primary"]';
// The page's words and controls (never its pictures): a title, a few lines, every button, and the chapter cards.
export function readPage(doc=document){
  const modal=doc.querySelector('dialog[open]'),root=modal||doc.querySelector('#app')||doc.body;
  const raw=[...root.querySelectorAll('button,summary,a[href],input[type=range],[role=button],[data-level]')].filter(e=>!e.closest('.xr-actions')&&!e.matches('.level-card')&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&shown(e));
  const els=raw.filter(e=>!raw.some(o=>o!==e&&o.contains(e)));
  let items=[];
  for(const el of els){
    if(el.matches('input[type=range]')){const n=rangeName(el).slice(0,30);items.push({el,label:n+'  −',step:-1},{el,label:n+'  +',step:1});continue;}
    const label=labelOf(el);if(label)items.push({el,label,primary:el.matches(PRIMARY)});
  }
  // The main action comes first so it is always on the first page; header controls go last.
  if(!modal){const head=items.filter(i=>i.el.closest('.topbar'));items=[...items.filter(i=>!head.includes(i)),...head];}
  items=[...items.filter(i=>i.primary),...items.filter(i=>!i.primary)];
  const texts=[...root.querySelectorAll('h1,h2,h3,[role=status],[aria-live],p,li')].filter(e=>!e.closest('button,.topbar,.xr-actions,summary,.level-card')&&shown(e));
  const heading=texts.find(e=>/^H[123]$/.test(e.tagName)),title=clean(heading&&spoken(heading))||'ORBIT',lines=[];
  const add=t=>{t=clean(t);if(t.length>1&&t!==title&&!lines.includes(t)&&!lines.some(l=>l.includes(t)))lines.push(t);};
  const toast=doc.querySelector('#toast.visible');if(toast)add(toast.textContent);
  for(const e of texts)if(e.matches('[role=status],[aria-live]'))add(e.innerText);
  for(const e of texts)if(e.tagName==='P'||e.tagName==='LI')add(e.innerText);
  const cards=modal?[]:[...doc.querySelectorAll('.level-card')].map(el=>({el,done:el.classList.contains('complete'),available:!el.disabled,current:el.classList.contains('current-chapter'),name:clean(el.querySelector('h2')?.innerText),chapter:clean(el.querySelector('.card-head span')?.innerText),about:clean(el.querySelector('p:not(.eyebrow)')?.innerText)}));
  return {modal:!!modal,title,lines,items,cards};
}

// Where the console of buttons and the caption sign sit, relative to where the player faced when the session began.
const CONSOLE={width:.8,distance:.52,drop:.46,tilt:.9},CAPTION={width:1.0,distance:1.25,drop:-.2,tilt:-.12},CAP_H=.3;
export function consoleGrid(count,cols=4){
  const rows=Math.max(1,Math.ceil(count/cols)),h=rows*GRID_ROW+(rows-1)*GRID_GAP;
  return {u:-CONSOLE.width/2,v:h/2,w:CONSOLE.width,h};
}

export class XRBoard{
  // host: tick, views, journey, boardReady, sim, status, buttons, action, press, drag, release, coach, selected, ended
  constructor(host){this.host=host;this.session=null;this.hover=new Map();this.dragging=null;this.sparks=[];this.wave=null;this.prev=null;this.page=0;this.kind='home';this.useMenu=false;this.domAt=0;this.pressed=null;this.flightHands=new FlightHands();this.cells=[];}
  async start(mode){
    const xr=navigator.xr;if(!xr)throw new Error('WebXR is not available in this browser.');
    const session=await xr.requestSession(mode,{optionalFeatures:['local-floor','hand-tracking']});
    this.session=session;this.mode=mode;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{xrCompatible:true,alpha:true,antialias:true,depth:true});
    if(!gl){session.end();throw new Error('WebGL 2 is not available.');}
    this.gl=gl;await gl.makeXRCompatible?.().catch(()=>{});
    session.updateRenderState({baseLayer:new XRWebGLLayer(session,gl)});
    this.ref=await session.requestReferenceSpace('local-floor').catch(()=>session.requestReferenceSpace('local'));
    this.setup();guardCapture();this.anchor=null;this.useMenu=false;this.journey=null;this.prev=null;
    session.addEventListener('selectstart',e=>this.selectStart(e));
    session.addEventListener('selectend',e=>this.selectEnd(e));
    session.addEventListener('end',()=>this.cleanup());
    this.last=null;session.requestAnimationFrame((t,f)=>this.frame(t,f));
    return session;
  }
  end(){this.session?.end().catch(()=>this.cleanup());}
  cleanup(){
    if(!this.session)return;this.session=null;this.dragging=null;this.pressed=null;this.flightHands.drag=null;
    try{for(const t of [this.captionTex,this.consoleTex,this.hudTex])this.gl.deleteTexture(t);}catch{}
    this.host.ended();
  }
  setup(){
    const gl=this.gl,compile=(vs,fs)=>{const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;};
    this.color=compile(COLOR_VS,COLOR_FS);this.tex=compile(TEX_VS,TEX_FS);
    this.buf=gl.createBuffer();this.vao=gl.createVertexArray();this.tvao=gl.createVertexArray();this.tbuf=gl.createBuffer();
    gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
    const loc=n=>gl.getAttribLocation(this.color,n);
    gl.enableVertexAttribArray(loc('aPos'));gl.vertexAttribPointer(loc('aPos'),3,gl.FLOAT,false,32,0);
    gl.enableVertexAttribArray(loc('aCol'));gl.vertexAttribPointer(loc('aCol'),4,gl.FLOAT,false,32,12);
    gl.enableVertexAttribArray(loc('aSize'));gl.vertexAttribPointer(loc('aSize'),1,gl.FLOAT,false,32,28);
    gl.bindVertexArray(this.tvao);gl.bindBuffer(gl.ARRAY_BUFFER,this.tbuf);
    const tl=n=>gl.getAttribLocation(this.tex,n);
    gl.enableVertexAttribArray(tl('aPos'));gl.vertexAttribPointer(tl('aPos'),3,gl.FLOAT,false,20,0);
    gl.enableVertexAttribArray(tl('aUv'));gl.vertexAttribPointer(tl('aUv'),2,gl.FLOAT,false,20,12);
    gl.bindVertexArray(null);
    const texture=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
    this.captionTex=texture();this.consoleTex=texture();this.hudTex=texture();
    this.captionCanvas=Object.assign(document.createElement('canvas'),{width:1200,height:300});
    this.consoleCanvas=Object.assign(document.createElement('canvas'),{width:1040,height:300});
    this.hudCanvas=Object.assign(document.createElement('canvas'),{width:1200,height:60});
    this.captionKey=this.consoleKey=this.hudKey='';
    // A fixed backdrop of distant stars for VR (hidden in AR so the room shows through).
    const stars=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<600;i++){const z=rnd()*2-1,a=rnd()*Math.PI*2,r=Math.sqrt(1-z*z),d=18;const b=.35+rnd()*.5;stars.push([r*Math.cos(a)*d,z*d+1.5,r*Math.sin(a)*d,b,b,Math.min(1,b+.15),.9,.05+rnd()*.06]);}
    this.stars=stars;
  }
  // The view the player chose, as the signs and buttons name it.
  get modeName(){return this.mode==='immersive-ar'?'AR':'VR';}
  // ---- Placement
  place(pose){
    const m=pose.transform.matrix,pos=[m[12],m[13],m[14]];let f=[-m[8],0,-m[10]];const l=Math.hypot(f[0],f[2])||1;f=l<1e-6?[0,0,-1]:[f[0]/l,0,f[2]/l];
    this.anchor={pos,fwd:f};this.board=gravityTable(this.anchor,{x:0,y:0,width:W,height:H});
    this.console=makeBoard(pos,f,CONSOLE);this.caption=makeBoard(pos,f,CAPTION);
    this.disc=makeDisc(this.anchor);this.ltable=lifeTable(this.anchor);this.mapPoints=null;
  }
  // ---- What the player is in right now
  read(t){
    const v=this.host.views();this.v=v;
    if(!this.dom||t-this.domAt>150){this.dom=readPage();this.domAt=t;}
    const d=this.dom;
    const kind=v.screen==='game'?'board':v.screen==='flight'&&v.flight?'flight':v.screen==='genesis'&&v.universe?'genesis':v.screen==='life'&&v.life?'life':v.screen==='campaign'?'map':'home';
    if(kind!==this.kind){this.kind=kind;this.useMenu=false;this.page=0;this.dragging=null;this.flightHands.drag=null;this.prev=null;}
    if(this.titleSeen!==d.title){this.titleSeen=d.title;this.page=0;}
    if(kind==='flight')this.ftable=flightTable(this.anchor,v.flight.model);
    if(kind==='map'&&(!this.mapPoints||this.mapPoints.length!==d.cards.length))this.mapPoints=mapStars(this.anchor,d.cards.length);
    // Console tiles: the board's own controls, or the page's controls (dialogs always use the page's).
    const pinned=[];let items;
    const boardControls=kind==='board'&&!d.modal&&!this.useMenu;
    if(boardControls)items=this.host.buttons().map(b=>({id:'b-'+b.id,label:b.label,primary:b.primary,active:b.active,disabled:b.disabled,board:b.id}));
    else{items=d.items.map((item,i)=>({id:'item-'+i,label:item.label,primary:item.primary,item}));if(kind==='board'&&!d.modal)pinned.push({id:'xr-board',label:'Back to board',primary:true});}
    pinned.push({id:'xr-recenter',label:'Recenter'},{id:'xr-exit',label:'Exit '+this.modeName});
    let slots=8-pinned.length,pages=1;if(items.length>slots){slots--;pages=Math.ceil(items.length/slots);}
    this.page%=pages;
    const list=[...items.slice(this.page*slots,(this.page+1)*slots),...(pages>1?[{id:'xr-more',label:`More  ${this.page+1}/${pages}`}]:[]),...pinned];
    this.grid=consoleGrid(list.length);const cells=gridCells(this.grid,list.length,4);this.cells=list.map((b,i)=>({...b,...cells[i]}));
  }
  // ---- Pointer rays
  rayFor(frame,source){const pose=frame.getPose(source.targetRaySpace,this.ref);return pose?poseRay(pose.transform.matrix):null;}
  hitFor(frame,source){
    const ray=this.rayFor(frame,source);if(!ray||!this.anchor)return ray?{ray}:null;
    const c=this.dragging!==source&&rayHit(this.console,ray.origin,ray.direction),cell=c&&buttonAt(this.cells,c.u,c.v);
    if(cell)return {ray,point:c.point,cell,t:c.t};
    const k=this.kind;let s=null;
    if(k==='board'&&this.host.sim())s=surfaceHit(this.board,ray.origin,ray.direction,this.boardDepth());
    else if(k==='flight'&&this.ftable)s=surfaceHit(this.ftable,ray.origin,ray.direction,flightDepth(this.v.flight.model));
    else if(k==='genesis')s=discHit(this.disc,ray.origin,ray.direction);
    else if(k==='life')s=tableHit(this.ltable,ray.origin,ray.direction);
    else if(k==='map'&&this.mapPoints){const i=pickStar(this.mapPoints,ray.origin,ray.direction);if(i>=0)return {ray,point:this.mapPoints[i],star:i};}
    // Grab balls in 3D: a ray passing close to a well or world picks it, even deep in its funnel.
    if(!this.dom?.modal&&(k==='board'||k==='flight')){const ball=this.pickBall(ray);if(ball)return {ray,point:ball.point,x:ball.x,y:ball.y,onBoard:true,stage:true,t:ball.t};}
    if(s&&!this.dom?.modal)return {ray,...s,stage:true};
    return {ray};
  }
  selectStart(e){
    const hit=this.hitFor(e.frame,e.inputSource);if(!hit?.point)return;
    if(hit.cell){this.pulse(e.inputSource,.3,20);this.pressCell(hit.cell,e.inputSource);return;}
    if(hit.star!=null){const card=this.dom.cards[hit.star];if(card?.available){this.pulse(e.inputSource,.5,40);card.el.click();this.domAt=0;}else this.pulse(e.inputSource,.15,15);return;}
    if(!hit.stage||!hit.onBoard)return;
    const v=this.v,k=this.kind;
    if(k==='board'){this.host.press(hit.x,hit.y);this.startDrag(e.inputSource,hit);this.pulse(e.inputSource,.5,30);}
    else if(k==='flight'){if(this.flightHands.press(v.flight,hit.x,hit.y)){this.startDrag(e.inputSource,hit);this.pulse(e.inputSource,.5,30);}else this.pulse(e.inputSource,.2,15);}
    else if(k==='genesis'){genesisPress(v.universe,hit.x,hit.y);this.pulse(e.inputSource,.35,25);}
    else if(k==='life'){const h=v.life.scene.habitatAt(hit.x,hit.y);v.life.selected=h;v.life.refresh();this.pulse(e.inputSource,.35,25);this.domAt=0;}
  }
  selectEnd(e){
    if(this.dragging===e.inputSource){if(this.kind==='board')this.host.release();else if(this.kind==='flight')this.flightHands.release(this.v.flight);this.dragging=null;}
    if(this.pressed?.source===e.inputSource){const {item}=this.pressed;this.pressed=null;if(item.el.isConnected){const at=this.center(item.el);this.pointer('pointerup',item.el,at);item.el.click();}this.domAt=0;}
  }
  pressCell(cell,source){
    const id=cell.id;
    if(id==='xr-more'){this.page++;return;}
    if(id==='xr-recenter'){this.recenter=true;return;}
    if(id==='xr-exit'){this.end();return;}
    if(id==='xr-board'){this.useMenu=false;this.page=0;return;}
    if(cell.board){if(cell.board==='menu'){this.useMenu=true;this.page=0;}else if(!cell.disabled)this.host.action(cell.board);return;}
    const item=cell.item;if(!item?.el?.isConnected)return;
    if(item.step){const el=item.el,min=+el.min||0,max=el.max===''?100:+el.max,st=el.step==='any'||!+el.step?(max-min)/20:+el.step;el.value=String(Math.max(min,Math.min(max,+el.value+item.step*st)));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));this.domAt=0;return;}
    this.pointer('pointerdown',item.el,this.center(item.el));this.pressed={source,item};
  }
  center(el){const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}
  pointer(type,target,[x,y]){try{target.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,pointerId:XR_POINTER,pointerType:'mouse',isPrimary:true,clientX:x,clientY:y,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1}));}catch{}}
  pulse(source,value,ms){try{source.gamepad?.hapticActuators?.[0]?.pulse(value,ms);}catch{}}
  buzz(value,ms){for(const s of this.session?.inputSources||[])this.pulse(s,value,ms);}
  // Where to aim for a control or a world point (used by the automated headset tests).
  cellTarget(cell){return planePoint(this.console,cell.u+cell.w/2,cell.v-cell.h/2,.012);}
  // Drags move by how far the hand travels across the table's flat plane, so a well never jumps as its own funnel moves with it.
  dragTable(){return this.kind==='board'?this.board:this.ftable;}
  startDrag(source,hit){const f=tableHit(this.dragTable(),hit.ray.origin,hit.ray.direction);this.dragging=source;this.dragBase=f?{gx:hit.x,gy:hit.y,fx:f.x,fy:f.y}:null;}
  dragPoint(hit){const b=this.dragBase,f=hit?.ray&&tableHit(this.dragTable(),hit.ray.origin,hit.ray.direction);if(!b||!f)return null;return {x:b.gx+f.x-b.fx,y:b.gy+f.y-b.fy};}
  balls(){
    if(this.kind==='board'){const sim=this.host.sim();if(!sim||this.dragging)return [];const d=this.boardDepth();return sim.fields.map(f=>({x:f.x,y:f.y,point:tablePoint(this.board,f.x,f.y,d(f.x,f.y)+.03)}));}
    if(this.kind==='flight'&&this.ftable&&!this.dragging){const m=this.v.flight.model,d=flightDepth(m);return m.particles.filter(p=>p.alive!==false).map(p=>({x:p.x,y:p.y,point:tablePoint(this.ftable,p.x,p.y,d(p.x,p.y)+.032)}));}
    return [];
  }
  pickBall(ray){let best=null,bd=.05;for(const b of this.balls()){const r=b.point.map((v,i)=>v-ray.origin[i]),t=r[0]*ray.direction[0]+r[1]*ray.direction[1]+r[2]*ray.direction[2];if(t<=0)continue;const q=r.map((v,i)=>v-ray.direction[i]*t),dd=Math.hypot(...q);if(dd<bd){bd=dd;best={...b,t};}}return best;}
  boardDepth(){const sim=this.host.sim(),held=this.dragging?this.host.selected():null;return funnelDepth([...(sim.level.fixed||[]),...sim.fields.filter(f=>f.id!==held)]);}
  worldTarget(x,y,flat=false){const k=this.kind;return k==='board'?tablePoint(this.board,x,y,flat?0:this.boardDepth()(x,y)):k==='flight'?tablePoint(this.ftable,x,y,flat?0:flightDepth(this.v.flight.model)(x,y)):k==='genesis'?discPoint(this.disc,x,y):k==='life'?tablePoint(this.ltable,x,y):null;}
  // ---- Frame
  frame(t,frame){
    const session=this.session;if(!session)return;session.requestAnimationFrame((tt,ff)=>this.frame(tt,ff));
    const pose=frame.getViewerPose(this.ref);if(!pose)return;
    if(!this.anchor||this.recenter){this.place(pose);this.recenter=false;}
    const dt=this.last==null?0:Math.min((t-this.last)/1000,.05);this.last=t;
    this.host.tick(dt,t);
    if(!this.session)return;
    this.read(t);
    const sim=this.kind==='board'?this.host.sim():null;
    this.stepSparks(dt);this.journeyRewards(t);if(sim)this.rewards(sim,t);
    this.hover.clear();
    for(const source of session.inputSources){const hit=this.hitFor(frame,source);if(hit)this.hover.set(source,hit);}
    const drag=this.dragging&&this.hover.get(this.dragging);
    const dp=drag&&!drag.cell&&this.dragPoint(drag);
    if(dp){if(this.kind==='board')this.host.drag(Math.max(0,Math.min(W,dp.x)),Math.max(0,Math.min(H,dp.y)));else if(this.kind==='flight')this.flightHands.move(this.v.flight,dp.x,dp.y);}
    this.updateTextures();
    const gl=this.gl,layer=session.renderState.baseLayer;
    gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
    const ar=this.mode==='immersive-ar'||session.environmentBlendMode&&session.environmentBlendMode!=='opaque';this.ar=ar;
    gl.clearColor(ar?0:.012,ar?0:.02,ar?0:.047,ar?0:1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const geo=this.build(sim,t,ar);
    for(const view of pose.views){const vp=layer.getViewport(view);gl.viewport(vp.x,vp.y,vp.width,vp.height);this.drawView(view,vp,geo);}
  }
  build(sim,t,ar){
    const g=new Geo(),k=this.kind,v=this.v;
    if(!ar)for(const s of this.stars)g.back.push(s);
    if(k==='board'&&sim)this.boardScene(g,sim,t,ar);
    else if(k==='flight')flightScene(g,this.ftable,v.flight.model,{time:t,aim:!!this.flightHands.drag});
    else if(k==='genesis')genesisScene(g,this.disc,v.universe.model,v.universe,{time:t});
    else if(k==='life')lifeScene(g,this.ltable,v.life.model,v.life,{time:t});
    else if(k==='map'&&this.mapPoints)mapScene(g,this.mapPoints,this.dom.cards,{time:t,hovered:this.hoveredStar()});
    else homeScene(g,this.anchor,{time:t});
    this.consoleGeo(g);
    for(const s of this.sparks){const a=1-s.age/s.life;g.point(s.p,[...s.c,a],.018+.02*a);}
    if(this.wave&&k==='board'){const age=(t-this.wave.start)/1000;if(age>1.6)this.wave=null;else{const P=(x,y)=>tablePoint(this.board,x,y,.008);for(let i=0;i<64;i++){const a0=i/64*Math.PI*2,a1=(i+1)/64*Math.PI*2,r=40+age*620;g.line(P(this.wave.x+Math.cos(a0)*r,this.wave.y+Math.sin(a0)*r),P(this.wave.x+Math.cos(a1)*r,this.wave.y+Math.sin(a1)*r),[...GOLD,.9*(1-age/1.6)]);}}}
    for(const [,hit] of this.hover){const o=hit.ray.origin,end=hit.point||o.map((q,i)=>q+hit.ray.direction[i]*2.5),c=hit.cell?[...GOLD,.95]:hit.star!=null?[...WHITE,.95]:hit.stage&&hit.onBoard?[...CYAN,.9]:[...WHITE,.35];g.line(o,end,[...c.slice(0,3),.05],c);if(hit.point)g.point(end,c,.022);}
    return g;
  }
  hoveredStar(){for(const [,h] of this.hover)if(h.star!=null)return h.star;return -1;}
  // The console: a dark slab with a raised 3D button for every control; hovered buttons rise, pressed ones sink.
  consoleGeo(g){
    const c=this.console,P=(u,v,d)=>planePoint(c,u,v,d),gr=this.grid,m=.03;
    const top=gr.v+m,bottom=gr.v-gr.h-m,l=gr.u-m,r=gr.u+gr.w+m,slab=[.03,.04,.08,.95];
    g.quad(P(l,top,0),P(r,top,0),P(r,bottom,0),P(l,bottom,0),slab);
    const hovered=new Set([...this.hover.values()].map(h=>h.cell?.id).filter(Boolean));
    this.tileLift=new Map();
    for(const cell of this.cells){
      const down=this.pressed&&cell.item===this.pressed.item,lift=down?.006:hovered.has(cell.id)?.026:.014;this.tileLift.set(cell.id,lift);
      const {u,v,w,h}=cell,a=[u,v],b=[u+w,v],cc=[u+w,v-h],d=[u,v-h],side=cell.primary?[.35,.28,.18,1]:[.1,.12,.2,1];
      for(const [p,q] of [[a,b],[b,cc],[cc,d],[d,a]])g.quad(P(...p,0),P(...q,0),P(...q,lift),P(...p,lift),side);
      if(cell.active)g.line(P(u+.01,v-h-.004,lift),P(u+w-.01,v-h-.004,lift),[...CYAN,.9]);
    }
  }
  // ---- Textures: caption sign, journey bar, console labels
  captionContent(){
    const d=this.dom,k=this.kind;
    if(d.modal)return {title:d.title,lines:d.lines,modal:true};
    if(k==='board'){const c=this.host.coach(),st=this.host.status();return {title:c.title,lines:[c.instruction],hint:c.hint,progress:Math.round(st.progress*40)/40,stars:st.status==='won'?st.stars:null};}
    if(k==='map'){const i=this.hoveredStar(),card=d.cards[i];if(card)return {title:`${card.chapter} · ${card.name}`,lines:[card.done?'Complete · pinch to replay':card.available?'Pinch to play':'Locked · finish the chapter before it',card.about]};return {title:d.title,lines:['Point at a star to see its chapter, then pinch to play.',...d.lines.slice(0,1)]};}
    const hint=k==='flight'?'Grab your world and pull to aim, then let go':k==='genesis'?'Pinch on the system to push or select':k==='life'?'Point at a habitat and pinch to choose it':'';
    return {title:d.title,lines:d.lines.slice(0,3),hint};
  }
  updateTextures(){
    const vr=t=>String(t||'').replace(/\b(Tap|Click)\b/g,'Pinch').replace(/\b(tap|click)\b/g,'pinch').replace(/\bDrag\b/g,'Pinch and move').replace(/\bdrag\b/g,'pinch and move'),raw=this.captionContent(),cap={...raw,title:vr(raw.title),lines:(raw.lines||[]).map(vr)},ck=JSON.stringify(cap);
    if(ck!==this.captionKey){this.captionKey=ck;drawCaption(this.captionCanvas,cap);this.upload(this.captionTex,this.captionCanvas);}
    const hovered=[...this.hover.values()].map(h=>h.cell?.id).filter(Boolean),gk=JSON.stringify([this.cells.map(c=>[c.id,c.label,c.primary,c.active,c.disabled,c.u,c.v]),hovered,this.pressed?.item?.label]);
    if(gk!==this.consoleKey){this.consoleKey=gk;this.consoleCanvas.width=Math.round(this.grid.w*1000);this.consoleCanvas.height=Math.max(1,Math.round(this.grid.h*1000));drawGrid(this.consoleCanvas,this.cells,this.grid,new Set(hovered),this.pressed?.item);this.upload(this.consoleTex,this.consoleCanvas);}
    const j=this.journey||{done:0,total:1,stars:0,starTotal:0},cheer=this.cheer&&this.last-this.cheer.start<2600?this.cheer.text:'',hk=JSON.stringify([j,cheer]);
    if(hk!==this.hudKey){this.hudKey=hk;drawHud(this.hudCanvas,j,cheer,this.modeName);this.upload(this.hudTex,this.hudCanvas);}
  }
  upload(tex,canvas){const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);}
  // ---- Drawing
  drawList(list,mode){
    if(!list.length)return;const gl=this.gl,data=new Float32Array(list.length*8);
    list.forEach((v,i)=>data.set(v,i*8));gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
    gl.uniform1i(gl.getUniformLocation(this.color,'uPoint'),mode===gl.POINTS?1:0);gl.drawArrays(mode,0,list.length);
  }
  useColor(view,vp){const gl=this.gl;gl.useProgram(this.color);gl.bindVertexArray(this.vao);gl.uniformMatrix4fv(gl.getUniformLocation(this.color,'uProj'),false,view.projectionMatrix);gl.uniformMatrix4fv(gl.getUniformLocation(this.color,'uView'),false,view.transform.inverse.matrix);gl.uniform1f(gl.getUniformLocation(this.color,'uPx'),vp.height*view.projectionMatrix[5]/2);}
  drawView(view,vp,g){
    const gl=this.gl;gl.enable(gl.BLEND);
    this.useColor(view,vp);
    gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);this.drawList(g.back,gl.POINTS);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.drawList(g.tris,gl.TRIANGLES);this.drawList(g.spheres,gl.POINTS);
    this.drawQuads(view);
    this.useColor(view,vp);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);this.drawList(g.lines,gl.LINES);this.drawList(g.points,gl.POINTS);
    gl.depthMask(true);gl.bindVertexArray(null);
  }
  quad(plane,{u,v,w,h},lift,uv=[0,0,1,1]){const c=(uu,vv)=>planePoint(plane,uu,vv,lift),[u0,v0,u1,v1]=uv,tl=c(u,v),tr=c(u+w,v),br=c(u+w,v-h),bl=c(u,v-h);return new Float32Array([...tl,u0,v0,...tr,u1,v0,...br,u1,v1,...tl,u0,v0,...br,u1,v1,...bl,u0,v1]);}
  drawQuads(view){
    const gl=this.gl;gl.useProgram(this.tex);gl.bindVertexArray(this.tvao);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.tex,'uProj'),false,view.projectionMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.tex,'uView'),false,view.transform.inverse.matrix);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,this.tbuf);
    const draw=(tex,data)=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);};
    draw(this.captionTex,this.quad(this.caption,{u:-CAPTION.width/2,v:CAP_H/2,w:CAPTION.width,h:CAP_H},0));
    draw(this.hudTex,this.quad(this.caption,{u:-CAPTION.width/2,v:CAP_H/2+.075,w:CAPTION.width,h:.06},0));
    const gr=this.grid;
    for(const cell of this.cells){const uv=[(cell.u-gr.u)/gr.w,(gr.v-cell.v)/gr.h,(cell.u+cell.w-gr.u)/gr.w,(gr.v-cell.v+cell.h)/gr.h];draw(this.consoleTex,this.quad(this.console,cell,(this.tileLift?.get(cell.id)??.014)+.0005,uv));}
  }
  // ---- Game feedback: sparks, shock waves and controller buzzes
  burstAt(o,plane,colors,count,speed){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,e=Math.random()*.9+.1,sp=speed*(.4+Math.random()*.8),dir=[0,1,2].map(k=>plane.right[k]*Math.cos(a)*e+plane.up[k]*Math.sin(a)*e+plane.normal[k]*(1-e)*1.4);
      this.sparks.push({p:[...o],v:dir.map(d=>d*sp),c:colors[i%colors.length],life:1.2+Math.random()*.9,age:0});}
    if(this.sparks.length>900)this.sparks.splice(0,this.sparks.length-900);
  }
  burst(x,y,colors,count,speed,lift=.02){this.burstAt(tablePoint(this.board,x,y,lift),this.board,colors,count,speed);}
  stepSparks(dt){for(const s of this.sparks){s.age+=dt;s.v[1]-=.25*dt;for(let k=0;k<3;k++)s.p[k]+=s.v[k]*dt;}this.sparks=this.sparks.filter(s=>s.age<s.life);}
  stageCenter(){const k=this.kind;return k==='board'?tablePoint(this.board,W/2,H/2,.05):k==='flight'&&this.ftable?tablePoint(this.ftable,500,320,.05):k==='genesis'?discPoint(this.disc,500,320,.15):k==='life'?tablePoint(this.ltable,360,220,.08):planePoint(this.caption,0,-.3,0);}
  journeyRewards(t){
    const j=this.host.journey(),prev=this.journey;this.journey=j;if(!prev||!this.anchor)return;
    const top=planePoint(this.caption,0,.1,.05),plane=this.caption;
    if(j.done>prev.done){const c=this.stageCenter();for(let k=0;k<4;k++)this.burstAt(c,this.board,[GOLD,CYAN,WHITE,GREEN],70,.55);this.burstAt(top,plane,[GOLD,WHITE],90,.6);this.buzz(1,200);setTimeout(()=>this.buzz(.7,140),300);this.cheer={text:'Chapter complete!',start:t};}
    else if(j.stars>prev.stars){this.burstAt(top,plane,[GOLD,WHITE],70,.45);this.buzz(.6,120);this.cheer={text:`+${j.stars-prev.stars} star${j.stars-prev.stars>1?'s':''}`,start:t};}
  }
  rewards(sim,t){
    const st=this.host.status(),prev=this.prev;this.prev={...st,fields:sim.fields.length,sim};
    if(!prev||prev.sim!==sim)return;
    if(sim.fields.length>prev.fields)for(const f of sim.fields.slice(prev.fields))this.burst(f.x,f.y,[f.mu<0?CORAL:CYAN,WHITE],26,.18);
    if(st.held>0&&!(prev.held>0)){this.buzz(.25,40);for(const p of sim.particles)if(p.alive)this.burst(p.x,p.y,[GREEN],10,.08);}
    if(st.collected>prev.collected){const r=sim.level.receiver;if(r)this.burst(r.x,r.y,[GOLD,WHITE],22,.16);this.buzz(.35,30);}
    if(st.status==='won'&&prev.status!=='won'){
      const pts=sim.level.receiver?[sim.level.receiver]:sim.particles.filter(p=>p.alive).length?sim.particles.filter(p=>p.alive):sim.level.centers||[{x:W/2,y:H/2}];
      for(const p of pts)this.burst(p.x,p.y,[GOLD,CYAN,WHITE,GREEN],160/pts.length+40,.45,.03);
      this.wave={x:pts[0].x,y:pts[0].y,start:t};this.buzz(.9,180);setTimeout(()=>this.buzz(.6,120),260);
    }
    if(st.status==='failed'&&prev.status!=='failed')this.buzz(.4,90);
  }
  // The gravity board for lessons 1–5 and the Playground: a rubber sheet that dips under each pull.
  boardScene(g,sim,t,ar){
    const b=this.board,depth=this.boardDepth();
    const P=(x,y,lift=0)=>tablePoint(b,x,y,depth(x,y)+lift),line=(a,c1,bb,c2=c1)=>g.line(a,bb,c1,c2),point=(p,c,s)=>g.point(p,c,s);
    funnel(g,b,depth,{cols:32,rows:21});
    const ring=(x,y,r,c,segments=40,lift=.006)=>{for(let k=0;k<segments;k++){const a0=k/segments*Math.PI*2,a1=(k+1)/segments*Math.PI*2;line(P(x+Math.cos(a0)*r,y+Math.sin(a0)*r,lift),c,P(x+Math.cos(a1)*r,y+Math.sin(a1)*r,lift));}};
    const pulse=.5+.5*Math.sin(t/260);
    if(!sim.sandbox&&sim.status!=='won')for(const c of sim.level.centers||[]){const empty=!sim.fields.some(f=>Math.hypot(f.x-c.x,f.y-c.y)<=45);ring(c.x,c.y,40,[...GOLD,empty?.95:.45]);if(empty){ring(c.x,c.y,54+pulse*8,[...GOLD,.35]);line(P(c.x,c.y,.004),[...GOLD,.7],P(c.x,c.y,.09),[...GOLD,0]);}}
    const r=sim.level.receiver;if(r){ring(r.x,r.y,r.r,[...GOLD,.9]);const fill=Math.min(1,(sim.collected||0)/(sim.level.required||1));if(fill>0)ring(r.x,r.y,r.r*fill,[...GOLD,.6]);}
    const gate=sim.level.gate;if(gate){line(P(gate.x,H/2-gate.h/2,.006),[...GOLD,.9],P(gate.x,H/2+gate.h/2,.006));line(P(gate.x,H/2-gate.h/2,.006),[...GOLD,.6],P(gate.x,H/2-gate.h/2,.06));line(P(gate.x,H/2+gate.h/2,.006),[...GOLD,.6],P(gate.x,H/2+gate.h/2,.06));}
    if(sim.level.kind==='delivery'){g.sphere(P(70,400,.02),[.8,.85,1],.035);ring(70,400,26,[...WHITE,.5]);}
    for(const s of sim.level.fixed||[]){g.sphere(P(s.x,s.y,.06),[1,.84,.5],.11);point(P(s.x,s.y,.06),[1,.72,.35,.45],.34);}
    const selected=this.host.selected();
    for(const f of sim.fields){const c=f.mu<0?CORAL:CYAN,sz=.055*Math.sqrt(f.strength/100);g.sphere(P(f.x,f.y,sz/2+.005),c,sz,.4);for(let k=0;k<3;k++)ring(f.x,f.y,28+k*16+((t/18)%16),[...c,.35-k*.1],32,.008);if(f.id===selected)ring(f.x,f.y,34,[...WHITE,.8]);}
    const st=this.host.status();
    for(const p of sim.particles){if(!p.alive)continue;const tr=p.trail||[];for(let k=1;k<tr.length;k++){const a=k/tr.length*.7;line(P(tr[k-1][0],tr[k-1][1],.01),[...GREEN,a],P(tr[k][0],tr[k][1],.01));}g.sphere(P(p.x,p.y,.018),[.75,1,.95],.032,.4);
      if(st.held>0&&st.status==='running'){const seg=Math.max(1,Math.round(32*st.progress));for(let k=0;k<seg;k++){const a0=-Math.PI/2+k/32*Math.PI*2,a1=a0+Math.PI*2/32;line(P(p.x+Math.cos(a0)*22,p.y+Math.sin(a0)*22,.016),[...GREEN,.95],P(p.x+Math.cos(a1)*22,p.y+Math.sin(a1)*22,.016));}}}
  }
}

const FONT='"Outfit","Segoe UI",system-ui,sans-serif';
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function wrap(c,text,maxWidth){const words=String(text).split(/\s+/),lines=[];let line='';for(const w of words){const next=line?line+' '+w:w;if(c.measureText(next).width>maxWidth&&line){lines.push(line);line=w;}else line=next;}if(line)lines.push(line);return lines;}
function drawStar(c,x,y,r,lit){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fillStyle=lit?'#f0c97e':'rgba(160,180,255,.18)';c.fill();if(lit){c.strokeStyle='#fff3d1';c.lineWidth=2;c.stroke();}}
function fitLines(c,text,maxWidth,maxLines){const all=wrap(c,text,maxWidth);if(all.length<=maxLines)return all;const out=all.slice(0,maxLines);out[maxLines-1]=out[maxLines-1].replace(/\s*\S*$/,'')+' …';return out;}
export function drawGrid(canvas,cells,grid,hovered=new Set(),pressed=null){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=w/grid.w;c.clearRect(0,0,w,h);
  for(const b of cells){
    const x=(b.u-grid.u)*k,y=(grid.v-b.v)*k,bw=b.w*k,bh=b.h*k,hot=hovered.has(b.id),down=pressed&&b.item===pressed,own=b.id.startsWith('xr-');
    roundRect(c,x+2,y+2,bw-4,bh-4,16);
    c.fillStyle=down?'#5a4a30':b.primary?(hot?'#4a3b2a':'#362d22'):hot?'rgba(40,48,80,.98)':own?'rgba(14,18,32,.95)':'rgba(20,25,44,.96)';c.fill();
    c.strokeStyle=b.primary?'rgba(255,214,120,.85)':hot?'rgba(238,240,255,.85)':own?'rgba(127,227,208,.35)':'rgba(160,180,255,.32)';c.lineWidth=hot?4:2;c.stroke();
    c.fillStyle=b.primary?'#f6e2b8':own?'#a9efe2':'#eef0ff';let size=28;c.font=`600 ${size}px ${FONT}`;while(c.measureText(b.label).width>bw-24&&size>17){size--;c.font=`600 ${size}px ${FONT}`;}
    const text=fitLines(c,b.label,bw-20,size<20?2:1);c.textAlign='center';c.textBaseline='middle';text.forEach((l,i)=>c.fillText(l,x+bw/2,y+bh/2+(i-(text.length-1)/2)*size*1.05));c.textAlign='left';c.textBaseline='alphabetic';
  }
}
export function drawHud(canvas,{done,total,stars,starTotal},cheer='',modeName='VR'){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  roundRect(c,2,2,w-4,h-4,18);c.fillStyle='rgba(10,13,29,.9)';c.fill();c.strokeStyle=cheer?'rgba(255,214,120,.9)':'rgba(160,180,255,.25)';c.lineWidth=cheer?4:2;c.stroke();
  c.textBaseline='middle';c.font=`700 26px ${FONT}`;c.fillStyle=cheer?'#f0c97e':'#a9efe2';c.fillText(cheer||'ORBIT · '+modeName,24,h/2+1);
  const bx=420,bw=w-bx-(cheer?330:200);c.fillStyle='rgba(160,180,255,.18)';roundRect(c,bx,h/2-7,bw,14,7);c.fill();c.fillStyle='#8ff594';roundRect(c,bx,h/2-7,Math.max(14,bw*done/Math.max(1,total)),14,7);c.fill();
  c.font=`500 22px ${FONT}`;c.fillStyle='#c3c9e4';c.textAlign='right';if(!cheer)c.fillText(`${done} / ${total} chapters`,bx-16,h/2+1);else{c.textAlign='left';c.fillStyle='#c3c9e4';c.fillText(`${done} / ${total}`,bx+bw+14,h/2+1);}
  drawStar(c,w-150,h/2,15,true);c.textAlign='left';c.font=`700 26px ${FONT}`;c.fillStyle='#f6e2b8';c.fillText(`${stars}${starTotal?' / '+starTotal:''}`,w-128,h/2+1);c.textBaseline='alphabetic';
}

// The caption sign: what this place is and what to do next, with progress and stars where they apply.
export function drawCaption(canvas,{title='',lines=[],hint='',progress=0,stars=null,modal=false}){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  roundRect(c,3,3,w-6,h-6,26);c.fillStyle='rgba(8,11,26,.93)';c.fill();c.strokeStyle=modal?'rgba(255,214,120,.8)':'rgba(255,214,120,.4)';c.lineWidth=modal?4:3;c.stroke();
  c.fillStyle='#f0c97e';c.font=`600 46px ${FONT}`;c.fillText(fitLines(c,title,w-(stars?250:60),1)[0]||'',32,62);
  let y=76;c.font=`400 36px ${FONT}`;
  for(const [i,line] of lines.filter(Boolean).entries()){const room=Math.floor((h-y-(hint?46:22))/43);if(room<1)break;const part=fitLines(c,line,w-64,Math.min(room,i?2:3));c.fillStyle=i?'#b9c0dd':'#eef0ff';for(const l of part){y+=43;c.fillText(l,32,y);}y+=6;}
  if(hint){c.fillStyle='#7fe3d0';c.font=`500 28px ${FONT}`;c.fillText(hint,32,h-24);}
  if(progress>0){c.fillStyle='rgba(160,180,255,.18)';roundRect(c,w*.55,h-30,w*.45-32,8,4);c.fill();c.fillStyle='#8ff594';roundRect(c,w*.55,h-30,Math.max(8,(w*.45-32)*progress),8,4);c.fill();}
  if(stars)stars.forEach((s,i)=>drawStar(c,w-60-(stars.length-1-i)*54,46,21,s.lit));
}
