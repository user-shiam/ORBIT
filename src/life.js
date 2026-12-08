import {LIFE_CHAPTERS} from './life-data.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const TRAITS=[.15,.29,.43,.57,.71,.85];
const sum=a=>a.reduce((n,x)=>n+x,0);
export const abundance=p=>sum(p.bins);
export function traitMean(p){const n=abundance(p);return n?sum(p.bins.map((v,i)=>v*TRAITS[i]))/n:0;}
export function traitVariance(p){const m=traitMean(p),n=abundance(p);return n?sum(p.bins.map((v,i)=>v*(TRAITS[i]-m)**2))/n:0;}
export class LivingWorld{
  constructor(context={},mission=0){
    this.version=1;this.ruleset=1;this.freeplay=false;this.context=structuredClone(context);this.mission=mission;this.epoch=0;this.nextId=1;
    this.rng={ecology:(context.seed||7321)>>>0,evolution:((context.seed||7321)^0x91e10da5)>>>0,society:((context.seed||7321)^0xdeadbeef)>>>0};
    this.budget=120;this.heat=0;this.drought=0;this.corridor=true;this.populations=[];this.societies=[];this.events=[];this.predictions=[];
    this.births=0;this.mutations=0;this.speciations=0;this.isolated=0;this.hold=0;this.won=false;this.warning=null;this.autoPause=true;this.protectedUntil=0;this.collapseBaseline=0;this.changed=false;this.refuges=[];this.colony=null;this.transit=null;this.socialReady=0;this.conflict=false;this.crisisSeasons=0;this.baseMean=0;this.environmentStable=context.stable!==false;
    const warm=clamp(Number.isFinite(context.warmth)?context.warmth:.55,.3,.75),water=clamp(Number.isFinite(context.water)?context.water:.65,.35,.9);
    this.habitats=[{id:0,name:'Coast',temp:warm,water,resource:90},{id:1,name:'Upland',temp:clamp(warm-.23),water:water*.7,resource:70},{id:2,name:'Shallows',temp:clamp(warm+.08),water:.95,resource:100}];
    this.log('A new experiment begins on '+(context.name||'your world')+'.');this.setup(mission);
  }
  rand(domain='ecology'){this.rng[domain]=(Math.imul(this.rng[domain],1664525)+1013904223)>>>0;return this.rng[domain]/4294967296;}
  get definition(){return LIFE_CHAPTERS[this.mission];}
  log(text){this.events.push({epoch:this.epoch,text});if(this.events.length>120)this.events.shift();}
  make(habitat,role='producer',n=36,bins=null){
    const existing=this.populations.find(p=>p.habitat===habitat&&p.role===role&&abundance(p)>0);if(existing){existing.bins=existing.bins.map((v,i)=>v+(bins?bins[i]:n/6));return existing;}
    if(this.populations.length>=24)return null;
    const p={id:this.nextId++,parent:0,lineage:role+'-1',habitat,role,bins:bins||TRAITS.map(()=>n/6),isolated:0,extinct:false};this.populations.push(p);return p;
  }
  setup(m){
    if(m===1)this.make(0,'producer',90);
    if(m===2){this.make(0,'producer',12,[0,0,6,6,0,0]);this.make(1,'producer',12,[0,0,6,6,0,0]);this.corridor=false;}
    if([3,4].includes(m)){this.make(0,'producer',180);this.make(1,'producer',180);this.habitats[0].temp=.65;this.habitats[1].temp=.35;this.baseMean=traitMean(this.populations[0]);}
    if([6,8,9,10,11].includes(m))this.web(0);
    if(m===7){this.make(0,'grazer',18);this.make(0,'predator',6);this.habitats[0].resource=25;}
    if(m>=9){this.settle(true);this.settle(true);}
    if(m===10){this.drought=.55;this.log('Drought begins. Cooperation and conflict are both possible.');}
    if(m===11){this.heat=.18;this.drought=.2;this.log('Stellar warming: choose a stable destination and prepare a refuge.');}
  }
  web(h){this.make(h,'producer',240);this.make(h,'grazer',48);this.make(h,'predator',12);}
  spend(n){if(this.budget<n)return false;this.budget-=n;return true;}
  act(action,habitat=0,target=null){
    if(!Number.isInteger(habitat)||habitat<0||habitat>2)return false;
    if(['seed','grazer','predator'].includes(action)){
      if(!this.spend(8))return false;const made=this.make(habitat,action==='seed'?'producer':action,action==='seed'?50:action==='grazer'?20:6);if(!made){this.budget+=8;return false;}this.log('Introduced '+(action==='seed'?'producer':action)+' population in '+this.habitats[habitat].name+'. Creative seeding.');
    }else if(action==='protect'){
      if(!this.spend(12))return false;this.protectedUntil=this.epoch+24;this.log('Temporary habitat buffer: resources recover for 24 seasons.');
    }else if(action==='warm'||action==='cool'){
      if(!this.spend(8))return false;this.heat=clamp(this.heat+(action==='warm'?.16:-.16),-.4,.4);this.changed=true;this.log('Climate pulse changes habitat temperatures. Creative intervention.');
    }else if(action==='corridor'){
      this.corridor=!this.corridor;this.log(this.corridor?'Migration corridor opened.':'Habitats isolated; gene flow stops.');
    }else if(action==='remove'){
      this.collapseBaseline=sum(this.populations.filter(p=>p.habitat===habitat&&p.role==='grazer').map(abundance));for(const p of this.populations.filter(p=>p.habitat===habitat&&p.role==='producer'))p.bins.fill(0);this.log('Producer removed. Consumers lose their energy source.');
    }else if(action==='settle')return this.settle();
    else if(action==='trade'){
      if(this.societies.length<2)return false;for(const s of this.societies)s.trade=!s.trade;this.log(this.societies[0].trade?'Trade links opened.':'Trade links closed.');
    }else if(action==='institution'){
      if(this.societies.length<2||!this.spend(15))return false;for(const s of this.societies){s.institution=clamp(s.institution+.35);s.trust=clamp(s.trust+.12);}this.log('Shared-water agreement improves distribution and trust.');
    }else if(action==='aid'){
      if(!this.societies.length||!this.spend(10))return false;for(const s of this.societies){s.food=clamp(s.food+.3);s.health=clamp(s.health+.1);}this.log('Relief delivered; the ecological causes still matter.');
    }else if(action==='mediate'){
      if(!this.societies.length||!this.spend(8))return false;for(const s of this.societies){s.trust=clamp(s.trust+.25);s.grievance=clamp(s.grievance-.25);}if(this.conflict){this.conflict=false;this.log('Ceasefire: rebuilding can begin.');}else this.log('Communication restores some trust.');
    }else if(action==='refuge'){
      const d=this.context.destinations?.find(d=>d.id===target);if(!d||!d.stable||d.gas||this.refuges.includes(d.id)||!this.spend(25))return false;this.refuges.push(d.id);this.log('A sealed, water-recycling refuge is built on '+d.name+'. Speculative technology.');
    }else if(action==='launch'){
      const d=this.context.destinations?.find(d=>d.id===target);if(!d||!this.refuges.includes(d.id)||this.transit||this.colony||!this.societies.length)return false;
      const cost=Math.ceil(12+Math.abs(d.radius-(this.context.radius||190))*.08),s=this.societies.find(s=>s.population>50);if(!s||!this.spend(cost))return false;const passengers=Math.min(100,Math.floor(s.population/4));s.population-=passengers;this.transit={target:d.id,name:d.name,passengers,remaining:Math.max(3,Math.ceil(Math.abs(d.radius-(this.context.radius||190))/30))};this.log('Colony launched. '+passengers+' settlers leave their home. Transfer is an aggregate model.');
    }else return false;
    return true;
  }
  settle(authored=false){
    if(this.societies.length>=2||!authored&&this.socialReady<6)return false;
    this.societies.push({id:this.societies.length,name:this.societies.length?'South Reach':'North Haven',population:500,food:.75,health:.8,trust:.45,institution:.1,grievance:.1,trade:false,knowledge:.2,leader:1,tenure:0,displaced:0,factions:[.5,.3,.2]});this.log('A community forms. Social traits are authored in this scenario, not an inevitable evolutionary endpoint.');return true;
  }
  temperature(h){return clamp(h.temp+this.heat+Math.sin(this.epoch*.3+h.id)*.025);}
  total(role,h=null){return sum(this.populations.filter(p=>p.role===role&&(h===null||p.habitat===h)).map(abundance));}
  get viable(){return this.populations.filter(p=>abundance(p)>=3);}
  capacity(p){
    const h=this.habitats[p.habitat],food=p.role==='producer'?h.resource:p.role==='grazer'?this.total('producer',p.habitat)*.22:this.total('grazer',p.habitat)*.3;
    return Math.max(0,food*(p.role==='producer'?4:1));
  }
  sample(weights,n,domain='evolution'){
    const result=weights.map(()=>0),total=sum(weights);if(total<=0)return result;
    const trials=Math.floor(n)+(n%1>0&&this.rand(domain)<n%1?1:0);for(let i=0;i<Math.min(800,trials);i++){let pick=this.rand(domain)*total;for(let j=0;j<weights.length;j++){pick-=weights[j];if(pick<=0||j===weights.length-1){result[j]++;break;}}}return result;
  }
  step(){
    if(this.won&&!this.freeplay||this.warning)return false;this.epoch++;
    for(const h of this.habitats){const moisture=clamp(h.water-this.drought+(this.epoch<this.protectedUntil?.5:0)),productivity=moisture*(this.environmentStable?1:.3);h.resource=clamp(h.resource+productivity*12-3-this.total('producer',h.id)*.008,0,120);}
    for(const p of this.populations){
      const n=abundance(p);if(!n)continue;
      if(this.mission===2){p.bins=this.sample(p.bins,12);continue;}
      const t=this.temperature(this.habitats[p.habitat]),k=this.capacity(p),predation=p.role==='producer'?this.total('grazer',p.habitat)*.001:p.role==='grazer'?this.total('predator',p.habitat)*.003:0;
      const birthsBefore=this.births;const offspring=p.bins.map((v,i)=>{const fit=Math.exp(-(((TRAITS[i]-t)/.23)**2)),growth=k>0?.3*fit*Math.max(0,1-n/k):0,death=.025+(1-fit)*.1+predation+(n>k?.12:0);const births=v*growth;this.births+=births;return Math.max(0,v+births-v*death);});
      const nextN=clamp(sum(offspring),0,600),next=this.sample(offspring,nextN);
      for(let i=0;i<next.length;i++){if(next[i]>0&&this.rand('evolution')<Math.min(.3,(this.births-birthsBefore)/Math.max(1,nextN)*.6)){const j=clamp(i+(this.rand('evolution')<.5?-1:1),0,5);if(i!==j){next[i]--;next[j]++;this.mutations++;}}}p.bins=next;
      if(abundance(p)===0&&!p.extinct){p.extinct=true;this.log(p.role+' lineage '+p.id+' disappeared from '+this.habitats[p.habitat].name+'.');}
    }
    if(this.corridor&&this.mission!==2){
      for(const p of [...this.populations]){const n=abundance(p);if(n<30)continue;const destination=(p.habitat+1)%3,target=this.populations.find(q=>q.habitat===destination&&q.role===p.role&&q.lineage===p.lineage);if(target)for(let i=0;i<6;i++){const move=Math.floor(p.bins[i]*.02);p.bins[i]-=move;target.bins[i]+=move;}}
    }
    if(!this.corridor){this.isolated++;const ps=this.viable.filter(p=>p.role==='producer');if(ps.length>=2&&Math.abs(traitMean(ps[0])-traitMean(ps[1]))>.12&&this.isolated>=10&&this.mission!==2&&this.speciations===0){ps[1].parent=ps[0].id;ps[1].lineage='daughter-'+ps[1].id;this.speciations++;this.log('An isolated viable population becomes a daughter lineage under the divergence rule.');}}
    if(this.corridor)this.isolated=0;
    const web=['producer','grazer','predator'].every(r=>this.total(r)>=3);this.socialReady=web?this.socialReady+1:0;
    this.stepSocieties();
    if(this.transit&&--this.transit.remaining<=0){this.colony={...this.transit,food:.8};this.transit=null;this.log('The colony reaches its refuge. A living community survives on another world.');}
    this.checkGoal();
    if(this.autoPause&&!this.won&&this.epoch%8===0&&(this.viable.length===0||this.societies.some(s=>s.food<.2))){this.warning=this.viable.length?'Food security is critical. Aid, trade, protect or rewind.':'No viable populations remain. Seed a new lineage or rewind.';this.log(this.warning);}
    return true;
  }
  stepSocieties(){
    const eco=clamp(this.total('producer')/180),trade=this.societies.length===2&&this.societies.every(s=>s.trade);
    for(const s of this.societies){
      const supply=clamp(eco*(1-this.drought*.45)+s.institution*.25+(trade?.18:0));s.food=clamp(s.food+(supply-.55-clamp(s.population/10000,0,.3))*.09);
      s.population=clamp(s.population*(1+(s.food-.45)*.012*(1-s.population/5000)-(this.conflict?.012:0)),0,5000);s.health=clamp(s.health+(s.food-.5)*.02);
      s.trust=clamp(s.trust+(trade?.012:-.003)+s.institution*.003-(this.conflict?.02:0));s.grievance=clamp(s.grievance+(s.food<.35?.015:-.007));s.knowledge=clamp(s.knowledge+(s.food>.5?.005:0));
      s.tenure++;if(s.tenure>=24){s.tenure=0;s.leader++;s.factions=this.sample(s.factions,100,'society').map(n=>n/100);this.log(s.name+' appoints leader '+s.leader+'. The community retains its history.');}
    }
    if(this.societies.length===2){const [a,b]=this.societies;if(trade){const transfer=(a.food-b.food)*.06;a.food-=transfer;b.food+=transfer;}
      const risk=clamp((1-(a.food+b.food)/2)*.08+(a.grievance+b.grievance)*.025-(a.trust+b.trust)*.025-(a.institution+b.institution)*.025-(trade?.025:0),0,.15);
      if(!this.conflict&&risk>0&&this.rand('society')<risk){this.conflict=true;this.log('A crisis escalates. Infrastructure and trust suffer; mediation remains possible.');}
      if(this.conflict){for(const s of this.societies){s.food=clamp(s.food-.015);s.displaced+=s.population*.005;s.institution=clamp(s.institution-.005);}if(this.rand('society')<.06){this.conflict=false;this.log('A ceasefire opens the way to recovery.');}}
    }
    if(this.mission===10)this.crisisSeasons++;
  }
  checkGoal(){
    if(this.won)return;
    const m=this.mission,roles=['producer','grazer','predator'],web=roles.every(r=>this.total(r)>=3);let good=false;
    if(m===0)good=new Set(this.viable.map(p=>p.habitat)).size>=2;
    if(m===1)good=this.births>=20&&this.mutations>0;
    if(m===2)good=this.epoch>=8&&Math.abs(traitMean(this.populations[0])-traitMean(this.populations[1]))>.035;
    if(m===3)good=this.changed&&this.viable.length>0&&Math.abs(traitMean(this.populations[0])-this.baseMean)>.035;
    if(m===4)good=this.speciations>0;
    if(m===5||m===7)good=web;
    if(m===6)good=this.collapseBaseline>0&&this.total('grazer',0)<this.collapseBaseline*.65;
    if(m===8)good=this.societies.length===2&&this.societies.every(s=>s.population>100)&&web;
    if(m===9)good=this.societies.length===2&&this.societies.every(s=>s.institution>=.3&&s.food>.5)&&!this.conflict;
    if(m===10)good=this.crisisSeasons>=12&&this.societies.every(s=>s.population>100&&s.food>.35)&&!this.conflict;
    if(m===11)good=!!this.colony&&this.colony.passengers>0;
    this.hold=good?this.hold+1:0;const needed=m===0?10:[5,7,9].includes(m)?8:1;if(this.hold>=needed){this.won=true;this.log(this.definition.name+' objective observed in the simulation.');}
  }
  advance(n){let count=0;for(let i=0;i<Math.min(256,Math.max(0,Math.floor(n)));i++){if(!this.step())break;count++;}return count;}
  predict(choice){this.predictions.push({epoch:this.epoch,choice,before:this.viable.length});if(this.predictions.length>30)this.predictions.shift();this.log('Prediction recorded: '+choice+'. Outcomes remain uncertain.');}
  snapshot(){return structuredClone(Object.fromEntries(Object.entries(this)));}
  static restore(s){
    try{
      if(!s||s.version!==1||s.ruleset!==1||!Number.isInteger(s.mission)||s.mission<0||s.mission>=12||!Number.isInteger(s.epoch)||s.epoch<0||s.epoch>1e7||!Array.isArray(s.populations)||s.populations.length>24||s.habitats?.length!==3||s.societies?.length>2||s.events?.length>120)return null;
      const visit=(v,d=0)=>d<12&&(typeof v==='number'?Number.isFinite(v):typeof v==='string'?v.length<1000:Array.isArray(v)?v.length<=256&&v.every(x=>visit(x,d+1)):v&&typeof v==='object'?Object.entries(v).every(([k,x])=>!['__proto__','constructor','prototype'].includes(k)&&visit(x,d+1)):v===null||typeof v==='boolean');if(!visit(s))return null;
      if(!Number.isFinite(s.budget)||s.budget<0||s.budget>120||!s.rng||['ecology','evolution','society'].some(k=>!Number.isInteger(s.rng[k])||s.rng[k]<0||s.rng[k]>4294967295)||s.habitats.some((h,i)=>h.id!==i||h.temp<0||h.temp>1||h.water<0||h.water>1||h.resource<0||h.resource>120))return null;
      if(s.populations.some(p=>!Number.isInteger(p.habitat)||p.habitat<0||p.habitat>2||!['producer','grazer','predator'].includes(p.role)||p.bins?.length!==6||p.bins.some(n=>n<0||n>800)))return null;
      const g=new LivingWorld(s.context,s.mission);for(const k of Object.keys(g)){if(!(k in s))return null;g[k]=structuredClone(s[k]);}return g;
    }catch{return null;}
  }
}
