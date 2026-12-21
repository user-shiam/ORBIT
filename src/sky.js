// "Your sky": one collection across all chapters. Each finished chapter lights a star in one of three
// constellations, and optional discoveries span the gravity, creation and life parts of the journey.
// Everything here is read-only and derived from existing local saves.
import {DISCOVERIES} from './discoveries.js';
import {LIFE_CHAPTERS} from './life-data.js';
import {creationChapters,INTRO_COUNT} from './journey.js';
import {STAR_GOALS,starCount} from './stars.js';

const records=s=>Object.values(s||{}).filter(r=>r&&typeof r==='object');
export const MOTION_DISCOVERIES=[
  {id:'own-way',name:'Your own way',hint:'Solve a gravity chapter without a guide.',test:s=>records(s.stars).some(r=>r.own)},
  {id:'first-try',name:'First try',hint:'Solve a gravity chapter on its first run.',test:s=>records(s.stars).some(r=>r.first)},
  {id:'bright',name:'A bright chapter',hint:'Earn all three stars in one gravity chapter.',test:s=>records(s.stars).some(r=>starCount(r)===STAR_GOALS.length)},
  {id:'all-motion',name:'Master of motion',hint:'Finish every gravity and practice chapter.',test:s=>(s.completed||[]).length>=INTRO_COUNT}
];
const worlds=s=>(s.worlds||[]).filter(w=>w&&typeof w==='object');
export const LIFE_DISCOVERIES=[
  {id:'forecast',name:'A good forecast',hint:'Make a prediction about a living world that matches what happens.',test:s=>worlds(s).some(w=>Array.isArray(w.predictions)&&w.predictions.some(p=>p?.result?.matched===true))},
  {id:'lineage',name:'A new branch',hint:'Separate two habitats until a new lineage appears.',test:s=>worlds(s).some(w=>w.speciations>0)},
  {id:'neighbours',name:'Neighbours',hint:'Establish two settlements on one world.',test:s=>worlds(s).some(w=>Array.isArray(w.societies)&&w.societies.length>=2)},
  {id:'facts-first',name:'Facts first',hint:'In a community decision, wait for the facts or share what is uncertain.',test:s=>worlds(s).some(w=>Array.isArray(w.choices)&&w.choices.some(c=>c&&!c.auto&&['inspect','uncertain','publish'].includes(c.option)))},
  {id:'concord',name:'Durable Concord',hint:'Finish Two Futures with both communities free, fed and at peace.',test:s=>worlds(s).some(w=>w.ending==='concord')}
];

// Hand-placed constellation points in a 360 × 430 sky; the three shapes read as one journey from top to bottom.
// Every gravity and puzzle chapter gets a star; they snake across rows above the Forge.
// Up to 60 chapters use rows of 12; more chapters use wider rows of 16 so the rows never crowd together.
const PER_ROW=INTRO_COUNT>60?16:12,STAR_STEP=304/(PER_ROW-1);
const MOTION_ROWS=Math.ceil(INTRO_COUNT/PER_ROW),ROW_GAP=MOTION_ROWS>1?Math.min(40,86/(MOTION_ROWS-1)):0;
const MOTION_POINTS=Array.from({length:INTRO_COUNT},(_,i)=>{const row=Math.floor(i/PER_ROW),j=i%PER_ROW,x=Math.round(row%2?332-j*STAR_STEP:28+j*STAR_STEP);return [x,Math.round(28+row*ROW_GAP+(j%2?8:0))];});
const CREATION_POINTS=[[180,140],[240,168],[252,232],[180,262],[108,232],[120,168]];
const LIFE_POINTS=[[44,318],[78,342],[112,320],[146,348],[180,326],[214,352],[248,328],[282,352],[316,330],[300,384],[250,404],[196,394]];

