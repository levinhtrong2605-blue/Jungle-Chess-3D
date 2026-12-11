import {transition,motionPose,capturePose} from '../src/motion.mjs';
function runTests(){
 let n=0;const assert=(v,msg)=>{if(!v)throw Error(msg);n++;};
 const state=(entries,ply,turn)=>{const board=Array(63).fill(0);for(const [i,p] of entries)board[i]=p;return {board,ply,turn};};
 const p=state([[21,6],[24,-3],[0,-7]],3,1),q=state([[24,6],[0,-7]],4,-1);
 const m=transition(p,q);assert(m.piece===6&&m.captured===-3&&m.jump&&m.from===21&&m.to===24,"jump capture");assert(transition(q,p)===null,"undo");assert(transition(p,p)===null,"selection render");assert(transition(null,q)===null,"initial");assert(transition(p,{...q,ply:9})===null,"load");assert(transition(p,{...q,turn:1})===null,"same turn");assert(transition(p,state([[24,6],[1,-7]],4,-1))===null,"multiple changes");
 const step=transition(state([[42,8],[0,-7]],0,1),state([[35,8],[0,-7]],1,-1));assert(step&&!step.jump&&!step.captured,"walk");
 for(const item of [m,step,{...step,captured:-1}]){
  let previous=-1;for(let ms=-20;ms<=650;ms+=5){const v=motionPose(item,ms);assert(v.progress>=previous&&v.progress>=0&&v.progress<=1,"monotone bounded position");assert(v.lift>=0&&v.lift<=.581,"height");assert(v.impact>=0&&v.impact<=1,"impact bounded");previous=v.progress;}
  assert(motionPose(item,0).progress===0,"start");assert(motionPose(item,1000).done&&motionPose(item,1000).progress===1,"finish");
 }
 assert(motionPose(m,277.5).lift>.57,"jump arc");assert(motionPose(step,130).lift<.12,"walk arc");
 assert(motionPose(step,50).progress===0&&motionPose(step,50).phase==='turn','turn before translation');
 assert(motionPose({...step,swim:true},150).phase==='swim','swimming pose');
 assert(motionPose(m,410).phase==='attack','jump to attack');
 for(let i=-10;i<=250;i+=5){const p=capturePose(i);assert(p.scale>=0&&p.scale<=1&&p.lift>=0&&p.lift<=.171,"capture envelope");}
 assert(capturePose(220).done&&capturePose(220).scale===0,"capture disappears");return n;
}
console.log(runTests()+' motion assertions passed');
