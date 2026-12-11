import assert from 'node:assert/strict';
import {position,analyzeMove,legalMoves,play} from '../src/engine.mjs';
const puzzles=[
 ['guard the red den',[[52,-2],[51,5],[0,-7]],1,51,52],
 ['guard the blue den',[[10,2],[11,-5],[62,7]],-1,11,10],
 ['rat takes last elephant',[[28,1],[21,-8]],1,28,21],
 ['lion jumps to capture',[[21,7],[24,-3]],1,21,24],
 ['exploit trapped elephant',[[57,2],[58,-8]],1,57,58]
];
for(const [name,pieces,turn,from,to] of puzzles){
 const board=Array(63).fill(0);for(const [i,p] of pieces)board[i]=p;
 const s=position(board,turn);
 for(const level of [1,2,3,4]){
  const m=analyzeMove(s,level).move;assert.ok(legalMoves(s).some(x=>x.from===m.from&&x.to===m.to),name);
  assert.deepEqual([m.from,m.to],[from,to],name+' level '+level);
  assert.ok(play(s,m.from,m.to));
 }
}
console.log('5 tactical puzzles passed at all 4 levels');
