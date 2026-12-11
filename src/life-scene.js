import {abundance} from './life.js';
const W=720,H=440,TAU=Math.PI*2;
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const regions=[{x:220,y:280},{x:225,y:90},{x:600,y:245}];
export class LifeScene{
  constructor(canvas,onSelect){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.phase=0;this.pulses=[];this.onSelect=onSelect;this.zoom=1;this.view={x:0,y:0,width:W,height:H};
    this.resize=()=>{const r=canvas.getBoundingClientRect(),d=Math.min(2,globalThis.devicePixelRatio||1);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));};
    this.observer=new ResizeObserver(this.resize);this.observer.observe(canvas);this.resize();
    this.down=e=>{if(e.isPrimary)this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};};
    this.up=e=>{const p=this.pointer;this.pointer=null;if(!p||p.id!==e.pointerId||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)return;const r=canvas.getBoundingClientRect(),x=this.view.x+(e.clientX-r.left)/r.width*this.view.width,y=this.view.y+(e.clientY-r.top)/r.height*this.view.height;this.onSelect(this.habitatAt(x,y));};
    this.cancel=()=>{this.pointer=null;};
    this.key=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();this.onSelect((this.selected+(e.key==='ArrowRight'?1:2))%3);}};
    canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointerup',this.up);canvas.addEventListener('pointercancel',this.cancel);canvas.addEventListener('keydown',this.key);
  }
  habitatAt(x,y){const shore=y<175?470-y/175*20:450+(y-175)/265*70;return x>shore?2:y<160+Math.sin(Math.min(1,x/450)*Math.PI)*15+x/450*15?1:0;}
  path(h){const p=new Path2D();if(h===1){p.moveTo(0,0);p.lineTo(470,0);p.bezierCurveTo(455,70,445,130,450,175);p.bezierCurveTo(310,205,130,175,0,160);}else if(h===0){p.moveTo(0,160);p.bezierCurveTo(130,175,310,205,450,175);p.bezierCurveTo(465,265,500,350,520,440);p.lineTo(0,440);}else{p.moveTo(470,0);p.lineTo(720,0);p.lineTo(720,440);p.lineTo(520,440);p.bezierCurveTo(500,350,465,265,450,175);p.bezierCurveTo(445,130,455,70,470,0);}p.closePath();return p;}
  pulse(h,kind){this.pulses.push({h,kind,age:0});this.pulses=this.pulses.slice(-4);}
  draw(g,{selected=0,running=false,reduced=false,dt=0}={}){
    const c=this.ctx;if(!c)return;this.selected=selected;
    if(running&&!reduced)this.phase+=Math.min(.1,Math.max(0,dt));
    for(const p of this.pulses)p.age+=Math.min(.1,Math.max(0,dt));this.pulses=this.pulses.filter(p=>p.age<1.6);
    const region=regions[selected],vw=W/this.zoom,vh=H/this.zoom;this.view={x:Math.max(0,Math.min(W-vw,region.x-vw/2)),y:Math.max(0,Math.min(H-vh,region.y-vh/2)),width:vw,height:vh};
    const sx=this.canvas.width/vw,sy=this.canvas.height/vh;c.setTransform(sx,0,0,sy,-this.view.x*sx,-this.view.y*sy);c.clearRect(0,0,W,H);this.canvas.dataset.zoom=String(this.zoom);
    const effects=g.environmentEffects,wet=g.effectiveDrought,light=Math.min(1.2,effects.light);
    const sea=c.createLinearGradient(430,0,W,H);sea.addColorStop(0,'#1c6471');sea.addColorStop(1,'#092335');c.fillStyle=sea;c.fillRect(0,0,W,H);
    c.save();c.clip(this.path(2));
    for(let i=0;i<17;i++){const y=20+i*28;c.beginPath();for(let x=440;x<=W;x+=12){const yy=y+Math.sin(x*.025+this.phase*.5+i)*4;if(x===440)c.moveTo(x,yy);else c.lineTo(x,yy);}c.strokeStyle=i%3?'#7dbab51a':'#a0e2d438';c.lineWidth=i%3?1:2;c.stroke();}c.restore();
    const living=g.total('producer',0)>0;c.fillStyle=wet>.45?'#5a4a35':living?'#244d3b':'#35413a';c.fill(this.path(0));c.fillStyle='#283c44';c.fill(this.path(1));
    c.save();c.clip(this.path(1));
    for(let i=0;i<7;i++){const x=i*82-15,top=25+noise(i+9)*55;c.beginPath();c.moveTo(x-60,170);c.lineTo(x+45,top);c.lineTo(x+135,205);c.closePath();c.fillStyle=i%2?'#45626a':'#35515d';c.fill();c.beginPath();c.moveTo(x+45,top);c.lineTo(x+135,205);c.lineTo(x+60,175);c.closePath();c.fillStyle='#102b37aa';c.fill();if(g.temperature(g.habitats[1])<.4){c.beginPath();c.moveTo(x+45,top);c.lineTo(x+62,top+28);c.lineTo(x+48,top+20);c.lineTo(x+29,top+27);c.closePath();c.fillStyle='#c2d5d4bb';c.fill();}}c.restore();
    c.save();c.clip(this.path(0));for(let i=0;i<80;i++){const x=noise(i+28)*480,y=170+noise(i+13)*300;c.fillStyle=wet>.4?'#b6985928':'#7da68c18';c.fillRect(x,y,3+noise(i)*8,1);}c.restore();
    const shore=this.path(2);c.strokeStyle='#c2dbba55';c.lineWidth=3;c.stroke(shore);
    if(g.corridor){c.save();c.setLineDash([6,8]);c.strokeStyle='#d5d9a14d';c.lineWidth=2;c.beginPath();c.moveTo(225,110);c.quadraticCurveTo(290,270,500,260);c.stroke();c.setLineDash([]);c.restore();}
    let visible=0;const limit=Math.max(1,Math.floor(240/Math.max(1,g.populations.filter(p=>abundance(p)>0).length)));
    for(const p of g.populations){const n=abundance(p);if(n<=0)continue;const count=Math.min(Math.ceil(n),limit,p.role==='producer'?52:20,Math.max(1,Math.ceil(Math.sqrt(n)*(p.role==='producer'?2.1:1.6))));c.save();c.clip(this.path(p.habitat));
      for(let i=0;i<count;i++){const seed=p.id*97+i*13,base=this.point(p.habitat,seed),speed=p.role==='predator'?1.1:.5,move=p.role==='producer'?0:1,x=base.x+Math.sin(this.phase*speed+seed)*16*move,y=base.y+Math.cos(this.phase*speed*.8+seed)*9*move,angle=Math.cos(this.phase*speed+seed)*.35;
        if(p.role==='producer'){let pick=noise(seed+71)*n,bin=0;while(bin<5&&pick>p.bins[bin]){pick-=p.bins[bin];bin++;}this.plant(c,x,y,seed,p.habitat,.15+bin*.14);}else this.creature(c,x,y,angle,p.role,p.habitat,seed);visible++;
      }c.restore();
    }
    this.communities(c,g,reduced);
    if(wet>.3){c.save();c.globalAlpha=Math.min(.18,wet*.2);c.fillStyle='#d1a96c';c.fill(this.path(0));c.restore();}
    if(g.activeEvents.some(e=>e.kind==='veil')){c.fillStyle='#08121c44';c.fillRect(0,0,W,H);for(let i=0;i<12;i++){const x=(noise(i+44)*W+this.phase*5)%W,y=noise(i+37)*H;c.fillStyle='#8696a516';c.beginPath();c.ellipse(x,y,90,18,0,0,TAU);c.fill();}}
    if(g.activeEvents.some(e=>e.kind==='rains')){c.strokeStyle='#b1e2dd66';c.lineWidth=1;for(let i=0;i<35;i++){const x=noise(i+801)*W,y=(noise(i+66)*H+this.phase*65)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+12);c.stroke();}}
    if(light<1){c.fillStyle=`rgba(0,8,18,${(1-light)*.25})`;c.fillRect(0,0,W,H);}
    c.save();c.strokeStyle='#b7f0dc';c.lineWidth=2.5;c.setLineDash([8,8]);c.stroke(this.path(selected));c.restore();
    if(Number.isInteger(this.guideTarget)){const q=regions[this.guideTarget];c.strokeStyle='#e7c787';c.lineWidth=3;c.beginPath();c.arc(q.x,q.y,22,0,TAU);c.stroke();c.beginPath();c.moveTo(q.x-7,q.y-37);c.lineTo(q.x,q.y-28);c.lineTo(q.x+7,q.y-37);c.stroke();}
    for(const p of this.pulses){const q=regions[p.h],r=reduced?35:18+p.age*48;c.save();c.globalAlpha=(1-p.age/1.6)*.8;c.strokeStyle=p.kind==='remove'?'#ffb19b':'#c6f4c7';c.lineWidth=3;c.beginPath();c.arc(q.x,q.y,r,0,TAU);c.stroke();c.restore();}
    if(this.zoom===1)this.labels(c,g);this.canvas.dataset.visualGroups=String(visible);
  }
  point(h,seed){
    for(let n=0;n<12;n++){const x=20+noise(seed+n*41)*(W-40),y=20+noise(seed+7+n*23)*(H-40);if(this.habitatAt(x,y)===h)return {x,y};}return {x:regions[h].x+noise(seed)*35,y:regions[h].y+noise(seed+3)*25};
  }
  plant(c,x,y,seed,h,trait){
    const r=5+noise(seed+9)*7,sway=Math.sin(this.phase*.7+seed)*1.5;c.save();c.translate(x,y);c.strokeStyle=h===2?'#7bd4ca':trait>.65?'#b5c77c':'#82cda0';c.fillStyle=h===2?'#61bfb6':'#74ba8d';c.lineWidth=2;
    if(h===2){c.beginPath();c.moveTo(0,5);c.quadraticCurveTo(-r*.7,sway-r,0,-r*1.6);c.moveTo(0,-r*.6);c.lineTo(r*.7,-r);c.moveTo(-2,0);c.lineTo(-r*.7,-r*.4);c.stroke();}else{c.beginPath();c.moveTo(0,4);c.lineTo(sway,-r);c.stroke();for(const [dx,dy]of [[-4,-r*.6],[4,-r],[0,-r*1.4]]){c.beginPath();c.ellipse(dx+sway,dy,4+noise(seed)*3,3,dx*.12,0,TAU);c.fill();}}c.restore();
  }
  creature(c,x,y,angle,role,h,seed){
    c.save();c.translate(x,y);c.rotate(angle);const r=role==='predator'?6:4.5;c.fillStyle=role==='predator'?'#efaa8d':'#ebd69b';c.strokeStyle=c.fillStyle;c.lineWidth=1.5;c.beginPath();if(role==='predator'){c.moveTo(r*1.4,0);c.lineTo(-r,r*.75);c.lineTo(-r,-r*.75);c.closePath();}else c.ellipse(0,0,r*1.35,r*.7,0,0,TAU);c.fill();c.beginPath();c.moveTo(-r,0);c.lineTo(-r*1.8,Math.sin(this.phase*2+seed)*3);c.stroke();if(h!==2){const leg=Math.sin(this.phase*2+seed)*3;c.beginPath();c.moveTo(-2,2);c.lineTo(-3+leg,6);c.moveTo(3,2);c.lineTo(4-leg,6);c.stroke();}c.fillStyle='#112024';c.beginPath();c.arc(r*.6,-1,1,0,TAU);c.fill();c.restore();
  }
  communities(c,g,reduced){
    const sites=[{x:190,y:254},{x:340,y:342}];
    if(g.societies.length===2&&g.societies.every(s=>s.trade)){c.strokeStyle=g.conflict?'#dfb18566':'#b8e4c988';c.lineWidth=2;c.beginPath();c.moveTo(sites[0].x,sites[0].y);c.quadraticCurveTo(280,245,sites[1].x,sites[1].y);c.stroke();for(let i=0;i<5;i++){const t=((reduced?0:this.phase*.08)+i/5)%1,x=(1-t)**2*190+2*(1-t)*t*280+t*t*340,y=(1-t)**2*254+2*(1-t)*t*245+t*t*342;c.fillStyle='#e2d9a4';c.fillRect(x-2,y-2,4,4);}}
    g.societies.forEach((s,i)=>{const site=sites[i],count=Math.min(16,Math.max(1,Math.ceil(s.population/90)));for(let j=0;j<count;j++){const x=site.x+Math.cos(j*2.4)*Math.sqrt(j)*13,y=site.y+Math.sin(j*2.4)*Math.sqrt(j)*9,h=8+s.knowledge*12+noise(j+33)*7;c.fillStyle=s.population<1||g.conflict&&j%4===0?'#394547':'#bcb895';c.fillRect(x-5,y-h,10,h);c.fillStyle='#658e91';c.beginPath();c.moveTo(x-8,y-h);c.lineTo(x,y-h-7);c.lineTo(x+8,y-h);c.closePath();c.fill();if(s.food>.35&&s.population>=1){c.fillStyle='#ffde9a';c.fillRect(x-1,y-h+4,2,3);}}});
    if(g.transit||g.colony){const start={x:390,y:110},end={x:640,y:68},d=g.context.destinations?.find(d=>d.id===(g.transit||g.colony).target),duration=Math.max(3,Math.ceil(Math.abs((d?.radius||190)-(g.context.radius||190))/30)),progress=g.colony?1:Math.max(0,1-g.transit.remaining/duration);c.save();c.setLineDash([4,8]);c.strokeStyle='#a6e2d277';c.beginPath();c.moveTo(start.x,start.y);c.quadraticCurveTo(500,5,end.x,end.y);c.stroke();c.setLineDash([]);const t=progress,x=(1-t)**2*start.x+2*(1-t)*t*500+t*t*end.x,y=(1-t)**2*start.y+2*(1-t)*t*5+t*t*end.y;c.fillStyle='#e5efd8';c.beginPath();c.moveTo(x+7,y);c.lineTo(x-5,y-4);c.lineTo(x-3,y+5);c.closePath();c.fill();c.fillStyle='#102e3d';c.beginPath();c.arc(end.x,end.y,25,0,TAU);c.fill();c.strokeStyle=g.colony?'#c3e6ba':'#7998a3';c.stroke();if(g.colony){c.fillStyle='#f0da9b';for(let i=0;i<5;i++)c.fillRect(end.x-12+i*5,end.y-2,3,5);}c.restore();}
  }
  labels(c,g){
    c.font='16px Arial';c.textAlign='left';for(const [h,x,y]of [[1,24,29],[0,24,413],[2,570,413]]){c.fillStyle='#07151dbb';c.fillRect(x-7,y-18,115,27);c.fillStyle='#d5e5de';c.fillText(g.habitats[h].name,x,y);}
  }
  dispose(){this.observer.disconnect();this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointerup',this.up);this.canvas.removeEventListener('pointercancel',this.cancel);this.canvas.removeEventListener('keydown',this.key);}
}
