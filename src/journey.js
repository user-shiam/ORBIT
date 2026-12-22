import {campaignLevels} from './campaign-levels.js';
import {LIFE_CHAPTERS} from './life-data.js';
import {practiceLevels} from './physics.js';
export const INTRO_COUNT=campaignLevels.length;
// The lessons and flights every player needs. The puzzles after them are optional, so Star Birth opens here.
export const CORE_COUNT=INTRO_COUNT-practiceLevels.length;
export const CHAPTER_COUNT=INTRO_COUNT+6+LIFE_CHAPTERS.length;
export const creationChapters=[
  {name:'Star Birth',category:'DUST BECOMES LIGHT',description:'Use gravity to gather dust and ignite your first star.'},
  {name:'New Worlds',category:'PLANETARY ACCRETION',description:'Grow four planets from the material around your star.'},
  {name:'Companions',category:'MOONS AND LOCAL GRAVITY',description:'Turn orbiting debris into two moons.'},
  {name:'Rings & Rocks',category:'BUILD YOUR SYSTEM',description:'Shape planetary rings and an asteroid belt.'},
  {name:'Ocean & Life',category:'WATER AND WARMTH',description:'Deliver an ice comet and nurture a temperate world.'},
  {name:'Solar Harmony',category:'EVERYTHING TOGETHER',description:'Keep your planets and moons balanced as one living system.'}
];
export function journeyState(completed,universe={},lifeCompleted=[]){
  const done=[...new Set((completed||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<INTRO_COUNT))];
  const next=Array.from({length:INTRO_COUNT},(_,i)=>i).find(i=>!done.includes(i));
  const creationUnlocked=next===undefined||next>=CORE_COUNT||!!universe.started;
  const creationDone=Math.max(0,Math.min(6,Number.isFinite(universe.done)?Math.floor(universe.done):0));
  const lifeDone=LIFE_CHAPTERS.filter(c=>lifeCompleted.includes(c.id)).length,lifeNext=LIFE_CHAPTERS.findIndex(c=>!lifeCompleted.includes(c.id)),lifeUnlocked=creationDone===6;
  // Continue follows the main story; once life is finished it leads to any chapters still left.
  const route=!creationUnlocked||(lifeUnlocked&&lifeNext<0&&next!==undefined)?'lesson':lifeUnlocked?'life':'creation';
  return {completed:done,total:CHAPTER_COUNT,done:done.length+creationDone+lifeDone,creationDone,creationUnlocked,lifeUnlocked,lifeCompleted,lifeNext:lifeNext<0?11:lifeNext,
    nextLesson:next??null,nextChapter:route==='life'?INTRO_COUNT+6+(lifeNext<0?11:lifeNext):route==='creation'?INTRO_COUNT+(universe.phase||0):next,
    route};
}