export function skyState({completed=[],stars={},creationDone=0,lifeCompleted=[],creationFound=[],worlds=[]}={}){
  const input={completed,stars,worlds};
  const chapters=[
    ...MOTION_POINTS.map((point,i)=>({index:i,group:'motion',point,done:completed.includes(i)})),
    ...CREATION_POINTS.map((point,i)=>({index:INTRO_COUNT+i,name:creationChapters[i].name,group:'creation',point,done:i<creationDone})),
    ...LIFE_POINTS.map((point,i)=>({index:INTRO_COUNT+6+i,name:LIFE_CHAPTERS[i].name,group:'life',point,done:lifeCompleted.includes(LIFE_CHAPTERS[i].id)}))
  ];
  const found=new Set(creationFound);
  const discoveries=[
    ...MOTION_DISCOVERIES.map(d=>({group:'motion',id:d.id,name:d.name,hint:d.hint,found:!!d.test(input)})),
    ...DISCOVERIES.map(d=>({group:'creation',id:d.id,name:d.name,hint:d.hint,found:found.has(d.id)})),
    ...LIFE_DISCOVERIES.map(d=>({group:'life',id:d.id,name:d.name,hint:d.hint,found:!!d.test(input)}))
  ];
  return {chapters,discoveries,lit:chapters.filter(c=>c.done).length,found:discoveries.filter(d=>d.found).length};
}

// Gravity discoveries a finished attempt just unlocked, for the result card.
export function newMotionDiscoveries(before,after){
  return MOTION_DISCOVERIES.filter(d=>!d.test(before)&&d.test(after));
}

export const SKY_GROUPS=[
  {id:'motion',name:'The Motion',chapters:`Chapters 1–${INTRO_COUNT}`},
  {id:'creation',name:'The Forge',chapters:`Chapters ${INTRO_COUNT+1}–${INTRO_COUNT+6}`},
  {id:'life',name:'The Garden',chapters:`Chapters ${INTRO_COUNT+7}–${INTRO_COUNT+6+LIFE_CHAPTERS.length}`}
];

export function skySvg(state,names,next=null){
  const lines=[];
  for(const group of ['motion','creation','life']){
    const list=state.chapters.filter(c=>c.group===group);
    for(let i=1;i<list.length;i++)lines.push(`<line x1="${list[i-1].point[0]}" y1="${list[i-1].point[1]}" x2="${list[i].point[0]}" y2="${list[i].point[1]}" class="${list[i-1].done&&list[i].done?'lit':''}"/>`);
    if(group==='creation'&&list.length>2)lines.push(`<line x1="${list.at(-1).point[0]}" y1="${list.at(-1).point[1]}" x2="${list[0].point[0]}" y2="${list[0].point[1]}" class="${list.at(-1).done&&list[0].done?'lit':''}"/>`);
  }
  const stars=state.chapters.map(c=>{
    const [x,y]=c.point,label=`Chapter ${c.index+1}: ${names[c.index]||c.name||''}${c.done?' · lit':c.index===next?' · next':''}`;
    return `<g class="sky-star ${c.done?'lit':''} ${c.index===next?'next':''}" role="img" aria-label="${label}"><title>${label}</title>${c.done?`<circle cx="${x}" cy="${y}" r="9" class="halo"/>`:''}${c.index===next?`<circle cx="${x}" cy="${y}" r="8" class="pulse"/>`:''}<circle cx="${x}" cy="${y}" r="${c.done?3.6:2.2}" class="dot"/></g>`;
  }).join('');
  const labels=`<text x="180" y="12">THE MOTION</text><text x="180" y="205" class="center">THE FORGE</text><text x="180" y="424">THE GARDEN</text>`;
  return `<svg class="sky-map" viewBox="0 0 360 430" role="group" aria-label="${state.lit} of ${state.chapters.length} chapter stars lit"><g class="sky-lines">${lines.join('')}</g><g class="sky-labels" aria-hidden="true">${labels}</g>${stars}</svg>`;
}
