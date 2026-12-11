import {execFileSync} from 'node:child_process';
import * as g from '../src/engine.mjs';
const source=execFileSync('git',['show','0fcf631:src/engine.mjs']);
const old=await import('data:text/javascript;base64,'+source.toString('base64'));
let wins=0,loss=0,draw=0,plies=0,seed=913,ms=0,n=0;
for(let pair=0;pair<6;pair++){
 let open=g.initial();
 for(let j=0;j<4;j++){const moves=g.legalMoves(open);seed=(Math.imul(seed,1664525)+1013904223)>>>0;const m=moves[seed%moves.length];open=g.play(open,m.from,m.to);}
 for(const side of [1,-1]){
  let s=open;
  while(s.winner===null&&s.ply<2000){const ai=s.turn===side?g:old,t=performance.now(),m=ai.chooseMove(s,2);if(ai===g){n++;ms+=performance.now()-t;}s=g.play(s,m.from,m.to);plies++;}
  if(s.winner===null)throw Error('unfinished');if(s.winner===0)draw++;else if(s.winner===side)wins++;else loss++;
 }
}
console.log({wins,loss,draw,plies,n,meanMs:ms/n});
