// Civic layer for the community chapters, adapted from the "Mandate of Ashes" design notes.
// The player never rules either community. Authored decision moments ("pressure chambers") appear when the
// simulation creates the right conditions; the player chooses from imperfect reports, effects can arrive
// seasons later, and the ending weighs several values instead of declaring one score. Violence is never
// shown or taught: a crisis only changes food, trust, displacement and institutions.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const avg=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0;

export const LEDGER_KEYS=['life','rights','fairness','truth','stability','future'];
export const CHANGE_KEYS=['food','health','trust','grievance','legitimacy','institution','knowledge','displaced'];
export const FAMILIES=[
  {family:'Moren',adult:'Ilka',child:'Pell',role:'well-keeper'},
  {family:'Venn',adult:'Daro',child:'Suni',role:'potter'}
];
export const FAMILY_STATUS=['well','tight','hungry','crisis'];
export const newLedger=()=>Object.fromEntries(LEDGER_KEYS.map(k=>[k,0]));
export const newFamily=()=>({status:'well',apart:false,line:''});

// Reports are estimates. Shared institutions and trusted councils make them sharper.
export function reportQuality(s){return clamp(.35+(s.institution||0)*.4+(s.legitimacy??.5)*.25);}
export function estimate(value,quality){const w=(1-clamp(quality))*.3,r=v=>Math.round(clamp(v)*20)*5;return [r(value-w),r(value+w)];}
export const rangeText=(value,quality)=>{const [lo,hi]=estimate(value,quality);return lo===hi?`about ${lo}%`:`${lo}–${hi}%`;};

const names=(g,d={})=>{const s=g.societies,n=i=>s[i]?.name||'';return {north:n(0),south:n(1),needy:n(d.needy??1),other:n(1-(d.needy??1)),from:n(d.from??1),to:n(1-(d.from??1))};};
const who=(key,d={})=>key==='north'?[0]:key==='south'?[1]:key==='both'?[0,1]:key==='needy'?[d.needy??1]:key==='other'?[1-(d.needy??1)]:key==='from'?[d.from??1]:key==='to'?[1-(d.from??1)]:[];
const fill=(text,n)=>text.replace(/\{(\w+)\}/g,(_,k)=>n[k]??'');

