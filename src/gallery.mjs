import * as T from 'three';
import {buildBeast} from './beasts.mjs';
import {names} from './engine.mjs';
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setSize(480,360,false);
renderer.setClearColor(0x303a34);
const world=new T.Scene();
world.add(new T.HemisphereLight(0xffecd2,0xa5b5aa,2.2));
const key=new T.DirectionalLight(0xffddad,2.7);
key.position.set(-2,4,-3);world.add(key);
const rim=new T.DirectionalLight(0xbdd8e6,1.8);
rim.position.set(2,2,3);world.add(rim);
const camera=new T.OrthographicCamera(-.49,.49,.3675,-.3675,.1,10);
camera.position.set(1,.78,-1.45);camera.lookAt(0,.22,0);
const models=[];
for(let rank=1;rank<=8;rank++){
 const figure=document.createElement('figure'),canvas=document.createElement('canvas');
 canvas.width=480;canvas.height=360;
 const caption=document.createElement('figcaption');caption.textContent=names[rank];
 figure.append(canvas,caption);document.querySelector('#models').append(figure);
 models.push({body:buildBeast(rank).body,ctx:canvas.getContext('2d')});
}
function draw(turn){
 for(const {body,ctx} of models){
  body.rotation.y+=turn;world.add(body);renderer.render(world,camera);
  ctx.drawImage(renderer.domElement,0,0);world.remove(body);
 }
}
document.querySelector('#rotate').onclick=()=>draw(Math.PI/4);
draw(0);
