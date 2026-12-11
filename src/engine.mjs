// Jungle Chess 3D - pure game engine; positive pieces = Red, negative = Blue.
const names=["","Chuột","Mèo","Chó","Sói","Báo","Hổ","Sư tử","Voi"];
const symbols=["","🐀","🐈","🐕","🐺","🐆","🐅","🦁","🐘"];
const DEN=Object.freeze({"1":59,"-1":3});
const TRAP=Object.freeze({"1":Object.freeze([52,58,60]),"-1":Object.freeze([2,4,10])});
const DIRECTIONS=[[0,1],[0,-1],[1,0],[-1,0]];
function inside(r,c){return r>=0&&r<9&&c>=0&&c<7;}

function water(i){return i>=0&&i<63&&Math.floor(i/7)>=3&&Math.floor(i/7)<=5&&[1,2,4,5].includes(i%7);}

function terrain(i){if(water(i))return "water";if(i===DEN[1]||i===DEN[-1])return "den";if(TRAP[1].includes(i)||TRAP[-1].includes(i))return "trap";return "land";}

function rankAt(p,i){return !p||TRAP[-Math.sign(p)].includes(i)?0:Math.abs(p);}

function key(b,turn){return b.join(",")+"|"+turn;}

function position(b,turn=1){if(!Array.isArray(b)||b.length!==63||Array.from(b).some(p=>!Number.isInteger(p)||Math.abs(p)>8)||![-1,1].includes(turn))throw new TypeError("Invalid position");return {board:b.slice(),turn,quiet:0,keys:[key(b,turn)],winner:null,reason:"",ply:0};}

function initial(){const b=Array(63).fill(0);for(const [i,p] of [[0,-7],[6,-6],[8,-3],[12,-2],[14,-1],[16,-5],[18,-4],[20,-8]]){b[i]=p;b[62-i]=-p;}return position(b);}

function canCapture(b,from,to){const a=b[from],d=b[to];if(!a||!d||Math.sign(a)===Math.sign(d)||water(from)!==water(to))return false;const ar=rankAt(a,from),dr=rankAt(d,to);if(!ar)return false;if(!dr)return true;if(ar===1&&dr===8)return true;if(ar===8&&dr===1)return false;return ar>=dr;}

function legalMoves(s,from=null){if(s.winner!==null)return [];const b=s.board,out=[];for(let f=0;f<63;f++){const p=b[f];if((from!==null&&f!==from)||Math.sign(p)!==s.turn)continue;for(const [dr,dc] of DIRECTIONS){let r=Math.floor(f/7)+dr,c=f%7+dc,jump=false;if(!inside(r,c))continue;let t=r*7+c;if(water(t)&&Math.abs(p)!==1){if(![6,7].includes(Math.abs(p)))continue;jump=true;let blocked=false;while(inside(r,c)&&water(r*7+c)){if(b[r*7+c]){blocked=true;break;}r+=dr;c+=dc;}if(blocked||!inside(r,c))continue;t=r*7+c;}if(t===DEN[s.turn]||Math.sign(b[t])===s.turn)continue;if(b[t]&&!canCapture(b,f,t))continue;out.push({from:f,to:t,jump,captured:b[t]});}}return out;}

function advance(s,m){const b=s.board.slice(),p=b[m.from],captured=b[m.to];b[m.from]=0;b[m.to]=p;const turn=-s.turn,quiet=captured?0:s.quiet+1,k=key(b,turn);const n={board:b,turn,quiet,keys:captured?[k]:[...s.keys,k],winner:null,reason:"",ply:s.ply+1};if(m.to===DEN[turn]){n.winner=s.turn;n.reason="den";}else if(!b.some(x=>Math.sign(x)===turn)){n.winner=s.turn;n.reason="capture";}else if(!legalMoves(n).length){n.winner=s.turn;n.reason="blocked";}else if(n.keys.filter(x=>x===k).length>=3){n.winner=0;n.reason="repetition";}else if(quiet>=200){n.winner=0;n.reason="quiet";}return n;}

function play(s,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||from>=63||to<0||to>=63)throw new RangeError("Invalid square");const m=legalMoves(s,from).find(x=>x.to===to);if(!m)throw Error("Nước đi không hợp lệ");return advance(s,m);}

function square(i){return "ABCDEFG"[i%7]+(9-Math.floor(i/7));}

