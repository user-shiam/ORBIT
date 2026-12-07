export const creationChapters=[
  {name:'Star Birth',category:'DUST BECOMES LIGHT',description:'Use gravity to gather dust and ignite your first star.'},
  {name:'New Worlds',category:'PLANETARY ACCRETION',description:'Grow four planets from the material around your star.'},
  {name:'Companions',category:'MOONS AND LOCAL GRAVITY',description:'Turn orbiting debris into two moons.'},
  {name:'Rings & Rocks',category:'BUILD YOUR SYSTEM',description:'Shape planetary rings and an asteroid belt.'},
  {name:'Ocean & Life',category:'WATER AND WARMTH',description:'Deliver an ice comet and nurture a temperate world.'},
  {name:'Solar Harmony',category:'EVERYTHING TOGETHER',description:'Keep your planets and moons balanced as one living system.'}
];
export function journeyState(completed,universe={}){
  const done=[...new Set((completed||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<5))];
  const next=Array.from({length:5},(_,i)=>i).find(i=>!done.includes(i));
  const creationUnlocked=next===undefined||!!universe.started;
  const creationDone=Math.max(0,Math.min(6,Number.isFinite(universe.done)?Math.floor(universe.done):0));
  return {completed:done,total:11,done:done.length+creationDone,creationDone,creationUnlocked,
    nextLesson:next??null,nextChapter:creationUnlocked&&(next===undefined||universe.started)?5+(universe.phase||0):next??5,
    route:creationUnlocked&&(next===undefined||universe.started)?'creation':'lesson'};
}
