function transition(prev,next){
 if(!prev||next.ply!==prev.ply+1||next.turn!==-prev.turn)return null;
 const a=prev.board,b=next.board,changed=[];
 for(let i=0;i<63;i++)if(a[i]!==b[i])changed.push(i);
 if(changed.length!==2)return null;
 const from=changed.find(i=>a[i]&&b[i]===0),to=changed.find(i=>i!==from);
 if(from===undefined||to===undefined||b[to]!==a[from]||Math.sign(a[from])!==prev.turn||(a[to]&&Math.sign(a[to])===prev.turn))return null;
 const distance=Math.abs(from%7-to%7)+Math.abs(Math.floor(from/7)-Math.floor(to/7));
 return {piece:a[from],captured:a[to],from,to,jump:distance>1};
}

function motionPose(m,elapsed){
 const duration=m.jump?490:m.captured?350:m.swim?330:260;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const turn=clamp(elapsed/65),t=clamp((elapsed-65)/(duration-65));
 const progress=t*t*(3-2*t),arc=Math.sin(Math.PI*t);
 const impact=clamp((elapsed-duration*.77)/(duration*.23));
 const phase=turn<1?'turn':m.captured&&impact>0?'attack':m.jump?'jump':m.swim?'swim':'walk';
 return {phase,turn:turn*turn*(3-2*turn),progress,lift:arc*(m.jump?.58:m.swim?.012:.055),impact,done:t===1};

}

function capturePose(elapsed){const t=Math.max(0,Math.min(1,elapsed/220));return {scale:1-t, lift:Math.sin(t*Math.PI)*.17,done:t===1};}
export {transition,motionPose,capturePose};
