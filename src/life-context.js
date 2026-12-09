export function lifeContextFor(g,systemId){
  if(!g?.completed)return null;
  const p=g.planets.find(p=>p.surface==='habitable')||g.planets.find(p=>p.gas<.5&&p.lifeAge>=5)||g.planets.find(p=>g.temperate(p));if(!p)return null;
  return {systemId,planetId:p.id,name:p.name,seed:g.seed,radius:p.radius,stable:g.isBalanced(p),warmth:Math.max(.3,Math.min(.75,.55+(g.spec.zone[0]+g.spec.zone[1]-2*p.radius)/200)),water:Math.min(.95,p.waterMass/p.mass*2),destinations:g.planets.filter(d=>d.id!==p.id).map(d=>({id:d.id,name:d.name,radius:d.radius,stable:g.isBalanced(d),gas:d.gas>.5,water:d.waterMass/d.mass}))};
}
