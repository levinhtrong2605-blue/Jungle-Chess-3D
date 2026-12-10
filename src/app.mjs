import {initial,legalMoves,play,chooseMove,names,symbols,square,terrain,rankAt} from './engine.mjs';
const $=id=>document.getElementById(id);
let states=[initial()],moves=[],selected=null,busy=false,epoch=0,scene=null,mode='ai',level=2,twoD=true,started=false,reviewed=false;
const state=()=>states.at(-1);
const targets=()=>selected===null?[]:legalMoves(state(),selected);
const levels=['','Dễ','Vừa','Khó'];
const terrains={land:'đất',water:'sông',trap:'bẫy',den:'hang'};
const reasons={den:'Đã tiến vào hang đối phương.',capture:'Đã bắt hết quân đối phương.',blocked:'Đối phương không còn nước đi.',repetition:'Thế cờ lặp lại ba lần.',quiet:'200 nửa lượt không ăn quân.'};
const team=p=>p>0?'Đỏ':'Xanh';
const buttons=[];
for(let i=0;i<63;i++){
 const b=document.createElement('button'),coord=document.createElement('span'),piece=document.createElement('span');
 b.type='button';coord.className='coord';coord.textContent=square(i);coord.setAttribute('aria-hidden','true');piece.className='piece-icon';piece.setAttribute('aria-hidden','true');b.append(coord,piece);b.onclick=()=>pick(i);
 b.addEventListener('keydown',e=>{const r=Math.floor(i/7),c=i%7;const to={ArrowUp:r>0?i-7:i,ArrowDown:r<8?i+7:i,ArrowLeft:c>0?i-1:i,ArrowRight:c<6?i+1:i}[e.key];if(to!==undefined){e.preventDefault();buttons[to].b.focus();}});
 $('board2d').append(b);buttons.push({b,piece});
}
for(let i=8;i>=1;i--){const el=document.createElement('span');el.textContent=i+' '+symbols[i]+' '+names[i];$('ranks').append(el);}
function roster(s,side,prefix){
 const live=s.board.filter(x=>Math.sign(x)===side),count=live.length;
 $(prefix+'Count').textContent=count;$(prefix+'Meter').style.width=count/8*100+'%';
 $(prefix+'Hud').classList.toggle('active',s.winner===null&&s.turn===side);
 $(prefix+'Turn').textContent=s.winner!==null?(s.winner===0?'Hòa':s.winner===side?'Chiến thắng':'Thất bại'):s.turn===side?(busy&&side===-1?'Đang suy nghĩ…':'Đang đi'):'Đang chờ';
 $(prefix+'Roster').replaceChildren(...Array.from({length:8},(_,i)=>8-i).map(rank=>{const el=document.createElement('div'),icon=document.createElement('b'),label=document.createElement('span'),alive=live.includes(side*rank);el.className='token'+(alive?'':' lost');el.title=names[rank]+(alive?' · còn trên bàn':' · đã bị bắt');el.setAttribute('aria-label',el.title);icon.textContent=symbols[rank];label.textContent=names[rank];el.append(icon,label);return el;}));
 const captured=Array.from({length:8},(_,i)=>8-i).filter(rank=>!s.board.includes(-side*rank));
 $(prefix+'Captured').textContent=captured.map(rank=>symbols[rank]).join(' ')||'—';
}
function render(){
 const s=state(),ts=targets(),last=moves.at(-1);
 roster(s,1,'red');roster(s,-1,'blue');$('redName').textContent=mode==='ai'?'Bạn':'Người chơi 1';$('blueName').textContent=mode==='ai'?'Máy · '+levels[level]:'Người chơi 2';
 $('modeLabel').textContent=mode==='ai'?'Đấu với máy · '+levels[level]:'Hai người';$('plyLabel').textContent='Lượt '+String(Math.floor(s.ply/2)+1).padStart(2,'0');
 $('status').textContent=s.winner===0?'Hòa':s.winner!==null?'Đội '+team(s.winner)+' thắng!':busy?'Máy đang suy nghĩ…':'Lượt đội '+team(s.turn).toLowerCase();
 $('status').className='turn'+(s.winner!==null?' finished':s.turn===-1?' blue':'');
 $('selected').textContent=selected===null?'Chọn một quân':symbols[Math.abs(s.board[selected])]+' '+names[Math.abs(s.board[selected])]+' · '+square(selected);
 $('description').textContent=selected===null?'Chọn thú của đội đang đi.':ts.length+' nước đi hợp lệ · Sức mạnh '+rankAt(s.board[selected],selected);
 $('undo').disabled=states.length===1;$('historyCount').textContent=moves.length;$('emptyHistory').hidden=moves.length>0;
 $('history').replaceChildren(...moves.slice().reverse().map(m=>{const li=document.createElement('li');li.textContent=m.text;return li;}));
 for(let i=0;i<63;i++){const p=s.board[i],t=terrain(i),valid=ts.some(m=>m.to===i),{b,piece}=buttons[i];b.className=[t,p>0?'positive':p<0?'negative':'',selected===i?'chosen':'',valid?'target':'',last&&(last.from===i||last.to===i)?'last':''].join(' ');piece.textContent=p?symbols[Math.abs(p)]:t==='den'?'⌂':t==='trap'?'×':'';b.title=square(i)+' · '+terrains[t]+(p?' · '+team(p)+' '+names[Math.abs(p)]+', sức mạnh '+rankAt(p,i):'')+(valid?' · nước đi hợp lệ':'');b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selected===i));}
 $('result').hidden=s.winner===null||reviewed;
 if(s.winner!==null){$('resultTitle').textContent=s.winner===0?'Hòa trận':'Đội '+team(s.winner)+' chiến thắng!';$('resultReason').textContent=reasons[s.reason]||'Trận đấu đã kết thúc.';}
 scene?.sync(s,selected,ts);
}
function commit(m){const s=state(),p=s.board[m.from];states.push(play(s,m.from,m.to));moves.push({from:m.from,to:m.to,text:team(p)+' · '+names[Math.abs(p)]+' '+square(m.from)+' → '+square(m.to)+(m.captured?' × '+names[Math.abs(m.captured)]:'')});selected=null;reviewed=false;render();}
function cancelAi(){epoch++;busy=false;}
function ai(){if(!started||$('menu').open||busy||mode!=='ai'||state().turn!==-1||state().winner!==null)return;busy=true;render();const token=++epoch;setTimeout(()=>{if(token!==epoch)return;let m;try{m=chooseMove(state(),level);}catch(e){console.error(e);m=legalMoves(state())[0];}busy=false;if(m)commit(m);else render();},140);}
function pick(i){const s=state();if(!started||$('menu').open||busy||s.winner!==null||(mode==='ai'&&s.turn===-1))return;if(Math.sign(s.board[i])===s.turn){selected=selected===i?null:i;render();return;}const m=targets().find(m=>m.to===i);if(m){commit(m);ai();}else{selected=null;render();}}
function reset(){cancelAi();states=[initial()];moves=[];selected=null;reviewed=false;mode=$('mode').value;level=Number($('level').value);started=true;if($('menu').open)$('menu').close();render();}
function undo(){if(!started||states.length===1||$('menu').open)return;cancelAi();states.pop();moves.pop();if(mode==='ai'&&state().turn===-1&&states.length>1){states.pop();moves.pop();}selected=null;reviewed=false;render();ai();}
function openMenu(){if($('menu').open)return;cancelAi();$('mode').value=mode;$('level').value=String(level);$('level').disabled=mode!=='ai';$('resume').hidden=!started;render();$('menu').showModal();}
$('menuBtn').onclick=openMenu;$('new').onclick=reset;$('nextGame').onclick=openMenu;$('resume').onclick=()=> $('menu').close();$('menu').addEventListener('cancel',e=>{if(!started)e.preventDefault();});$('menu').addEventListener('close',()=>{render();ai();});
$('mode').onchange=()=>{$('level').disabled=$('mode').value!=='ai';};$('undo').onclick=undo;$('review').onclick=()=>{reviewed=true;render();};
$('camera').onclick=()=>scene?.resetCamera();$('topView').onclick=()=>scene?.topView();
function view(v){twoD=v;$('board2d').hidden=!v;$('scene').hidden=v;$('camera').disabled=v||!scene;$('topView').disabled=v||!scene;$('view').textContent=scene?(v?'Chuyển 3D':'Chuyển 2D'):'Đang tải 3D…';$('viewNote').textContent=v?'2D · Dùng chuột, cảm ứng hoặc phím mũi tên':'3D · Kéo chuột phải để xoay · Cuộn để zoom';if(!v)scene?.resize();}
$('view').onclick=()=>{if(scene)view(!twoD);};
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){$('viewNote').textContent='Trình duyệt không hỗ trợ toàn màn hình lúc này.';}}
$('fullscreen').onclick=fullscreen;$('fullscreen').disabled=!document.documentElement.requestFullscreen;document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement));$('fullscreen').title=document.fullscreenElement?'Thoát toàn màn hình (F)':'Toàn màn hình (F)';$('fullscreen').querySelector('span').textContent=document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình';$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình');scene?.resize();});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||$('menu').open||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName))return;switch(e.key.toLowerCase()){case 'u':undo();break;case 'c':if(!twoD)scene?.resetCamera();break;case 'v':if(!twoD)scene?.topView();break;case 'f':if(!$('fullscreen').disabled)fullscreen();break;case 'escape':openMenu();break;}});
render();view(true);openMenu();
(async()=>{try{const {createScene}=await import('./scene.mjs');scene=createScene($('scene'),pick);$('view').disabled=false;view(started?twoD:false);render();}catch(e){console.warn('3D unavailable',e);view(true);$('view').disabled=true;$('view').textContent='3D không khả dụng';$('viewNote').textContent='Đang chơi 2D · Kiểm tra mạng hoặc WebGL để dùng 3D.';}})();
