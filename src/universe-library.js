import {Genesis} from './genesis.js';
export class UniverseLibrary{
  constructor(storage=null){
    this.systems=[];this.activeId=null;this.storage=storage;this.available=true;
    try{
      this.storage=storage||globalThis.localStorage;
      const data=JSON.parse(this.storage?.getItem('orbit-genesis-v1')||'null');
      if(data?.version===1&&Array.isArray(data.systems)){
        const ids=new Set();this.systems=data.systems.slice(0,8).filter(s=>{if(typeof s.id!=='string'||!/^system-\d+-\d+$/.test(s.id)||ids.has(s.id)||!Genesis.restore(s.snapshot))return false;ids.add(s.id);return true;});
        this.activeId=this.systems.some(s=>s.id===data.activeId)?data.activeId:this.systems[0]?.id;
      }
    }catch{this.available=false;}
  }
  current(){return Genesis.restore(this.systems.find(s=>s.id===this.activeId)?.snapshot);}
  create(type='yellow'){
    if(this.systems.length>=8)return null;
    const g=new Genesis(type,Date.now()>>>0);this.activeId='system-'+Date.now()+'-'+this.systems.length;
    this.systems.push({id:this.activeId,snapshot:g.snapshot()});this.persist();return g;
  }
  save(g){const s=this.systems.find(s=>s.id===this.activeId);if(s)s.snapshot=g.snapshot();return this.persist();}
  select(id){if(!this.systems.some(s=>s.id===id))return null;this.activeId=id;this.persist();return this.current();}
  persist(){try{this.storage?.setItem('orbit-genesis-v1',JSON.stringify({version:1,activeId:this.activeId,systems:this.systems}));return !!this.storage;}catch{this.available=false;return false;}}
}
