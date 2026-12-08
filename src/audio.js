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
  universe(model){
    if(!this.enabled||!this.context||this.context.state!=='running')return;
    const now=this.context.currentTime;if(now-(this.lastUniverse??-10)<1.2)return;this.lastUniverse=now;
    const stable=model.planets.filter(p=>model.isBalanced(p)),notes=stable.length?[261.63,329.63,392].slice(0,Math.min(3,stable.length)):model.core.mass?[130.81+model.core.mass/30]:[];
    for(const f of notes){const o=this.context.createOscillator(),gain=this.context.createGain();o.type='sine';o.frequency.value=f;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.012,now+.08);gain.gain.exponentialRampToValueAtTime(.0001,now+1.05);o.connect(gain);gain.connect(this.context.destination);o.start(now);o.stop(now+1.1);}
  }
}
