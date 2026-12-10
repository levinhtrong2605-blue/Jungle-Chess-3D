import {initial,legalMoves,play,chooseMove,names,symbols,square,terrain} from './engine.mjs';
const $=id=>document.getElementById(id);
let states=[initial()],moves=[],selected=null,busy=false,epoch=0,scene=null,mode='ai',twoD=false;
const state=()=>states.at(-1);
const targets=()=>selected===null?[]:legalMoves(state(),selected);
function render(){
 const s=state(),ts=targets();$('redCount').textContent=s.board.filter(x=>x>0).length+' quân';$('blueCount').textContent=s.board.filter(x=>x<0).length+' quân';
 $('status').textContent=s.winner===0?'Hòa — '+(s.reason==='repetition'?'lặp thế':'200 lượt không ăn quân'):s.winner!==null?(s.winner===1?'Đội đỏ':'Đội xanh')+' thắng!':busy?'Máy đang suy nghĩ…':s.turn===1?'Lượt đội đỏ':'Lượt đội xanh';
 $('selected').textContent=selected===null?'Chọn một quân':symbols[Math.abs(s.board[selected])]+' '+names[Math.abs(s.board[selected])];$('description').textContent=selected===null?'Các ô hợp lệ sẽ phát sáng.':ts.length+' nước đi hợp lệ · '+square(selected);
 $('undo').disabled=states.length===1;$('level').disabled=mode!=='ai';
 $('history').replaceChildren(...moves.slice().reverse().map(m=>{const li=document.createElement('li');li.textContent=m;return li;}));
 const board=$('board2d');board.replaceChildren(...s.board.map((p,i)=>{const b=document.createElement('button');b.className=[terrain(i),p>0?'positive':p<0?'negative':'',selected===i?'chosen':'',ts.some(m=>m.to===i)?'target':''].join(' ');b.textContent=p?symbols[Math.abs(p)]:terrain(i)==='den'?'⌂':terrain(i)==='trap'?'×':'';b.title=square(i)+(p?' '+names[Math.abs(p)]:'');b.setAttribute('aria-label',b.title);b.onclick=()=>pick(i);return b;}));
 scene?.sync(s,selected,ts);
}
function commit(m){const s=state(),p=s.board[m.from];states.push(play(s,m.from,m.to));moves.push((p>0?'Đỏ':'Xanh')+' · '+names[Math.abs(p)]+' '+square(m.from)+' → '+square(m.to)+(m.captured?' × '+names[Math.abs(m.captured)] :''));selected=null;render();}
function ai(){if(mode!=='ai'||state().turn!==-1||state().winner!==null)return;busy=true;render();const token=++epoch;setTimeout(()=>{if(token!==epoch)return;const m=chooseMove(state(),Number($('level').value));busy=false;if(m)commit(m);else render();},160);}
function pick(i){const s=state();if(busy||s.winner!==null||(mode==='ai'&&s.turn===-1))return;if(Math.sign(s.board[i])===s.turn){selected=selected===i?null:i;render();return;}const m=targets().find(m=>m.to===i);if(m){commit(m);ai();}else{selected=null;render();}}
function reset(){epoch++;busy=false;states=[initial()];moves=[];selected=null;mode=$('mode').value;render();}
$('new').onclick=reset;$('mode').onchange=reset;$('undo').onclick=()=>{epoch++;busy=false;if(states.length>1){states.pop();moves.pop();}if(mode==='ai'&&state().turn===-1&&states.length>1){states.pop();moves.pop();}selected=null;render();};
$('camera').onclick=()=>scene?.resetCamera();
function view(v){twoD=v;$('board2d').hidden=!v;$('scene').hidden=v;$('camera').disabled=v;$('view').textContent=v?'Góc nhìn 3D':'Góc nhìn 2D';if(!v)scene?.resize();}
$('view').onclick=()=>{if(scene)view(!twoD);};
for(let i=8;i>=1;i--){const d=document.createElement('div');d.textContent=symbols[i]+' '+names[i];const n=document.createElement('span');n.textContent=i;d.append(n);$('ranks').append(d);}
render();
(async()=>{try{const {createScene}=await import('./scene.mjs');scene=createScene($('scene'),pick);$('loading').hidden=true;render();}catch(e){console.warn('3D unavailable',e);view(true);$('view').disabled=true;$('loading').textContent='3D không khả dụng';}})();
