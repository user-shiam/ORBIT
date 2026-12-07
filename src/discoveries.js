export const DISCOVERIES=[
  {id:'first-light',name:'A light of your own',hint:'Gather enough dust to ignite a permanent star.',test:g=>g.mature},
  {id:'worlds',name:'World builder',hint:'Accrete four planets around one star.',test:g=>g.planets.length===4},
  {id:'climates',name:'Fire, water, ice',hint:'Keep a hot, a temperate, and a cold planet in one system.',test:g=>['hot','temperate','cold'].every(c=>g.planets.some(p=>g.climate(p)===c))},
  {id:'twins',name:'Two little families',hint:'Give two different planets a moon.',test:g=>new Set(g.moons.map(m=>m.parentId)).size>=2},
  {id:'rings',name:'Jeweller of worlds',hint:'Shape a ring around a planet.',test:g=>g.planets.some(p=>p.ringMass>0)},
  {id:'ocean',name:'A drop becomes an ocean',hint:'Deliver enough comet ice to cover a temperate rocky world in oceans.',test:g=>g.planets.some(p=>p.surface==='ocean'||p.surface==='habitable')},
  {id:'life',name:'Someone might be home',hint:'Let a balanced ocean world grow a biosphere.',test:g=>g.planets.some(p=>p.surface==='habitable')},
  {id:'living-ring',name:'A world with a halo',hint:'Give a living world its own planetary ring.',test:g=>g.planets.some(p=>p.surface==='habitable'&&p.ringMass>0)},
  {id:'harmony',name:'Everything in its place',hint:'Achieve solar harmony through balanced motion.',test:g=>g.completed},
  {id:'artist',name:'The gravity artist',hint:'Draw eight overlapping points of gravity paint.'},
  {id:'architect',name:'A change of seasons',hint:'Move an existing planet to a different climate orbit.'}
];
