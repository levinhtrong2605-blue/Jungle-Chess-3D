import assert from 'node:assert/strict';
import {initial,position,water,terrain,rankAt,DEN,TRAP,legalMoves,play,chooseMove,analyzeMove} from '../src/engine.mjs';

let checks=0;
const check=(value,label)=>{assert.ok(value,label);checks++;};
const equal=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const throws=(fn,label)=>{assert.throws(fn,undefined,label);checks++;};
const puzzle=(entries,turn=1)=>{const b=Array(63).fill(0);for(const [i,p] of entries)b[i]=p;return position(b,turn);};
const has=(s,f,t)=>legalMoves(s,f).some(m=>m.to===t);
const ids=ms=>ms.map(m=>m.from+':'+m.to).sort();

const start=initial();
equal(start.board.map((p,i)=>p?[i,p]:null).filter(Boolean),[[0,-7],[6,-6],[8,-3],[12,-2],[14,-1],[16,-5],[18,-4],[20,-8],[42,8],[44,4],[46,5],[48,1],[50,2],[54,3],[56,6],[62,7]],'all starting squares');
equal(legalMoves(start).length,24,'opening move count');
equal(Array.from({length:63},(_,i)=>terrain(i)).filter(x=>x==='trap').length,6,'six traps');
equal(rankAt(0,0),0,'empty rank');
throws(()=>position(Array(62).fill(0)),'invalid length');
throws(()=>position(Array(63),1),'sparse board');
throws(()=>position(Array(63).fill(9)),'invalid rank');
throws(()=>position(Array(63).fill(0),0),'invalid turn');
for(const f of [null,undefined,-1,63,1.5,'42',NaN])throws(()=>play(start,f,35),'invalid source '+String(f));
for(const t of [null,-1,63,35.5,'35',NaN])throws(()=>play(start,42,t),'invalid destination '+String(t));
throws(()=>play(start,0,7),'opponent cannot move');
throws(()=>play(start,42,34),'illegal diagonal');

check(has(puzzle([[21,6],[24,-5],[0,-2]]),21,24),'jump capture');
check(!has(puzzle([[21,6],[24,-7]]),21,24),'jump cannot capture stronger');
check(!has(puzzle([[21,6],[24,1],[0,-2]]),21,24),'jump cannot land on friend');
for(const blocker of [22,23])for(const rat of [-1,1])check(!has(puzzle([[21,7],[blocker,rat],[0,-2]]),21,24),'horizontal block '+blocker+' '+rat);
for(const blocker of [22,29,36])for(const rat of [-1,1])check(!has(puzzle([[15,7],[blocker,rat],[0,-2]]),15,43),'vertical block '+blocker+' '+rat);
check(has(puzzle([[22,1],[0,-2]]),22,21),'rat exits empty bank');
check(has(puzzle([[21,1],[0,-2]]),21,22),'rat enters empty water');
check(has(puzzle([[2,8],[0,-2]]),2,1),'trapped piece can escape to empty land');
check(has(puzzle([[2,1],[3,0],[0,-2]]),2,3),'trapped animal may enter enemy den');
check(has(puzzle([[57,2],[58,-8]]),57,58),'capture trapped elephant');
check(!has(puzzle([[2,1],[1,-8]]),2,1),'trapped rat cannot capture elephant');
check(has(puzzle([[57,4],[56,-4]]),57,56),'equal rank capture');

let s=puzzle([[10,2],[0,-3]]);const terminal=play(s,10,3);
equal(terminal.winner,1,'red den victory');equal(legalMoves(terminal),[],'terminal no moves');equal(chooseMove(terminal),null,'terminal no AI');throws(()=>play(terminal,0,7),'terminal immutable');
s=puzzle([[42,3],[43,-2],[0,-3]]);s.quiet=199;const captured=play(s,42,43);
equal(captured.quiet,0,'capture resets quiet counter');equal(captured.keys.length,1,'capture resets repetition history');equal(captured.winner,null,'capture before quiet draw');equal(s.board[42],3,'input unchanged');
s=puzzle([[10,2],[0,-3]]);s.quiet=199;equal(play(s,10,3).reason,'den','victory before quiet draw');

for(const side of [1,-1])for(const level of [1,2,3]){
 const win=side===1?puzzle([[10,2],[0,-3]],1):puzzle([[52,-2],[62,3]],-1);
 const result=analyzeMove(win,level);
 equal(result.move.to,DEN[-side],'AI immediate den '+side+'/'+level);
 check(result.score>99000,'mate score');check(result.nodes>0,'searched nodes');
}
const defense=puzzle([[58,-2],[57,3],[0,-4]],1);
equal(chooseMove(defense,2).to,58,'medium defends immediate den threat');
const one=analyzeMove(start,3,{maxDepth:1,nodeBudget:9000});
const cut=analyzeMove(start,3,{maxDepth:4,nodeBudget:one.nodes+1});
equal(cut.completedDepth,1,'only full iteration retained');
equal(cut.move,one.move,'partial iteration cannot replace best');
equal(cut.nodes,one.nodes+1,'hard node cap');
check(cut.budgetExhausted,'budget reported');
const tiny=analyzeMove(start,3,{nodeBudget:1});
equal(tiny.completedDepth,0,'tiny budget');
check(legalMoves(start).some(m=>m.from===tiny.move.from&&m.to===tiny.move.to),'legal fallback');
throws(()=>analyzeMove(start,3,{nodeBudget:0}),'bad node cap');
throws(()=>analyzeMove(start,3,{maxDepth:9}),'bad depth');
const snapshot=JSON.stringify(start);const hard=analyzeMove(start,3);
equal(analyzeMove(start,3),hard,'deterministic hard search');
equal(JSON.stringify(start),snapshot,'search never mutates input');

function mirror(p){return position(p.board.slice().reverse().map(x=>-x||0),-p.turn);}
let seed=82173;
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
let positions=0,plies=0;
for(let game=0;game<20;game++){
 let g=initial();
 for(let ply=0;ply<160&&g.winner===null;ply++){
   const ms=legalMoves(g),sym=mirror(g);
   equal(ids(legalMoves(sym)),ids(ms.map(m=>({from:62-m.from,to:62-m.to}))),'180 degree symmetry');
   check(ms.length>0,'nonterminal move exists');positions++;
   const m=ms[rand(ms.length)],next=play(g,m.from,m.to);
   equal(next.board[m.to],g.board[m.from],'moved animal');
   equal(next.board[m.from],0,'cleared source');
   equal(next.board.filter(Boolean).length,g.board.filter(Boolean).length-Number(!!m.captured),'material count');
   check(next.board.every((v,i)=>!v||!water(i)||Math.abs(v)===1),'water invariant');
   equal(next.turn,-g.turn,'turn changes');
   equal(next.ply,g.ply+1,'ply increases');
   g=next;plies++;
 }
}
console.log('Extended: '+checks+' assertions; '+positions+' positions / '+plies+' simulated plies; hard AI depth '+hard.completedDepth+', nodes '+hard.nodes);
