// Read-only advice; the view performs normal model actions and never awards progress.
export function creationGuide(g){
  const step=(action,label,text,disabled=false,target=null)=>({action,label,text,disabled,target});
  const wait=(label,text)=>g.status==='paused'?step('resume','Resume creation','Paused. Tap once to let your system keep growing.'):step('wait',label,text,true);
  if(g.completed)return step('life','Explore your living world','Your system is saved. Continue to the life chapters when ready.');
  if(g.formation){const f=g.formation;return wait('Growing '+f.kind+'…',`Your ${f.kind} is growing · ${Math.round(f.body.mass/f.target*100)}%. No holding needed.`);}
  if(g.phase===0)return g.fields.some(f=>f.id==='gather')?wait('Gathering dust…','Dust is gathering into your star. Watch it grow.'):step('gather','Create your star','Tap once to gather dust. Your star will grow by itself.');
  if(g.phase===1)return step('planet',`Form planet ${g.planets.length+1} / 4`,'Tap once to grow the next planet. Choose orbit is optional.');
  if(g.phase===2)return step('moon',`Grow moon ${g.moons.length+1} / 2`,'Tap once to grow a moon around one of your planets.');
  if(g.phase===3)return g.planets.some(p=>p.ringMass)?step('belt','Add an asteroid belt','Your ring is ready. Add a belt of wandering rocks.'):step('ring','Add a planetary ring','Give one of your planets a ring.');
  if(g.phase===4){
    if(g.comets.length)return wait('Comet travelling…','Watch the ice comet deliver water to your world.');
    const wet=g.planets.find(p=>p.gas<.5&&p.waterMass/p.mass>=.25),world=wet||g.planets.find(p=>p.gas<.5);
    if(wet&&!g.temperate(wet)||!wet&&!g.temperatePlanet)return step('temperate','Move a world into the green zone','A rocky world needs a mild orbit before it can support life.',false,world?.id);
    if(wet)return wait('Life is taking root…','Water has arrived. Give your world a few seconds to come alive.');
    return step('comet','Send an ice comet','Bring water to a rocky world in the green zone.');
  }
  if(g.fields.length)return step('release','Let natural gravity take over','Tap once to release your fields, then watch for five balanced seconds.');
  if(g.stability<85)return step('stabilize','Help the orbits settle','The orbits are drifting. Stabilize them, then watch them balance.');
  return wait('Watching the balance…',`Natural balance · ${g.harmony.toFixed(1)} / 5 seconds. Let the timer finish.`);
}
