import {traitMean} from './life.js';
export const SIMPLE_LIFE_GOALS=['Grow plants in two places.','Watch new plant traits appear.','Watch chance change two small groups.','Change the weather. See which plants thrive.','Separate two groups and watch them change.','Build a food chain that stays alive.','Remove plants. See which animals need them.','Bring a damaged world back to life.','Help two communities take root.','Help your communities share water and food.','Keep both communities safe through a drought.','Help settlers reach a new home.'];
export function lifeGuide(g,selected=0,destination=null){
  const step=(label,text,action,target=null,progress=0)=>({label,text,action,target,progress});
  const pay=(cost,label,text,action,target=0,progress=0)=>g.budget>=cost?step(label,text,action,target,progress):step('Try again','Energy is used up. Start this chapter again; your completed chapters stay saved.','retry',null,progress);
  const watch=(text='Let time pass and watch the world change.',progress=0)=>step('Watch what happens',text,'watch',null,progress);
  const total=(r,h=0)=>g.total(r,h);
  if(g.won)return step(g.mission===11?'Finish journey':'Next chapter','You did it. Continue when you are ready.','next',null,1);
  if(g.decision)return step('Choose what happens','Your communities face a decision. Read the reports, then choose.','decide',null,.5);
  if(g.warning&&g.awaitingEvent!==null)return step('Continue','The environment is about to change. Continue when you are ready.','watch');
  if(g.warning&&g.transit&&g.warning.includes('unsafe'))return step('Fix the orbits','The destination needs a safe orbit. Open your system and Stabilize it.','orbits');
  if(g.mission===0){
    const seeded=g.seededHabitats||[];
    if(seeded.length<2){const target=seeded.includes(selected)?[0,1,2].find(h=>!seeded.includes(h)):selected;return pay(8,'Plant in '+g.habitats[target].name,seeded.length?'Give the same plants a second home.':'Start with a little plant life. Watch it appear on the map.','seed',target,seeded.length*.25);}
    const empty=seeded.find(h=>!g.viable.some(p=>p.habitat===h));if(empty!==undefined)return pay(8,'Replant '+g.habitats[empty].name,'This group did not survive. Give it another try.','seed',empty,.5);
    return watch('Both places have plants. Keep them alive for 10 seasons.',.5+.5*Math.min(1,g.hold/10));
  }
  if(g.mission===1){if(!g.viable.length)return pay(8,'Add plants','Give new growth a chance.','seed');return watch('New generations inherit different traits. Let them grow.',Math.min(.9,g.births/40));}
  if(g.mission===2){
    const [a,b]=g.populations,oneBin=p=>p&&p.bins.filter(n=>n>0).length===1;
    if(g.epoch>=8&&oneBin(a)&&oneBin(b)&&Math.abs(traitMean(a)-traitMean(b))<.035)return pay(8,'Try a fresh group','The groups ended up alike by chance. Compare a fresh small sample.','seed',0,.5);
    return watch('These groups start alike. Chance can change them in different ways.',Math.min(.9,g.epoch/10));
  }
  if(g.mission===3){if(!g.viable.length)return pay(8,'Add plants','Give a new group a chance in the changed weather.','seed',0,.3);if(!g.changed)return pay(8,'Make it warmer','Change the conditions, then watch which plants thrive.','warm',0);return watch('The weather changed. Watch the plants over a few generations.',.5);}
  if(g.mission===4){const empty=[0,1].find(h=>total('producer',h)<3);if(empty!==undefined)return pay(8,'Replant '+g.habitats[empty].name,'Both groups need to survive before they can grow differently.','seed',empty,.3);if(g.corridor)return step('Separate the habitats','Close the path so the two groups can change independently.','corridor',null);return watch('The groups are separated. Give them time to grow differently.',Math.min(.9,g.isolated/12));}
  if([5,7,8].includes(g.mission)){
    const plants=total('producer'),grazers=total('grazer'),hunters=total('predator');
    if(plants<(grazers>=3&&hunters>=3?45:120))return pay(8,plants>0?'Add more plants':'Grow some plants','Plants provide food for the rest of the world.','seed',0,.1);
    if(grazers<3)return pay(8,'Add plant eaters','These animals need plants to survive.','grazer',0,.3);
    if(hunters<3)return pay(8,'Add a hunter','Hunters need the plant eaters. Every link needs food.','predator',0,.5);
    if(g.mission===8&&g.socialReady>=6&&g.societies.length<2)return step(g.societies.length?'Start a second community':'Start a community','This chapter begins with a species able to learn socially. Give a community a home.','settle',0,.65+g.societies.length*.15);
    return watch(g.mission===8?'Keep the food chain healthy. A community will need it.':'All three groups have food. Watch them live together.',.5+.4*Math.min(1,g.hold/8));
  }
  if(g.mission===6){if(!g.collapseBaseline)return step('Remove the plants','Find out what happens to animals when their food disappears.','remove',0);return watch('Watch the plant eaters. They have lost their food supply.',.5);}
  if(g.mission===9||g.mission===10){
    if(g.conflict)return pay(8,'Help them talk','Try to stop the crisis so the communities can recover.','mediate',0,.5);
    if(g.societies.some(s=>s.institution<.3))return pay(15,'Share the water','Help both communities agree on shared water.','institution',0);
    if(g.societies.some(s=>!s.trade))return step('Open trade','Let the communities exchange supplies.','trade',null,.3);
    if(g.societies.some(s=>s.food<.5))return pay(10,'Send food','Food is running low. Give them time to recover.','aid',0,.5);
    return watch(g.mission===10?'Let the drought play out. Keep both communities safe.':'Water is shared and trade is open. Watch both communities.',.5+.4*Math.min(1,g.mission===10?g.crisisSeasons/12:g.hold/8));
  }
  if(g.mission===11){
    if(g.colony)return watch('The settlers arrived. Watch their new home.',.9);
    if(g.transit)return watch('The settlers are travelling. Watch the ship reach its new home.',.7);
    const d=g.context.destinations?.find(d=>d.id===destination&&d.stable&&!d.gas)||g.context.destinations?.find(d=>d.stable&&!d.gas);
    if(!d)return step('Fix the orbits','Open your system and use Stabilize, then return here.','orbits');
    if(!g.refuges.includes(d.id))return pay(25,'Build a home on '+d.name,'Prepare a sheltered place before the settlers leave.','refuge',d.id,.15);
    return pay(Math.ceil(12+Math.abs(d.radius-(g.context.radius||190))*.08),'Send the settlers','Send a small group to the home you prepared.','launch',d.id,.5);
  }
  return watch();
}
