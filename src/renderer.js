import {W,H} from './physics.js';
import {speedTag} from './speed-tags.js';

const colors = { cyan:[.51,.91,.85], gold:[1,.79,.43], coral:[1,.44,.40], green:[.56,.96,.58] };
export class Renderer {
  constructor(canvas,overlay,{allowPortrait=false,viewBox=null}={}) {
    this.allowPortrait=allowPortrait;
    this.viewBox=viewBox||{x:0,y:0,width:W,height:H};
    this.canvas=canvas; this.overlay=overlay; this.ctx=overlay.getContext('2d');
    this.gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    this.fallback=this.gl?null:canvas.getContext('2d'); this.phase=0;
    this.stars=Array.from({length:135},(_,i)=>({x:(Math.sin(i*127.1)*43758.5453%1+1)%1*W,y:(Math.sin(i*311.7)*14873.23%1+1)%1*H,r:i%7===0?1.4:.65}));
    if(this.gl)this.setup();
    this.resize();
    this.resizeObserver=new ResizeObserver(()=>this.resize()); this.resizeObserver.observe(canvas);
  }
  setup() {
    const gl=this.gl;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
    const vertex=shader(gl.VERTEX_SHADER,`#version 300 es
      in vec2 a_pos; in vec4 a_color; in float a_size;
      uniform bool u_portrait; uniform float u_scale;uniform vec4 u_view;
      out vec4 v_color;
      void main(){vec2 q=a_pos-u_view.xy;vec2 p=u_portrait?vec2(u_view.w-q.y,q.x)/vec2(u_view.w,u_view.z):q/u_view.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=a_size*u_scale;v_color=a_color;}`);
    const fragment=shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision mediump float; in vec4 v_color; uniform bool u_points;out vec4 outColor;
      void main(){float a=1.;if(u_points){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;a=exp(-r*r*5.)*.65+exp(-r*r*55.); }outColor=vec4(v_color.rgb,v_color.a*a);}`);
    this.program=gl.createProgram();gl.attachShader(this.program,vertex);gl.attachShader(this.program,fragment);gl.linkProgram(this.program);
    if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
    gl.useProgram(this.program);this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    for(const [name,count,offset] of [['a_pos',2,0],['a_color',4,8],['a_size',1,24]]){const loc=gl.getAttribLocation(this.program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,28,offset);}
    this.pointsUniform=gl.getUniformLocation(this.program,'u_points');this.scaleUniform=gl.getUniformLocation(this.program,'u_scale');this.portraitUniform=gl.getUniformLocation(this.program,'u_portrait');
    this.viewUniform=gl.getUniformLocation(this.program,'u_view');
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.clearColor(0,0,0,0);
  }
  resize() {
    const rect=this.canvas.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);
    this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);
    for(const c of [this.canvas,this.overlay]){c.width=Math.round(this.width*dpr);c.height=Math.round(this.height*dpr);}
    this.portrait=this.allowPortrait&&matchMedia('(orientation:portrait), (min-width:901px)').matches;
    const box=this.viewBox,vw=this.portrait?box.height:box.width,vh=this.portrait?box.width:box.height;
    this.scale=Math.min(this.width/vw,this.height/vh); this.ox=(this.width-vw*this.scale)/2;this.oy=(this.height-vh*this.scale)/2;
    this.overlay.dataset.portrait=String(this.portrait);
    this.overlay.dataset.viewWidth=String(box.width);
    this.dpr=dpr;
    if(this.gl){this.gl.viewport(this.ox*dpr,(this.height-this.oy-vh*this.scale)*dpr,vw*this.scale*dpr,vh*this.scale*dpr);this.gl.uniform1f(this.scaleUniform,this.scale*dpr);this.gl.uniform1i(this.portraitUniform,this.portrait?1:0);this.gl.uniform4f(this.viewUniform,box.x,box.y,box.width,box.height);}
  }
  world(clientX,clientY){const r=this.canvas.getBoundingClientRect(),x=(clientX-r.left-this.ox)/this.scale,y=(clientY-r.top-this.oy)/this.scale,b=this.viewBox;return this.portrait?{x:b.x+y,y:b.y+b.height-x}:{x:b.x+x,y:b.y+y};}
  setViewBox(box){if(Object.values(box).every(Number.isFinite)&&box.width>=100&&box.height>=100){this.viewBox={...box};this.resize();}}
  transform(c){const s=this.scale*this.dpr,b=this.viewBox;c.setTransform(this.portrait?0:s,this.portrait?s:0,this.portrait?-s:0,this.portrait?0:s,this.portrait?(this.ox+(b.height+b.y)*this.scale)*this.dpr:this.ox*this.dpr-b.x*s,this.portrait?this.oy*this.dpr-b.x*s:this.oy*this.dpr-b.y*s);}
  text(c,text,x,y){c.save();c.translate(x,y);if(this.portrait)c.rotate(-Math.PI/2);c.fillText(text,0,0);c.restore();}
  circle(c,x,y,r,color,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  // Lesson orbit guidance: accepted distance band and dashed goal circle per particle, centred on its well.
  orbitGuide(c,sim){
    if(sim.level?.kind!=='orbit'||sim.sandbox||sim.status==='won')return;
    const range=sim.level.radialRange||[.7,1.35],s=this.scale;
    for(const p of sim.particles){
      const center=sim.level.centers[p.group]||sim.level.centers[0];
      const src=(p.primary&&sim.fields.includes(p.primary)?p.primary:null)||sim.fields.filter(f=>f.mu>0).sort((a,b)=>Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y))[0];
      if(!src||!p.alive)continue;
      const inner=p.radius*range[0],outer=p.radius*range[1],ok=sim.status==='running'&&!p.issue;
      c.save();c.beginPath();c.arc(src.x,src.y,outer,0,Math.PI*2);c.arc(src.x,src.y,inner,0,Math.PI*2,true);c.fillStyle=ok?'rgba(143,245,148,.07)':'rgba(166,226,210,.035)';c.fill('evenodd');
      c.setLineDash([2/s,7/s]);this.circle(c,src.x,src.y,p.radius,ok?'rgba(143,245,148,.45)':'rgba(166,226,210,.22)',1/s);c.restore();
    }
  }
  // Speed tags sit just outside each system, on its outer side, clear of the strength label below it.
  speedTags(c,sim){
    if(!sim.level?.speeds)return;
    c.save();c.font=`bold ${Math.max(13,12/this.scale)}px monospace`;c.textBaseline='middle';c.fillStyle='#f0d49a';
    sim.level.speeds.forEach((pace,i)=>{
      const {x,y}=sim.level.centers[i],off=Math.max(...sim.particles.filter(p=>p.group===i).map(p=>p.radius))+Math.max(14,12/this.scale),left=this.portrait?y>H/2:x<W/2;
      c.textAlign=left?'right':'left';
      this.text(c,speedTag(pace),this.portrait?x:x+(left?-off:off),this.portrait?y+(left?off:-off):y);
    });c.restore();
  }
  holdRings(c,sim){
    if(sim.level?.kind!=='orbit'||sim.sandbox||!(sim.held>0)||sim.status==='won')return;
    const s=this.scale,r=13/s,sweep=Math.min(1,sim.progress)*Math.PI*2;
    for(const p of sim.particles){if(!p.alive)continue;c.save();this.circle(c,p.x,p.y,r,'rgba(143,245,148,.18)',2/s);c.strokeStyle='#8ff594';c.lineWidth=2.5/s;c.lineCap='round';c.beginPath();c.arc(p.x,p.y,r,-Math.PI/2,-Math.PI/2+sweep);c.stroke();c.restore();}
  }
  burst(c,sim,celebrate,reduced){
    if(!celebrate)return;
    const t=Math.min(1,(performance.now()-celebrate.start)/celebrate.duration),s=this.scale;
    for(const [x,y] of celebrate.points){
      c.save();
      if(reduced){this.circle(c,x,y,22/s,'rgba(143,245,148,.8)',2.5/s);c.restore();continue;}
      const ease=1-(1-t)**3;
      this.circle(c,x,y,(18+ease*90)/s,`rgba(143,245,148,${.75*(1-t)})`,2.5/s);
      this.circle(c,x,y,(10+ease*55)/s,`rgba(228,193,133,${.6*(1-t)})`,1.5/s);
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3,d=(14+ease*70)/s;c.fillStyle=i%2?`rgba(228,193,133,${1-t})`:`rgba(143,245,148,${1-t})`;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,(2.6*(1-t)+.6)/s,0,Math.PI*2);c.fill();}
      c.restore();
    }
  }
  draw(sim,{fields=true,prediction=true,selected=null,hint=false,home=false,reduced=false,impulsePreview=null,lab=false,ghostMarker=null,celebrate=null,strengthLabel=true}={}) {
    this.phase+=reduced?0:.008;
    const c=this.ctx,dpr=this.dpr;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.overlay.width,this.overlay.height);
    this.transform(c);
    for(const s of this.stars){c.fillStyle=`rgba(181,212,214,${s.r>1?.42:.2})`;c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.fill();}
    const sources=sim.sources;
    if(!home&&!sim.flight&&sim.ghost?.length){
      // Previous attempt in the lessons: a faint dashed path to compare against.
      c.save();c.lineWidth=Math.max(1.3,1.3/this.scale);c.setLineDash([4/this.scale,5/this.scale]);c.strokeStyle='rgba(176,192,192,.6)';
      for(const path of sim.ghost){if(path.length<2)continue;c.beginPath();c.moveTo(...path[0]);for(const p of path)c.lineTo(...p);c.stroke();}c.restore();
    }
    if(sim.flight){
      c.save();c.lineWidth=1/this.scale;c.setLineDash([3/this.scale,5/this.scale]);c.strokeStyle='#8c9a9a55';
      for(const path of sim.ghost||[]){if(!path.length)continue;c.beginPath();c.moveTo(...path[0]);for(const p of path)c.lineTo(...p);c.stroke();}c.setLineDash([]);
      if(ghostMarker){this.circle(c,...ghostMarker,13/this.scale,'#ffb19b',1.5/this.scale);}
      for(const g of sim.guides||[]){
        c.setLineDash(g.dash?[5/this.scale,6/this.scale]:[]);c.strokeStyle=g.color;c.lineWidth=(g.width||1.2)/this.scale;c.beginPath();
        if(g.line){c.moveTo(g.line[0],g.line[1]);c.lineTo(g.line[2],g.line[3]);}else c.arc(g.x,g.y,g.r,g.from??0,g.to??Math.PI*2);
        if(g.fill){c.fillStyle=g.fill;c.fill();}c.stroke();c.setLineDash([]);
      }
      for(const gate of sim.gates){this.circle(c,gate.x,gate.y,gate.r,gate.passed?'#a6e2d2':'#e7c787',2/this.scale);if(gate.passed)this.circle(c,gate.x,gate.y,gate.r-5,'#a6e2d277',1/this.scale);}
      if(sim.definition.mode==='escape'){c.setLineDash([4/this.scale,6/this.scale]);this.circle(c,500,320,430,'#e7c78777',1.5/this.scale);c.setLineDash([]);}
      for(let i=0;i<sim.particles.length;i++){const p=sim.particles[i];if(sim.status==='ready')this.arrow(c,p.x,p.y,p.vx*.8,p.vy*.8,'#a6e2d2');if(sim.definition.mode==='race'&&i===0)this.circle(c,p.x,p.y,18/this.scale,'#e7c787',1.5/this.scale);if(lab){this.arrow(c,p.x,p.y,p.vx*.8,p.vy*.8,'#a6e2d2');const dx=500-p.x,dy=320-p.y,r2=dx*dx+dy*dy+196;this.arrow(c,p.x,p.y,dx*sim.star.mu/r2**1.5*2,dy*sim.star.mu/r2**1.5*2,'#e7c787');}}
      c.restore();
    }
    if(fields && sources.length){
      c.strokeStyle='rgba(117,193,186,.07)';c.lineWidth=.8;
      for(let x=0;x<=W;x+=40){c.beginPath();for(let y=0;y<=H;y+=12){let xx=x,yy=y;for(const f of sources){const dx=x-f.x,dy=y-f.y,r=Math.hypot(dx,dy);const a=Math.min(19,Math.abs(f.mu)/70000/(1+r*r/16000));xx-=dx/(r||1)*a;yy-=dy/(r||1)*a;}if(y===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.stroke();}
      for(let y=0;y<=H;y+=40){c.beginPath();for(let x=0;x<=W;x+=12){let xx=x,yy=y;for(const f of sources){const dx=x-f.x,dy=y-f.y,r=Math.hypot(dx,dy);const a=Math.min(19,Math.abs(f.mu)/70000/(1+r*r/16000));xx-=dx/(r||1)*a;yy-=dy/(r||1)*a;}if(x===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.stroke();}
    }
    if(!home)this.orbitGuide(c,sim);
    if(!home&&sim.dailyZone){const z=sim.dailyZone;c.save();c.setLineDash([4/this.scale,7/this.scale]);this.circle(c,z.x,z.y,z.r,'rgba(229,199,139,.45)',1.2/this.scale);c.restore();}
    if(!home && (sim.status==='ready'||hint)) {
      for(const center of sim.level.centers){
        // An empty target glows gold so the tutorial's "gold circle" is easy to find.
        const empty=!sim.sandbox&&!sim.fields.some(f=>Math.hypot(f.x-center.x,f.y-center.y)<=45);
        const tr=empty?Math.max(28,20/this.scale):28;
        if(empty){c.fillStyle='rgba(240,201,126,.16)';c.beginPath();c.arc(center.x,center.y,tr,0,Math.PI*2);c.fill();this.circle(c,center.x,center.y,tr+(reduced?9:(8+Math.sin(this.phase*3)*4))/this.scale,'rgba(240,201,126,.45)',2/this.scale);}
        c.setLineDash([3,8]);this.circle(c,center.x,center.y,tr,empty?'rgba(240,201,126,.95)':'rgba(229,199,139,.65)',empty||sim.index===0?2.5:1);c.setLineDash([]);c.strokeStyle='#c8ad77';c.lineWidth=1;c.beginPath();c.moveTo(center.x-5,center.y);c.lineTo(center.x+5,center.y);c.moveTo(center.x,center.y-5);c.lineTo(center.x,center.y+5);c.stroke();}
    }
    const receiver=sim.level.receiver;
    if(receiver){
      const {x,y,r}=receiver;const glow=c.createRadialGradient(x,y,0,x,y,r*1.6);glow.addColorStop(0,'rgba(232,193,119,.12)');glow.addColorStop(1,'rgba(232,193,119,0)');c.fillStyle=glow;c.fillRect(x-r*2,y-r*2,r*4,r*4);
      this.circle(c,x,y,r,'#dfbe7e',1.8);this.circle(c,x,y,r+8,'rgba(223,190,126,.2)');
      c.fillStyle='#dfbe7e';c.font=`${Math.max(11,10/this.scale)}px monospace`;c.textAlign='center';this.text(c,`${sim.collected} / ${sim.level.required}`,x,y+4);this.text(c,'RECEIVER',this.portrait?x+80:x,this.portrait?y:y+r+28);
      c.strokeStyle='#7ed6d0';c.beginPath();c.moveTo(55,386);c.lineTo(75,400);c.lineTo(55,414);c.stroke();c.fillStyle='#92abae';this.text(c,'EMITTER',this.portrait?35:75,this.portrait?400:445);
    }
    if(sim.level.gate){const g=sim.level.gate;c.strokeStyle='#e7c787';c.lineWidth=3;c.beginPath();c.moveTo(g.x,g.y-g.h/2);c.lineTo(g.x,g.y+g.h/2);c.stroke();c.font='11px monospace';c.fillStyle='#e7c787';c.textAlign='center';c.save();c.translate(g.x+24,g.y);c.rotate(-Math.PI/2);c.fillText('EXIT',0,0);c.restore();}
    if(prediction && !home && sim.particles.length<16){
      c.save();c.beginPath();c.rect(0,0,W,H);c.clip();c.lineWidth=Math.max(1,.8/this.scale);c.setLineDash([3,6]);c.strokeStyle='rgba(224,195,132,.4)';
      for(const p of sim.particles.filter(p=>p.alive)){const pts=sim.predict(p);c.beginPath();c.moveTo(p.x,p.y);for(const [x,y]of pts)c.lineTo(x,y);c.stroke();}c.restore();
    }
    const lines=[],points=[];
    const add=(arr,x,y,color,alpha,size=1)=>arr.push(x,y,...color,alpha,size);
    if(home){
      // Analytic title-screen orbits; gameplay uses the numerical simulation.
      for(let orbit=0;orbit<7;orbit++){
        const a=85+orbit*28,b=a*.64,rotation=-.48;
        c.save();c.translate(520,320);c.rotate(rotation);c.strokeStyle=`rgba(131,207,197,${.1-orbit*.008})`;c.lineWidth=.7;c.beginPath();c.ellipse(0,0,a,b,0,0,Math.PI*2);c.stroke();c.restore();
        for(let j=0;j<68;j++){
          const theta=j/68*Math.PI*2+this.phase*(.55+orbit*.09),xx=Math.cos(theta)*a,yy=Math.sin(theta)*b;
          const x=520+xx*Math.cos(rotation)-yy*Math.sin(rotation),y=320+xx*Math.sin(rotation)+yy*Math.cos(rotation);
          const col=orbit%3===0?colors.gold:colors.cyan;
          add(points,x,y,col,j%17===0?.85:.22,j%17===0?12:3.6);
          if(j%17===0){for(let k=0;k<32;k++){const t=theta-k*.01,t2=t-.01;const project=t=>[520+Math.cos(t)*a*Math.cos(rotation)-Math.sin(t)*b*Math.sin(rotation),320+Math.cos(t)*a*Math.sin(rotation)+Math.sin(t)*b*Math.cos(rotation)];const p=project(t),p2=project(t2);add(lines,...p,col,(1-k/32)*.65);add(lines,...p2,col,(1-k/32)*.65);}}
        }
      }
    }else{
      for(const p of sim.particles){
        if(!p.alive)continue;
        const balanced=!sim.genesis&&!sim.flight&&!sim.sandbox&&sim.level?.kind==='orbit'&&sim.status!=='ready'&&p.issue===null&&sim.stable>0;
        const color=sim.genesis&&p.bodyType==='planet'&&!sim.isBalanced(p)?colors.coral:balanced?colors.green:p.group===1?colors.gold:colors.cyan;
        for(let i=1;i<p.trail.length;i++){const a=i/p.trail.length;add(lines,p.trail[i-1][0],p.trail[i-1][1],color,a*.6);add(lines,p.trail[i][0],p.trail[i][1],color,a*.6);}
        if(sim.genesis||sim.flight)for(let i=0;i<p.trail.length;i+=3){const q=p.trail[i];add(points,q[0],q[1],sim.genesis&&p.mass>0&&p.mass<25?[.42,.72,1]:color,(i+1)/p.trail.length*.12,14/this.scale);}
        const pixels=sim.genesis?(p.mass<1?4:p.kind==='celestial'?12:p.ice?18:10):20;
        add(points,p.x,p.y,color,sim.genesis&&p.mass<1?.5:1,Math.max(sim.genesis?3:18,pixels/this.scale));
      }
    }
    for(const source of sources){
      if(sim.genesis&&source.kind==='celestial')continue;
      if(sim.genesis&&!reduced){const echo=source.ttl===undefined?1:Math.min(1,source.ttl/(source.lifetime||3)),col=source.type==='paint'?[.64,.52,1]:source.mu<0?[1,.48,.6]:[.4,.74,1];for(let i=0;i<12;i++){const turn=(i/12+this.phase*.12)%1,r=(source.mu<0?turn:1-turn)*50,a=i*2.399+this.phase*.7;add(points,source.x+Math.cos(a)*r,source.y+Math.sin(a)*r,col,echo*.17,18/this.scale);}}
      if(source.type==='black-hole'){this.blackHole(c,source);continue;}
      const {x,y}=source,repel=source.mu<0,color=repel?'#ff8b79':source.type==='star'?'#efd296':'#8de1d6';
      const radius=source.type==='star'?Math.max(17,10/this.scale):Math.max(13,8/this.scale);
      const glow=c.createRadialGradient(x,y,0,x,y,70);glow.addColorStop(0,repel?'rgba(246,115,91,.2)':'rgba(115,223,210,.16)');glow.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=glow;c.fillRect(x-70,y-70,140,140);
      this.circle(c,x,y,radius+8,color+'55');this.circle(c,x,y,radius,color,1.5);
      c.fillStyle=color;c.shadowColor=color;c.shadowBlur=15;c.beginPath();c.arc(x,y,source.type==='star'?6:3,0,Math.PI*2);c.fill();c.shadowBlur=0;
      // Shape cue as well as colour: pull wells carry a plus, push wells a minus and dashed rings.
      if(source.type!=='star'){const g=Math.max(5,5/this.scale);c.strokeStyle=color;c.lineWidth=Math.max(1.5,1.5/this.scale);c.beginPath();const bar=this.portrait?[0,g]:[g,0];c.moveTo(x-bar[0],y-bar[1]);c.lineTo(x+bar[0],y+bar[1]);if(!repel){c.moveTo(x-bar[1],y-bar[0]);c.lineTo(x+bar[1],y+bar[0]);}c.stroke();}
      if(fields){if(repel)c.setLineDash([6,6]);for(const r of [45,80,120])this.circle(c,x,y,r,color+(r===45?'18':'0b'));c.setLineDash([]);}
      if(source.id===selected&&strengthLabel){c.setLineDash([3,4]);this.circle(c,x,y,31,'#eef5ef',1);c.setLineDash([]);c.font=`${Math.max(10,9/this.scale)}px monospace`;c.textAlign='center';c.fillStyle='#d8e6e2';this.text(c,`${Math.round(source.strength)}%`,this.portrait?x+53:x,this.portrait?y:y+48);}
    }
    if(sim.genesis)this.celestials(c,sim,selected);
    if(!home){this.speedTags(c,sim);this.holdRings(c,sim);this.burst(c,sim,celebrate,reduced);}
    if(impulsePreview){
      const p=impulsePreview;c.save();c.strokeStyle=p.near?'#ff9d78':'#a6e2d2';c.lineWidth=Math.max(1.2,1.2/this.scale);c.setLineDash([4/this.scale,5/this.scale]);c.beginPath();c.moveTo(...p.start);for(const q of p.points)c.lineTo(...q);c.stroke();c.setLineDash([]);this.arrow(c,...p.start,p.delta[0]*2,p.delta[1]*2,'#e7c787');c.restore();
    }
    if(lab&&sim.genesis){const b=[...sim.planets,...sim.comets].find(p=>p.id===selected);if(b){const dx=sim.core.x-b.x,dy=sim.core.y-b.y,r2=dx*dx+dy*dy+196,ax=dx*sim.core.mu/r2**1.5,ay=dy*sim.core.mu/r2**1.5;this.arrow(c,b.x,b.y,b.vx*.6,b.vy*.6,'#a6e2d2');this.arrow(c,b.x,b.y,ax*2,ay*2,'#e7c787');}}
    if(this.gl){const gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT);for(const [data,mode,isPoints]of [[lines,gl.LINES,false],[points,gl.POINTS,true]]){if(!data.length)continue;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.uniform1i(this.pointsUniform,isPoints?1:0);gl.drawArrays(mode,0,data.length/7);}}
    else {
      const f=this.fallback;f.setTransform(1,0,0,1,0,0);f.clearRect(0,0,this.canvas.width,this.canvas.height);this.transform(f);
      for(let i=0;i<lines.length;i+=14){f.strokeStyle=`rgba(${lines[i+2]*255},${lines[i+3]*255},${lines[i+4]*255},${lines[i+5]})`;f.beginPath();f.moveTo(lines[i],lines[i+1]);f.lineTo(lines[i+7],lines[i+8]);f.stroke();}
      for(let i=0;i<points.length;i+=7){f.fillStyle=`rgba(${points[i+2]*255},${points[i+3]*255},${points[i+4]*255},${points[i+5]})`;f.shadowBlur=10;f.shadowColor=f.fillStyle;f.beginPath();f.arc(points[i],points[i+1],points[i+6]/5,0,Math.PI*2);f.fill();}f.shadowBlur=0;
    }
  }
  blackHole(c,source){
    const {x,y,captureRadius:r}=source,s=this.scale;c.save();
    const glow=c.createRadialGradient(x,y,r*.7,x,y,r*1.9);glow.addColorStop(0,'#00000000');glow.addColorStop(.45,'#e7955230');glow.addColorStop(1,'#00000000');c.fillStyle=glow;c.fillRect(x-r*2,y-r*2,r*4,r*4);
    for(let i=0;i<5;i++){c.strokeStyle=i%2?'#e7c78755':'#f6a97b88';c.lineWidth=(i===2?3:1)/s;c.beginPath();c.ellipse(x,y,r*(1.12+i*.12),r*(.32+i*.055),-.3,0,Math.PI*2);c.stroke();}
    c.fillStyle='#020508';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    this.circle(c,x,y,r,'#ffb19b',1.5/s);c.setLineDash([3/s,5/s]);this.circle(c,x,y,r+8/s,'#ffb19b44',1/s);c.setLineDash([]);
    c.restore();
  }
  arrow(c,x,y,dx,dy,color){const length=Math.hypot(dx,dy);if(length<.1)return;const limit=Math.min(1,100/length),xx=x+dx*limit,yy=y+dy*limit,a=Math.atan2(dy,dx),h=7/this.scale;c.save();c.strokeStyle=color;c.lineWidth=1.5/this.scale;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineTo(xx-Math.cos(a-.45)*h,yy-Math.sin(a-.45)*h);c.moveTo(xx,yy);c.lineTo(xx-Math.cos(a+.45)*h,yy-Math.sin(a+.45)*h);c.stroke();c.restore();}
  celestials(c,sim,selected){
    const star=sim.core,s=this.scale;
    if(sim.mature){
      c.save();c.lineWidth=(sim.spec.zone[1]-sim.spec.zone[0]);this.circle(c,500,320,(sim.spec.zone[0]+sim.spec.zone[1])/2,'rgba(153,205,121,.055)',c.lineWidth);c.restore();
      for(const p of sim.planets){c.setLineDash([2,8]);this.circle(c,500,320,p.radius,'rgba(165,210,200,.11)',.7);c.setLineDash([]);}
    }
    if(star.mass>0){
      const r=Math.max(10/s,8+Math.sqrt(star.mass)*.5),glow=c.createRadialGradient(star.x,star.y,r*.1,star.x,star.y,r*4);
      glow.addColorStop(0,sim.spec.color+'aa');glow.addColorStop(.3,sim.spec.color+'28');glow.addColorStop(1,sim.spec.color+'00');c.fillStyle=glow;c.fillRect(star.x-r*4,star.y-r*4,r*8,r*8);
      const surface=c.createRadialGradient(star.x-r*.3,star.y-r*.35,0,star.x,star.y,r);surface.addColorStop(0,'#fff9e8');surface.addColorStop(.4,sim.spec.color);surface.addColorStop(1,sim.core.mass<500?'#704354':'#cd6e46');c.fillStyle=surface;c.beginPath();c.arc(star.x,star.y,r,0,Math.PI*2);c.fill();
      c.strokeStyle=sim.spec.color+'66';c.lineWidth=1.5;
      for(let i=0;i<4;i++){const a=sim.time*.15+i*Math.PI/2;c.beginPath();c.arc(star.x,star.y,r+5+Math.sin(sim.time+i)*3,a,a+.6);c.stroke();}
      if(sim.ignitedAt!==null&&sim.time-sim.ignitedAt<3){const age=sim.time-sim.ignitedAt;this.circle(c,star.x,star.y,r+age*90,`rgba(255,215,145,${.35*(1-age/3)})`,2);}
      if(selected==='star')this.circle(c,star.x,star.y,r+12,'#e5e9d8',1);
    }
    const palette={rocky:['#c0aa8c','#594940'],lava:['#ffbd71','#8d3439'],ice:['#d0eff3','#6393b1'],ocean:['#88dceb','#1d608e'],habitable:['#94dfce','#326e8e'],gas:['#e4c49c','#82708e']};
    const drawPlanet=(p,forming=false)=>{
      const r=Math.max(8/s,8+Math.sqrt(p.mass||0)*.4),color=palette[p.surface||'rocky'];
      if(p.ringMass){c.save();c.translate(p.x,p.y);c.rotate(-.5);c.strokeStyle='#c2baa280';c.lineWidth=4;c.beginPath();c.ellipse(0,0,r*2,r*.65,0,0,Math.PI*2);c.stroke();c.restore();}
      const shade=c.createRadialGradient(p.x-r*.35,p.y-r*.4,0,p.x,p.y,r);shade.addColorStop(0,color[0]);shade.addColorStop(.65,color[1]);shade.addColorStop(1,'#111a22');
      c.save();c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.clip();c.fillStyle=shade;c.fillRect(p.x-r,p.y-r,r*2,r*2);
      c.strokeStyle=(p.surface==='habitable'?'#9dd49d':p.surface==='gas'?'#f2dfbd':'#e0dbcc')+'50';c.lineWidth=r*.15;
      for(let i=0;i<4;i++){c.beginPath();const y=p.y-r*.6+i*r*.38;c.moveTo(p.x-r,y);c.bezierCurveTo(p.x-r*.3,y+Math.sin(i+(p.variant||0)*9)*r*.35,p.x+r*.4,y-r*.2,p.x+r,y+r*.25);c.stroke();}c.restore();
      this.circle(c,p.x,p.y,r+2,color[0]+'50',1);
      if(selected===p.id)this.circle(c,p.x,p.y,r+10,'#e5e9d8',1);
      if(forming){c.setLineDash([3,5]);this.circle(c,p.x,p.y,r+10,'#a6e2d260',1);c.setLineDash([]);}
    };
    for(const p of sim.planets)drawPlanet(p);
    for(const m of sim.moons){c.fillStyle='#deded2';c.beginPath();c.arc(m.x,m.y,Math.max(3,3/s),0,Math.PI*2);c.fill();}
    if(sim.formation)drawPlanet(sim.formation.body,true);
    if(!star.mass){c.setLineDash([3,6]);this.circle(c,500,320,26,'#d7c08d99');c.setLineDash([]);}
  }
  dispose(){this.resizeObserver.disconnect();if(this.gl){this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program);}}
}
