import {creationChapters,INTRO_COUNT,CHAPTER_COUNT} from './journey.js';
import {LIFE_CHAPTERS} from './life-data.js';
import {MISSIONS} from './navigator-data.js';
import {STAR_GOALS,starCount,totals} from './stars.js';
// The map's sections, by campaign index of their first chapter. Each one runs up to the start of the next.
const STARTS=[
  [0,'First steps','Learn how gravity works'],
  [5,'Flights','Launch and steer a craft'],
  [11,'Practice puzzles','Optional warm-ups'],
  [24,'Challenges','Optional, tighter limits'],
  [36,'Expert','Optional, fewer tools'],
  [48,'Master','Optional, tricky paths'],
  [60,'Legend','Optional, the hardest'],
  [INTRO_COUNT,'Create','Build your own star system'],
  [INTRO_COUNT+6,'Living worlds','Grow life on your planets']
];
export const MAP_SECTIONS=STARTS.map(([from,name,note],i)=>({from,to:(STARTS[i+1]?.[0]??CHAPTER_COUNT)-1,name,note}));
export const sectionOf=index=>MAP_SECTIONS.findIndex(s=>index>=s.from&&index<=s.to);
const two=n=>String(n).padStart(2,'0');
// `focus` is the chapter just played, so its section opens too and the player returns to the same place.
export function chapterMap(levels,p,icon,stars={},sky=null,focus=null,nav=null,openNav=false){
  const chapters=[
    ...levels.map((l,i)=>{
      const done=p.completed.includes(i),available=i===0||p.completed.includes(i-1)||done;
      return {l,done,available,attr:`data-level="${i}"`,stars:available?starCount(stars[i]):null};
    }),
    ...creationChapters.map((l,i)=>({l,done:i<p.creationDone,available:p.creationUnlocked&&i<=p.creationDone,attr:`data-creation-step="${i}"`,stars:null})),
    ...LIFE_CHAPTERS.map((l,i)=>{
      const lived=id=>!!p.lifeCompleted?.includes(id),done=lived(l.id);
      return {l,done,available:!!p.lifeUnlocked&&(i===0||lived(LIFE_CHAPTERS[i-1].id)||done),attr:`data-life-chapter="${i}"`,stars:null};
    })
  ];
  const finished=p.done>=p.total,open=new Set([finished?-1:sectionOf(p.nextChapter),focus===null?-1:sectionOf(focus)]);
  const sections=MAP_SECTIONS.map((s,k)=>{
    const list=chapters.slice(s.from,s.to+1),done=list.filter(c=>c.done).length,ready=list.some(c=>c.available),all=done===list.length;
    const state=all?'complete':ready?'':'locked';
    return `<details class="chapter-section ${state}" data-section="${k}" ${open.has(k)?'open':''}><summary><span class="section-badge">${icon(all?'check':ready?'orbit':'lock')}</span><span class="section-name"><strong>${s.name}</strong><small>Chapters ${s.from+1}–${s.to+1} · ${s.note}</small></span><span class="section-count" aria-label="${done} of ${list.length} complete">${done}/${list.length}</span></summary><div class="level-grid">${list.map((c,i)=>card(c,s.from+i,!finished&&p.nextChapter===s.from+i,icon)).join('')}</div></details>`;
  });
  if(nav)sections.splice(2,0,navigatorSection(nav,icon,openNav));
  const t=totals(stars,INTRO_COUNT),next=chapters[p.nextChapter];
  return `<main class="campaign"><div class="section-heading"><h1>Your universe, <em>taking shape.</em></h1></div><div class="campaign-progress"><span>${p.done} / ${p.total} chapters</span><div class="thin-track"><i style="width:${p.done/p.total*100}%"></i></div><small class="star-total" aria-label="${t.got} of ${t.max} optional stars">${icon('star')} ${t.got} / ${t.max}</small></div><div class="map-actions">${finished||!next?'':`<button class="primary map-continue" data-action="begin"><span>${p.done?'Continue':'Start'}<small>Chapter ${p.nextChapter+1} · ${next.l.name}</small></span>${icon('arrow')}</button>`}${sky?`<button class="sky-button" data-action="sky">${icon('star')}<span>Your sky<small>${sky.found} / ${sky.total} discoveries</small></span></button>`:''}${nav?.open?`<button class="sky-button" data-mission="${nav.next??0}">${icon('path')}<span>Navigator<small>${nav.count} / ${nav.total} space maths missions</small></span></button>`:''}</div>${sections.join('')}<div class="sandbox-callout"><div>${icon('particle')}<span>A place to practise.<small>Experiment freely without changing your journey progress.</small></span></div><button class="quiet" data-action="sandbox">${icon('arrow')}<span>Playground</span></button></div></main>`;
}
// Optional missions, kept apart from the numbered chapters and their saves.
function navigatorSection(nav,icon,open){
  const all=nav.count===nav.total;
  return `<details class="chapter-section ${all?'complete':nav.open?'':'locked'}" data-section="navigator" ${open?'open':''}><summary><span class="section-badge">${icon(all?'check':nav.open?'path':'lock')}</span><span class="section-name"><strong>Navigator</strong><small>${nav.open?'Optional missions with real space maths':'Optional · opens after chapter 11'}</small></span><span class="section-count" aria-label="${nav.count} of ${nav.total} complete">${nav.count}/${nav.total}</span></summary><div class="level-grid">${MISSIONS.map((m,i)=>{const done=nav.done.includes(m.id),ready=nav.available[i];return `<button class="level-card ${ready?'':'locked'} ${done?'complete':''}" data-mission="${i}" ${ready?'':'disabled'}><span class="card-number" aria-hidden="true">N${i+1}</span><span class="card-text"><span class="visually-hidden">Mission ${i+1}: </span><strong>${m.name}</strong><small>${m.description}</small></span><span class="card-end">${icon(done?'check':ready?'arrow':'lock')}${nav.first.includes(m.id)?`<span class="card-stars" role="img" aria-label="Solved on the first try"><i class="lit">${icon('star')}</i></span>`:''}</span></button>`;}).join('')}</div></details>`;
}
function card({l,done,available,attr,stars},index,current,icon){
  return `<button class="level-card ${available?'':'locked'} ${done?'complete':''} ${current?'current-chapter':''}" ${attr} ${available?'':'disabled'} ${current?'aria-current="step"':''}><span class="card-number" aria-hidden="true">${two(index+1)}</span><span class="card-text"><span class="visually-hidden">Chapter ${index+1}: </span><strong>${l.name}</strong><small>${l.description}</small></span><span class="card-end">${icon(done?'check':available?'arrow':'lock')}${stars===null?'':`<span class="card-stars" role="img" aria-label="${stars} of ${STAR_GOALS.length} stars">${STAR_GOALS.map((g,k)=>`<i class="${k<stars?'lit':''}">${icon('star')}</i>`).join('')}</span>`}</span></button>`;
}
