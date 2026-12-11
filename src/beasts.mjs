// Original procedural sculptures, MIT (repository LICENSE).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const hide=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,flatShading:false});
// Broad grazing highlights separate fur silhouettes from the matte pavers.
hide.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
  'float nap=pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0); outgoingLight+=diffuseColor.rgb*vec3(.19,.16,.13)*nap;\n#include <opaque_fragment>');
};
const orb=new T.SphereGeometry(1,10,7), spike=new T.ConeGeometry(1,1,5);
const patternedHide=new T.SphereGeometry(1,48,28);
const pieces=new Map();
const cream=0xd9bd91, ink=0x272321, gold=0xb08040;
// Half-width, half-height, body length, shoulder height, skull radius, muzzle length.
const builds=[
 [.103,.105,.17,.115,.105,.087,0x76685f],
 [.135,.135,.19,.20,.139,.065,0x956748],
 [.163,.164,.186,.215,.147,.113,0x966242],
 [.153,.167,.215,.24,.137,.14,0x657077],
 [.138,.134,.239,.192,.132,.08,0xbd9655],
 [.188,.18,.211,.215,.161,.08,0xc48145],
 [.172,.181,.199,.242,.151,.087,0xb99259],
 [.197,.207,.223,.232,.166,.10,0x778486],
];
function sculpt(rank){
 const [w,h,l,y,r,muzzle,fur]=builds[rank-1];
 let parts=[];
 function form(geometry,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const shape=geometry.clone();
  const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
  shape.applyMatrix4(matrix);
  const rgb=new T.Color(color), colors=new Float32Array(shape.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  shape.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(shape);
 }
 const ball=(...args)=>form(orb,...args),fang=(...args)=>form(spike,...args);
 function link(color,a,b,start,end){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),axis=to.clone().sub(from);
  const geo=new T.CylinderGeometry(end,start,axis.length(),7);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  from.lerp(to,.5);form(geo,color,from.x,from.y,from.z,1,1,1);geo.dispose();
 }
 function finish(){const result=mergeGeometries(parts);parts.forEach(g=>g.dispose());parts=[];return result;}
 const skullY=y+h*.62, z=-l*.63;
 if(rank===5||rank===6){
  form(patternedHide,fur,0,y,.037,w,h,l);
  const colors=parts.at(-1).attributes.color,points=patternedHide.attributes.position;
  const dark=new T.Color(rank===6?0x382c25:0x523d29);
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),v=points.getY(i),z=points.getZ(i);
   const angle=Math.atan2(x,v);
   const stripe=Math.cos(z*16+1.4*Math.cos(angle*2)+.8*Math.sin(z*9+angle));
   const spots=Math.cos(angle*13+.7*Math.sin(z*8))*Math.cos(z*14+.8*Math.sin(angle*6));
   if(v>-.52 && (rank===6?stripe>.45:spots>.42))colors.setXYZ(i,dark.r,dark.g,dark.b);
  }
 }else ball(fur,0,y,.037,w,h,l);
 ball(fur,0,y+.025,-l*.38,w*1.04,h*.99,l*.72);
 ball(fur,0,skullY,z,r,r*.96,r*.90);
 for(const s of [-1,1]){
  ball(rank===2?0x93bd87:0xe4ad5c,s*r*.64,skullY+r*.13,z-r*.68,.030,.022,.016,0,-s*.45);
  ball(ink,s*r*.67,skullY+r*.13,z-r*.77,.012,.019,.011);
  ball(0xffead2,s*r*.66,skullY+r*.19,z-r*.81,.006,.006,.006);
  ball(fur,s*r*.61,skullY+r*.33,z-r*.61,.045,.014,.024,0,-s*.4,s*.18);
  const ex=s*r*.78;
  if(rank===1||rank===8){
   const size=rank===1?.083:.135;
   ball(fur,ex,skullY+(rank===1?.10:.014),z+.026,size,size*(rank===8?1.34:1),.042,0,s*.35);
   ball(rank===1?0xae8080:0x626f70,ex,skullY+(rank===1?.1:.014),z-.004,size*.72,size*.93,.021,0,s*.35);
  }else if(rank===2||rank===4){
   fang(fur,ex,skullY+r*.85,z+.012,.077,rank===4?.17:.132,.055,-.15,0,-s*.18);
   fang(0x513d39,ex,skullY+r*.85,z-.016,.042,.09,.019,-.15,0,-s*.18);
  }else if(rank===3)ball(0x674734,ex*1.22,skullY-.017,z+.011,.058,.119,.062,-.21,0,s*.22);
  else ball(ink,ex,skullY+r*.75,z+.012,.047,.052,.034);
  if(rank===7)for(let layer=0;layer<2;layer++)for(let i=0;i<6;i++){
   const angle=i*Math.PI/6;
   fang(layer?0x805534:0x573b2d,s*Math.sin(angle)*(r+.021),skullY+Math.cos(angle)*(r+.015),z+.073-layer*.052,.083,.164,.072,2.74,0,s*angle);
  }
  if(rank===4)for(let i=0;i<3;i++)fang(0x526067,s*(.112-i*.017),skullY-.024-i*.034,z+.05,.056,.14,.055,2.55,0,s*.35);
  if(rank===8){
   const a=[s*.085,skullY-.057,z-.095],b=[s*.11,skullY-.108,z-.171];
   link(cream,a,b,.027,.018);link(cream,b,[s*.12,skullY-.075,z-.208],.018,.002);
  }
  if(rank===6||rank===7){
   fang(cream,s*r*.84,skullY-.052,z-.06,.048,.094,.039,Math.PI,0,s*.26);
   if(rank===6)for(let i=0;i<2;i++)
    ball(ink,s*r*(.46+i*.22),skullY+r*(.78-i*.18),z-r*.41,.015,.014,.047,.5,0,-s*.34);
  }

 }
 if(rank===8){
  const path=[[0,skullY,z-.12],[0,skullY-.09,z-.16],[0,skullY-.17,z-.17],[.038,skullY-.21,z-.185],[.081,skullY-.19,z-.20]];
  for(let i=1;i<path.length;i++)link(fur,path[i-1],path[i],.064-i*.007,.057-i*.007);
 }else{
  for(const s of [-1,1])ball(cream,s*r*.28,skullY-.046,z-r*.70,.053,.045,muzzle);
  ball(ink,0,skullY-.021,z-r*.70-muzzle*.87,rank===1?.022:.034,.020,.020);
 }
 // A hammered bronze collar clasp, with a dark leather gorget.
 ball(0x533e32,0,y+.026,z+.05,w*.89,.058,.115);
 fang(gold,0,y+.005,z-.067,.039,.078,.024,Math.PI);
 const torso=finish(),tailY=y+.025;
 const tailPath=rank===1||rank===5||rank===2?
  [[0,tailY,.18],[.041,tailY+.022,.28],[.119,tailY+.07,.327],[.156,tailY+.14,.292],[.139,tailY+.17,.251]]:
  [[0,tailY,.17],[.024,tailY+.012,.239],[.065,tailY+(rank===4?.071:-.068),.315]];
 for(let i=1;i<tailPath.length;i++){
  const thick=rank===4?.075:rank===1?.018:rank===8?.019:.036;
  link(rank===1?0xae8580:fur,tailPath[i-1],tailPath[i],thick*(1-(i-1)/tailPath.length),thick*(1-i/tailPath.length));
 }
 if(rank===7)ball(0x563a29,...tailPath.at(-1),.042,.055,.044);
 // Worn bronze-and-hide bracers read from the board camera.
 const tailPivot=tailPath[0],tailGeometry=finish().translate(0,-tailPivot[1],-tailPivot[2]);
 const leg=y*.77, paw=rank===1?.032:rank>=6?.076:.047;
 ball(fur,0,-leg*.39,0,paw*.88,leg*.7,paw);
 form(spike,0x563e30,0,-leg*.67,.002,paw*1.07,.055,paw*1.05);
 ball(gold,0,-leg*.65,-paw*.85,.018,.014,.011);
 ball(rank===8?0x626d6e:fur,0,-leg+.031,-.012,paw,.038,paw*1.22);
 return {torso,tailGeometry,tailPivot,legGeometry:finish(),leg,w,l};
}
export function buildBeast(rank){
 if(!pieces.has(rank))pieces.set(rank,sculpt(rank));
 const model=pieces.get(rank),body=new T.Group(),limbs=[];
 const mesh=g=>{const m=new T.Mesh(g,hide);m.castShadow=true;m.receiveShadow=true;body.add(m);return m;};
 mesh(model.torso);
 const tail=mesh(model.tailGeometry);tail.position.set(...model.tailPivot);
 for(const x of [-1,1])for(const z of [-1,1]){
  const leg=mesh(model.legGeometry);leg.position.set(x*model.w*.68,model.leg,z*model.l*.62+.036);limbs.push(leg);
 }
 return {body,limbs,tail};
}