// Each option: immediate effects, optional later effects with their own authored text, a ledger entry,
// and a reflection that the ending can quote as an uncertain counterfactual.
export const DECISIONS=[
  {id:'gatherings',missions:[8,9,10,11],title:'Rumours in the square',when:g=>g.conflict,
    text:'During the crisis, frightening rumours travel faster than news. {north}’s council wants to ban public meetings until it ends.',
    reports:[['Council of {north}','“Crowds turn worry into anger. A pause keeps people safe.”','medium'],['A teacher in {north}','“Meetings are where people hear that talks have started.”','medium'],['Talk in the market','“{south} is gathering supplies for a long fight.”','unverified']],
    options:[
      {id:'open',label:'Keep meetings open',now:[['north',{grievance:.04}]],later:[[4,'Open meetings in {north} were loud, but they also carried true news about the talks.',[['north',{legitimacy:.06}]]]],ledger:{rights:2},reflect:'Some say open meetings kept rumours honest. Others think they kept tempers high.'},
      {id:'ban',label:'Ban meetings for now',now:[['north',{grievance:-.08,legitimacy:-.1}]],restrict:true,later:[[8,'The meeting ban in {north} is still in place. Some say it kept the peace; others say people stopped telling the council the truth.',[]]],ledger:{rights:-2,stability:1,future:-1},reflect:'Officials credit the ban with calm streets. Historians are less sure it changed anything.'},
      {id:'forum',label:'Hold a shared forum',cost:6,now:[['both',{trust:.08,grievance:-.05}]],ledger:{rights:1,truth:1,stability:1},reflect:'Many remember the shared forum as the moment fear began to fade. No one can prove it.'}
    ],auto:0},
  {id:'arrivals',missions:[8,9,10],title:'Families at the gate',when:g=>g.societies.length===2&&g.societies.some(s=>s.displaced>=12),setup:g=>({from:g.societies[0].displaced>=g.societies[1].displaced?0:1}),
    text:'Families who lost their homes in {from} have reached {to}. Some in {to} fear there will not be enough food for everyone.',
    reports:[['Relief workers','“About a third of the newcomers are children.”','high'],['Stores keeper in {to}','“We can feed them through one lean season, not two.”','medium'],['Talk in the market','“They will never leave.”','unverified']],
    options:[
      {id:'welcome',label:'Welcome them',now:[['to',{food:-.08}],['from',{displaced:-.5}],['both',{trust:.1}]],later:[[8,'The newcomers helped rebuild the terraces of {to}. Some went home later; some stayed.',[['to',{food:.08,knowledge:.04}]]]],ledger:{life:2,fairness:1},reflect:'People in {to} still argue whether welcoming the families cost them, or saved them.'},
      {id:'refuse',label:'Turn them away',now:[['from',{grievance:.12,health:-.05}],['both',{trust:-.12}]],later:[[6,'The families turned away from {to} camp by the river. {from} has not forgotten.',[['from',{grievance:.05}]]]],ledger:{life:-2,fairness:-1},reflect:'{to} kept its stores full. Whether that was worth the lasting anger is still debated.'},
      {id:'shared',label:'Shelter them together',needs:g=>g.societies.every(s=>s.trade),needsText:'Needs open trade',now:[['both',{food:-.04,institution:.06}],['from',{displaced:-.5}]],ledger:{life:1,fairness:1,future:1},reflect:'Sharing the cost made the newcomers neither side’s burden. Some call it luck that the harvest held.'}
    ],auto:0},
  {id:'reckoning',missions:[8,9,10],title:'After the ceasefire',when:g=>g.ceasefires>0&&!g.conflict,
    text:'The crisis is over, but fields and homes were damaged. People in both communities ask who should answer for it.',
    reports:[['Elders of {north}','“Looking back will only reopen wounds.”','medium'],['Families in {south}','“We lost our homes. Someone should listen.”','high']],
    options:[
      {id:'forgive',label:'Forgive and rebuild',now:[['both',{trust:.08,grievance:-.05}]],later:[[12,'Rebuilding went quickly. Yet some families still say no one ever listened to them.',[['both',{grievance:.08}]]]],ledger:{stability:2,fairness:-2},reflect:'Quick forgiveness rebuilt the fields. Some believe it left an old wound open.'},
      {id:'hearings',label:'Hold public hearings',now:[['both',{trust:-.04,grievance:-.1,legitimacy:.06}]],later:[[6,'The hearings were painful. Afterwards, fewer people believed the crisis could happen again.',[['both',{trust:.08}]]]],ledger:{fairness:2,truth:1,stability:-1},reflect:'The hearings were hard to watch. Many think they are why the peace held.'},
      {id:'circle',label:'Truth circle for both towns',cost:8,now:[['both',{trust:.1,grievance:-.08,legitimacy:.04}]],ledger:{fairness:1,truth:1,stability:1},reflect:'Some remember the truth circle as the turning point. Others say time healed things on its own.'}
    ],auto:0},
  {id:'granary',missions:[9,10],title:'Empty stores',when:g=>g.societies.length===2&&g.epoch>=3&&g.societies.some(s=>s.food<.45),setup:g=>({needy:g.societies[0].food<=g.societies[1].food?0:1}),
    text:'The harvest in {needy} has failed. Its council asks {other} to share stored grain. {other} is worried about its own stores.',
    reports:[['Council of {needy}','“Without help, families will go hungry within two seasons.”','medium'],['Stores keeper in {other}','“If the drought lasts, we will need every sack.”','medium']],
    options:[
      {id:'share',label:'Share the stores',now:[['other',{food:-.12}],['needy',{food:.18}],['both',{trust:.12}]],later:[[8,'Remembering the grain, {needy} sends seed and tools to {other}.',[['other',{food:.06}],['both',{trust:.05}]]]],ledger:{life:2,fairness:1},reflect:'Sharing the grain is still told as a story of kindness. Some in {other} remember the lean months.'},
      {id:'keep',label:'Keep the stores',now:[['needy',{grievance:.15}],['both',{trust:-.12}]],later:[[6,'Word spreads that stores are not shared. Both communities begin hoarding.',[['both',{institution:-.1,food:-.03}]]]],ledger:{life:-1,future:-2},reflect:'{other} kept its grain. Whether the hoarding that followed cost more is impossible to say.'},
      {id:'terms',label:'Share if they join a water plan',now:[['needy',{legitimacy:-.03}]],later:[[3,'After three seasons of talks, grain reaches {needy} with a shared water plan. Some there call the terms unfair.',[['needy',{food:.15,grievance:.04}],['other',{food:-.08}],['both',{institution:.08}]]]],ledger:{life:1,future:1},reflect:'The water plan outlasted the drought. Some say the delay was the price; some say it was too high.'}
    ],auto:2},
  {id:'channel',missions:[9,10],title:'The broken channel',when:g=>g.societies.length===2&&g.epoch>=4,setup:g=>({truth:g.rand('society')<.7?'wear':'diverted'}),
    text:'The stone channel that carries water to both communities has cracked. In {north}, people want to know who is to blame.',
    reports:[['Ilka Moren, well-keeper','“The stones are old. Drought dries the mortar until it splits.”','medium'],['A herder','“I saw people from {south} near the channel at night.”','low'],['Talk in the market','“{south} is stealing our water!”','unverified']],
    options:[
      {id:'blame',label:'Blame {south} now',now:[['both',{grievance:.12,trust:-.15}],['north',{legitimacy:.04}]],
        later:[[6,{wear:'The channel cracked from age. {north} blamed its neighbours for something no one did.',diverted:'A few farmers in {south} had dug a hidden ditch. The blame was partly right, but the anger outlasted the facts.'},{wear:[['both',{trust:-.08}],['north',{legitimacy:-.12}]],diverted:[['south',{grievance:.05}]]}]],ledger:{truth:-2,fairness:-1,stability:-1},reflect:'Blaming {south} quickly felt decisive. Few now think it made anyone safer.'},
      {id:'inspect',label:'Inspect the channel first',cost:4,now:[['north',{food:-.04,grievance:.04}]],
        later:[[4,{wear:'Inspectors found old, dry mortar. No one was to blame, and both towns repaired the channel together.',diverted:'Inspectors found a hidden ditch. The council of {south} returned the water and apologised.'},{wear:[['both',{trust:.1,legitimacy:.06}]],diverted:[['both',{trust:.04}],['south',{legitimacy:.05}],['north',{grievance:-.05}]]}]],ledger:{truth:2,fairness:1,stability:1},reflect:'Elders think waiting for the inspectors prevented a feud. Others say the anger would have faded anyway.'},
      {id:'uncertain',label:'Say what is known and unknown',now:[['north',{legitimacy:.04}],['both',{grievance:.03}]],
        later:[[5,{wear:'Repair crews confirmed the stones were worn. People remembered that the council had not guessed.',diverted:'A diversion ditch was found. Because no one had been blamed early, the councils settled it calmly.'},{wear:[['both',{legitimacy:.06}]],diverted:[['both',{trust:.06}]]}]],ledger:{truth:1,stability:1},reflect:'Admitting what was unknown cost the council some patience. Many believe it saved trust.'}
    ],auto:2},
  {id:'keeper',missions:[10],title:'The well-keeper’s warning',when:g=>g.epoch>=9&&g.societies.length===2,
    text:'Ilka Moren, the well-keeper, says the reservoir is lower than {north}’s council admits. The council fears the real figure will cause panic.',
    reports:[['Council of {north}','“The reservoir is about two thirds full.”','low'],['Ilka Moren, well-keeper','“It is barely a third full.”','medium']],
    options:[
      {id:'publish',label:'Publish the real level',now:[['both',{grievance:.06,food:-.02}]],later:[[5,'Knowing the true level, families saved water early. The drought hurt less than feared.',[['both',{food:.08,legitimacy:.1}]]]],ledger:{truth:2,life:1},reflect:'Publishing the true level caused a few anxious weeks. Most now think it helped families prepare.'},
      {id:'quiet',label:'Keep the figure quiet',now:[['both',{grievance:-.03}]],later:[[7,'The real level became obvious when wells ran dry. Trust in the council fell sharply.',[['north',{legitimacy:-.15}],['both',{trust:-.05}]]]],ledger:{truth:-2,stability:-1},reflect:'Keeping quiet avoided panic for a while. Few would make the same choice again.'},
      {id:'seat',label:'Invite Ilka onto the council',cost:5,now:[['north',{institution:.1,legitimacy:.05}]],ledger:{truth:1,future:1},reflect:'Some say a well-keeper on the council changed how water was managed for years.'}
    ],auto:1},
  {id:'passage',missions:[11],title:'Who goes first?',when:g=>g.refuges.length>0&&!g.transit&&!g.colony,
    text:'The first voyage can carry only a hundred people. Far more want to go. {north} and {south} must agree how to choose.',
    reports:[['Ship builders','“The refuge needs builders and healers before anyone else.”','medium'],['Families in {south}','“Children should not wait for the next voyage.”','high']],
    options:[
      {id:'lottery',label:'Draw lots',now:[['both',{legitimacy:.05}]],ledger:{fairness:2},reflect:'The lottery was fair. Some say a fair choice was not always a wise one.'},
      {id:'skills',label:'Builders and healers first',now:[['both',{legitimacy:-.03}]],later:[[6,'The builders made the refuge safe quickly. Some families waited a long time to follow.',[['both',{grievance:.05}]]]],ledger:{future:2,fairness:-1},reflect:'The first builders made the refuge safe. The families who waited remember it differently.'},
      {id:'children',label:'Families with children first',now:[['both',{trust:.05}]],ledger:{life:2,future:1},reflect:'Sending families first became a story both towns tell with pride.'}
    ],auto:0}
];
export const decisionById=id=>DECISIONS.find(d=>d.id===id)||null;
const optionText=(option,truth)=>typeof option==='string'?option:option?.[truth]??'';

