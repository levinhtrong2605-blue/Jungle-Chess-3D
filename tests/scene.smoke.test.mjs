import {boardHalfHeight,treeClearsBoard,maxTilt,maxYaw} from '../src/board-camera.mjs';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
async function sceneSmoke(sceneSource,engineSource,motionSource){
 let checks=0;const check=(v,label)=>{if(!v)throw Error(label);checks++;};
 const extract=src=>new Function(src.replace(/export\s*\{([^}]+)\};/,"return {$1};"))();
 const engine=extract(engineSource),motion=extract(motionSource);
 let serial=0,root,renderer,ray,textureCount=0;const chosen=[],reduced={matches:false};
 class Vec{
  constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}copy(v){return this.set(v.x,v.y,v.z);}clone(){return new Vec(this.x,this.y,this.z);}setScalar(v){return this.set(v,v,v);}addScaledVector(v,k){return this.set(this.x+v.x*k,this.y+v.y*k,this.z+v.z*k);}sub(v){return this.addScaledVector(v,-1);}dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}normalize(){const d=Math.hypot(this.x,this.y,this.z);return this.set(this.x/d,this.y/d,this.z/d);}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}lerp(v,t){return this.set(this.x+(v.x-this.x)*t,this.y+(v.y-this.y)*t,this.z+(v.z-this.z)*t);}
 }
 class Obj{constructor(){this.position=new Vec();this.scale=new Vec(1,1,1);this.rotation=new Vec();this.userData={};this.visible=true;this.children=[];this.matrix={clone:()=>({})};}add(...xs){for(const x of xs){x.parent=this;this.children.push(x);}}updateMatrix(){}}
 class Scene extends Obj{constructor(){super();root=this;}}
 class Geo{rotateX(){}translate(){}constructor(){this.uuid=String(++serial);}}
 class Material{constructor(opts){Object.assign(this,opts);}}
 class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m;}}
 class Sprite extends Obj{constructor(m){super();this.material=m;}}
 class Instanced extends Mesh{constructor(g,m,n){super(g,m);this.count=n;this.instanceMatrix={};}setMatrixAt(){}}
 class Camera extends Obj{constructor(fov,aspect){super();Object.assign(this,{fov,aspect});}updateProjectionMatrix(){}}
 class Light extends Obj{constructor(){super();this.shadow={mapSize:new Vec(),camera:{}};}}
 class Canvas{constructor(){this.listeners={};}setAttribute(){}addEventListener(name,f){(this.listeners[name]??=[]).push(f);}emit(name,e){for(const f of this.listeners[name]||[])f(e);}getBoundingClientRect(){return {left:0,top:0,width:700,height:900};}getContext(){return {fillRect(){},strokeRect(){},fillText(){}};}}
 class Renderer{constructor(){this.domElement=new Canvas();this.shadowMap={};renderer=this;this.draws=0;}setPixelRatio(){}setSize(){}setAnimationLoop(fn){this.loop=fn;}render(){this.draws++;}}
 class Ray{constructor(){ray=this;this.hits=[];}setFromCamera(){}intersectObjects(objects){this.objects=objects;return this.hits.filter(h=>objects.includes(h.object));}}
 class Controls{constructor(){this.target=new Vec();this.mouseButtons={};this.touches={};}update(){}addEventListener(){}getAzimuthalAngle(){return 0;}getPolarAngle(){return 0;}}
 const T={Shape:class{moveTo(){}lineTo(){}closePath(){}},ExtrudeGeometry:Geo,Scene,Color:class{},Fog:class{},WebGLRenderer:Renderer,OrthographicCamera:Camera,Vector3:Vec,Vector2:Vec,Group:Obj,Object3D:Obj,Mesh,Sprite,InstancedMesh:Instanced,MeshBasicMaterial:Material,MeshStandardMaterial:Material,SpriteMaterial:Material,SphereGeometry:Geo,BoxGeometry:Geo,CylinderGeometry:Geo,ConeGeometry:Geo,RingGeometry:Geo,HemisphereLight:Light,DirectionalLight:Light,CanvasTexture:class{constructor(){textureCount++;}},Raycaster:Ray,MOUSE:{},TOUCH:{}};
 const host={hidden:false,clientWidth:700,clientHeight:900,append(){}},document={hidden:false,createElement:()=>new Canvas()},ResizeObserver=class{observe(){}};
 const body=sceneSource.replace(/^import .*;\s*$/gm,"").replace("export function createScene","function createScene")+"\nreturn createScene;";
 const create=new Function('buildBeast','boardHalfHeight','treeClearsBoard','maxTilt','maxYaw','T','OrbitControls','terrain','names','transition','motionPose','capturePose','document','devicePixelRatio','ResizeObserver','globalThis',body)(()=>({body:new Obj(),limbs:[],tail:new Obj()}),boardHalfHeight,treeClearsBoard,maxTilt,maxYaw,T,Controls,engine.terrain,engine.names,motion.transition,motion.motionPose,motion.capturePose,document,1,ResizeObserver,{matchMedia:()=>reduced});
 let impacts=0,finishes=0;
 const scene=create(host,i=>chosen.push(i),"medium",{impact:()=>impacts++,finished:()=>finishes++});
 const all=(o=root)=>[o,...o.children.flatMap(c=>all(c))],animals=()=>all().filter(o=>o.userData.body),piece=i=>animals().find(g=>g.userData.cell===i);
 let t=0;const frames=(n=1)=>{for(let i=0;i<n;i++){t+=50;renderer.loop(t);}},near=(a,b)=>Math.abs(a-b)<1e-8;
 let s=engine.initial();scene.sync(s,null,[]);frames();
 check(animals().length===16&&textureCount===0,'16 animal groups, no floating labels');
 check(all().filter(o=>o instanceof Instanced).length>0,'scenery instanced');
 for(let i=0;i<63;i++)if(s.board[i]){const g=piece(i);check(g&&near(g.position.x,i%7-3)&&near(g.position.z,Math.floor(i/7)-4),'initial coordinate '+i);}
 const g=piece(42);scene.sync(s,42,engine.legalMoves(s,42));check(g.scale.x>1&&animals().length===16,'select without rebuilding');
 let next=engine.play(s,42,35);scene.sync(next,null,[]);check(g.userData.motion&&g.userData.cell===35,'movement scheduled');frames(2);check(g.position.y>.08&&g.position.z<2&&g.position.z>1,'interpolated walk');
 scene.sync(next,null,[]);check(g.userData.motion.elapsed===100,'rerender preserves elapsed');frames(5);check(!g.userData.motion&&near(g.position.z,1)&&near(g.position.y,.08),'walk exact endpoint');
 scene.sync(s,null,[]);check(near(g.position.z,2)&&!g.userData.motion,'undo snaps');
 const b=Array(63).fill(0);b[21]=6;b[24]=-3;b[0]=-7;
 s=engine.position(b);scene.sync(s,null,[]);const tiger=piece(21),victim=piece(24);next=engine.play(s,21,24);scene.sync(next,null,[]);
 check(tiger.userData.motion.jump&&victim.visible&&victim.userData.fade&&victim.userData.cell===-1,'jump and delayed capture');
 frames(5);check(tiger.position.y>.55&&victim.scale.x===1,'midair and victim not yet shrinking');
 frames(5);check(!tiger.userData.motion&&victim.scale.x<1&&victim.visible,'landing capture effect');frames(3);check(!victim.visible,'capture finishes');
 scene.sync(s,null,[]);check(victim.visible&&victim.scale.x===1&&piece(24)===victim,'undo restores captured animal');
 host.hidden=true;scene.sync(next,null,[]);check(!tiger.userData.motion&&!victim.visible&&near(tiger.position.x,0),'2D hidden scene snaps');const draws=renderer.draws;frames(2);check(renderer.draws===draws,'hidden no rendering');host.hidden=false;
 scene.sync(s,null,[]);reduced.matches=true;scene.sync(next,null,[]);check(!tiger.userData.motion&&!victim.visible,'reduced motion immediate');reduced.matches=false;
 const c=renderer.domElement,tile=all().find(o=>o.userData.cell===12&&!o.userData.body);ray.hits=[{object:tile}];
 const down=(id=1,button=0)=>c.emit('pointerdown',{pointerId:id,button,clientX:100,clientY:100}),up=(id=1,x=100)=>c.emit('pointerup',{pointerId:id,clientX:x,clientY:100});
 down();up();check(chosen.at(-1)===12,'tile click');const count=chosen.length;down();up(1,130);check(chosen.length===count,'drag not click');down(1,2);up();check(chosen.length===count,'right mouse not click');down(1);down(2);up(2);up(1);check(chosen.length===count,'pinch not click');down();c.emit('pointercancel',{pointerId:1});up();check(chosen.length===count,'cancel not click');
 ray.hits=[{object:tiger.userData.hit}];down();up();check(chosen.at(-1)===24,'stationary animal proxy click');scene.sync(s,null,[]);scene.sync(next,null,[]);const before=chosen.length;down();up();check(chosen.length===before,'moving proxy excluded');
 // A piece in front must not swallow a click on a legal landing square.
 scene.sync(s,21,engine.legalMoves(s,21));
 const landing=all().find(o=>o.parent===root&&o.userData.cell===24);
 ray.hits=[{object:tiger.userData.hit},{object:landing}];
 down();up();check(chosen.at(-1)===24,'legal destination behind raised piece proxy');
 scene.interrupt();scene.sync(s,null,[]);scene.sync(next,null,[]);frames(2);
 const sounds=impacts,ends=finishes;
 scene.interrupt();scene.sync(s,null,[]);frames(16);
 check(!scene.isAnimating()&&impacts===sounds&&finishes===ends&&victim.visible,'interrupted jump never fires stale callbacks');
 scene.sync(next,null,[]);frames(8);
 check(victim.userData.phase==='hit'&&tiger.userData.phase==='attack'&&impacts===sounds+1,'one impact at contact');
 frames(2);check(victim.userData.phase==='defeat','recoil then defeat');
 frames(8);check(!scene.isAnimating()&&finishes===ends+1,'unlock once after capture');
 const pool=Array(63).fill(0);pool[21]=1;pool[0]=-2;
 const wet=engine.position(pool);scene.interrupt();scene.sync(wet,21,[]);frames();
 const rat=piece(21);check(rat.userData.phase==='selected','selection pose');
 scene.sync(engine.play(wet,21,22),null,[]);frames(3);check(rat.userData.phase==='swim','rat enters river');
 scene.setAnimation('off');scene.sync(wet,null,[]);frames();check(!scene.isAnimating()&&near(rat.position.x,-3)&&rat.userData.body.position.y===.107,'disabled settles pose');
 scene.setAnimation('auto');scene.sync(wet,null,[]);scene.sync({...wet,winner:1},null,[]);frames(3);
 check(scene.isAnimating()&&rat.userData.phase==='victory'&&rat.userData.body.position.y>.12,'visible victory before result');
 frames(12);check(!scene.isAnimating(),'victory ends');
 return checks;
}
console.log(await sceneSmoke(read('src/scene.mjs'),read('src/engine.mjs'),read('src/motion.mjs'))+' mocked scene lifecycle assertions passed');
