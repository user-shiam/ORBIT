// Optional chapter stars for the gravity and practice chapters. Stars never gate progress.
// Each goal is earned once, on any completed attempt, and is kept afterwards.
export const STAR_GOALS=[
  {id:'complete',label:'Complete the chapter'},
  {id:'own',label:'Solve it without a guide'},
  {id:'first',label:'Solve it on the first run'}
];

export function emptyRecord(){return {complete:false,own:false,first:false};}

export function sanitizeStars(data,count){
  const out={};
  if(!data||typeof data!=='object')return out;
  for(const [key,r] of Object.entries(data)){
    if(!/^(0|[1-9]\d*)$/.test(key)||Number(key)>=count||!r||typeof r!=='object')continue;
    out[key]={complete:r.complete===true,own:r.own===true,first:r.first===true};
  }
  return out;
}

export function starCount(record){return record?STAR_GOALS.filter(g=>record[g.id]).length:0;}

// Merge a finished attempt into the saved record. Returns the merged record and the goals newly earned.
export function award(record,attempt){
  const old=record||emptyRecord(),next={...old},earned=[];
  const result={complete:true,own:!!attempt.own,first:!!attempt.first};
  for(const g of STAR_GOALS)if(result[g.id]&&!old[g.id]){next[g.id]=true;earned.push(g.id);}
  return {record:next,earned,result};
}

export function totals(stars,count){
  let got=0;for(let i=0;i<count;i++)got+=starCount(stars[i]);
  return {got,max:count*STAR_GOALS.length};
}
