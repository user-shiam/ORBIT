import {LivingWorld} from './life.js';
import {LIFE_CHAPTERS} from './life-data.js';
export class LifeLibrary{
  constructor(storage=null){
    this.storage=storage;this.available=true;this.readOnly=false;this.lastSerialized=null;this.statusMessage='';this.completed=[];this.entries=[];this.active=null;
    try{
      this.storage=storage||globalThis.localStorage;const raw=this.storage?.getItem('orbit-life-v1');this.lastSerialized=raw??null;const d=raw?JSON.parse(raw):null;
      if(d!==null){
        if(d?.version!==1||!Array.isArray(d.entries)||!Array.isArray(d.completed)){this.readOnly=true;this.statusMessage='This save format could not be loaded. The original data is preserved; this session will not overwrite it.';}
        else{
          this.completed=[...new Set(d.completed.filter(id=>LIFE_CHAPTERS.some(m=>m.id===id)))];if(d.completed.some(id=>!LIFE_CHAPTERS.some(m=>m.id===id)))this.readOnly=true;const keys=new Set();
          for(const e of d.entries.slice(0,8)){
            if(!e||typeof e.key!=='string'||e.key.length>=150||keys.has(e.key)||!LivingWorld.restore(e.world)){this.readOnly=true;continue;}keys.add(e.key);
            const checkpoints=Array.isArray(e.checkpoints)?e.checkpoints:[],branches=Array.isArray(e.branches)?e.branches:[];
            const validCheckpoints=checkpoints.filter(s=>s&&LivingWorld.restore(s.world)),validBranches=branches.filter(b=>b&&typeof b.name==='string'&&b.name.length<200&&LivingWorld.restore(b.world));
            if(validCheckpoints.length!==checkpoints.length||validBranches.length!==branches.length)this.readOnly=true;
            this.entries.push({...e,checkpoints:validCheckpoints.slice(-8),branches:validBranches.slice(-4)});
          }
          if(d.entries.length>8)this.readOnly=true;
          if(this.readOnly)this.statusMessage='Some saved history could not be loaded. Readable worlds remain available; the original save will not be overwritten.';
          this.active=this.entries.some(e=>e.key===d.active)?d.active:null;
        }
      }
    }catch{this.available=false;this.readOnly=true;this.statusMessage='Saved data is unreadable or storage is unavailable. The original data is preserved; changes remain in this session.';}
  }
  hasRoom(context){return this.entries.length<8||this.entries.some(e=>e.key===context.systemId+':'+context.planetId);}
  get entry(){return this.entries.find(e=>e.key===this.active);}
  open(context,mission=null){
    const key=context.systemId+':'+context.planetId;let e=this.entries.find(e=>e.key===key);if(!e){if(this.entries.length>=8)return null;e={key,world:new LivingWorld(context,mission??this.next).snapshot(),checkpoints:[],branches:[]};this.entries.push(e);}this.active=key;
    if(mission!==null&&e.world.mission!==mission){e.branches.push({name:'Before '+LIFE_CHAPTERS[mission].name,world:e.world});e.branches=e.branches.slice(-4);e.world=new LivingWorld(context,mission).snapshot();e.checkpoints=[];}const g=LivingWorld.restore(e.world);if(!g)return null;const delta=(context.warmth||.55)-(g.context.warmth||.55),water=(context.water||.65)-(g.context.water||.65);if(Math.abs(delta)>.001||Math.abs(water)>.001||context.stable!==g.context.stable){for(const h of g.habitats){h.temp=Math.max(0,Math.min(1,h.temp+delta));h.water=Math.max(0,Math.min(1,h.water+water));}g.environmentStable=context.stable!==false;g.log('Orbital conditions changed. Habitat temperatures and resource renewal respond.');}g.context=structuredClone(context);e.world=g.snapshot();this.persist();return g;
  }
  get next(){const n=LIFE_CHAPTERS.findIndex(c=>!this.completed.includes(c.id));return n<0?11:n;}
  checkpoint(g){const e=this.entry;if(!e)return;e.checkpoints.push({world:g.snapshot()});e.checkpoints=e.checkpoints.slice(-8);}
  save(g){if(this.entry)this.entry.world=g.snapshot();if(g.won&&!this.completed.includes(g.definition.id))this.completed.push(g.definition.id);return this.persist();}
  rewind(g){const e=this.entry;if(!e?.checkpoints.length)return null;e.branches.push({name:'Alternative at season '+g.epoch,world:g.snapshot()});e.branches=e.branches.slice(-4);const prior=LivingWorld.restore(e.checkpoints.pop().world);if(prior){e.world=prior.snapshot();this.persist();}return prior;}
  branch(index){const e=this.entry,b=e?.branches[index];if(!b)return null;const current={name:'Alternative at season '+e.world.epoch,world:e.world};e.world=b.world;e.branches[index]=current;e.checkpoints=[];this.persist();return LivingWorld.restore(e.world);}
  persist(){
    if(this.readOnly)return false;
    try{
      if(!this.storage)return false;
      if((this.storage.getItem('orbit-life-v1')??null)!==this.lastSerialized){this.readOnly=true;this.statusMessage='Another tab changed the save. That save is preserved. Reload before continuing; recent changes remain in this session.';return false;}
      const next=JSON.stringify({version:1,completed:this.completed,active:this.active,entries:this.entries});this.storage.setItem('orbit-life-v1',next);this.lastSerialized=next;return true;
    }catch{this.available=false;this.statusMessage='Storage is full or unavailable. Your previous save is preserved; recent changes remain in this session.';return false;}
  }
}
