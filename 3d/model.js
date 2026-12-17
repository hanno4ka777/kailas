
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const cv=document.getElementById('c');
const r=new THREE.WebGLRenderer({canvas:cv,antialias:true});
r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.0;r.localClippingEnabled=true;
const sc=new THREE.Scene();sc.background=new THREE.Color('#EDEDEA');
const pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
sc.add(new THREE.HemisphereLight(0xffffff,0x666666,0.6));
const sun=new THREE.DirectionalLight(0xffffff,0.8);sun.position.set(5,12,4);sc.add(sun);
const cam=new THREE.PerspectiveCamera(50,1,0.05,200);
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.screenSpacePanning=true;
ctl.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
const clip=new THREE.Plane(new THREE.Vector3(0,-1,0),2.0);
// мм плану → метри сцени: (x, висота, y)
const P=(x,y,h=0)=>new THREE.Vector3(x/1000,h,y/1000);
const ROOMS=[
 {n:'Увесь поверх'},
 {n:'Тамбур',c:[3500,5500],t:[3000,2500]},
 {n:'№1',c:[4200,700],t:[600,4700]},
 {n:'№2',c:[8800,3300],t:[6600,1000]},
 {n:'№3',c:[8900,8000],t:[6500,4500]},
 {n:'№4',c:[4000,-1200],t:[500,-3500]},
 {n:'№5',c:[-1000,2300],t:[-3000,-4500]},
 {n:'№6',c:[-1200,8000],t:[-7500,3500]},
 {n:'№7',c:[-5000,2300],t:[-7000,-3600]}
];
const bx=document.getElementById('rooms');let cur=0;
ROOMS.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o.n;b.setAttribute('aria-pressed',i==0);b.onclick=()=>go(i);bx.appendChild(b)});
const cut=document.getElementById('cut');
function setCut(v){clip.constant=+v;cut.value=v}
cut.oninput=e=>clip.constant=+e.target.value;
function go(i){cur=i;[...bx.children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));
 const o=ROOMS[i];
 if(!o.c){cam.position.set(3,16,14);ctl.target.set(0.7,0,1.5);setCut(2.0);cam.fov=45}
 else{cam.position.copy(P(o.c[0],o.c[1],1.6));ctl.target.copy(P(o.t[0],o.t[1],1.3));setCut(3.1);cam.fov=70}
 cam.updateProjectionMatrix();ctl.update()}
const ld=new GLTFLoader();const dr=new DRACOLoader();dr.setDecoderPath('./lib/jsm/libs/draco/gltf/');ld.setDRACOLoader(dr);
const M={};let shown=null;
function prep(g){g.traverse(m=>{if(m.isMesh){const a=Array.isArray(m.material)?m.material:[m.material];a.forEach(x=>{x.clippingPlanes=[clip];x.side=THREE.DoubleSide;if(x.name==='demolish_green'){x.opacity=.4;x.depthWrite=false}if(x.name==='existing_ghost'){x.transparent=true;x.opacity=.42;x.depthWrite=false}if(x.name==='glass'){x.depthWrite=false}})}});return g}
async function load(k){if(!M[k]){const g=await ld.loadAsync(k+'.glb');M[k]=prep(g.scene)}return M[k]}
const LG={asis:'<i style="background:#90C93F"></i>Зелене напівпрозоре — стіни під демонтаж<br><i style="background:#B050E0"></i>Фіолетове — світильники, які міняємо',new:'<i style="background:#E3D5B0"></i>Обладнання — найпростіша конструкція: плити, полиці, рейли, без гір · товар умовний<br>Розстановка за схемою Яни 15.12 поверх v8.2: каса А біля лівої стіни №1, вхід відкритий, фасад тамбура скляний<br>Низ виступу в №6 ще не вирішено · розмірів від замовника ще немає — орієнтир, не план'};
async function show(k){document.getElementById('lg').innerHTML=LG[k];document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==k));
 const g=await load(k);if(shown)sc.remove(shown);sc.add(g);shown=g;document.getElementById('load').hidden=true}
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>show(b.dataset.v));
function size(){const w=innerWidth,h=innerHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();go(0);
show('new').then(()=>load('asis')).catch(e=>{document.getElementById('load').textContent='Не вдалося завантажити 3D. Оновіть сторінку.';console.error(e)});
function render() {
  ctl.update();
  r.render(sc, cam);
}
function updateRendering() {
  r.setAnimationLoop(document.getElementById('model').hidden ? null : render);
}
addEventListener('hashchange', updateRendering);
updateRendering();
