import {SOFT} from './physics.js';
// Osculating Kepler elements are estimates; gameplay includes softened gravity.
export function orbitAnalysis(p,source){
  if(!p||!source||![p.x,p.y,p.vx,p.vy,source.x,source.y,source.mu].every(Number.isFinite)||source.mu<=0)return null;
  const x=p.x-source.x,y=p.y-source.y,r=Math.hypot(x,y);if(r<1)return null;
  const vx=p.vx-(source.vx||0),vy=p.vy-(source.vy||0),v2=vx*vx+vy*vy,mu=source.mu,h=x*vy-y*vx;
  const energy=v2/2-mu/Math.sqrt(r*r+SOFT*SOFT),keplerEnergy=v2/2-mu/r,eccentricity=Math.hypot(vy*h/mu-x/r,-vx*h/mu-y/r);
  const a=keplerEnergy<0?-mu/(2*keplerEnergy):null,bound=energy<0;
  return {distance:r,speed:Math.sqrt(v2),energy,angularMomentum:h,eccentricity,bound,
    periapsis:a?a*(1-eccentricity):null,apoapsis:bound&&a?a*(1+eccentricity):null,period:bound&&a?2*Math.PI*Math.sqrt(a*a*a/mu):null,
    acceleration:[-x*mu/(r*r+SOFT*SOFT)**1.5,-y*mu/(r*r+SOFT*SOFT)**1.5]};
}
