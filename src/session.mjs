import {initial,play} from './engine.mjs';
const CLOCK_OPTIONS=Object.freeze([0,180,300,600,900]);
const MAX_PLIES=4000;
const SAVE_KEY='jungle-chess-session-v1';
function validClock(seconds){return CLOCK_OPTIONS.includes(seconds);}
function freshClock(seconds){if(!validClock(seconds))throw Error('Invalid clock');return [seconds*1000,seconds*1000];}
function chargeClock(remaining,side,elapsed){if(![-1,1].includes(side)||!Number.isFinite(elapsed)||elapsed<0)throw Error('Invalid elapsed');const next=remaining.slice();const i=side===1?0:1;next[i]=Math.max(0,next[i]-elapsed);return next;}
function formatClock(ms){const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function serializeSession({mode,level,seconds,moves,clocks,remaining,outcome}){
 return JSON.stringify({version:1,mode,level,seconds,moves:moves.map(({from,to})=>[from,to]),clocks,remaining,outcome});
}
function restoreSession(raw){
 if(typeof raw!=='string'||raw.length>500000)throw Error('Invalid save size');
 const d=JSON.parse(raw);
 if(!d||d.version!==1||!['ai','local'].includes(d.mode)||![1,2,3,4].includes(d.level)||!validClock(d.seconds)||!Array.isArray(d.moves)||d.moves.length>MAX_PLIES||!Array.isArray(d.clocks)||d.clocks.length!==d.moves.length+1)throw Error('Invalid save format');
 const cap=d.seconds*1000, validPair=p=>Array.isArray(p)&&p.length===2&&p.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=cap);
 if(!d.clocks.every(validPair)||!validPair(d.remaining)||d.clocks[0].some(v=>v!==cap))throw Error('Invalid saved clock');
 const states=[initial()],moves=[];
 for(let i=0;i<d.moves.length;i++){
  const m=d.moves[i],s=states.at(-1),prev=d.clocks[i],next=d.clocks[i+1],active=s.turn===1?0:1;
  if(!Array.isArray(m)||m.length!==2||next[1-active]!==prev[1-active]||next[active]>prev[active]||(cap&&next[active]===0))throw Error('Invalid move or clock history');
  const after=play(s,m[0],m[1]);states.push(after);moves.push({from:m[0],to:m[1]});
 }
 const s=states.at(-1),last=d.clocks.at(-1),active=s.turn===1?0:1;
 if(d.remaining[1-active]!==last[1-active]||d.remaining[active]>last[active]||(s.winner!==null&&d.remaining[active]!==last[active]))throw Error('Invalid remaining time');
 let outcome=null;
 if(d.outcome!==null){
  const o=d.outcome;
  if(s.winner!==null||!o||!['timeout','surrender'].includes(o.reason)||![-1,1].includes(o.winner))throw Error('Invalid result');
  if(o.reason==='timeout'&&(!cap||o.winner!==-s.turn||d.remaining[active]!==0))throw Error('Invalid timeout');
  if(o.reason==='surrender'&&o.winner!==(d.mode==='ai'?-1:-s.turn))throw Error('Invalid surrender');
  outcome={winner:o.winner,reason:o.reason};
 }
 if(cap&&d.remaining[active]===0&&outcome?.reason!=='timeout')throw Error('Missing timeout');
 return {mode:d.mode,level:d.level,seconds:d.seconds,states,moves,clocks:d.clocks.map(p=>p.slice()),remaining:d.remaining.slice(),outcome};
}
export {CLOCK_OPTIONS,MAX_PLIES,SAVE_KEY,validClock,freshClock,chargeClock,formatClock,serializeSession,restoreSession};
