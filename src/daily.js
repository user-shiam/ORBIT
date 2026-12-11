// Daily Playground challenge: picked from the device's local date, fully offline, always optional.
// Each check reads the live Playground simulation; the goal must hold continuously for `hold` seconds.
const alive=sim=>sim.particles.filter(p=>p.alive).length;
const attract=sim=>sim.fields.filter(f=>f.type==='attract');
const repel=sim=>sim.fields.filter(f=>f.type==='repel');
export const DAILY=[
  {id:'crowd',title:'A crowded sky',goal:'Keep 6 particles moving at once for 20 seconds. Use Particle to add more.',hold:20,test:s=>alive(s)>=6},
  {id:'twin-suns',title:'Twin suns',goal:'Use exactly two Attract wells and keep 3 particles for 20 seconds.',hold:20,test:s=>attract(s).length===2&&repel(s).length===0&&alive(s)>=3},
  {id:'gentle',title:'A gentle touch',goal:'Keep 3 particles moving for 15 seconds with every well at 60% strength or less.',hold:15,test:s=>s.fields.length>0&&s.fields.every(f=>f.strength<=60)&&alive(s)>=3},
  {id:'push-pull',title:'Push and pull',goal:'Use at least one Attract and one Repel well and keep 3 particles for 20 seconds.',hold:20,test:s=>attract(s).length>=1&&repel(s).length>=1&&alive(s)>=3},
  {id:'quartet',title:'Quartet',goal:'Place four wells and keep 4 particles moving for 15 seconds.',hold:15,test:s=>s.fields.length===4&&alive(s)>=4},
  {id:'off-centre',title:'Off centre',goal:'Move every well outside the dashed circle in the middle and keep 2 particles for 15 seconds.',hold:15,test:s=>s.fields.length>0&&s.fields.every(f=>Math.hypot(f.x-500,f.y-320)>=150)&&alive(s)>=2},
  {id:'heavy',title:'Heavy heart',goal:'Turn one Attract well up to 160% or more and keep 3 particles for 15 seconds.',hold:15,test:s=>attract(s).some(f=>f.strength>=160)&&alive(s)>=3}
];

export function dateKey(date=new Date()){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function dayNumber(key){const [y,m,d]=key.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5);}
export function dailyFor(key){return DAILY[((dayNumber(key)%DAILY.length)+DAILY.length)%DAILY.length];}

export function sanitizeDaily(data){
  const ok=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
  if(!data||typeof data!=='object'||!ok(data.last))return {last:null,streak:0,best:0,count:0};
  const n=v=>Number.isInteger(v)&&v>=0&&v<=100000?v:0;
  return {last:data.last,streak:Math.max(1,n(data.streak)),best:Math.max(1,n(data.best),n(data.streak)),count:Math.max(1,n(data.count))};
}
export function completeDaily(record,key){
  const r=sanitizeDaily(record);
  if(r.last===key)return {record:r,fresh:false};
  const streak=r.last&&dayNumber(key)-dayNumber(r.last)===1?r.streak+1:1;
  return {record:{last:key,streak,best:Math.max(r.best,streak),count:r.count+1},fresh:true};
}
// Streak shown today: kept if the last challenge was today or yesterday, otherwise it has lapsed.
export function currentStreak(record,key){
  const r=sanitizeDaily(record);if(!r.last)return 0;const gap=dayNumber(key)-dayNumber(r.last);return gap===0||gap===1?r.streak:0;
}
