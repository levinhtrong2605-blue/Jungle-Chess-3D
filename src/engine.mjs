// Jungle Chess 3D - pure game engine; positive pieces = Red, negative = Blue.
const names=["","Chuột","Mèo","Chó","Sói","Báo","Hổ","Sư tử","Voi"];
const symbols=["","🐀","🐈","🐕","🐺","🐆","🐅","🦁","🐘"];
const DEN={"1":59,"-1":3};
const TRAP={"1":[52,58,60],"-1":[2,4,10]};
const DIRECTIONS=[[0,1],[0,-1],[1,0],[-1,0]];
function inside(r,c){return r>=0&&r<9&&c>=0&&c<7;}

function water(i){return i>=0&&i<63&&Math.floor(i/7)>=3&&Math.floor(i/7)<=5&&[1,2,4,5].includes(i%7);}

function terrain(i){if(water(i))return "water";if(i===DEN[1]||i===DEN[-1])return "den";if(TRAP[1].includes(i)||TRAP[-1].includes(i))return "trap";return "land";}

function rankAt(p,i){return TRAP[-Math.sign(p)].includes(i)?0:Math.abs(p);}

function key(b,turn){return b.join(",")+"|"+turn;}

function position(b,turn=1){return {board:b.slice(),turn,quiet:0,keys:[key(b,turn)],winner:null,reason:"",ply:0};}

function initial(){const b=Array(63).fill(0);for(const [i,p] of [[0,-7],[6,-6],[8,-3],[12,-2],[14,-1],[16,-5],[18,-4],[20,-8]]){b[i]=p;b[62-i]=-p;}return position(b);}

function canCapture(b,from,to){const a=b[from],d=b[to];if(!a||!d||Math.sign(a)===Math.sign(d)||water(from)!==water(to))return false;const ar=rankAt(a,from),dr=rankAt(d,to);if(!ar)return false;if(!dr)return true;if(ar===1&&dr===8)return true;if(ar===8&&dr===1)return false;return ar>=dr;}

function legalMoves(s,from=null){if(s.winner!==null)return [];const b=s.board,out=[];for(let f=0;f<63;f++){const p=b[f];if((from!==null&&f!==from)||Math.sign(p)!==s.turn)continue;for(const [dr,dc] of DIRECTIONS){let r=Math.floor(f/7)+dr,c=f%7+dc,jump=false;if(!inside(r,c))continue;let t=r*7+c;if(water(t)&&Math.abs(p)!==1){if(![6,7].includes(Math.abs(p)))continue;jump=true;let blocked=false;while(inside(r,c)&&water(r*7+c)){if(b[r*7+c]){blocked=true;break;}r+=dr;c+=dc;}if(blocked||!inside(r,c))continue;t=r*7+c;}if(t===DEN[s.turn]||Math.sign(b[t])===s.turn)continue;if(b[t]&&!canCapture(b,f,t))continue;out.push({from:f,to:t,jump,captured:b[t]});}}return out;}

function advance(s,m){const b=s.board.slice(),p=b[m.from],captured=b[m.to];b[m.from]=0;b[m.to]=p;const turn=-s.turn,quiet=captured?0:s.quiet+1,k=key(b,turn);const n={board:b,turn,quiet,keys:captured?[k]:[...s.keys,k],winner:null,reason:"",ply:s.ply+1};if(m.to===DEN[turn]){n.winner=s.turn;n.reason="den";}else if(!b.some(x=>Math.sign(x)===turn)){n.winner=s.turn;n.reason="capture";}else if(!legalMoves(n).length){n.winner=s.turn;n.reason="blocked";}else if(n.keys.filter(x=>x===k).length>=3){n.winner=0;n.reason="repetition";}else if(quiet>=200){n.winner=0;n.reason="quiet";}return n;}

function play(s,from,to){const m=legalMoves(s,from).find(x=>x.to===to);if(!m)throw Error("Nước đi không hợp lệ");return advance(s,m);}

function square(i){return "ABCDEFG"[i%7]+(9-Math.floor(i/7));}

function evaluate(s,side){if(s.winner!==null)return s.winner===0?0:s.winner===side?100000:-100000;const values=[0,115,145,195,245,320,470,540,510];let v=0;for(let i=0;i<63;i++){const p=s.board[i];if(!p)continue;const sign=Math.sign(p),den=DEN[-sign],distance=Math.abs(Math.floor(i/7)-Math.floor(den/7))+Math.abs(i%7-den%7);v+=(sign===side?1:-1)*(values[Math.abs(p)]+(12-distance)*12-(rankAt(p,i)===0?180:0));}return v;}

function chooseMove(s,level=2){const moves=legalMoves(s);if(!moves.length)return null;const depth=level===1?1:level===3?3:2;let nodes=0;const budget=level===3?9000:3000;const order=ms=>ms.sort((a,b)=>((b.to===DEN[-s.turn]?100:0)+Math.abs(b.captured)*10)-((a.to===DEN[-s.turn]?100:0)+Math.abs(a.captured)*10));function search(p,d,alpha,beta){nodes++;if(!d||p.winner!==null||nodes>=budget)return evaluate(p,p.turn);let best=-Infinity;const ms=legalMoves(p).sort((a,b)=>(b.to===DEN[-p.turn]?100:0)+Math.abs(b.captured)*10-(a.to===DEN[-p.turn]?100:0)-Math.abs(a.captured)*10);for(const m of ms){const v=-search(advance(p,m),d-1,-beta,-alpha);best=Math.max(best,v);alpha=Math.max(alpha,v);if(alpha>=beta||nodes>=budget)break;}return best===-Infinity?evaluate(p,p.turn):best;}let best=moves[0],score=-Infinity;for(const m of order(moves)){const v=-search(advance(s,m),depth-1,-Infinity,-score);if(v>score){score=v;best=m;}if(nodes>=budget)break;}return best;}
export {names,symbols,DEN,TRAP,water,terrain,rankAt,position,initial,legalMoves,play,square,chooseMove};
