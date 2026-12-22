import {MISSIONS} from './navigator-data.js';
import {CORE_COUNT} from './journey.js';
const KEY='orbit-navigator-v1';
const known=list=>Array.isArray(list)?MISSIONS.map(m=>m.id).filter(id=>list.includes(id)):[];
export function sanitizeNavigator(data){const done=known(data?.done);return {done,first:known(data?.first).filter(id=>done.includes(id))};}
export function loadNavigator(){try{return sanitizeNavigator(JSON.parse(localStorage.getItem(KEY)));}catch{return sanitizeNavigator(null);}}
export function completeMission(state,id,first){return sanitizeNavigator({done:[...state.done,id],first:first?[...state.first,id]:state.first});}
export function saveNavigator(state){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
// The track opens after the last flight (chapter 11). Missions open in order and never hold back the journey.
export function navigatorState(state,completed){
  const open=completed.includes(CORE_COUNT-1)||state.done.length>0,available=MISSIONS.map((m,i)=>open&&(i===0||state.done.includes(MISSIONS[i-1].id)||state.done.includes(m.id)));
  const next=MISSIONS.findIndex(m=>!state.done.includes(m.id));
  return {open,available,next:next<0?null:next,count:state.done.length,total:MISSIONS.length,done:state.done,first:state.first};
}