export function applyChanges(g,index,changes){
  const s=g.societies[index];if(!s)return;
  for(const [k,v] of Object.entries(changes)){if(!CHANGE_KEYS.includes(k)||!Number.isFinite(v))continue;if(k==='displaced')s.displaced=Math.max(0,s.displaced*(1+v));else s[k]=clamp((s[k]??.5)+v);}
}
const resolve=(list,data)=>list.flatMap(([key,changes])=>who(key,data).map(i=>({i,changes})));

// The next decision this world is ready for, if any. Only one per six seasons, each at most once.
export function nextDecision(g){
  if(g.decision||g.societies.length<2||g.epoch-g.lastDecision<6)return null;
  return DECISIONS.find(d=>d.missions.includes(g.mission)&&!g.decisionsSeen.includes(d.id)&&d.when(g))||null;
}
export function openDecision(g,d){g.decision={id:d.id,epoch:g.epoch,data:d.setup?d.setup(g):{}};g.decisionsSeen.push(d.id);g.lastDecision=g.epoch;}
export function decisionView(g){
  const d=g.decision&&decisionById(g.decision.id);if(!d)return null;const n=names(g,g.decision.data);
  return {id:d.id,title:d.title,text:fill(d.text,n),reports:d.reports.map(([source,says,confidence])=>({source:fill(source,n),says:fill(says,n),confidence})),
    options:d.options.map(o=>({id:o.id,label:fill(o.label,n),cost:o.cost||0,available:(!o.needs||o.needs(g))&&g.budget>=(o.cost||0),reason:o.needs&&!o.needs(g)?o.needsText:g.budget<(o.cost||0)?'Not enough energy':''}))};
}
export function choose(g,optionId,auto=false){
  const d=g.decision&&decisionById(g.decision.id);if(!d)return false;const o=d.options.find(o=>o.id===optionId);if(!o)return false;
  if(o.needs&&!o.needs(g))return false;if(o.cost&&!g.spend(o.cost))return false;
  const data=g.decision.data||{},n=names(g,data);
  for(const {i,changes} of resolve(o.now||[],data))applyChanges(g,i,changes);
  for(const [k,v] of Object.entries(o.ledger||{}))g.ledger[k]=(g.ledger[k]||0)+v;
  if(o.restrict)g.restriction=true;
  for(const [delay,text,effects] of o.later||[]){const eff=Array.isArray(effects)?effects:effects[data.truth]||[];g.consequences.push({at:g.epoch+delay,text:fill(optionText(text,data.truth),n),effects:resolve(eff,data)});}
  g.consequences=g.consequences.slice(-12);
  g.choices.push({id:d.id,option:o.id,epoch:g.epoch,auto,data});g.choices=g.choices.slice(-20);
  g.decision=null;if(g.warning&&g.warning.startsWith('A decision'))g.warning=null;
  g.log((auto?'Without you, the councils chose: ':'You chose: ')+fill(o.label,n)+' ('+d.title+').');
  return true;
}
export function processConsequences(g){
  const due=g.consequences.filter(c=>c.at<=g.epoch);if(!due.length)return;
  g.consequences=g.consequences.filter(c=>c.at>g.epoch);
  for(const c of due){for(const {i,changes} of c.effects)applyChanges(g,i,changes);g.log(c.text);}
}

