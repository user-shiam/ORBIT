import {LivingWorld} from './life.js';
self.onmessage=({data})=>{try{const g=LivingWorld.restore(data.world);if(!g)throw Error('Invalid simulation state');g.advance(data.seasons);self.postMessage({id:data.id,world:g.snapshot()});}catch(e){self.postMessage({id:data.id,error:e.message});}};
