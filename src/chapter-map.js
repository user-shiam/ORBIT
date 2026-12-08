import {creationChapters,INTRO_COUNT,CHAPTER_COUNT} from './journey.js';
import {LIFE_CHAPTERS} from './life-data.js';
export function chapterMap(levels,p,icon){
  const intro=levels.map((l,i)=>{
    const done=p.completed.includes(i),available=i===0||p.completed.includes(i-1)||done;
    return card(l,i,done,available,p.nextChapter===i,`data-level="${i}"`,icon,done?'Replay lesson':'Learn the next tool');
  }).join('');
  const creation=creationChapters.map((l,i)=>{
    const done=i<p.creationDone,available=p.creationUnlocked&&i<=p.creationDone;
    return card(l,i+INTRO_COUNT,done,available,p.nextChapter===i+INTRO_COUNT,`data-creation-step="${i}"`,icon,done?'Visit your living system':'Continue your journey');
  }).join('');
  const life=LIFE_CHAPTERS.map((l,i)=>card(l,INTRO_COUNT+6+i,p.lifeCompleted?.includes(l.id),p.lifeUnlocked&&(i===0||p.lifeCompleted?.includes(LIFE_CHAPTERS[i-1].id)||p.lifeCompleted?.includes(l.id)),p.nextChapter===INTRO_COUNT+6+i,`data-life-chapter="${i}"`,icon,'Explore this world')).join('');
  return `<main class="campaign"><div class="section-heading"><p class="eyebrow">ONE JOURNEY · FROM A LITTLE PULL TO A LIVING SYSTEM</p><h1>Your universe, <em>taking shape.</em></h1><p>Learn a force. Use it to build something new. Every chapter leads into the next.</p></div><div class="campaign-progress"><span>${p.done} / ${p.total} CHAPTERS DISCOVERED</span><div class="thin-track"><i style="width:${p.done/p.total*100}%"></i></div></div><div class="chapter-act"><span>01–${String(INTRO_COUNT).padStart(2,'0')} · DISCOVER THE MOTION</span><small>Small, forgiving beginnings</small></div><div class="level-grid">${intro}</div><div class="chapter-act"><span>${String(INTRO_COUNT+1).padStart(2,'0')}–${INTRO_COUNT+6} · CREATE WITH YOUR FORCES</span><small>The same journey continues in your saved universe</small></div><div class="level-grid creation-chapters">${creation}</div><div class="chapter-act"><span>18–29 · LIFE AND SHARED FUTURES</span><small>Your planets become living worlds</small></div><div class="level-grid life-chapters">${life}</div><div class="sandbox-callout"><div>${icon('particle')}<span>A place to practise.<small>Experiment freely without changing your journey progress.</small></span></div><button class="quiet" data-action="sandbox">${icon('arrow')}<span>Playground</span></button></div></main>`;
}
function card(l,index,done,available,current,attr,icon,status){
  return `<button class="level-card ${available?'':'locked'} ${done?'complete':''} ${current?'current-chapter':''}" ${attr} ${available?'':'disabled'}><div class="card-head"><span>CHAPTER ${String(index+1).padStart(2,'0')}</span>${icon(done?'check':available?'arrow':'lock')}</div><div class="card-art art-${index%5}"><span class="orbit-ring ring-a"></span><span class="orbit-ring ring-b"></span><span class="orbit-ring ring-c"></span><i class="core"></i><i class="satellite"></i>${index===4?'<i class="second-core"></i>':''}</div><p class="eyebrow">${l.category}</p><h2>${l.name}</h2><p>${l.description}</p><span class="card-status">${available?status:index<INTRO_COUNT?'Complete the previous chapter':'Continue the earlier chapters'}</span></button>`;
}