const strength=[0,135,145,195,245,320,470,540,510];
const distance=(a,b)=>Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7));
function evaluate(s,side){
 let score=0;
 for(let i=0;i<63;i++){
  const p=s.board[i];if(!p)continue;
  const sign=Math.sign(p),rank=Math.abs(p),d=distance(i,DEN[-sign]);
  let value=strength[rank]+(12-d)*11;
  // A runner two moves from the den can be worth more than material.
  value+=d===1?395:d===2?130:d===3?46:0;
  if(rankAt(p,i)===0)value-=strength[rank]*.52;
  if(distance(i,DEN[sign])<=2)value+=25;
  if(rank===1){
   const elephant=s.board.indexOf(-sign*8);
   if(elephant>=0)value+=45+Math.max(0,6-distance(i,elephant))*9;
  }
  if(rank===6||rank===7){
   // Reward usable crossings only when a rat does not block the channel.
   for(const [dr,dc] of DIRECTIONS){
    let r=Math.floor(i/7)+dr,c=i%7+dc;
    if(!inside(r,c)||!water(r*7+c))continue;
    while(inside(r,c)&&water(r*7+c)&&!s.board[r*7+c]){r+=dr;c+=dc;}
    if(inside(r,c)&&!water(r*7+c)&&Math.sign(s.board[r*7+c])!==sign)value+=12;
   }
  }
  score+=sign*value;
 }
 return score*side;
}

// Iterative-deepening negamax: only a fully searched root depth may replace the best move.
// Terminal scores prefer faster wins and slower losses. The node budget is a hard cap.
function analyzeMove(s,level=2,options={}){
  const limits=level===1?[1,3000]:level===4?[5,24000]:level===3?[4,9000]:[2,3000];
  const maxDepth=options.maxDepth??limits[0], nodeBudget=options.nodeBudget??limits[1];
  if(!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>8||
     !Number.isInteger(nodeBudget)||nodeBudget<1||nodeBudget>100000)
    throw new RangeError("Invalid search limits");
  const result={move:null,score:null,completedDepth:0,nodes:0,budgetExhausted:false};
  const moves=legalMoves(s);
  if(!moves.length)return result;
  const deadline=Number.isFinite(options.timeMs)?Date.now()+Math.max(1,options.timeMs):Infinity;
  const MATE=100000, ABORT={};
  const priority=(p,m)=>(m.to===DEN[-p.turn]?10000:0)+Math.abs(m.captured)*100
    +(rankAt(p.board[m.from],m.from)===0?20:0) + (m.jump?4:0) - distance(m.to,DEN[-p.turn])*2;
  const ordered=(p,ms,pv=null)=>ms.slice().sort((a,b)=>
    Number(b.from===pv?.from&&b.to===pv?.to)-Number(a.from===pv?.from&&a.to===pv?.to)
    ||priority(p,b)-priority(p,a)||a.from-b.from||a.to-b.to);
  // Deterministic legal fallback if even depth one cannot complete.
  result.move=ordered(s,moves)[0];
  function search(p,depth,alpha,beta,ply){
    if(result.nodes>=nodeBudget||((result.nodes&63)===0&&Date.now()>=deadline))throw ABORT;
    result.nodes++;
    if(p.winner!==null)return p.winner===0?0:p.winner===p.turn?MATE-ply:-MATE+ply;
    if(depth<=0){
      const stand=evaluate(p,p.turn);
      if(level<3||depth<0||stand>=beta)return stand;
      let best=stand;
      for(const m of ordered(p,legalMoves(p).filter(m=>m.captured||m.to===DEN[-p.turn]))){
        best=Math.max(best,-search(advance(p,m),-1,-beta,-Math.max(alpha,best),ply+1));
        if(best>=beta)break;
      }
      return best;
    }
    let best=-Infinity;
    for(const m of ordered(p,legalMoves(p))){
      const value=-search(advance(p,m),depth-1,-beta,-alpha,ply+1);
      best=Math.max(best,value);alpha=Math.max(alpha,value);
      if(alpha>=beta)break;
    }
    return best===-Infinity?-MATE+ply:best;
  }
  for(let depth=1;depth<=maxDepth;depth++){
    let best=null,score=-Infinity;
    try{
      for(const m of ordered(s,moves,result.move)){
        const v=-search(advance(s,m),depth-1,-Infinity,-score,1);
        if(v>score){best=m;score=v;}
      }
    }catch(e){
      if(e!==ABORT)throw e;
      result.budgetExhausted=true;break;
    }
    result.move=best;result.score=score;result.completedDepth=depth;
    if(Math.abs(score)>=MATE-100)break;
  }
  return result;
}
function chooseMove(s,level=2){return analyzeMove(s,level).move;}
export {names,symbols,DEN,TRAP,water,terrain,rankAt,position,initial,legalMoves,play,square,chooseMove,analyzeMove};
