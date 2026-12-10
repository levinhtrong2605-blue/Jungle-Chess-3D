import {initial,play} from '../src/engine.mjs';
import {freshClock,chargeClock,formatClock,serializeSession,restoreSession} from '../src/session.mjs';
function run(){
 let n=0;const check=(v,label)=>{if(!v)throw Error(label);n++;};const reject=(fn,label)=>{let failed=false;try{fn();}catch{failed=true;}check(failed,label);};
 const original=freshClock(180),next=chargeClock(original,1,1500);check(next[0]===178500&&next[1]===180000&&original[0]===180000,'immutable clock');check(chargeClock(next,-1,999999)[1]===0,'clamp');check(formatClock(1)==='00:01'&&formatClock(0)==='00:00'&&formatClock(180000)==='03:00','clock format');reject(()=>freshClock(1),'invalid duration');reject(()=>chargeClock(next,0,1),'invalid side');
 const base={mode:'local',level:2,seconds:180,moves:[{from:42,to:35}],clocks:[original,next],remaining:[178500,179000],outcome:null};
 const raw=serializeSession(base),restored=restoreSession(raw);check(restored.states.length===2&&restored.states[1].board[35]===8,'replay');check(restored.remaining[1]===179000&&restored.mode==='local','clock roundtrip');
 const mutate=(fn)=>{const d=JSON.parse(raw);fn(d);return JSON.stringify(d);};
 for(const [label,fn] of [['version',d=>d.version=2],['mode',d=>d.mode='network'],['level',d=>d.level=4],['illegal move',d=>d.moves[0]=[42,1]],['clock increase',d=>d.clocks[1][0]=180001],['inactive clock',d=>d.clocks[1][1]=179000],['bad clock length',d=>d.clocks.pop()],['missing timeout',d=>d.remaining[1]=0],['bad outcome',d=>d.outcome={reason:'timeout',winner:-1}],['invalid surrender',d=>d.outcome={reason:'surrender',winner:-1}],['spent inactive',d=>d.remaining[0]=170000],['zero at move',d=>d.clocks[1][0]=0]])reject(()=>restoreSession(mutate(fn)),label);
 check(restoreSession(mutate(d=>{d.remaining[1]=0;d.outcome={reason:'timeout',winner:1};})).outcome.winner===1,'timeout roundtrip');
 check(restoreSession(mutate(d=>{d.outcome={reason:'surrender',winner:1};})).outcome.reason==='surrender','local surrender roundtrip');
 check(restoreSession(mutate(d=>{d.mode='ai';d.outcome={reason:'surrender',winner:-1};})).outcome.winner===-1,'AI surrender during AI turn');
 reject(()=>restoreSession('null'),'null');reject(()=>restoreSession('x'.repeat(500001)),'size limit');
 return n;
}
console.log(run()+' session checks passed');
