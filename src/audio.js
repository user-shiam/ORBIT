export class Sound {
  constructor(enabled=false){this.enabled=enabled;this.context=null;this.last=0;}
  async unlock(){
    if(!this.enabled)return;
    try {if(!this.context)this.context=new AudioContext();if(this.context.state==='suspended')await this.context.resume();}catch {this.enabled=false;}
  }
  tone(kind='tap') {
    if(!this.enabled||!this.context||this.context.state!=='running')return;
    const now=this.context.currentTime;
    if(kind==='collect'&&now-this.last<.15)return;this.last=now;
    const notes=kind==='win'?[261.63,329.63,392,523.25]:[kind==='lost'?98:kind==='collect'?659.25:kind==='orbit'?220:440];
    notes.forEach((f,i)=>{const o=this.context.createOscillator(),g=this.context.createGain();const t=now+i*.14;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);o.connect(g);g.connect(this.context.destination);o.start(t);o.stop(t+1.4);});
  }
  // Short soft note whose pitch climbs as a balance hold fills (progress 0–1).
  rise(progress=0){
    if(!this.enabled||!this.context||this.context.state!=='running')return;
    const now=this.context.currentTime,steps=[293.66,329.63,369.99,392,440,493.88,554.37,587.33],f=steps[Math.min(steps.length-1,Math.floor(Math.max(0,progress)*steps.length))];
    const o=this.context.createOscillator(),g=this.context.createGain();o.type='triangle';o.frequency.value=f;
    g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.03,now+.02);g.gain.exponentialRampToValueAtTime(.0001,now+.35);o.connect(g);g.connect(this.context.destination);o.start(now);o.stop(now+.4);
  }
  universe(model){
    if(!this.enabled||!this.context||this.context.state!=='running')return;
    const now=this.context.currentTime;if(now-(this.lastUniverse??-10)<1.2)return;this.lastUniverse=now;
    const stable=model.planets.filter(p=>model.isBalanced(p)),notes=stable.length?[261.63,329.63,392].slice(0,Math.min(3,stable.length)):model.core.mass?[130.81+model.core.mass/30]:[];
    for(const f of notes){const o=this.context.createOscillator(),gain=this.context.createGain();o.type='sine';o.frequency.value=f;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.012,now+.08);gain.gain.exponentialRampToValueAtTime(.0001,now+1.05);o.connect(gain);gain.connect(this.context.destination);o.start(now);o.stop(now+1.1);}
  }
}

const PATTERNS={tap:8,place:10,collect:8,balanced:18,lost:[30,40,30],win:[25,60,25,60,60]};
// Haptic feedback on phones that support it. Silently does nothing elsewhere.
export class Haptics {
  constructor(enabled=true){this.enabled=enabled;}
  get supported(){return typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';}
  buzz(kind='tap'){if(!this.enabled||!this.supported)return;try{navigator.vibrate(PATTERNS[kind]??PATTERNS.tap);}catch{}}
}