// "War has faces": one named family per community. A line is logged only when their situation changes.
export function familyStatus(g,s){return g.conflict?'crisis':s.food<.3?'hungry':s.food<.5?'tight':'well';}
export function updateFamilies(g){
  g.societies.forEach((s,i)=>{
    const f=FAMILIES[i],fam=s.family||(s.family=newFamily()),status=familyStatus(g,s),town=s.name;
    const say=t=>{fam.line=fill(t,{...f,town});g.log(fam.line);};
    if(status!==fam.status){
      const before=FAMILY_STATUS.indexOf(fam.status);fam.status=status;
      if(status==='crisis')say('{child}’s school in {town} has closed while the crisis lasts. {adult} keeps the family close to home.');
      else if(status==='hungry')say('{child} {family} now queues at the relief store before school.');
      else if(status==='tight'&&before<1)say('The {family} family in {town} is rationing grain. {adult} saves the best portions for {child}.');
      else if(status==='well'&&before>0)say('{child}’s school in {town} is open again, and the {family} family eats together once more.');
    }
    if(!fam.apart&&s.displaced>=20){fam.apart=true;say('{adult} {family}’s brother has left {town} to look for safer work in the hills.');}
  });
}

export const ENDINGS={
  concord:{name:'Durable Concord',text:'Disputes were settled, councils were trusted, and both communities kept their voice. No generation can promise peace to the next; this one left fewer reasons for conflict.'},
  silent:{name:'Silent Peace',text:'The crisis stayed quiet and order held. But fewer people speak freely now, and the council hears less of the truth.'},
  unjust:{name:'Peace Without Justice',text:'The fighting stopped and the fields were rebuilt. Some families never saw anyone answer for what they lost, and that memory remains.'},
  doubt:{name:'A Doubted Council',text:'Both communities came through the hard seasons. But too many reports proved wrong, and people no longer believe what their councils tell them.'},
  lean:{name:'Lean Years',text:'No crisis broke the two communities, but hunger shaped a generation. Their children remember the empty stores.'},
  unfinished:{name:'An Unfinished Crisis',text:'The communities are still in crisis. This history is not over yet.'},
  fragile:{name:'A Fragile Calm',text:'Both communities came through. Trust is real but thin; the next hard season will test it.'}
};
// The outcome weighs several values. Numbers stay hidden; players see words and the reasons behind them.
export function outcome(g){
  const s=g.societies,l=g.ledger||newLedger();if(!s.length)return null;
  const values={
    welfare:clamp(avg(s.map(c=>c.food*.6+c.health*.4))),
    freedom:clamp(.6+l.rights*.1-(g.restriction?.25:0)),
    stability:clamp(1-avg(s.map(c=>c.grievance))-(g.conflict?.4:0)+l.stability*.03),
    justice:clamp(.5+l.fairness*.1),
    peace:clamp(avg(s.map(c=>(c.trust+c.institution+(c.legitimacy??.5))/3))),
    truth:clamp(.5+l.truth*.12)
  };
  const id=g.conflict?'unfinished':values.freedom<.45&&values.stability>=.5?'silent':values.justice<.4&&values.stability>=.5?'unjust':values.truth<.35?'doubt':values.welfare<.45?'lean':values.peace>=.5&&values.justice>=.5&&values.freedom>=.5&&values.welfare>=.5?'concord':'fragile';
  const weight=c=>{const d=decisionById(c.id),o=d?.options.find(o=>o.id===c.option);return o?Object.values(o.ledger||{}).reduce((n,v)=>n+Math.abs(v),0):0;};
  const key=g.choices.filter(c=>!c.auto).slice().sort((a,b)=>weight(b)-weight(a)||b.epoch-a.epoch)[0];
  const d=key&&decisionById(key.id),o=d?.options.find(o=>o.id===key.option);
  const reflection=o?fill(o.reflect,names(g,key.data||{})):'You let the councils decide for themselves. Their history is their own.';
  return {id,...ENDINGS[id],values,reflection};
}
export const VALUE_LABELS={welfare:'Welfare',freedom:'Freedom',stability:'Stability',justice:'Justice',peace:'Lasting peace',truth:'Truth'};
export const valueWord=v=>v>=.7?'strong':v>=.5?'steady':v>=.35?'strained':'weak';
