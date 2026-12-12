// Geometry for the WebXR board: where the orbit board floats, and what a pointer ray touches.
// Pure functions so they can be tested without a headset.
import {W,H} from './physics.js';

export const BOARD_WIDTH=1.2,BOARD_DISTANCE=1.0,BOARD_DROP=.28,BOARD_TILT=.38;
export const BUTTON_HEIGHT=.075,BUTTON_GAP=.014,COACH_HEIGHT=.16;

const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};

// Place the board in front of the viewer, a little below eye height, tilted back like a lectern.
// `position` is the viewer's position, `forward` the direction they face (any vertical part is ignored).
export function makeBoard(position,forward,{width=BOARD_WIDTH,distance=BOARD_DISTANCE,drop=BOARD_DROP,tilt=BOARD_TILT}={}){
  let f=[forward[0],0,forward[2]];if(Math.hypot(f[0],f[2])<1e-6)f=[0,0,-1];f=norm(f);
  const right=[-f[2],0,f[0]],up=norm(add(mul([0,1,0],Math.cos(tilt)),mul(f,Math.sin(tilt))));
  const normal=norm([right[1]*up[2]-right[2]*up[1],right[2]*up[0]-right[0]*up[2],right[0]*up[1]-right[1]*up[0]]);
  const center=add(add(position,mul(f,distance)),[0,-drop,0]);
  return {center,right,up,normal,width,height:width*H/W};
}

// Board coordinates (u right, v up, d toward the viewer, in metres) to a world position.
export function planePoint(board,u,v,d=0){return add(add(add(board.center,mul(board.right,u)),mul(board.up,v)),mul(board.normal,d));}
// Simulation coordinates (0..W, 0..H) to a world position; depth lifts it off the board.
export function worldPoint(board,x,y,depth=0){return planePoint(board,(x/W-.5)*board.width,(.5-y/H)*board.height,depth);}

// Where a ray meets the board's plane. Returns plane (u,v) and simulation (x,y), or null when the ray points away.
export function rayHit(board,origin,direction){
  const dir=norm(direction),denom=dot(dir,board.normal);
  if(Math.abs(denom)<1e-6)return null;
  const t=dot(sub(board.center,origin),board.normal)/denom;
  if(t<=0||t>20)return null;
  const point=add(origin,mul(dir,t)),rel=sub(point,board.center),u=dot(rel,board.right),v=dot(rel,board.up);
  const x=(u/board.width+.5)*W,y=(.5-v/board.height)*H;
  return {t,point,u,v,x,y,onBoard:x>=0&&x<=W&&y>=0&&y<=H};
}

// One row of equal buttons under the board, in plane coordinates.
export function buttonRow(board,ids){
  const n=Math.max(1,ids.length),w=(board.width-BUTTON_GAP*(n-1))/n,top=-board.height/2-.035;
  return ids.map((id,i)=>({id,u:-board.width/2+i*(w+BUTTON_GAP),v:top,w,h:BUTTON_HEIGHT}));
}
export function rowBounds(board){const top=-board.height/2-.035;return {u:-board.width/2,v:top,w:board.width,h:BUTTON_HEIGHT};}
export function coachBounds(board){return {u:-board.width/2,v:board.height/2+.025+COACH_HEIGHT,w:board.width,h:COACH_HEIGHT};}
export function buttonAt(buttons,u,v){return buttons.find(b=>u>=b.u&&u<=b.u+b.w&&v<=b.v&&v>=b.v-b.h)||null;}

// Ray origin and direction from an XR pose matrix (column-major): the ray points down the pose's -Z axis.
export function poseRay(m){return {origin:[m[12],m[13],m[14]],direction:norm([-m[8],-m[9],-m[10]])};}

// How far the board sinks under each source: a rubber-sheet picture of gravity.
// Attraction makes a dip (negative), repulsion a hill. Bounded so the picture stays readable.
export function sheetDepth(sources,x,y,mu0){
  let phi=0;for(const s of sources){const r=Math.hypot(x-s.x,y-s.y);phi+=s.mu/Math.sqrt(r*r+900);}
  return -.07*Math.tanh(phi/(mu0/60));
}

export const GRID_COLS=4,GRID_ROW=.08,GRID_GAP=.014;
// Button cells inside the grid area, in reading order.
export function gridCells(grid,count,cols=GRID_COLS){
  const cw=(grid.w-GRID_GAP*(cols-1))/cols;
  return Array.from({length:count},(_,i)=>({u:grid.u+(i%cols)*(cw+GRID_GAP),v:grid.v-Math.floor(i/cols)*(GRID_ROW+GRID_GAP),w:cw,h:GRID_ROW}));
}
