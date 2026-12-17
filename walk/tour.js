import * as T from 'three';
import {GLTFLoader} from 'gltf';
import {RoomEnvironment} from 'room';
import {mergeGeometries} from 'geometry';
const V=(...p)=>new T.Vector3(...p), view=$('view'), scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.025,38),tau=Math.PI*2;
const max=(a,b)=>Math.max(a,b),min=(a,b)=>Math.min(a,b),clamp=(v,l,r)=>min(max(v,l),r);
const walls=[],floors=[],block=[],batches=new Map(),materials=new Map();
let quickTarget,renderer,renderTarget,frame,screen,quad,useFloat,width,height;
function prepare(){
 renderer=new T.WebGLRenderer({canvas:view,alpha:false,antialias:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 scene.background=new T.Color(0xe0e7e4);
 let env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.036).texture;
 scene.environmentIntensity=.305;env.dispose();pm.dispose();
 let sky=new T.HemisphereLight(0xfff4e5,0xf2e0d3,.99);scene.add(sky);
 let sun=new T.DirectionalLight(0xffeedb,1.02);sun.position.set(3.9,6,2.6);scene.add(sun);
 const fill=new T.DirectionalLight(0xe7eeff,.29);fill.position.set(-5,2,-3);scene.add(fill);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 for (const [x,az,tx,tz,l] of [[1.25,-2.51,.04,-3.46,5.0],[3.05,-2.09,2.8,-3.56,3.4]]){
 const lamp=new T.SpotLight(0xffebd1,l,4.8,1.25,.52,1.46);
 lamp.position.set(x,2.72,az);lamp.target.position.set(tx,1.20,tz);
 lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.camera.near=.38;lamp.shadow.camera.far=5;
 lamp.shadow.radius=3;lamp.shadow.blurSamples=5;lamp.shadow.normalBias=.004;lamp.shadow.bias=-.00025;
 scene.add(lamp,lamp.target);
 }
 const side=new T.PointLight(0xffefdc,.43,3,1.8);side.position.set(.55,2.55,-3.66);scene.add(side);
 useFloat=renderer.extensions.has("EXT_color_buffer_float");
 renderTarget=new T.WebGLRenderTarget(1,1,{type:useFloat?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthTexture:new T.DepthTexture(1,1)});
 quickTarget=new T.WebGLRenderTarget(1,1,{type:useFloat?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthTexture:new T.DepthTexture(1,1)});
 screen=new T.Scene();quad=new T.OrthographicCamera(-1,1,1,-1,0,1);
 frame=new T.ShaderMaterial({
 uniforms:{src:{value:renderTarget.texture},dep:{value:renderTarget.depthTexture},invP:{value:camera.projectionMatrixInverse},px:{value:new T.Vector2()},gain:{value:useFloat?1.07:1.11}},
 vertexShader:'varying vec2 vuv;void main(){vuv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D src, dep;
 uniform mat4 invP;uniform vec2 px;uniform float gain;varying vec2 vuv;
 vec3 positionFromDepth(vec2 uv){vec4 p=invP*vec4(uv*2.-1.,texture2D(dep,uv).r*2.-1.,1.);return p.xyz/p.w;}
 float calcOcclusion(vec3 p){
 vec3 p1=positionFromDepth(vuv+vec2(px.x,0.))-p, p2=p-positionFromDepth(vuv-vec2(px.x,0.));
 vec3 p3=positionFromDepth(vuv+vec2(0.,px.y))-p, p4=p-positionFromDepth(vuv-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(p1.z)<abs(p2.z)?p1:p2,abs(p3.z)<abs(p4.z)?p3:p4));
 float ao=0.;float ra=6.283185*fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
 vec2 dir=vec2(cos(ra),sin(ra));float maxR=clamp(.18/(-p.z*invP[1][1]),.015,.20);
 for(int i=0;i<14;i++){
 float f=(float(i)+.6)/14.;vec2 u=vuv+dir*vec2(px.x/px.y,1.)*(maxR*f*f+px.y*1.55);
 vec3 delta=positionFromDepth(u)-p;float d=length(delta);
 ao+=max(dot(n,delta)-.0013,0.)/(d+.0001)*(1.-smoothstep(.035,.45,d));
 dir=mat2(-.73737,-.67549,.67549,-.73737)*dir;}
 return clamp(1.-ao*(2.45/14.),.37,1.);
 }
 void main(){vec3 p=positionFromDepth(vuv);vec3 linear=texture2D(src,vuv).rgb;
 vec3 rgb=linear*gain*mix(1.,calcOcclusion(p),smoothstep(-12.,-5.,p.z));
 vec3 bloom6=vec3(0.);
 vec2 bdir=vec2(1.,0.);
 for(int i=1;i<=12;i++){float ra=float(i);vec3 b=texture2D(src,vuv+bdir*px*(ra*1.52)).rgb;
 bloom6+=max(vec3(0.),b-vec3(1.6))/(ra+2.);
 bdir=mat2(-.73737,-.67549,.67549,-.73737)*bdir;}
 rgb+=.096*bloom6;
 rgb*=1.-.395*dot(vuv-.5,vuv-.5);
 gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),frame));
}
function resize(){
 const aspect=innerWidth/innerHeight;
 camera.aspect=aspect;camera.fov=clamp(2*Math.atan(1.116/aspect)*57.296,61,81);camera.updateProjectionMatrix();
 const factor=min(max(devicePixelRatio,1.64),min(2.0,Math.sqrt(3210000/(innerWidth*innerHeight))));
 width=Math.round(innerWidth*factor);height=Math.round(innerHeight*factor);renderer.setSize(width,height,false);
 const speed=min(1,Math.sqrt(1050000/(width*height)));
 quickTarget.setSize(Math.round(width*speed),Math.round(height*speed));rt6.setSize(Math.round(width*.43),Math.round(height*.43));renderTarget.setSize(width,height);frame.uniforms.px.value.set(1/width,1/height);
}
function finish(m){
 const nm=m.name;m.side=T.DoubleSide;
 if(m.map){m.map.channel=0;m.map.anisotropy=4}
 if(m.normalMap){m.normalMap.channel=0;m.normalScale.set(.13,.13)}
 if(nm==='floor_shop_beige_tile'){m.roughness=.59}if(nm==='glass'){m.transparent=true;m.opacity=.108;m.depthWrite=false;m.roughness=.16}
 if(nm==='grey_metal'){m.color.set(0x494942)}
 if(nm==='floor_4_woodlook'){m.color.set(0xfff2e5);m.roughness=.5}
 if(nm==='oak_light_E3D5B0'){m.polygonOffset=true;m.polygonOffsetUnits=-1;m.polygonOffsetFactor=-.36}
 if(nm==='floor_shop_beige_tile')m.color.set(0xe9deca);
 if(nm==='steel_strip_white')m.color.set(0xb5b1a9);
 if(nm==='ceiling_armstrong')m.color.set(0xfcf8ee);
 if(nm==='econ_panel_white')m.color.set(0xebe8df);
 if(nm==='floor_bank_marble'){m.roughness=.72;m.metalness=0}
 m.customProgramCacheKey=()=>'s6-'+nm;
 m.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 atW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\natW=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader='varying vec3 atW;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 nPos=atW;
 float fac=1.0;
 if(nPos.y>.02){
  fac*=.74+.26*smoothstep(.0,.6,nPos.y);
  fac*=1.0+.105*cos(nPos.x*3.+.3)*cos(nPos.z*2.5);
 }
 if(nPos.y>.18 && nPos.y<2.75){
  float spotX=fract((nPos.x+.03)/1.19)-.5;
  float spotZ=fract((nPos.z+.10)/1.19)-.5;
  float spots=mix(spotZ,spotX,abs((viewMatrix[0][0]*normal.x+viewMatrix[0][1]*normal.y+viewMatrix[0][2]*normal.z))<.5?1.:0.);
  fac+=.42*exp(-spots*spots*(6.+nPos.y*5.)-pow(abs((nPos.y-2.18)/1.01),2.));
 }
 if(nPos.y<.02){
 fac*=.89+.13*max(0.,cos(nPos.x*2.5)*cos(nPos.z*2.6));
 if(nPos.x>-.34&&nPos.z<-.6){
 float w=min(max(nPos.x+.22,0.),max(nPos.z+(nPos.x<.784?4.53:nPos.x<1.684?4.21:nPos.x<2.234?3.86:3.41),0.));
 fac*=.67+.33*smoothstep(.05,.62,w);
 }
 }
 if(nPos.z<-3.24&&nPos.z>-3.67&&nPos.x>2.24&&nPos.y<1.73){
 float e=mod(1.70-nPos.y,.4);
 fac*=1.-smoothstep(0.,.24,.24-e)*.46*smoothstep(3.25,3.54,-nPos.z);
 }
 if(nPos.z<-.6&&nPos.x>-.28&&nPos.y<.02){
 float jt=fract(nPos.x/.177), seam=fract(nPos.z/1.37+floor(nPos.x/.177)*.613);
 fac*=.94+.06*sin(floor(nPos.x/.177)*52.745);
 fac*=.85+.15*smoothstep(0.,.002,min(.177*min(jt,1.-jt),1.37*min(seam,1.-seam)));
 }
 outgoingLight *=fac;
 #include <opaque_fragment>`);
 grade6(sh,nm);finishShop(sh,nm);
 };
 return m;
}
function collect(geo,m,mat){
 let g=geo.index?geo.toNonIndexed():geo.clone();if(mat)g.applyMatrix4(mat);
 for(const k in g.attributes)if(!['normal','position','uv'].includes(k))g.deleteAttribute(k);
 if(!g.attributes.normal)g.computeVertexNormals();
 if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
 if(m.map||m.normalMap){
  const {position:p,normal:n,uv}=g.attributes,sc=m.name==='floor_bank_marble'?2.7:m.name==='floor_4_woodlook'?1.95:1.5;
  for(let v=0;v<p.count;v++){
   let u0=Math.abs(n.getX(v))>.6?p.getZ(v):p.getX(v),v0=Math.abs(n.getY(v))>.6?p.getZ(v):p.getY(v);
   uv.setXY(v,u0/sc,v0/sc);
  }
 }
 if(!batches.has(m)){batches.set(m,[]);finish(m)}
 batches.get(m).push(g);
}
function makeBatches(){
 for(let [material,geo] of batches){
 const g=mergeGeometries(geo);if(!g)throw Error('Geometry merge: '+material.name);
 let mesh=new T.Mesh(g,material);mesh.name=material.name;mesh.castShadow=!material.transparent;mesh.receiveShadow=true;scene.add(mesh);
 for(const piece of geo)piece.dispose();
 }
 batches.clear();
}
function build(gltf){
 const g=gltf.scene;g.updateMatrixWorld(true);
 const archive=gltf.parser.json;
 for(let m of g.children){
 if(!m.isMesh)continue;
 const key=m.userData.name||archive.nodes[gltf.parser.associations.get(m).nodes]?.name||m.name;
 const kind=key.split('.')[0],b=new T.Box3().setFromObject(m,true),base=b.min,top=b.max;
 const rect=[base.x,base.z,top.x,top.z,kind];
 if(/^floor_|^flr_/.test(kind)){
   let src=m.geometry,pa=src.attributes.position,tr=[],idx=src.index;
   for(let i=0;i<(idx?idx.count:pa.count);i+=3){let vv=[0,1,2].map(j=>V().fromBufferAttribute(pa,idx?idx.getX(i+j):i+j).applyMatrix4(m.matrixWorld));
    if(vv.every(v=>Math.abs(v.y-top.y)<.0001))tr.push(vv.map(v=>[v.x,v.z]))}
   floors.push({rect,tr});
 }
 if(/^wall$|^col[235]|^p6_keep|^fac_glass|^glass|^pier6|^sill/.test(kind)){block.push(rect);walls.push(rect)}
 else if(/^(gs_plinth|rw_plinth|ec_shelf|rec_top|j_shelf|logo_plinth|k_tray|bf_base|tw_body|t2_top|t2_cab|bn_seat|fc_side|fc_curtain|fc_post|bk_body|lg_chair_base|art_body|ramp|hist_board|tryon_bag)$/.test(kind)){
 if(!block.some(o=>o[4]===kind&&o.slice(0,4).every((x,i)=>Math.abs(rect[i]-x)<.005)))block.push(rect)
 }
 if(kind==='pr_g'||kind==='rw_bar'||kind==='k_bar'||kind==='pr_pack')block.push(rect);
 if(base.x>-.32&&base.z<-.4&&['pr_small','pr_box','pr_pole'].includes(kind))continue;
 if(kind==='unknown_corner_4')continue;
 if(kind==='ec_shelf'&&base.z<-.5&&base.x>2){
 if(!materials.has('shelf'))materials.set('shelf',new T.MeshStandardMaterial({name:'shelf',color:0xe5c39b,roughness:.54}));
 m.material=materials.get('shelf');
 }
 // Finish exposed render seams where the two ceiling and wall slabs meet.
 if(key==='ceil_т')collect(new T.BoxGeometry(4.5,.08,.157).translate(2.25,2.494,4.2585),m.material);
 if(key==='wall.004')collect(new T.BoxGeometry(.124,2.454,.034).translate(4.50,1.227,4.2585),m.material);
 if(take6(key,kind,b))continue;
 if(surveyShop(key,kind,b,m))continue;
 collect(m.geometry,m.material,m.matrixWorld)
 }
 block.push([1.716,-1.54,3.786,-.62,'stairs'],[3.786,-1.846,4.746,-.62,'unknown']);
 block.push([-.24,-4.51,-.015,-.64,'gear'],[-.23,-4.55,.79,-4.32,'gear'],[.82,-4.23,1.665,-4.10,'gear'],[1.71,-3.88,2.205,-3.76,'gear']);
 // Three door gaps separate the floor meshes. Only the walking copy gets neutral threshold surfaces.
 for(const [x,z,r,t,key] of [[-4.276,-.857,-3.936,.441,'threshold57'],[-.360,4.566,-.160,5.466,'thresholdD6'],[-6.637,2.688,-4.864,2.838,'threshold67']]){
   const corners=[[x,z],[r,z],[r,t],[x,t]];
   floors.push({rect:[x,z,r,t,key],tr:[[corners[0],corners[1],corners[2]],[corners[0],corners[2],corners[3]]]});
   const threshold=new T.Mesh(new T.BoxGeometry(r-x,.018,t-z),new T.MeshStandardMaterial({color:0x777368,roughness:.7}));
   threshold.position.set((x+r)/2,-.009,(t+z)/2);scene.add(threshold);
 }
 stockShop();contactShop();build6();daylightShop();detail4();makeBatches();
}
// Units are metres. A rail is the local origin, -Y is down, +Z is the jacket front.
const fabrics6=[],trim6=[],group6=new T.Group(),C6=x=>new T.Color(x);
const silk6=new T.ShaderMaterial({
 uniforms:{tex:{value:null}},side:T.DoubleSide,
 vertexShader:`
 attribute vec3 color;
 varying vec2 st;varying vec3 N,P,C;
 void main(){
 vec4 p=vec4(position,1.);
 N=normal;
 C=color;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 mat3 b=mat3(instanceMatrix);
 N=b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2])));
 #endif
 #ifdef USE_INSTANCING_COLOR
 C*=instanceColor;
 #endif
 N=normalize(mat3(modelMatrix)*N);
 P=(modelMatrix*p).xyz;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:`
 varying vec2 st;varying vec3 N,P,C;
 uniform sampler2D tex;
 void main(){
 vec3 n=normalize(gl_FrontFacing?N:-N), v=normalize(cameraPosition-P);
 float pat=texture2D(tex,st*2.72).r;
 vec2 slope=vec2(dFdx(pat),dFdy(pat));
 n=normalize(n+mat3(viewMatrix)[0]*slope.x*.48+mat3(viewMatrix)[1]*slope.y*.48);
 vec3 L=normalize(vec3(.16,1.,.45));
 float top=.5+.5*n.y;
 float side=clamp((P.z-2.8)*.165,0.,1.);
 float a=mix(.58,1.,smoothstep(.3,1.48,P.y));
 float along=fract((abs(n.x)>.6?P.z:P.x)*.84+.13)-.5;
 float hot=.25+.75*exp(-along*along*13.);
 vec3 bounce=mix(vec3(.165,.126,.091),vec3(.52,.46,.410),top);
 vec3 sun=vec3(1.10,.87,.65)*max(.0,dot(n,L))*(.52+hot*.58);
 vec3 sky=vec3(.65,.74,.88)*(max(0.,n.z+.25*n.y)+.09)*side;
 float grazing=pow(1.-max(0.,dot(n,v)),3.);
 float sheen=.014+.105*pow(max(0.,dot(n,normalize(v+L))),16.)+.036*grazing;
 float light=(.82+.24*hot)*a;
 float winMask=smoothstep(6.08,8.35,P.z);
 light*=1.-.185*smoothstep(1.36,1.58,P.y)*(1.-smoothstep(.1,.36,abs(P.x+.65)));
 light+=winMask*max(.0,n.z)*.17;
 if(P.z<4.415&&P.z>4.25&&P.x>-2.12)light*=1.3;
 if(P.x<-3.68&&P.x>-3.99&&P.z<4.28)light*=1.-.27*pow(fract((P.y-.10)/.30),1.7);
 
 vec3 col=(bounce+sun+sky)*C+(sun+sky+.44)*sheen*sqrt(max(C.r,C.b)+.04);
 float micro=fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
 col*=light*clamp(1.+(pat-.63)*.91+.026*(micro-.5),.5,1.52);
 // Edge piping, top-stitching and quilting. UV coordinates are in metres.
 if(st.x>.244 && st.x<.79 && st.y>.172){
  float sleeveSeam=abs(st.x-.58);
  float w=max(fwidth(st.x),.00028);
  float dash=smoothstep(-.5,.5,sin(st.y*1340.));
  float stripe=(1.-smoothstep(.0002,w+.00065,sleeveSeam));
  col*=1.-.36*stripe;
  col*=1.+.20*dash*(1.-smoothstep(.0002,.00075+w,abs(sleeveSeam-.0034)));
 }
 vec3 tone=vec3(dot(col,vec3(.29,.6,.11)));
 gl_FragColor=vec4(mix(tone,col,.84),1.);
 }`
});
let buildingLite6=false,typeForLOD6=0;
function piece6(){
 const pos=[],uv=[],c=[],ix=[];
 function loft(n,r,fn,arc=1){
  if(buildingLite6){
   n=Math.min(n,n>15?12:8);
   r=r===24?(typeForLOD6===1?16:10):Math.min(4,r)
  }
  let base=pos.length/3;
  for(let j=0;j<=r;j++)for(let i=0;i<=n;i++){
   const [x,y,z,shade=1,u,v]=fn((i/n-.5)*tau*arc,j/r,i,j);
   pos.push(x,y,z);uv.push(u??i/n*.67,v??-y);
   if(typeof shade==='number')c.push(shade,shade,shade);else c.push(shade.r,shade.g,shade.b);
   if(i&&j){let q=base+j*(n+1)+i;ix.push(q-n-2,q-1,q,q-n-2,q,q-n-1)}
  }
 }
 function bake(){
  let g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
 }return {loft,bake}
}
function unit6(g,material,group=group6){const o=new T.Mesh(g,material);group.add(o);return o}
function trimSet6(){
 const parts=[];
 function add(g,col){
  const c=C6(col),cols=[];for(let j=0;j<g.attributes.position.count;j++)cols.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));parts.push(g)
 }
 function cord(pts,r,col,n=10,sides=5){if(buildingLite6){n=Math.min(n,11);sides=4}add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,sides,false),col)}
 function cube(x,y,z,w,h,d,col,rz=0){add(new T.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),col)}
 function ball(x,y,z,w,h,d,col){add(new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z),col)}
 function bake(){return mergeGeometries(parts)}
 return {cord,cube,ball,bake,add}
}
const trims6=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.16});
function makeCoat6(type,full=false,low=false){
 const {sin:S,cos:K,abs:A,pow:pow,PI}=Math,quilt=type===1,hood=type!==2;
 const {loft,bake}=piece6(),acc=trimSet6(),{cord,cube}=acc;
 const dark=0x24231f,zip=0x302e29,metal=0xb8ab93;
 const soft=(x,p)=>Math.sign(x)*pow(A(x),p),bell=x=>Math.exp(-x*x);
 function grain(a,t,s){
  return S(a*9+S(t*6+type*3+s)*.8+S(t*23+a*4)*.24)*.48+.32*S(18*a+4*t+S(15*t+s))+.23*S(63*t+S(4*a)*3+6*a)+.12*K(32*a-t*42+type)
 }
 function shell(a,t){
  let X=S(a),Z=K(a),phase=PI*(t*8+.065*S(7*a+t*2)),rib=quilt?pow(.0001+A(S(phase)),.47):.65;
  let g=grain(a,t,0),g2=grain(a+.7,t,.7);
  let sh=min(1,.59+t*4.4),hug=.86+.14*sh;
  let width=(.195+.014*K(t*5)-.044*bell((t-.04)/.09)+.008*rib+.004*g)*sh;
  if(full)width*=.915;
  let hem=t>.963?.005:0;
  let x=width*soft(X,.87)+.0035*S(5*t)*t;
  let down=.115+.70*t+.029*A(X*X)*bell(t/.18)+.012*Z*bell(t/.1)+.009*t*t*S(3*a+1+type)+.002*g*t;
  let depth=(full?.115:.032)+rib*(full?.017:.011)+g2*(quilt?.004:.006)*(.25+.75*min(1,A(X)*3))+hem*.28;
  depth*=hug*(full?1-.19*bell((t-.675)/.24):1);
  let z=soft(Z,.72)*depth+.006*t*S(7*t+type*2);
  let shade=(.96+.095*g+.08*g2)*(.64+rib*.40)*(.4+.60*min(1,t*7))*(.42+.58*min(1,A(Z)*1.52));
  if(t>.969)shade*=.75;
  return [x,-down,z,shade,a*.156,down]
 }
 loft(low?20:44,low?24:64,shell);
 loft(low?16:28,3,(a,t)=>{let [x,y,z]=shell(a,1);return [x*(1-t),y+.008*t,z*(1-t),.21-.20*t]});
 if(quilt&&!low)for(let i=1;i<=7;i++){
  loft(36,2,(a,q)=>{let [x,y,z]=shell(a,i/8+.002*(q-.5));return [x+S(a)*.003,y,z+K(a)*.003,.42]})
 }
 for(const sign of [-1,1]){
  function sleeve(a,t){
   const g=grain(a,t,sign*2),p=bell((t-.51)/.18);
   let rib=quilt?pow(.0001+A(S(PI*(t*8+.075*S(a*3)))),.40):.72;
   let puff=.91+.16*bell((t-.20)/.24)-.18*t-.13*bell((t-.944)/.02);
   const cap=min(1,Math.sqrt(t*10+.015));
   let radius=(.058+.011*rib+.0036*g+.004*S(t*60+K(a)*4)*p)*puff*cap*(t>.934?.88:1);
   let xx=.149+.060*min(1,t*3)+.031*t+.012*S(t*3.6)+.003*g;
   if(full)xx+=.026*t;
   let x=sign*xx+radius*S(a),y=-.144-.646*t+.004*g+.006*S(a)*sign;
   let z=(.008+.022*t-.031*p)*(full?2.1:.51)+(.039+.011*rib+.004*g)*(full?1.48:.82)*cap*K(a)*puff;
   const ao=(.35+.69*rib)*(1.03+.116*g)*(.43+.57*min(1,1+sign*S(a)*1.22));
   return [x,y,z,ao*(t>.936?.65:1),a*.066+.58,-y]
  }
  loft(low?10:22,low?24:56,sleeve);
  if(quilt&&!low)for(let i=1;i<=7;i++){
   loft(18,2,(a,q)=>{let [x,y,z]=sleeve(a,i/8+.0025*(q-.5));return [x+S(a)*.003,y,z+K(a)*.003,.4]})
  }
  loft(12,3,(a,t)=>{let [x,y,z]=sleeve(a,.948+.052*t);return [x+S(a)*.002,y,z+K(a)*.002,.68]});
  loft(12,2,(a,t)=>{let [x,y,z]=sleeve(a,1),[c,b,v]=sleeve(0,1);return [x*(1-t)+c*t,y+.013*t,z*(1-t)+(v-.03)*t,.31-.28*t]});
  let [x,y,z]=sleeve(0,1);
  if(!low){
   let [cx,cy,cz]=sleeve(sign*1.38,.98);
   cube(cx,cy+.011,cz,.009,.018,.043,0x2e2e29,sign*.06);
   acc.ball(cx+.006*sign,cy+.011,cz+.011,.002,.004,.004,0x9f9782);
   if(!quilt&&type===0){
    let arr=[];for(let i=0;i<12;i++){
     let [u,v,w]=sleeve(.86*sign,.265+.012*i);arr.push([u+.0025*sign,v,w+.0025])
    }cord(arr,.0038,0x302f2b,10);let [u,v,w]=arr[0];cube(u,v-.014,w+.003,.005,.021,.005,metal)
   }
  }
  if(!low)cube(x,y+.021,z-.001,.044,.017,.006,dark,sign*.06);
  if(!low||full){
   const pts=[];for(let k=0;k<=10;k++){
    const [x1,y1,z1]=shell(sign*(.81-.29*k/10),.87-.232*k/10);
    pts.push([x1,y1,z1+.002])
   }
   cord(pts,.0032,0x393630,12);
   let [u,v,w]=pts.at(-1);cube(u,v-.016,w+.004,.005,.024,.004,0x171818,sign*.09);
  }
 }
 // collar, facing and the folded hood, with a rolled rim
 const collar=(a,t)=>[.091*S(a)*(1+t*.19),-.096-.079*t-.018*K(a)+.005*S(5*a+type),(.044+(full?.046:0)+.013*t)*K(a)+.004*S(a*5),.84+.14*S(a*7),.44+a*.085,t*.09];
 loft(24,5,collar);
 loft(24,2,(a,t)=>{const [x,y,z]=collar(a,0);return [x*(1-.80*t),y-.043*t,z*(1-t),.25-.2*t]});
 if(hood){
  const cowl=(a,t)=>{
   const g=grain(a,t,1),s=.95+.17*S(t*4),f=K(a);
   return [(.128+.009*g)*S(a)*s,-.097-.023*f-.079*t-.135*t*(1-f)*.5+.006*g,
    (.066+.009*g+.014*t+(full?.063:0))*f-.018+.004*g, .68+.16*g+.14*(1-t),a*.10,.6+t*.16]
  };
  loft(low?18:34,low?6:15,cowl,.88);
  if(!low)loft(34,6,(a,t)=>{let [x,y,z]=cowl(a,0);return [x*(1-.24*t),y-.037*t-.005*S(t*PI),z*(1-.18*t),.54-.39*t]},.88);
  for(const sign of [-1,1]){
   const [x,y,z]=collar(sign*.58,.12);
   cord([[x,y,z+.014],[x+.003,y-.037,z+.022],[x-.008*sign,y-.095,z+.026]],.0017,0x24211f,6);
   cube(x-.007*sign,y-.092,z+.026,.005,.014,.005,dark)
  }
 }
 const center=[];
 for(let k=0;k<=40;k++){let [x,y,z]=shell(0,k/40);center.push([x,y,z+.003])}
 center.unshift([0,-.122,.068+(full?.06:0)]);
 cord(center,.0047,0x443d34,low?18:40,6);
 if(!low){
  cord(center.map(([x,y,z])=>[x,y,z+.0047]),.00095,0xbcb5a5,38,4);
  cube(0,-.158,center[3][2]+.008,.011,.02,.006,metal);cube(.001,-.182,center[3][2]+.01,.007,.035,.005,dark);
  if(!quilt)for(const s of (type===0?[1,-1]:[1])){
   let p=[];for(let i=0;i<16;i++){const [x,y,z]=shell(s*(.42+i*.001),.236+.217*i/15);p.push([x,y,z+.0035])}
   cord(p,.0032,0x363431,14);let [x,y,z]=p[0];cube(x,y-.013,z+.004,.006,.025,.006,0x242121)
  }
 }
 if(!full){
  cord([[0,-.112,0],[0,-.052,0],[-.024,-.017,0],[-.021,.022,0],[0,.031,0],[.027,.019,0],[.029,-.007,0]],.0028,0xb0a89c,16,6);
  cord([[-.197,-.211,0],[-.128,-.156,0],[-.063,-.112,0],[0,-.086,0],[.063,-.112,0],[.128,-.156,0],[.197,-.211,0]],.012,0xd09c62,16,7);
  cube(0,-.098,0,.078,.023,.025,0xc9955e)
 }
 return [bake(),acc.bake()]
}
function instances6(geo,material,list,name,color=false){
 const o=new T.InstancedMesh(geo,material,list.length);o.name=name;
 for(let i=0;i<list.length;i++){
  let [x,y,z,yaw,sx,sy,sz,rgb,roll=0]=list[i];
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,roll,'YXZ')).scale(V(sx,sy,sz));m.setPosition(x,y,z);o.setMatrixAt(i,m);
  if(color)o.setColorAt(i,C6(rgb))
 }
 group6.add(o);return o
}
const palette6=[0x424546,0x686947,0x8e895e,0xa35932,0x414548,0x516b7b,0x858f94,0x293033,0x8c5330,0xe6d0ae,0xb3a489,0x36383b,0x7e825b];
const layers6=[[],[]];
function dress6(lite=false){
 let bins=new Map();
 for(const {n,x,z,y0,y1} of fabrics6){
  const west=n>=24&&n<34,side=(n>=24&&n<=44)||(n>=128&&n<=144||n>=211&&n<=222);
  let yaw=side?(west?-1:1)*Math.PI/2:0;
  let low=n>=45,end=[0,23,24,33,34,44,45,97,98,127,128,144,145,170,171,182].includes(n);
  if(end)low=false;
  let pat=(n<24?Math.floor(n/2)+12:n<45?n-24:Math.floor((n+7)/2))%13;
  let color=palette6[pat],type=[1,5,7].includes(pat)?1:pat%3===0?0:2;
  if(n===23){color=0x70764d;type=1}
  if(n>=24&&n<=44){
   const row=[9,3,7,2,1,11,3,8,5,0,11,0,8,2,1,11,6,5,6,9,3];
   let idx=row[n-24];color=palette6[idx];type=[27,28,30,32,39].includes(n)?1:n%3===0?2:0
  }
  if(n===24){color=0xe3c9a3;type=0}
  if(n===44){color=0xaa5326;type=0}
  if(n===43){color=0xdbc5a9;type=0}
  if(n===33){color=0x657785;type=1}
  if(n===24)yaw+=.25;if(n===44)yaw-=.224;
  const tag=type+'_'+Number(low||lite);
  if(!bins.has(tag))bins.set(tag,[]);
  const width=(n<24?.74:n<=44?.87:.85)+.025*Math.cos(n*13.8);
  bins.get(tag).push([x,n<45?1.35:1.598,z,yaw+(end?0:.088+.034*Math.sin(n*97)),width,1,n<45?1:.86,color,.011*Math.sin(n*5),((n<45?1.35:1.598)-y0-.12)/.70])
 }
 for(const [tag,list] of bins){
  const [type,low]=tag.split('_').map(Number);
  buildingLite6=lite;typeForLOD6=type;const [g,t]=makeCoat6(type,false,low===1);buildingLite6=false;
  // Preserve the hanger and the hook diameter when varying coat lengths.
  for(const [gg,mat,col] of [[g,silk6,true],[t,trims6,false]]){
   const ext=new Float32Array(list.map(v=>v[9]));
   gg.setAttribute('drape',new T.InstancedBufferAttribute(ext,1));
   const m=mat.clone();if(col)m.uniforms=silk6.uniforms;
   m.onBeforeCompile=sh=>{sh.vertexShader='attribute float drape;\n'+sh.vertexShader.replace(col?'vec4 p=vec4(position,1.);':'#include <begin_vertex>',col?'vec4 p=vec4(position.x,position.y+min(0.,position.y+.12)*(drape-1.),position.z,1.);':'#include <begin_vertex>\ntransformed.y+=min(0.,position.y+.12)*(drape-1.);')};
   const o=instances6(gg,m,list,'Плечики й куртки · '+tag,col);layers6[+lite].push(o);o.visible=!lite
  }
 }
}


const details6=[],bars6=[],map6={},inventory6={};
function take6(key,k,b){
 const {x,y,z}=b.getCenter(V()),[w,h,d]=b.getSize(V()).toArray(),n=+(key.split('.')[1]||0);
 if(x>-.34||z<2.835)return false;
 let rec={n,x,y,z,w,h,d,y0:b.min.y,y1:b.max.y,k};
 inventory6[k]=(inventory6[k]||0)+1;
 if(k==='pr_g')fabrics6.push(rec);
 if(k==='k_bar')bars6.push(rec);
 if(['rw_item','gl_item','hist_paper','lin','spotbody'].includes(k))details6.push(rec);
 return ['rw_item','gl_item','pr_g'].includes(k)
}
async function init6(){
 await Promise.all(Object.entries({"cloth": "./cloth.webp", "prints": "./prints.webp", "street": "./street.webp"}).map(async([key,src])=>{
 let t=await new T.TextureLoader().loadAsync(src);
 t.colorSpace=key==='cloth'?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=4;
 if(key==='cloth'){t.wrapS=t.wrapT=T.MirroredRepeatWrapping;silk6.uniforms.tex.value=t}
 map6[key]=t
 }));
}
function mannequins6(){
 // Styling only, in front of the existing window-end rail. No fixture is shortened.
 const [coat,zip]=makeCoat6(0,true,false),acc=trimSet6(),{ball,cube,cord}=acc;
 const jeans=piece6(),white=0xe8dfd1;
 for(const s of [-1,1]){
  const x=s*.128;
  jeans.loft(18,32,(a,t)=>{
   let radius=.102-.039*t+.005*Math.cos(57*t+Math.sin(a*3)*3)+.005*Math.sin(4*a+t*9);
   let dx=s*(.091+.038*t)+Math.sin(a)*radius;
   return [dx,1.012-t*.9,radius*Math.cos(a)+.027*Math.sin(t*4)+.009*s,.8+.1*Math.cos(69*t+Math.sin(a*3)*3),a*.1,t]
  });
  ball(x,.095,.045,.073,.070,.143,0x4b3b2c);
  ball(x,.124,.012,.071,.085,.084,0x3d352e);
  ball(x,.042,.048,.078,.039,.155,0x201d19);
  for(let j=0;j<5;j++)cord([[x-.042,.13+j*.013,.13-j*.018],[x,.15+j*.009,.138-j*.016],[x+.042,.13+j*.013,.13-j*.018]],.003,0xa49984,5);
  ball(s*.277,.862,.042,.026,.072,.034,white);
  for(let j=0;j<4;j++)ball(s*.274,.81+j*.004,.018+j*.013,.011,.05,.009,white)
 }
 ball(0,1.769,0,.087,.12,.096,white);ball(0,1.591,0,.052,.132,.05,white);
 ball(0,1.716,.027,.072,.076,.074,white);
 const poses=[[-1.166,1.717,7.425,-1.60,1,1,1,0x62663d],[-1.166,1.643,8.068,-1.7,.93,.951,.93,0xb6582d]];
 instances6(coat,silk6,poses,'Капсула · одяг',true);instances6(zip,trims6,poses,'Капсула · деталі');
 const legs=poses.map((q,i)=>[q[0],0,q[2],q[3],q[4],q[5],q[6],i?0x423e39:0x45464a]);
 instances6(jeans.bake(),silk6,legs,'Капсула · штани',true);
 instances6(acc.bake(),trims6,legs,'Капсула · манекени');
 for(const p of poses)block.push([p[0]-.163,p[2]-.291,p[0]+.13,p[2]+.291,'display6']);
}
function showcase6(){
 const a=trimSet6(),{ball,cord,cube}=a,twine=0x96764b,brass=0xc59957;
 const ox=-3.71,oz=8.006;
 for(let i=0;i<8;i++){
  let path=[];
  for(let j=0;j<=48;j++){
   let phi=tau*j/48,r=.064+(i%3)*.011;
   path.push([ox+(.123+.008*(i%3))*Math.cos(phi),.932+i*.009+.004*Math.cos(2*phi),oz+r*Math.sin(phi)])
  }
  cord(path,.0068,i%2?0xb79562:0x967343,48,7)
 }
 for(let x of [-.055,-.04,-.025,-.01,.005,.02,.035]){
  cord([[ox+x,.933,oz-.082],[ox+x,.997,oz-.092],[ox+x,1.011,oz-.061],[ox+x,.994,oz-.037],[ox+x,.94,oz-.042]],.007,twine,18)
 }
 cord([[-3.628,.946,8.014],[-3.62,.946,8.066],[-3.535,.941,8.082],[-3.493,.937,8.068],[-3.5,.937,8.028],[-3.605,.946,8.008],[-3.628,.946,8.014]],.007,0xa7967b,26,9);
 cord([[-3.60,.948,8.071],[-3.545,.945,8.081]],.011,0x4a4843,5);
 const cx=-3.259,cz=8;
 const ring=(geo,col)=>a.add(geo.translate(cx,.95,cz),col);
 ring(new T.CylinderGeometry(.071,.069,.037,40),brass);
 ring(new T.TorusGeometry(.064,.006,9,40).rotateX(1.571).translate(0,.021,0),0xddb671);
 ring(new T.CylinderGeometry(.061,.061,.006,36).translate(0,.021,0),0xeee1c4);
 for(let i=0;i<36;i++){let ang=tau*i/36;ring(new T.BoxGeometry(.002,.001,i%3?.006:.012).translate(0,.025,.051).rotateY(ang),0x342e27)}
 ring(new T.BoxGeometry(.008,.003,.045).translate(0,.027,.021).rotateY(.68),0xa03218);
 ring(new T.BoxGeometry(.008,.003,.045).translate(0,.027,-.021).rotateY(.68),0x242221);
 ring(new T.CylinderGeometry(.071,.071,.007,40).rotateZ(1.76).translate(-.081,.078,0),0x966938);
 ring(new T.TorusGeometry(.060,.004,6,36).rotateY(1.571).rotateZ(.19).translate(-.076,.078,0),0xe1bc78);
 unit6(a.bake(),new T.MeshStandardMaterial({vertexColors:true,metalness:.41,roughness:.39}));
}
function build6(){
 if(fabrics6.length!==209||bars6.length!==6)throw Error(JSON.stringify(inventory6));
 scene.add(group6);dress6();dress6(true);mannequins6();showcase6();
 const stacks=[],gloves=[],acc=trimSet6(),lamps=[],person=trimSet6(),f=piece6();
 const glovePalette=[0x302c28,0x52563e,0x4a4845,0x373635,0x514537];
 function digit(x,y,r,len,z,dx=0){
  f.loft(12,12,(a,t)=>{
   let rad=r*(.08+.92*Math.sqrt(Math.max(0,1-Math.pow((t-.48)/.52,6))))*(1+.065*Math.sin(21*t));
   return [x+dx*t+Math.sin(a)*rad,y-t*len,z+Math.cos(a)*rad+.009*t*t,.8+.13*Math.cos(4*a),a*r,-y+t*len]
  })
 }
 digit(0,-.045,.045,.112,0);
 for(let s=0;s<4;s++)digit((s-1.5)*.021,-.12,.012,.108-.016*Math.abs(1-s),.011,(s-1.5)*.004);
 digit(-.029,-.085,.016,.083,.024,-.027);
 f.loft(18,9,(a,t)=>[Math.sin(a)*(.044-.007*t),-.009-.066*t,.019*Math.cos(a),.61+.1*Math.cos(58*a),a*.06,t*.07]);
 person.cube(0,-.04,.022,.022,.014,.003,0x1c1c1c);person.cube(0,-.04,.024,.012,.003,.001,0xb5a077);
 person.cord([[0,-.018,0],[0,.008,-.006],[0,.011,-.033]],.003,0x33312b,6);
 const led=new T.MeshBasicMaterial({color:new T.Color(6.2,4.68,3.3)});
 for(const {n,x,y,z,w,d,y0,y1,k} of details6){
  if(k==='hist_paper'){
   const g=new T.PlaneGeometry(.344,.468),uv=g.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setX(j,(n+.06+.88*uv.getX(j))/3);
   unit6(g,new T.MeshBasicMaterial({map:map6.prints,color:new T.Color(1.25,1.19,1.1)})).position.set(x,y,z+.0026)
  }
  if(k==='lin'||k==='spotbody')lamps.push(new T.BoxGeometry(w*.86,.004,d*.84).translate(x,y0-.002,z));
  if(k==='gl_item')gloves.push([x,y1,z+.018,.13*Math.sin(n),1,1,1,glovePalette[Math.floor(n/3)%5],Math.sin(n*13.3)*.056]);
  if(k==='rw_item')for(let j=0;j<3;j++)stacks.push([x,y0+.024+.046*j,z,.018*Math.sin(n*j),.61,1,.43,palette6[(3+n+j)%12]])
 }
 unit6(mergeGeometries(lamps),led);
 instances6(f.bake(),silk6,gloves,'Рукавиці',true);instances6(person.bake(),trims6,gloves,'Гачки');
 const pile=piece6(),soft=x=>Math.sign(x)*Math.pow(Math.abs(x),.21);
 pile.loft(28,10,(a,t)=>{
  const rad=.80+.2*Math.pow(Math.max(.0001,Math.sin(Math.PI*t)),.35);
  return [.126*soft(Math.sin(a))*rad,.024*Math.cos(t*3.14159)+.002*Math.sin(6*a),.096*soft(Math.cos(a))*rad,.59+.49*Math.sin(t*3.14),a*.14,t*.06]
 });
 for(let [x,z] of [[-8.3,3.94],[-8.3,4.23],[-8.3,5.65],[-8.3,6.63],[-4.915,3.36],[-4.915,3.66],[-4.915,3.96],[-3.84,4.7],[-3.84,5],[-3.84,5.3],[-.584,5.89],[-.584,6.51]]){
  for(let j=0;j<3;j++)stacks.push([x,1.842+j*.046,z,Math.PI/2+.02*Math.cos(j+z),1,1,1.12,palette6[(Math.floor(z*13)+j)%12]])
 }
 instances6(pile.bake(),silk6,stacks,'Трикотаж',true);
 for(const x of [-8.52,-6.765,-5.01,-3.87,-2.115,-.36]){
  acc.cube(x,1.2,8.536,.034,2.4,.035,0x514f49);acc.cube(x+.009,1.2,8.515,.003,2.4,.01,0xb3a28d)
 }
 for(const x of [-6.765,-2.115])for(const y of [.025,2.38])acc.cube(x,y,8.532,3.51,.048,.04,0x54514b);
 unit6(acc.bake(),trims6);
 // Cylindrical photo backdrop beyond the glazing, kept fixed in world space.
 const panorama=new T.PlaneGeometry(1,1,84,8),po=panorama.attributes.position,uv=panorama.attributes.uv;
 for(let i=0;i<po.count;i++){
  let u=uv.getX(i),a=(u-.5)*3.155;
  let t=uv.getY(i);
  const y=t===0?-45:t===1?40:1.65+((t-.125)/.75-.46)*12.5;
  uv.setY(i,t===0?.12:t===1?.88:(t-.125)/.75);
  po.setXYZ(i,-4.43-10.6*Math.sin(a),y,8.61+10.6*Math.cos(a))
 }
 const terrace=new T.PlaneGeometry(22,8).rotateX(-Math.PI/2).translate(-4.43,-.15,12.61);
 const paving=new T.ShaderMaterial({uniforms:{pl:{value:map6.cloth}},vertexShader:`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 w;uniform sampler2D pl;
 void main(){
 vec2 q=w.xz*vec2(2.3,3.8);q.x+=mod(floor(q.y),2.)*.5;
 vec2 dd=abs(fract(q+.5)-.5);
 float tone=.81+.089*sin(dot(floor(q),vec2(68.7,152.3)))+.13*texture2D(pl,w.xz*.68).r;
 tone*=.67+.33*smoothstep(.0,.016,min(dd.x,dd.y));
 tone*=.58+.5*smoothstep(8.58,9.3,w.z);
 gl_FragColor=vec4(tone*vec3(.93,.91,.88),1.-smoothstep(10.4,12.3,w.z));}`,transparent:true,depthWrite:false});
 const pav=unit6(terrace,paving);pav.renderOrder=-3;
 unit6(panorama,new T.MeshBasicMaterial({map:map6.street,color:new T.Color(2.87,3.0,3.14),side:T.DoubleSide}));
}


const mirror6=new T.PerspectiveCamera(),proj6=new T.Matrix4(),gloss6={value:0};
let rt6;
function initLight6(){
 rt6=new T.WebGLRenderTarget(1,1,{type:useFloat?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
}
function shine6(){
 const tiles=['floor_bank_marble','floor_shop_beige_tile','floor_shop','floor_4_woodlook'].map(n=>scene.getObjectByName(n)).filter(Boolean);
 gloss6.value=0;
 if(!tiles.length)return;
 const c=mirror6;
 c.copy(camera);c.position.y=2*(eyeLevel(player.x,player.z)-1.6)-player.y;c.rotation.set(-player.pitch,player.angle,0,'YXZ');c.updateMatrixWorld();
 proj6.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
 for(const g of tiles)g.visible=false;
 renderer.setRenderTarget(rt6);renderer.render(scene,c);for(const g of tiles)g.visible=true;gloss6.value=1
}
function grade6(sh,nm){
 const floor=nm==='floor_bank_marble',lamp=nm==='lin_diffuser';
 if(floor)Object.assign(sh.uniforms,{mir:{value:rt6.texture},proj6:{value:proj6},gloss:gloss6});
 sh.fragmentShader=(floor?'uniform sampler2D mir;uniform mat4 proj6;uniform float gloss;\n':'')+`
 float distBox(vec2 q,vec2 c,vec2 halfsize){
 vec2 d=abs(q-c)-halfsize;return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
 }
 float near6(vec2 p){
 float r=min(distBox(p,vec2(-3.74,6.66),vec2(.673,.195)),distBox(p,vec2(-2.33,6.56),vec2(.673,.195)));
 float k=distBox(p,vec2(-5.89,5.54),vec2(.214,1.41));
 float s=min(distBox(p,vec2(-3.575,8.05),vec2(.475,.15)),distBox(p,vec2(-4.38,4.31),vec2(.41,1.46)));
 return min(min(r,k),s);
 }`+sh.fragmentShader.replace('outgoingLight *=fac;',`
 outgoingLight*=fac;
 if(atW.x<-.32&&atW.z>2.804&&atW.z<8.66&&atW.x>-8.69){
 vec3 pos6=atW;
 float h6=pos6.y;
 vec2 p6=pos6.xz;
 float sky6=smoothstep(4.1,8.58,p6.y);
 float edge6=min(min(8.49+p6.x,-.39-p6.x),min(p6.y-2.83,8.61-p6.y));
 float proj=distBox(p6,vec2(-4.38,4.30),vec2(.375,1.479));
 float side6=min(min(8.49+p6.x,-.39-p6.x),abs(p6.y-2.90));
 float beam=fract((abs(inverseTransformDirection(normal,viewMatrix).x)>.62?p6.y:p6.x)*.78+.29)-.5;
 float strip=exp(-beam*beam*(7.+h6*5.)-pow(abs((h6-2.15)/.78),2.));
 vec3 mood=mix(vec3(1.1,.90,.768),vec3(1.17,1.106,1.04),sky6);
 float fall= .7+.3*smoothstep(.0,.58,h6);
 if(h6>2.5){
  fall=(.54+.34*sky6+.25*smoothstep(.0,.48,min(edge6,proj)));
  float track=abs(fract((p6.y-3.795)/1.914+.5)-.5);
  fall*=1.-.18*exp(-track*track*160.);
 }else{
 fall*=.72+1.07*strip+.14*sky6;
 if(h6<2. && h6>.1 && (side6<.305||proj<.287)){
  fall*=1.-.65*smoothstep(.52,.96,h6)*(1.-smoothstep(1.594,1.815,h6));
  fall*=1.-.32*exp(-abs(h6-1.79)*25.);
 }
 if(h6>2.28)fall*=.66+.34*smoothstep(.0,.16,2.55-h6);
 }
 if(h6<2.53 && h6>1.65){
  float poolX=abs(fract((pos6.x+.127)/1.42+.5)-.5);
  float poolZ=abs(fract((pos6.z-3.795)/1.914+.5)-.5);
  float pool=mix(poolX,poolZ,step(.5,abs(inverseTransformDirection(normal,viewMatrix).x)));
  float power=exp(-pool*pool*44.-pow(abs(h6-2.31)*2.7,2.));
  mood+=power*vec3(.78,.494,.23);
 }
 // Occlusion below the suspended shelves, prints, and hooks
 if(abs(pos6.z-4.272)<.021 && p6.x>-2.11 && h6<2.31){
  vec2 q=vec2(abs(fract((p6.x+1.945)/.172+.5)-.5),abs(fract((h6-.794)/.30+.5)-.5));
  if(h6>.615&&h6<1.56)fall*=.98-.52*exp(-dot(q*q,vec2(12.,6.)));
  float frameDist=abs(fract((p6.x+1.797)/.57+.5)-.5);
  if(h6>1.65&&h6<2.25)fall*=.72+.28*smoothstep(.395,.444,frameDist);
 }
 if(p6.x<-3.96&&p6.x>-4.02&&p6.y<4.29&&h6<1.62){
  float shelf=fract((h6-.11)/.3);
  fall*=.84-.5*shelf;
 }
 if(h6>1.76&&h6<2.10&&side6<.18)fall*=.71+.29*smoothstep(1.80,2.04,h6);
 float sideLight=smoothstep(6.8,8.4,p6.y);
 if(h6<1.95&&h6>.02)fall*=1.+.15*sideLight;
 if(h6>.921&&h6<.93&&p6.y>7.87&&p6.y<8.22&&p6.x<-3.06&&p6.x>-4.09){
  vec2 pa=(p6-vec2(-3.71,8.009))*vec2(6.5,10.1);
  vec2 pb=(p6-vec2(-3.26,8.006))*vec2(11.,12.);
  fall*=1.-.66*exp(-dot(pa,pa))-.73*exp(-dot(pb,pb));
 }
 outgoingLight*=mood*fall;
 ${nm==='oak_light_E3D5B0'?'outgoingLight=mix(vec3(dot(outgoingLight,vec3(.34,.56,.10))),outgoingLight,.70)*vec3(1.26,1.185,1.12);':''}
 ${nm==='wood_existing_mid'?'outgoingLight*=vec3(1.64,1.38,1.2);':''}
 ${lamp?'outgoingLight=vec3(.2,.13,.09);':''}
 ${floor?`if(h6>-.002){
 float nearObj=near6(p6);
 float wd=min(side6,proj);
 float occl=(.29+.71*smoothstep(-.14,.55,nearObj))*(.36+.64*smoothstep(.0,.76,wd));
 occl*=.35+.65*smoothstep(-.02,.09,distBox(p6,vec2(-3.575,8.05),vec2(.483,.153)));
 occl*=.52+.48*smoothstep(.04,.26,distBox(p6,vec2(-1.15,7.786),vec2(.061,.496)));
 float seam6=min(abs(fract((p6.x+.12)/.6+.5)-.5),abs(fract((p6.y+.14)/.6+.5)-.5));
 vec3 rock=outgoingLight*vec3(.57,.52,.50)+vec3(.013,.008,.005);
 vec4 projp=proj6*vec4(atW,1.);
 vec2 mUV=projp.xy/max(.01,projp.w)*.5+.5;
 vec3 aim6=normalize(cameraPosition-atW);
 float fres=.134+.38*pow(1.-abs(aim6.y),3.);
 vec3 spec=textureLod(mir,mUV,1.04+1.16*(1.-aim6.y)).rgb;
 spec=mix(spec,textureLod(mir,mUV,.65).rgb,.24);
 float windowX=p6.x+.26*(8.55-p6.y);
 float gap=min(abs(windowX+6.765),abs(windowX+2.115));
 float poolDay=smoothstep(5.6,8.41,p6.y)*(1.-smoothstep(1.46,1.87,gap))*(.72+.28*smoothstep(.015,.16,gap));
 rock*=1.+poolDay*.82;
 outgoingLight=rock*occl+spec*gloss*fres*(.4+.60*occl)*vec3(1.0,.909,.847);
 outgoingLight*=.69+.31*smoothstep(.0,.0023,seam6);
 }`:''}
 }
 `);
}


// Local shop coordinates are metres. Each GLB placeholder keeps its own mounting point.
// Static product archetypes share indexed meshes. The dye channel only affects fabric.
const shopRecord=[],storeObjects=[],altCamping=[],stdCamping=[],labelsShop=[],roomBatches=new Map(),statsShop={};
function surveyShop(key,k,b,mesh){
 const {x,y,z}=b.getCenter(V()),[w,h,d]=b.getSize(V()).toArray(),n=Number(key.split('.')[1]||0);
 const rec={key,k,n,x,y,z,w,h,d,bot:b.min.y,top:b.max.y};
 if(k==='ec_shelf'&&n>=23&&n<=25){
  const o=mesh.clone();scene.add(o);stdCamping.push(o);return true
 }
 if(k==='pr_g'&&n>=183){
  shopRecord.push(rec);return true
 }
 if(['lin','spotbody','nav_sign','j_shelf','mir_shelf','logo_panel','bf_slat','tw_head','rw_shelf'].includes(k))shopRecord.push(rec);
 if(['pr_pack','pr_s','pr_small','pr_bag','pr_box','bk_item','colsock_item','rw_item','tryon_bag','tryon_mat','fc_curtain','lg_chair_back','lg_chair_seat','bn_seat','tw_logo'].includes(k)){
  shopRecord.push(rec);return true
 }
 return false
}
const gearShade=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{fiber:{value:null}},
 vertexShader:`
 attribute vec3 color;attribute vec3 params;attribute vec3 dye;
 varying vec3 N,W,tone;varying vec2 grade,st;
 void main(){
 mat3 sm=mat3(instanceMatrix);
 N=normalize(sm*(normal/vec3(dot(sm[0],sm[0]),dot(sm[1],sm[1]),dot(sm[2],sm[2]))));
 W=(instanceMatrix*vec4(position,1.)).xyz;
 tone=color*mix(vec3(1.),dye,params.x);
 grade=params.yz;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,
 fragmentShader:`
 uniform sampler2D fiber;varying vec3 N,W,tone;varying vec2 grade,st;
 void main(){
 vec3 n=normalize(gl_FrontFacing?N:-N);
 vec3 v=normalize(cameraPosition-W);
 float t=texture2D(fiber,st*2.85).r-.63;
 float steel=grade.x;
 float noise=fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))-.5;
 vec3 key=normalize(vec3(.36,1.,.46));
 vec3 bounce=mix(vec3(.15,.106,.08),vec3(.62,.522,.423),n.y*.5+.5);
 float daylight=smoothstep(2.0,7.8,W.z);
 if(W.x< -4.17&&W.z<2.72)daylight=.14+.65*smoothstep(1.,3.5,-W.z);
 vec3 outdoor=vec3(.52,.63,.77)*daylight*(.24+max(.0,n.z*(W.z<0.?-1.:1.)));
 float openSide=max(0.,dot(n,key));
 float glint=pow(max(0.,dot(n,normalize(v+key))),mix(16.,82.,steel));
 vec3 R=reflect(-v,n);
 float env=pow(1.-abs(dot(n,v)),3.);
 float spot=exp(-7.*pow(abs(fract((W.x+W.z)*.726+.26)-.5),2.));
 vec3 l=bounce+vec3(1.12,.91,.68)*openSide*(.62+.53*spot)+outdoor;
 float metal=pow(abs(cos(4.6*R.x+2.7*R.z)),10.)*(.52+.48*R.y);
 vec3 col=tone*l*(.827+.31*spot)*(.81+.19*smoothstep(.28,1.5,W.y));
 col+=mix(vec3(.008+.023*env+.035*glint),vec3(.9,.81,.68)*(.80*glint+.31*metal+.17*env),steel);
 col*=grade.y*clamp(1.+t*(.93-steel*.8)+.045*noise,.53,1.45);
 gl_FragColor=vec4(col,1.);
 }`
});
const Ink=0x252621,Carbon=0x363731,Stone=0xb4aa96,Fog=0xe4ded1,Brass=0xad854d,Silver=0x9b9f9c,Lemon=0xd5e358;
const field=[0x657057,0x39454a,0xb85628,0xb3a186,0x30302f,0x85845d,0x4e6168,0xd28c35,0x64594d,0x363e3d];
function colorShop(i){return field[(Math.abs(i)*7+Math.floor(Math.abs(i)/3))%field.length]}
const powShop=(x,k)=>Math.sign(x)*Math.pow(Math.abs(x),k);
function mold(){
 const ps=[],fs=[],norm=[],clr=[],par=[],tex=[];
 function sample(p,c,m,a,u,v,n){
  ps.push(...p);const rgb=c<0?new T.Color(-c,-c,-c):new T.Color(c);
  clr.push(rgb.r,rgb.g,rgb.b);par.push(c<0?1:0,m,a);tex.push(u,v);norm.push(...n)
 }
 function add(g,c,m=0,a=1){
  const base=ps.length/3;
  const {position:p,normal:n,uv}=g.attributes;
  for(let i=0;i<p.count;i++)sample([p.getX(i),p.getY(i),p.getZ(i)],c,m,a,uv.getX(i)*.12,uv.getY(i)*.12,[n.getX(i),n.getY(i),n.getZ(i)]);
  if(g.index)for(let i of g.index.array)fs.push(base+i);else for(let i=0;i<p.count;i++)fs.push(base+i);
  g.dispose();
 }
 // Closed horizontal sections, bottom to top. Radius, offset and edge shading are independent.
 function loft(c,rows,power=.68,sides=18,m=0,wr=0,fn){
  let pts=[],at=ps.length/3;
  for(let j=0;j<rows.length;j++){
   let [y,w,d,z=0,x=0,a=1]=rows[j];
   for(let i=0;i<sides;i++){
    const t=(i/sides-.5)*tau;
    let ripple=(Math.sin(9*t+y*38)*.5+Math.sin(21*t-y*16)*.26+.24*Math.sin(t*3+y*96))*wr;
    let p=[x+powShop(Math.sin(t),power)*w*(1+ripple),y,z+powShop(Math.cos(t),power)*d*(1+ripple)];
    if(fn)p=fn(p,t,j);
    pts.push(V(...p));
    sample(p,c,m,a*(1+2*ripple),i/sides*.65,y,[0,0,0])
   }
  }
  for(let j=0;j<rows.length;j++)for(let i=0;i<sides;i++){
   let q=j*sides+i,left=q+(i===0?sides-1:-1),right=q+(i===sides-1?1-sides:1);
   let n=pts[right].clone().sub(pts[left]).cross(pts[j<rows.length-1?q+sides:q].clone().sub(pts[j?q-sides:q])).normalize();
   n.toArray(norm,(at+q)*3);
   if(j)fs.push(at+q-sides,at+right-sides,at+q,at+q,at+right-sides,at+right)
  }
  let hi=at+(rows.length-1)*sides;
  for(let i=2;i<sides;i++)fs.push(at,at+i,at+i-1,hi,hi+i-1,hi+i);
 }
 function cushion(c,x,y,z,w,h,d,p=.38,m=0,wr=.01){
  const k=Math.min(h*.28,d*.28,w*.28);
  loft(c,[[y-h/2,w*.44,d*.44,z,x,.48],[y-h/2+k,w*.5,d*.5,z,x,.9],[y,w*.51,d*.5,z,x,.99],[y+h/2-k,w*.5,d*.5,z,x],[y+h/2,w*.44,d*.44,z,x]],p,16,m,wr)
 }
 function box(c,x,y,z,w,h,d,m=0,rx=0,ry=0,rz=0){add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c,m)}
 function ball(c,x,y,z,w,h,d,m=0,rx=0,rz=0){add(new T.SphereGeometry(1,14,9).scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z),c,m)}
 function rod(c,x,y,z,r,h,m=0,rx=0,rz=0,r2=r){add(new T.CylinderGeometry(r,r2,h,16).rotateX(rx).rotateZ(rz).translate(x,y,z),c,m)}
 function cord(c,r,p,m=0,n=9){add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>V(...v))),n,r,5,false),c,m)}
 function ring(c,x,y,z,r,t,m=0,rx=Math.PI*.5,ry=0){add(new T.TorusGeometry(r,t,6,20).rotateX(rx).rotateY(ry).translate(x,y,z),c,m)}
 function bake(){
  let g=new T.BufferGeometry();g.setIndex(fs);
  for(const [k,ar,size] of [['position',ps,3],['normal',norm,3],['uv',tex,2],['params',par,3],['color',clr,3]])g.setAttribute(k,new T.Float32BufferAttribute(ar,size));return g
 }
 return {add,box,rod,ring,loft,cushion,cord,ball,bake}
}
function putShop(type,x,y,z,turn=0,col=0x797357,w=1,h=1,d=1,tilt=0,mode=''){
 if(!roomBatches.has(type+mode))roomBatches.set(type+mode,{type,mode,poses:[]});
 const r=roomBatches.get(type+mode);
 r.poses.push([x,y,z,turn,col,w,h,d,tilt]);statsShop[type]=1+(statsShop[type]||0)
}
function installShop(){
 gearShade.uniforms.fiber.value=map6.cloth;
 for(let {type,mode,poses} of roomBatches.values()){
  let f=mold();prototypeShop(f,type);
  let geo=f.bake(),o=new T.InstancedMesh(geo,gearShade,poses.length),dye=[];
  o.name=type;
  for(let [i,[x,y,z,turn,col,w,h,d,tilt]] of poses.entries()){
   o.setMatrixAt(i,new T.Matrix4().makeRotationFromEuler(new T.Euler(0,turn,tilt,'YXZ')).scale(V(w,h,d)).setPosition(x,y,z));
   new T.Color(col).toArray(dye,dye.length)
  }
  geo.setAttribute('dye',new T.InstancedBufferAttribute(new Float32Array(dye),3));o.computeBoundingSphere();
  scene.add(o);storeObjects.push(o);
  if(mode==='long'){altCamping.push(o);o.visible=false}
  if(mode==='shelf')stdCamping.push(o)
 }
 roomBatches.clear()
}
function prototypeShop(f,type){
 if(type==='trousers'||type==='shorts')return seasonalCut(f,type==='trousers');
 const {box,ball,loft,rod,ring,cushion,cord}=f;
 const tau2=Math.PI/2;
 if(['hiking','city','trail','waist','kit','rolltop','pouch'].includes(type)){
  const small=['waist','kit','pouch'].includes(type),trek=type==='hiking',trail=type==='trail',dry=type==='rolltop';
  // Internally a pack is 300 x 480. Scale is taken from each merchandising centre.
  if(dry){
   loft(-1,[[0,.094,.07,0,0,.5],[.017,.13,.088],[.05,.135,.09],[.29,.131,.088],[.363,.133,.086],[.407,.137,.036],[.428,.13,.022]],.87,22,0,.039);
   cushion(Ink,0,.427,0,.28,.034,.048);cord(Ink,.011,[[-.127,.42,0],[-.10,.46,0],[.096,.46,0],[.127,.42,0]]);box(Carbon,.02,.457,0,.05,.025,.024);
   box(Fog,0,.334,.09,.07,.01,.002);return
  }
  loft(-1,[[0,.088,.053,-.008,0,.45],[.023,.135,.073,-.009,0,.73],[.112,.141,.074,-.01],[.23,.139,.069,-.011],[.31,.134,.067,-.01],[.397,.128,.06,-.012],[.435,.119,.051,-.011],[.45,.081,.031,-.018]],small?.33:.63,24,0,.031);
  for(let s of [-1,1]){
   cord(Ink,.014,[[s*.072,.392,-.045],[s*.102,.308,-.084],[s*.105,.133,-.085],[s*.111,.026,-.038]]);
   if(!small){
    cushion(-.59,s*.131,.139,-.01,.042,.187,.114,.55);
    box(Ink,s*.136,.192,-.009,.036,.013,.103);
    box(Carbon,s*.122,.318,.041,.045,.013,.027,0,0,.12*s);
    box(Ink,s*.10,.27,.066,.014,.156,.008,0,0,0,-.16*s);
    box(Ink,s*.109,.224,.067,.03,.034,.014);
    box(Stone,s*.109,.224,.076,.017,.006,.002)
   }
  }
  cord(Ink,.008,[[-.052,.428,-.04],[-.032,.475,-.044],[.032,.475,-.044],[.052,.428,-.04]]);
  cushion(-.72,0,.029,0,.266,.055,.157,.56);
  if(type==='kit'){box(Fog,0,.222,.077,.131,.036,.009);box(Fog,0,.222,.079,.035,.167,.01);return}
  cushion(-.878,0,.191,.068,.189,.248,.065,.57,0,.03);
  cord(Carbon,.004,[[-.098,.139,.074],[-.095,.276,.078],[-.066,.317,.079],[.059,.317,.079],[.094,.272,.078],[.096,.147,.074]],.07,20);
  for(let s of [-1,1]){
   box(Carbon,s*.083,.269,.092,.008,.061,.008,.04,0,0,-s*.16);
   box(Stone,s*.087,.295,.091,.012,.015,.006,.32)
  }
  cord(Ink,.004,[[-.106,.27,.047],[-.111,.405,.035],[0,.444,.031],[.111,.405,.035],[.106,.27,.047]],0,16);
  if(trek){
   cushion(-1,0,.408,.005,.294,.106,.158,.61,0,.024);
   for(let s of [-1,1]){
    box(Ink,.076*s,.35,.083,.017,.156,.01,0,.18);
    box(Carbon,.076*s,.33,.091,.029,.042,.013);
    box(Stone,.076*s,.332,.099,.019,.009,.004);
    box(Ink,.076*s,.081,.097,.018,.134,.011)
   }
  }
  if(trek){
   for(let s of [-1,1]){
    cord(Carbon,.004,[[s*.109,.075,.06],[s*.145,.137,.028],[s*.147,.246,.042],[s*.121,.32,.045]]);
    for(let j=0;j<4;j++)box(-.31,s*.132,.094+j*.019,.044,.027,.006,.003)
   }
   cord(-.38,.003,[[-.111,.419,.064],[-.08,.43,.074],[.04,.434,.078],[.107,.421,.064]]);
   box(Stone,.075,.412,.081,.006,.027,.005,.46)
  }
  if(trail||trek){
   for(let s of [-1,1])cord(Ink,.003,[[.065*s,.093,.102],[-.066*s,.134,.104],[.068*s,.178,.103],[-.068*s,.222,.104],[.062*s,.262,.102]],0,12)
  }
  if(type==='waist'){
   cord(Ink,.016,[[-.134,.344,0],[-.08,.579,-.012],[0,.805,-.049],[.091,.55,-.013],[.134,.344,0]],0,16)
  }
  box(Fog,0,.281,.103,.046,.009,.002);box(Stone,0,.266,.103,.03,.004,.002);
  return
 }
 if(type==='boot'||type==='runner'){
  const high=type==='boot',heel=high?.147:.106;
  const base=[[0,.041,.106,.002,0,.6],[.008,.051,.12,.005],[.021,.052,.12,.004],[.027,.049,.119,.002]];
  const rise=([x,y,z])=>[x*(1+.096*Math.sin(25*z)),y+.019*Math.pow(max(0,(z-.064)/.064),2),z];
  loft(Ink,base,.66,26,.015,0,rise);
  loft(high?0x92816c:0xe2d8c0,[[.016,.052,.119,.003],[.03,.052,.121,.003],[.036,.049,.117,.002]],.72,28,0,.004,rise);
  for(let s of [-1,1])for(let i=0;i<9;i++)box(Ink,s*.036,.007+(i===8?.008:0),-.093+i*.024,.021,.012,.015,0,0,s*.26);
  loft(-1,[[.032,.05,.119,.002],[.045,.05,.115,.004],[.059,.046,.102,-.007],[.076,.044,.08,-.028],[.096,.043,.061,-.048],[heel,.043,.052,-.057]],.74,26,.02,.015);
  loft(Carbon,[[.033,.048,.027,.097],[.051,.046,.025,.093],[.063,.034,.017,.088]],.82,18);
  cushion(-.58,0,.062,-.094,.087,.072,.044,.7);
  ball(Ink,0,heel+.001,-.062,.043,.012,.046);
  ball(0x131515,0,heel+.009,-.06,.031,.005,.033);
  cord(Carbon,.0046,[[0,heel-.021,-.108],[0,heel+.024,-.118],[0,heel+.024,-.104],[0,heel-.007,-.094]]);
  for(let s of [-1,1]){
   cord(-.52,.007,[[s*.045,.038,-.065],[s*.043,.069,-.024],[s*.036,.077,.018],[s*.034,.053,.079]]);
   cord(-.5,.004,[[s*.047,.041,.042],[s*.043,.069,.02],[s*.044,.045,-.041]]);
   for(let j=0;j<5;j++){
    let y=.066+j*.0085,z=.063-.017*j;
    ball(Ink,s*.021,y,z,.005,.004,.006,.32);
    cord(high?0xa39976:0xded8c6,.0021,[[s*.024,y,z],[0,y+.011,z-.006],[-s*.023,y+.008,z-.014]],.04,4)
   }
  }
  return
 }
 return moreShop(f,type)
}


// Removable front display at the entrance end of the four #1 shelves.
// Apparel and clip mounts are illustrative. Nothing is attached to the glazed facade.
function seasonalStock(frame,put,Q){
 // Clear between x=3.44 m (right door frame) and x=4.16 m (edge of shelf).
 // 640 mm illustrative black rail. Products clipped inwards.
 const z=5.613;
 frame(3.803,1.788,z,.64,.018,.018);
 for(let x of [3.509,4.097])frame(x,1.788,5.662,.017,.017,.109);
 put('trousers',3.961,1.670,z,Math.PI,0x717556,.766,.988,.99);
 put('shorts',3.639,1.670,z-.025,Math.PI,0xc1a177,.735,1,.93);
 block.push([3.478,5.51,4.136,5.721,'seasonal']);
 signPanel('СЕЗОННА ДОБІРКА',4.429,2.085,3.846,-Q,.61,.102,'#cef174','#252822',true);
}
function seasonalCut(f,long){
 const {box,ball,loft,cord,cushion}=f;
 // Clip hanger hangs from local +118 mm. The waist is the local origin.
 cord(Silver,.003,[[0,.046,0],[0,.09,0],[-.018,.117,0],[-.009,.136,0],[.011,.135,0],[.018,.117,0]],.64);
 cushion(0x987449,0,.044,0,.393,.026,.019);
 for(let side of [-1,1]){
  const x=side*.166;
  box(Carbon,x,.009,.019,.04,.071,.014,.39);
  box(Silver,x,.012,.027,.031,.027,.004,.6);
  for(let j=0;j<3;j++)box(Carbon,x,.009+j*.006,.03,.025,.002,.001)
 }
 for(let side of [-1,1]){
  let legs=[],length=long?1.002:.526;
  for(let j=0;j<=38;j++){
   let u=j/38,k=u*(length-.196),t=.196+k,hem=long?.081:.109;
   let w=hem+(.112-hem)*Math.pow(u,.7)+.003*Math.sin(28*u);
   let off=side*(.121-.017*u)+.004*Math.sin(15*u);
   legs.push([-length+k,w,.031+.008*u,Math.sin(u*13+side)*.003,off,j<2?.76:1])
  }
  loft(-1,legs,.68,28,0,.048,([x,y,z],a,j)=>[x,y+.003*Math.sin(a*3+j*.3),z+.005*Math.cos(a*5+.25*Math.cos(y*30)+side)]);
  cord(-.51,.002,[[side*.09,-.068,.041],[side*.147,-.13,.043],[side*.2,-.153,.031]]);
  cord(-.51,.002,[[side*.19,-.22,.021],[side*.206,-.32,.02],[side*.202,-length+.021,.016]]);
  cushion(-.9,side*.135,-.346,.038,.138,.151,.017,.38,0,.035);
  cushion(-.76,side*.135,-.293,.049,.142,.042,.01);
  box(Ink,side*.156,-.298,.055,.04,.013,.002);
  box(-.73,side*.067,-.033,.044,.019,.059,.008);
 }
 loft(-1,[[-.259,.208,.032,0,0,.87],[-.216,.218,.043],[-.134,.217,.04],[-.056,.199,.036],[-.031,.196,.038]],.5,32,0,.026);
 cushion(-.72,0,-.026,0,.395,.046,.085,.37);
 box(-.56,.013,-.115,.044,.005,.142,.004);
 ball(Carbon,0,-.023,.045,.01,.01,.003,.7);
 cord(Carbon,.0019,[[-.078,-.041,.045],[-.051,-.11,.051],[.002,-.16,.048]]);
 box(Fog,-.012,-.177,.052,.046,.083,.003,0,0,0,-.13);
 box(0x556640,-.014,-.161,.055,.031,.012,.003,0,0,0,-.13)
}

function moreShop(f,type){
 const {box,ball,loft,rod,ring,cushion,cord}=f,pi=Math.PI;
 if(type==='sleep'||type==='quilt'||type==='fullmat'){
  if(type==='sleep'){
   // Origin at foot of mummy bag. Vertical version rotates onto its own wall backing.
   let bands=17;
   for(let j=0;j<bands;j++){
    const z=j*.103+.055,t=j/bands,w=.193+.082*Math.sin(t*2.12);
    ball(-1,0,.087,z,w,.089,.092,0);
    if(j>0&&j<15)cord(-.65,.002,[[-w*.91,.122,z-.048],[-w*.45,.155,z-.048],[0,.16,z-.048],[w*.45,.155,z-.048],[w*.91,.122,z-.048]])
   }
   ball(-.79,0,.093,1.494,.266,.105,.237);
   ball(Ink,0,.174,1.494,.197,.05,.179);ball(-.33,0,.195,1.496,.146,.043,.127);
   cord(Carbon,.009,[[-.166,.075,.007],[-.239,.09,.585],[-.259,.13,1.16],[-.24,.121,1.54]],.02,22);
   box(Stone,-.23,.142,1.38,.021,.013,.061,.46);return
  }
  if(type==='fullmat'){
   for(let i=0;i<22;i++)cushion(-1,0,.041+i*.077,0,.514,.079,.132,.62,0,.017)
   return
  }
  for(let j=0;j<15;j++){
   const t=j/15,w=.178+.105*Math.sin(t*2.2);
   cushion(-1,0,.04+j*.106,0,w*2,.122,.155,.76,0,.031)
  }
  ball(-1,0,1.515,0,.266,.251,.092);ball(Carbon,0,1.515,.06,.18,.162,.058);ball(-.41,0,1.524,.096,.145,.129,.039);
  cord(Ink,.004,[[.179,1.585,.114],[.222,1.49,.095],[.178,1.38,.091]]);
  cord(Ink,.005,[[-.18,.032,.045],[-.247,.71,.053],[-.273,1.33,.039],[-.198,1.636,.053]],0,16);return
 }
 if(type==='mat'){cushion(-1,0,.009,0,.65,.018,1.90,.13,0,.004);return}
 if(type==='case'||type==='tent'){
  cushion(-1,0,.18,0,.23,.343,.216,.69,0,.037);
  cushion(-.7,0,.349,0,.221,.046,.207,.61,0,.029);
  for(let i of [-1,1]){
   box(Ink,.073*i,.18,.103,.016,.307,.012);
   box(Ink,.073*i,.233,.11,.027,.031,.013);
   box(Stone,.073*i,.233,.119,.018,.006,.002,.21);
   cord(Ink,.008,[[.072*i,.286,.106],[.069*i,.37,.058],[.069*i,.375,-.038],[.069*i,.293,-.106]])
  }
  cushion(Carbon,0,.037,0,.23,.057,.214,.52);
  box(type==='case'?Ink:Fog,0,.179,.116,.088,.046,.005);box(type==='case'?Fog:Ink,0,.182,.12,.058,.006,.003);
  if(type==='tent')cord(Ink,.008,[[-.075,.35,0],[-.05,.397,0],[.05,.397,0],[.075,.35,0]]);
  return
 }
 if(type==='pan'||type==='cook'||type==='mug'||type==='bowl'){
  const mug=type==='mug',bowl=type==='bowl',r=mug?.052:.091,h=mug?.113:bowl?.062:type==='cook'?.118:.055;
  rod(bowl?-1:0x5d615e,0,h/2,0,r,h,bowl?.02:.78,0,0,bowl?r*.74:r*.96);
  ring(Fog,0,h,0,r,.003,.69);
  rod(Ink,0,h+.001,0,r*.965,.001,.14);
  if(type==='cook'){
   rod(Silver,0,h+.006,0,r,.008,.77);rod(Ink,0,h+.019,0,.022,.019,.31)
  }
  if(!bowl)for(let s of mug||type==='pan'?[1]:[-1,1]){
   if(type==='pan')box(Carbon,.14,.046,0,.125,.02,.03,0,0,0,.13);
   else cord(Ink,.004,[[r*s,h*.87,0],[(r+.031)*s,h*.87,0],[(r+.031)*s,h*.24,0],[r*s,h*.24,0]],.26)
  }
  if(bowl)for(let j=0;j<3;j++)ring(-.75,0,.028+j*.014,0,.079+j*.005,.006);
  return
 }
 if(type==='bottle'||type==='lamp'||type==='flask'){
  const torch=type==='lamp';
  rod(-1,0,.112,0,.04,.206,.42);ring(Ink,0,.016,0,.039,.004,.15);
  rod(Silver,0,.211,0,.032,.025,.72);rod(Ink,0,.24,0,.035,.039,.26);
  if(torch){rod(Carbon,0,.242,0,.055,.061,.37,0,0,.032);rod(Fog,0,.274,0,.047,.004,.41)}
  else{ring(Silver,0,.231,0,.034,.003,.42);cord(Ink,.005,[[-.028,.248,0],[-.024,.273,0],[.019,.275,0],[.032,.248,0]])}
  box(Stone,0,.091,.04,.015,.031,.002);return
 }
 if(type==='headlamp'||type==='repair'){
  if(type==='headlamp'){
   ring(-1,0,.084,0,.064,.012,0,0);cushion(Ink,0,.05,.032,.12,.059,.074);
   for(let x of [-.024,.023]){rod(Silver,x,.05,.072,.022,.014,.8,pi/2);rod(Fog,x,.05,.08,.015,.006,.3,pi/2)}
  }else{
   for(let x of [-.04,.04]){
    box(Carbon,x,.078,0,.062,.122,.024);box(-1,x,.08,.014,.047,.064,.007);box(Ink,x,.083,.021,.029,.034,.011);box(Stone,x,.103,.028,.019,.005,.005)
   }
  }return
 }
 if(type==='cutlery'){
  for(let i=0;i<3;i++){
   let x=(i-1)*.036;
   rod(i===1?Ink:Silver,x,.07,.004,.005,.119,.58);
   if(i===1){box(Silver,x,.124,.005,.026,.019,.006,.7);for(let j=-1;j<2;j++)box(Silver,x+j*.01,.148,.005,.004,.033,.004,.68)}
   else ball(i===0?Silver:-1,x,.147,.004,.016,.032,.007,.64);
  }
  box(Stone,0,.05,.015,.115,.033,.005);return
 }
 if(type==='meal'||type==='energy'||type==='packets'){
  loft(-1,[[0,.056,.023,0,0,.6],[.011,.065,.031],[.056,.068,.033],[.122,.067,.023],[.152,.067,.007],[.181,.067,.004]],.45,16,0,.017);
  box(Ink,0,.167,.006,.134,.012,.005);
  box(type==='meal'?0xdebf88:Fog,0,.096,.029,.124,.067,.004,0,.13);
  box(Carbon,0,.104,.034,.079,.009,.002);
  for(let i=0;i<3;i++)box(type==='energy'?0xb35124:0x665032,0,.091-i*.007,.035,.071-i*.009,.002,.002);
  box(Fog,0,.045,.035,.027,.007,.004);return
 }
 if(type==='glasses'){
  for(let s of [-1,1]){
   cushion(Ink,s*.041,.041,0,.08,.06,.013,.57,.34);cushion(-1,s*.041,.041,.008,.068,.05,.01,.58,.8);
   cord(Carbon,.004,[[s*.078,.059,0],[s*.078,.05,-.06],[s*.074,.018,-.118]])
  }
  box(Ink,0,.055,.002,.025,.008,.008);return
 }
 if(type==='sock'||type==='gaiter'){
  const gaiter=type==='gaiter';
  cushion(-1,0,.091,0,.094,.164,.043,.41,0,.03);
  for(let j of [-1,1]){box(-.63,j*.025,.095,.023,.018,.081,.004);box(-.55,j*.032,.136,.025,.015,.01,.004)}
  cushion(gaiter?Ink:0x393a34,0,.169,0,.108,.075,.058,.19);
  box(Fog,0,.182,.031,.065,.008,.002);
  box(gaiter?Stone:-1,0,.162,.031,.043,.013,.003);
  cord(Silver,.002,[[0,.207,0],[0,.227,0],[0,.235,-.01],[0,.235,-.039]],.5);
  return
 }
 if(type==='fold'||type==='buff'){
  cushion(-1,0,.023,0,.106,.044,.226,.42,0,.026);
  box(-.72,0,.022,.115,.081,.002,.002);
  if(type==='buff')box(Ink,0,.023,.113,.029,.044,.012);
  return
 }
 if(type==='beanie'){
  ball(-1,0,.101,0,.108,.092,.096);
  rod(-.78,0,.042,0,.111,.07,0,0,0,.117);
  for(let j=0;j<28;j++){let a=j/28*tau;rod(-.82,.112*Math.cos(a),.042,.112*Math.sin(a),.003,.067)}
  box(Stone,0,.044,.116,.045,.03,.005);return
 }
 if(type==='base'){
  // Fine thermal knit on a shallow hanger.
  loft(-1,[[.02,.183,.02],[.042,.194,.025],[.28,.172,.029],[.493,.187,.029],[.65,.194,.027],[.708,.092,.024],[.716,.083,.022]],.62,24,0,.064);
  for(let s of [-1,1]){
   loft(-.89,[[.06,.034,.027,0,.224*s],[.09,.035,.029,0,.224*s],[.19,.041,.031,0,.22*s],[.37,.048,.032,.01,.216*s],[.55,.052,.03,0,.19*s],[.656,.055,.027,0,.155*s]],.83,14,0,.05);
   cord(-.62,.003,[[s*.162,.038,.021],[s*.133,.44,.026],[s*.146,.617,.024],[s*.08,.68,.019]]);
  }
  cord(Stone,.012,[[-.186,.637,0],[0,.726,0],[.186,.637,0]]);
  cord(Silver,.0026,[[0,.711,0],[0,.774,0],[-.026,.8,0],[0,.827,0],[.025,.797,0]],.62);
  return
 }
 if(type==='curtain'){
  for(let j=0;j<10;j++){
   let x=j*.030-.134;
   loft(-1,[[0,.029,.045,0,x,.54],[.025,.029,.049,0,x],[.6,.028,.041,0,x+.003],[1.2,.026,.036,0,x-.003],[2.05,.023,.032,0,x],[2.07,.021,.029,0,x]],.97,12,0,.03);
   ring(Carbon,x,2.095,0,.023,.003,.3,0)
  }return
 }
 if(type==='bench'||type==='sofa'){
  const sofa=type==='sofa';
  cushion(-1,0,.5,0,1,1,1,sofa?.34:.21,sofa?.001:.12,.006);
  for(let s of [-1,1])box(-.72,0,.64,.49*s,.854,.008,.008);
  return
 }
 if(type==='book'){
  box(-1,0,.116,0,.043,.23,.172);box(Fog,0,.119,0,.036,.226,.161);
  box(Stone,0,.18,.087,.029,.004,.002);box(Fog,0,.157,.087,.018,.024,.002);return
 }
 if(type==='coffee'){
  cushion(Carbon,0,.143,0,.22,.279,.182,.25,.53);
  box(Ink,0,.123,.1,.17,.17,.037);box(Silver,0,.18,.136,.099,.05,.067,.72);
  box(Silver,0,.026,.123,.21,.017,.082,.57);box(Stone,0,.24,.092,.05,.022,.006,.27);
  rod(Fog,0,.073,.138,.035,.071,.05);rod(Carbon,0,.11,.138,.03,.003);return
 }
 if(type==='terminal'){
  box(Ink,0,.01,0,.23,.021,.15,.2);box(Carbon,0,.116,0,.042,.205,.03,.45);
  box(Ink,0,.212,0,.319,.203,.024,.14,-.13);box(0x464c4c,0,.213,.014,.296,.184,.003,.4,-.13);
  box(Stone,0,.194,-.013,.031,.006,.003,.31);return
 }
 if(type==='strap'){
  cushion(-1,0,.045,0,.108,.09,.04,.21,0,.031);box(Ink,0,.067,.023,.108,.026,.004);box(Fog,0,.067,.025,.047,.004,.002);return
 }
 throw Error('Missing prop '+type)
}

function signPanel(text,x,y,z,yaw,width,height,fg='#eeeadd',bg='#262924',mark=false){
 const cn=document.createElement('canvas');cn.width=640;cn.height=Math.round(640*height/width);
 let ctx=cn.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,cn.width,cn.height);
 let sz=cn.height*.56;ctx.font='bold '+sz+'px Arial';
 if(ctx.measureText(text).width>530){sz*=530/ctx.measureText(text).width;ctx.font='bold '+sz+'px Arial'}
 ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,cn.height*.53);
 if(mark){ctx.fillStyle='#93c73f';ctx.fillRect(0,0,11,cn.height)}
 const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=6;
 const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tx}));panel.rotation.y=yaw;panel.position.set(x,y,z);scene.add(panel)
}
function stockShop(){
 const Q=Math.PI/2,pi=Math.PI,put=putShop;
 const led=[],steel=new T.MeshStandardMaterial({color:0x292823,roughness:.49,metalness:.17}),pieces=[];
 function frameShop(x,y,z,w,h,d){pieces.push(new T.BoxGeometry(w,h,d).translate(x,y,z))}
 for(const r of shopRecord){
  const {n,k,x,y,z,w,h,d,bot,top}=r,c=colorShop(n),v=colorShop(Math.floor(n/2)),side=x>8?-Q:Q;
  if(k==='lin'||k==='spotbody'){
   led.push(new T.BoxGeometry(w*.85,.004,d*.86).translate(x,bot-.002,z));continue
  }
  if(k==='nav_sign'){
   let label=['АКСЕСУАРИ','КАСА','ВЗУТТЯ','ТЕРМОБІЛИЗНА','ШКАРПЕТКИ','ОДЯГ','ОДЯГ'][n],a=[0,Q,Q,Q,-Q,Q,-Q][n];
   signPanel(label,x+Math.sin(a)*.011,y,z+Math.cos(a)*.011,a,.301,.08,'#cef174','#252822',true)
  }
  if(k==='j_shelf'&&n%5!==4){
   for(let i=0;i<4;i++)put(i===3?'packets':'energy',x-.233+i*.153,top,z+.021,0,[0xbb6333,0x929733,0xc08a51,0x666258,0xac4132][(i+n)%5],.87,.77+(n%3)*.09,.96)
  }
  if(k==='pr_small'){
   if(x<1){put(n%2?'repair':'headlamp',.135,bot,z,Q,c,.98,1.08,.81);frameShop(.108,top-.014,z,.113,.006,.006)}
   else{
    const item=z>3.03?['cutlery','bowl','bottle','mug','cutlery','flask','bowl'][n%7]:['pouch','rolltop','pouch','rolltop'][n%4];
    const isP=item==='rolltop'||item==='pouch';let scale=isP?.41:.84;
    if(item==='bottle'||item==='flask')scale=.74;
    if(item==='bowl'||item==='mug')scale=.56;
    const yy=bot+.013;
    put(item,6.03,yy,z,Q,c,Math.min(scale,d/.288+.21),scale,scale);
    frameShop(6.009,bot+h*.91,z,.101,.005,.005)
   }
  }
  if(k==='pr_pack'){
   if(n<13){
    const t=n<7?['kit','kit','rolltop','rolltop','rolltop','pouch','waist'][n]:'waist';
    const s=t==='waist'?.51:t==='kit'?.62:.89;
    put(t,x,bot+.025,z,0,t==='kit'?0xba4028:t==='rolltop'?field[(n+3)%10]:c,.94,s,.88);
    frameShop(x,bot+.025+s*(t==='waist'?.806:.464),.127,.009,.009,.134)
   }else{
    let mode=n<30?'hiking':n<39?'city':'trail',a=n<30?0:n<39?-Q:pi;
    const s=n<30?1.11+.072*Math.sin(n*31.2):n<39?.95+.087*Math.sin(n*4.2):.86;
    put(mode,x,bot,z,a,n%4===0?c:v,n<30?.982+.064*Math.cos(n*3.1):.88,s,n<30?1.07:.92,.026*Math.sin(n*23));
    frameShop(x,bot+s*.47,z,.008+Math.abs(Math.sin(a))*.155,.008,.008+Math.abs(Math.cos(a))*.155)
   }
  }
  if(k==='pr_box'){
   if(n<16){
    let a=n<8?-Q:0;
    for(let j of [-1,1])put('meal',x+(n>=8?j*w*.229:0),bot,z+(n<8?j*d*.229:0),a,[0x686746,0xb17535,0x925434,0xaba078][n%4],.69,1.07,1.01)
   }else if(n<=52){
    const tier=Math.round((bot-.518)/.4);
    const type=tier===0||tier===1?'fold':tier===2?(n%4<=1?'bottle':'buff'):(n<50?'beanie':'fold');
    if(type==='fold'||type==='buff'){
     let count=tier===0?3:4;
     for(let j=0;j<count;j++)put(type,x,bot+.047*j,z,-Q,j===count-1?c:colorShop(n+1),type==='buff'?1.65:2.33,1.01,.99);
    }else if(type==='bottle'){
     for(let j of [-1,1])put(type,x,bot,z+.061*j,-Q,j===1?c:Stone,1.07,1.03,1.03)
    }else put(type,x,bot,z,-Q,c,1.03,1.09,1.05);
   }else if(n>=79&&n<129){
    let kind=['cook','pan','mug','cook','bowl','cook','mug','bowl'][n%8],size=kind==='bowl'?.91:kind==='pan'?.62:.84;
    if(kind==='pan')put(kind,x,bot,z+.049,Q,c,.69,1.15,.88);
    else if(kind==='mug')for(let j of [-1,1])put('mug',x,bot,z+j*.054,Q,c,.67+.13*(j>0),.97,.78);
    else for(let j=0;j<(kind==='bowl'?3:1);j++)put(kind,x,bot+j*.043,z,Q,j%2?Stone:v,size,1,size)
   }else if(n>=129)put(n%3?'case':'tent',x,bot,z,-Q,c,.82,.79,.89);
  }
  if(k==='pr_bag'){
   put(n<13?'tent':'case',x,bot,z,n<13?0:-Q,v,1,1,.953,0,n>=13?'shelf':'')
  }
  if(k==='tryon_mat')put('mat',x,0,z,-Q,0x727a50);
  if(k==='tryon_bag')put('sleep',x+w/2,0,z,-Q,0x5a6f85);
  if(k==='pr_s'){
   const yaw=n>=96?0:Q;
   const idx=Math.floor((bot-.417)/.3);
   const hi=(idx>3||n%7===2);
   put(hi?'boot':'runner',x,bot,z,yaw+.095*Math.sin(n*5),[0x6c5a44,0x3f4b4e,0xb4976d,0x707c45,0x42423f,0xd1bfa1,0x693f2a,0x747f79][(n+Math.floor(n/7))%8],.94,hi?1.07:1.01,.958)
  }
  if(k==='colsock_item')put('sock',x,bot,z+.029,0,c,.87,.97,.84);
  if(k==='rw_item'){
   if(z>0){
    if(bot<.9)put('gaiter',x,bot,z,-Q,c,.78,1,.97);
    else put('pouch',x,bot,z,-Q,v,.33,.45,.81)
   }else{
    for(let j=0;j<3;j++)put('fold',x,bot+j*.043,z,-Q,colorShop(Math.floor(n/4)+j%2),.84,.95,.92)
   }
  }
  if(k==='tw_head'){
   signPanel(n===0?'JULBO':'CAIRN',x,y,z+d/2+.006,0,w*.84,.14);
   for(let i=0;i<7;i++)for(let s of [-1,1]){
    let yy=.34+.178*i,xx=x+s*.096;
    put('glasses',xx,yy,z+d/2+.127,0,[0x3f6254,0x565e61,0x79552a,0x394f63][(n+i+(s>0))%4],.93,.95,.93);
    frameShop(xx,yy+.044,z+d/2+.048,.014,.009,.141)
   }
  }
  if(k==='bf_slat'&&n===8)signPanel('BUFF',-2.575,1.665,1.437,0,.194,.062);
  if(k==='bf_slat')for(let j of [-1,0,1])put('strap',x+j*.127,bot,z+.044,0,colorShop(3*n+j));
  if(k==='mir_shelf')for(let s of [-1,1])put('fold',x+s*.101,top,z,pi,c,1.48,1,.91);
  if(k==='bn_seat')put('bench',x,bot,z,0,0x3f3934,w,h,d);
  if(k==='pr_g'){
   if(n<=205)put('base',x,1.598-.797,z,Math.sin(n)*.12,field[[1,4,5,8,6,3][Math.floor((n-183)/4)]],.96,1,.95);
   else fabrics6.push({n,x,z,y0:bot,y1:top})
  }
  if(k==='bk_item'){
   if(n===0)for(let i=0;i<6;i++)put('book',x-.116+i*.044,bot,z,0,colorShop(i),.94,1+i%3*.11,.96);
   else if(n===1)put('coffee',x,bot,z,0,c);
   else if(n===2)for(let i=0;i<3;i++)put('mug',x-.104+i*.104,bot,z,0,c,.69,.88,.73);
   else put('beanie',x,bot,z,0,c,.91,.93,.87)
  }
  if(k==='lg_chair_seat'||k==='lg_chair_back')put('sofa',x,bot,z,0,0xd9c9af,w,h,d);
  if(k==='fc_curtain')put('curtain',x,bot,z,-Q,0x44403c);
 }
 for(let j=0;j<5;j++)put(j===4?'fullmat':'quilt',9.683,.285,5.885+j*.549,-Q,[0xb3542c,0x6d7847,0x475361,0x938365,0x656e48][j],.952,1,.98,0,'long');
 // The hat area is drawn on Yana’s plan but has no stand in the GLB. Mount on hooks.
 for(let row=0;row<4;row++)for(let j=0;j<6;j++){
  let z=.68+j*.303,base=.473+row*.347;
  put('beanie',-4.451,base,z,-Q,colorShop(row*2+Math.floor(j/2)),.985,1,.94);frameShop(-4.39,base+.07,z,.153,.006,.006)
 }
 for(let j=0;j<2;j++)frameShop(-5.26,2.425,-3.3+j,.031,.032,1);
 put('terminal',.709,1.13,3.34,-Q,Ink,.94,.91,.91);
 for(let x of [6.06,7.89,9.72])frameShop(x,1.2,8.561,.034,2.40,.031);
 frameShop(7.89,.025,8.56,3.65,.048,.039);
 for(let i=0;i<5;i++)frameShop(7.778+i*.019,.36,1.457,.012,.073,.261);
 seasonalStock(frameShop,put,Q);
 const piece=mergeGeometries(pieces),fixture=new T.Mesh(piece,steel);fixture.name='Кріплення';scene.add(fixture);
 const source=new T.Mesh(mergeGeometries(led),new T.MeshBasicMaterial({color:new T.Color(6.2,4.6,3.2)}));source.name='Світло';scene.add(source);
 installShop()
}


function daylightShop(){
 // Only exterior views beyond existing glazing. The street is illustrative.
 const map=map6.street;
 const outside=new T.MeshBasicMaterial({map,color:new T.Color(2.64,2.85,3.08),side:T.DoubleSide});
 function viewThrough(x,y,z,w,h,angle){
   const pane=new T.Mesh(new T.PlaneGeometry(w,h),outside);
   pane.position.set(x,y,z);pane.rotation.y=angle;scene.add(pane)
 }
 viewThrough(11,3.5,17.65,35,15,Math.PI);
 viewThrough(-5.8,2.65,-10.9,23.5,10.3,0);
 viewThrough(16.61,4.45,11.98,14.0,18.1,-Math.PI/2);
 const pavement=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{wtex:{value:map6.cloth}},vertexShader:`varying vec3 pt;void main(){pt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,fragmentShader:`varying vec3 pt;uniform sampler2D wtex;uniform float baseZ;
 void main(){
 vec2 tile=pt.xz*vec2(2.54,4.26);tile.x+=.5*mod(floor(tile.y),2.);
 vec2 d=abs(fract(tile+.5)-.5);
 float paving=.83+.22*(texture2D(wtex,pt.xz*.61).r-.6)+.071*sin(dot(floor(tile),vec2(4.735,11.14)));
 float stripe=.65+.35*smoothstep(.0,.022,min(d.x,d.y));
 float shade=.75+.27*smoothstep(.0,.93,pt.z-baseZ);
 gl_FragColor=vec4(vec3(.813,.78,.725)*paving*stripe*shade,1.-smoothstep(1.58,3.7,pt.z-baseZ));}`});
 for(const [x,z,width] of [[2.25,5.795,4.652],[9,8.62,7.7]]){
  const m=pavement.clone();m.uniforms.baseZ={value:z};const paving=new T.Mesh(new T.PlaneGeometry(width,4.),m);paving.rotation.x=-Math.PI/2;paving.position.set(x,-.122,z+2.0);paving.renderOrder=-3;scene.add(paving)
 }
 const base=new T.Mesh(new T.PlaneGeometry(45,28),new T.MeshBasicMaterial({color:0xced8e3}));base.position.set(-6,5,-13);scene.add(base);
 const rails=new T.MeshStandardMaterial({color:0x353432,roughness:.57});
 for(let x of [-6.54,-5.81,-5.09]){
  const o=new T.Mesh(new T.BoxGeometry(.029,1.38,.038),rails);
  o.position.set(x,2.27,-3.974);scene.add(o)
 }
}
function finishShop(sh,nm){
 const mirror=['floor_bank_marble','floor_shop_beige_tile','floor_4_woodlook','floor_shop'].includes(nm);
 const marble=nm==='floor_bank_marble',ceiling=nm==='ceiling_armstrong';
 if(mirror)Object.assign(sh.uniforms,{mir:{value:rt6.texture},proj6:{value:proj6},gloss:gloss6});
 if(mirror&&!marble)sh.fragmentShader='uniform sampler2D mir;uniform mat4 proj6;uniform float gloss;\n'+sh.fragmentShader;
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
 if(!(atW.x<-.32&&atW.z>2.804&&atW.z<8.66&&atW.x>-8.69)){
 vec2 r=atW.xz;
 float y=atW.y;
 float surfY=atW.x< -4.25&&atW.z< -1.161?.227:0.;
 float h=y-surfY;
 float edge=atW.x<-.32?2.97:atW.z<-.6?2.454:2.524;
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 float axis=abs(wn.x)>.62?r.y:r.x;
 float arch=fract((axis+.15)*.815)-.5;
 float beam=exp(-arch*arch*(10.+max(0.,y)*9.)-pow(abs(y-edge+.36)*1.72,2.));
 float win=smoothstep(2.5,atW.x<5.?5.68:8.6,atW.z);
 if(r.x< -4.28)win=smoothstep(1.82,3.94,-r.y);
 float illum=.718+.149*win+.83*beam;
 float d=1.;
 if(r.x>5.85)d=min(min(r.x-5.93,9.81-r.x),min(r.y-.55,abs(r.y-3.966)));
 else if(r.x< -4.21)d=min(min(8.15+r.x,-4.26-r.x),min(r.y+4.,2.71-r.y));
 else if(r.x<-.32)d=min(min(-.389-r.x,3.925+r.x),r.y+5.31);
 else if(r.y>-.01)d=min(min(r.x,4.462-r.x),min(r.y,5.78-r.y));
 if(h>.02&&y<edge-.05){
  illum*=.65+.35*smoothstep(.0,.65,h);
  if(abs(wn.y)<.45){
   if(r.x>5.8&&r.y<3.97&&d<.145){
     float row=min(abs(y-.87),abs(y-1.58));
     illum*=.47+.53*smoothstep(.085,.438,row);
   }
   if(r.x< -3.8&&r.x> -3.94&&r.y< -1.38&&r.y> -4.55&&y<2.0||r.y<-5.216&&r.x<-2.635&&y<2.0||r.x>-.486&&r.x<-.346&&r.y< -1.71&&y<2.0){
    illum*=.51+.49*smoothstep(.0,.195,mod(2.208-y,.3));
   }
   if(r.y>4.06&&r.x>5.89&&r.x<6.02&&y<1.74||r.x>4.33&&r.x<4.48&&r.y>2.34&&y<1.74){
    illum*=.43+.57*smoothstep(.0,.26,mod(2.12-y,.4));
   }
   if(r.x< -4.27&&d<.24&&r.y> -1.16&&h<1.8){
    illum*=1.-.43*smoothstep(.37,.84,h)*(1.-smoothstep(1.47,1.74,h));
   }
  }
 }else if(y>edge-.05){
  illum=.74+.21*smoothstep(.01,.49,d)+.07*win;
  ${ceiling?`vec2 grid=abs(fract(r/.60+.5)-.5);illum*=.82+.18*smoothstep(.0,.003,min(grid.x,grid.y));`:''}
 }
 vec3 warm=mix(vec3(1.15,.984,.856),vec3(1.11,1.08,1.037),win);
 outgoingLight*=warm*illum;
 ${nm==='oak_light_E3D5B0'?'outgoingLight=mix(vec3(dot(outgoingLight,vec3(.34,.56,.10))),outgoingLight,.76)*vec3(1.24,1.18,1.11);':''}
 ${nm==='lin_diffuser'?'outgoingLight=vec3(.22,.16,.09);':''}
 ${mirror?`if(wn.y>.6){
 float zone=clamp(.41+.59*smoothstep(-.03,.58,d),.32,1.);
 if(r.y>4.01&&r.x>6.01)zone*=.49+.51*smoothstep(-.02,.34,distBox(r,vec2(7.946,6.381),vec2(.91,.68)));
 if(r.x<-.38){
  zone*=.46+.54*smoothstep(.0,.335,min(distBox(r,vec2(-1.905,-.736),vec2(.24,.76)),distBox(r,vec2(-1.93,-2.681),vec2(.22,.71))));
  zone*=.48+.52*smoothstep(.0,.37,min(distBox(r,vec2(-7.761,-2.7),vec2(.367,.688)),distBox(r,vec2(-4.781,-2.782),vec2(.5,1.))));
 }
 if(r.x>0.&&r.x<5.24)zone*=.49+.51*smoothstep(0.,.28,min(distBox(r,vec2(.674,2.488),vec2(.365,.166)),distBox(r,vec2(.875,3.31),vec2(.186,.69))));
 vec4 uv4=proj6*vec4(atW,1.);
 vec2 uvw=uv4.xy/max(uv4.w,.01)*.5+.5;
 float f=pow(1.-abs(normalize(cameraPosition-atW).y),3.);
 vec3 refl=textureLod(mir,uvw,${marble?'1.65':'3.3'}).rgb;
 vec2 tile=abs(fract(r/.6+.5)-.5);
 float joint=.78+.22*smoothstep(0.,.0034,min(tile.x,tile.y));
 ${marble?`outgoingLight=outgoingLight*vec3(.65,.594,.563)+vec3(.019,.011,.006);`:`outgoingLight*=vec3(.854,.849,.818);
 float u=r.x+.29*r.y;
 float sideBeam=1.-.74*exp(-145.*pow(abs(fract(u/.962+.5)-.5),2.));
 float tint=.37*sin(u*20.+r.y*14.)+.22*sin(19.*r.y+17.*sin(u*5.))+.27*sin(u*9.+r.y*7.)+.14*sin(u*69.+r.y*33.);
 float scattered=.43+.51*smoothstep(-.28,.33,tint);
 float lightWin=pow(win,1.85)*sideBeam*scattered;
 outgoingLight+=vec3(.362,.307,.22)*lightWin;`}
 float fres=${marble?'.132+.285*f':'.031+.125*f'};
 outgoingLight=(outgoingLight*zone+refl*gloss*fres*(.55+.45*zone))*${nm==='floor_4_woodlook'?'1.':'joint'};
 }`:''}
 }
 #include <opaque_fragment>`);
}


// Soft contact and cast shadows for the product planes and plinths.
// No other geometry is part of these decals. Front directions match the GLB.
function contactShop(){
 const p=[],uv=[],idx=[],a=[];
 function decal(x,y,z,w,h,t,opacity,fall=.45){
  const q=p.length/3;
  for(let [s,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   if(t===9)p.push(x+s*w/2,y+.0015,z-v*h/2);
   else p.push(x+s*w/2*Math.cos(t)+.0015*Math.sin(t),y+v*h/2,z-s*w/2*Math.sin(t)+.0015*Math.cos(t));
   uv.push(s,v);a.push(opacity,fall)
  }
  idx.push(q,q+1,q+2,q,q+2,q+3)
 }
 const Q=Math.PI/2;
 function foot(x,y,z,w,d,a=.63){decal(x,y,z,w,d,9,a,.49)}
 for(const {x,y,z,w,h,d,k,n,bot,top} of shopRecord){
  if(k==='pr_pack'){
   let width=n<13?.43:.54,height=n<13?.54:.80;
   let yy=y-(n<13?.076:.035);
   if(n<30)decal(x+.022,yy,n<13?.061:.601,width,height,0,.65);
   else if(n<=38)decal(9.691,yy,z+.027,width,height,-Q,.59);
   else decal(x+.02,yy,2.718,width,height,Math.PI,.59);
  }
  if(k==='pr_box'||(k==='pr_bag'&&n<13))foot(x,bot,z,w*1.28,d*1.11,.74);
  if(k==='pr_box'&&x>5.8&&x<6.26)decal(5.962,bot+.125,z,.392,.415,Q,.31);
  if(k==='pr_bag'&&n<13)decal(x,bot+.132,4.028,.378,.49,0,.6);
  if(k==='pr_s')foot(x,bot,z,w*1.06,d*1.4,.88);
  if(k==='colsock_item')decal(x+.012,y-.023,-4.704,.182,.328,0,.62);
  if(k==='pr_small')decal(x<1?.062:5.962,y-.032,z+.011,d+.07,h+.104,Q,.47);
  if(k==='pr_g'){
   if(n<211)decal(-8.098,y-.04,z,.232,h+.36,Q,.36);
   else if(n<=222)decal(x,y-.064,2.606,.227,h+.318,Math.PI,.39);
   else decal(-4.359,y-.047,z,.22,h+.33,-Q,.43)
  }
  if(k==='bk_item')foot(x,bot,z,.33,.22);
  if(k==='tw_head')foot(x,0,z,.76,.71);
  if(k==='j_shelf'&&n%5===0)foot(x,0,z,1.09,.589);
 }
 for(let i=0;i<4;i++)for(let j=0;j<6;j++)decal(-4.342,.499+i*.347,.684+j*.303,.317,.367,-Q,.57);
 for(let i=0;i<4;i++){
  decal(5.962,.432+.4*i,6.32,4.402,.247,Q,.50,.7);
  decal(4.437,.437+.4*i,4.024,3.31,.257,-Q,.67,.77)
 }
 foot(.83,0,3.316,.83,1.97);foot(.655,0,2.414,1.21,.74);
 foot(7.65,0,2,.824,.82);foot(7.625,0,1.48,.62,.614);
 foot(7.935,0,6.77,2.11,.85,.88);foot(7.96,0,6.02,2.033,.731,.54);
 foot(-2.575,0,1.376,.88,.83);foot(-1.9,0,-2.68,.86,1.88);
 foot(-1.91,0,-.716,.941,1.98);foot(-7.75,.227,-2.702,1.29,1.83);foot(-6.307,.227,-3.81,2.38,.69);foot(-6.21,0,-1.024,1.77,.62);
 const gg=new T.BufferGeometry();gg.setIndex(idx);
 for(const [k,t,n] of [['position',p,3],['uv',uv,2],['weight',a,2]])gg.setAttribute(k,new T.Float32BufferAttribute(t,n));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec2 st,wt;attribute vec2 weight;void main(){wt=weight;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st,wt;void main(){vec2 u=abs(st);float v=length(u*u);gl_FragColor=vec4(.012,.006,.004,wt.x*(1.-smoothstep(wt.y*wt.y,1.,v)));}`});
 const o=new T.Mesh(gg,mat);o.name='Тіні на поверхнях';o.renderOrder=1;scene.add(o)
}


// Concept objects in bay 4. Wall and shelf positions come directly from the GLB.
function detail4(){
 const ivory=0xe6e2d5,metal=0xadb2ad,black=0x212225,coal=0x363b3c,rust=0xe05e18,lime=0xbcbd31,sage=0x778063,stone=0xb5a289,blue=0x415663, gold=0xd49733;
 const colors=[rust,sage,stone,coal,gold,blue,ivory,lime],group=new T.Group();
 function mat(col,metal=0,rough=.64){
  const id=col+':'+metal+':'+rough;
  if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough,name:'equipment'}));return materials.get(id)
 }
 function sub(par,x,y,z,turn=0){let obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=turn;par.add(obj);return obj}
 function put(par,g,col,x,y,z,finish=0,rough=.66){let m=new T.Mesh(g,mat(col,finish,rough));m.position.set(x,y,z);par.add(m);return m}
 function box(par,col,x,y,z,w,h,d){return put(par,new T.BoxGeometry(w,h,d),col,x,y,z)}
 function rod(par,col,x,y,z,r,h,rb=r,steel=0){return put(par,new T.CylinderGeometry(r,rb,h,12),col,x,y,z,steel,.4)}
 function ball(par,col,x,y,z,w,h,d,steel=0){let m=put(par,new T.SphereGeometry(1,16,10),col,x,y,z,steel,.36);m.scale.set(w,h,d);return m}
 function path(par,col,pts,r,loop=false,steel=0,steps=20){
  const spline=new T.CatmullRomCurve3(pts.map(t=>V(...t)),loop);
  return put(par,new T.TubeGeometry(spline,steps,r,6,loop),col,0,0,0,steel,steel?.24:.68)
 }
 function hoop(par,col,x,y,z,w,h,r,angle=0,steel=0){
  let m=put(par,new T.TorusGeometry(w,r,6,24),col,x,y,z,steel,steel?.23:.7);
  m.scale.y=h/w;m.rotation.z=angle;return m
 }
 function hook(par,x,y,z,d){
  box(par,coal,x,y-.006,z,.032,.038,.014);
  path(par,metal,[[x,y,z+.003],[x,y,z+d-.012],[x,y+.012,z+d]],.0032,false,.5,6)
 }
 // Dark rounded heads, telescoping shafts, their ferrules and adjustable hand loops.
 const poles=sub(group,-.217,0,-.67,Math.PI/2);
 for(let i=0;i<14;i++){
  const a=sub(poles,(i+.69)*.13,.28,.073),col=[black,lime,rust,blue,stone,sage,black][i>>1];
  a.scale.y=[1,1.08,1,.97,1.06,1.03,1][i>>1];
  rod(a,black,0,.57,0,.008,1.11,.004);
  rod(a,col,0,.87,0,.0108,.52,.009);
  rod(a,metal,0,.44,0,.0065,.32,.005);
  for(let y of [.285,.59]){
   rod(a,black,0,y,0,.0125,.047);box(a,col,.008,y,.009,.012,.024,.014)
  }
  rod(a,black,0,.078,0,.03,.009,.021);rod(a,black,0,.017,0,.010,.037,.004);
  rod(a,black,0,1.10,0,.017,.135,.014);rod(a,i%4<2?black:0xac8661,0,1.23,.008,.022,.16,.018);
  ball(a,black,0,1.309,.014,.025,.028,.036);rod(a,col,0,1.148,.005,.021,.012);
  path(a,black,[[0,1.30,0],[.03,1.235,.016],[.033,1.104,.038],[.066,1.106,.04],[.063,1.26,.005],[.02,1.30,0]],.004);
  for(let y of [.39,1.036])hook(a,0,y,-.073,.094)
 }
 const left=sub(group,-.218,0,-2.67,Math.PI/2);
 // Climbing harnesses with padded waist belts, leg loops and an attachment ring.
 for(let i=0;i<3;i++){
  const a=sub(left,.29,1.922-i*.498,.085),col=[sage,rust,blue][i];
  hook(a,0,.048,-.085,.08);
  const belt=ball(a,col,0,0,0,.215,.06,.056);
  box(a,coal,0,.003,.042,.334,.035,.028);
  for(let s of [-1,1]){
   box(a,metal,.125*s,0,.063,.044,.046,.015);box(a,black,.125*s,0,.074,.026,.029,.009);
   path(a,black,[[.164*s,-.017,0],[.18*s,-.13,-.016],[.135*s,-.22,0],[.046*s,-.23,.048],[.021*s,-.055,.069]],.009);
   let lg=sub(a,.112*s,-.236,.044);lg.rotation.z=s*.31;lg.rotation.x=-.62;
   const band=put(lg,new T.CylinderGeometry(.086,.085,.06,28,1,true),col,0,0,0);
   band.scale.z=.82;const tr=rod(lg,coal,0,0,0,.087,.017);tr.scale.z=.83;
   path(a,coal,[[s*.18,.012,.003],[s*.235,-.057,.013],[s*.21,-.092,.013],[s*.155,-.022,.006]],.006);
  }
  hoop(a,black,0,-.068,.076,.022,.053,.0065);hoop(a,gold,0,-.057,.091,.018,.032,.004,.29,.62)
 }
 // Two coiled ropes. Every loop is a circular cross section in 3D.
 for(let i=0;i<2;i++){
  const a=sub(left,.81+i*.55,1.405,.085);
  hook(a,0,.422,-.085,.135);
  for(let j=0;j<15;j++){
   const u=.098+.011*(j%6),v=.35+.018*(j%5),dz=.012*(j%5);
   const pts=Array.from({length:14},(_,k)=>{let ang=tau*k/14;return [u*Math.sin(ang)+.011*Math.cos(3*ang+j),v*Math.cos(ang),dz+.012*Math.cos(ang+j)]});
   path(a,(j===4||j===10)?[0xf79b54,0xd4cd68][i]:[rust,0xaaa02f][i],pts,.0063,true,0,34)
  }
  box(a,black,0,.005,.032,.326,.074,.108);box(a,0xebe0ce,0,.006,.09,.094,.032,.001);
 }
 // Chalk bags on the first return.
 for(let r=0;r<3;r++)for(let j=0;j<4;j++){
  const a=sub(group,-.065+j*.226,1.73-r*.415,-4.445);
  hook(a,0,.176,-.084,.10);
  path(a,coal,[[-.042,.089,0],[0,.177,0],[.042,.089,0]],.004);
  rod(a,colors[(r*5+j)%8],0,-.005,0,.071,.147,.063);
  ball(a,colors[(r*5+j)%8],0,-.073,0,.063,.024,.063);
  rod(a,black,0,.076,0,.074,.024);
  let rim=hoop(a,coal,0,.089,0,.069,.069,.006);rim.rotation.x=Math.PI/2;
  box(a,black,0,-.008,.068,.035,.028,.003);box(a,ivory,0,-.003,.071,.023,.008,.002);
  path(a,coal,[[.046,.077,.051],[.068,.033,.033],[.069,-.039,.04]],.002)
 }
 // Carabiners, paired quickdraws and pulleys.
 function biner(par,x,y,z,col,rotation){
  const a=sub(par,x,y,z);a.rotation.z=rotation;
  path(a,col,[[.028,.013,0],[.03,.041,0],[.007,.054,0],[-.021,.048,0],[-.025,.022,0],[-.013,-.043,0],[.012,-.052,0],[.024,-.033,0]],.0054,false,.45);
  const latch=rod(a,metal,.026,-.011,0,.0058,.053,.005,.6);latch.rotation.z=-.09;
  rod(a,coal,.026,-.019,0,.0082,.022,.008,.28)
 }
 for(let j=0;j<6;j++)for(let r=0;r<4;r++){
  let a=sub(group,.918+j*.13,1.971-r*.319,-4.148);
  hook(a,0,0,-.061,.10);
  if(r<2)for(let f=0;f<3;f++)biner(a,.006*f,-.054,.02*f,[metal,gold,black,rust,blue,lime][(j+r)%6],-.24);
  else if(r===2){
   ball(a,j%2?rust:gold,0,-.05,0,.043,.06,.019,.5);
   ball(a,black,0,-.073,.018,.027,.027,.008);ball(a,metal,0,-.073,.026,.013,.013,.006,.6);
   hoop(a,black,0,-.028,.019,.012,.012,.004)
  }else{
   biner(a,0,-.053,.005,coal,.04);
   box(a,stone,0,-.158,.007,.023,.131,.012);box(a,black,0,-.17,.014,.005,.097,.004);
   biner(a,0,-.259,.008,j%2?rust:sage,3.24)
  }
 }
 for(let j=0;j<3;j++)for(let r=0;r<4;r++){
  let a=sub(group,1.8+j*.157,1.956-r*.375,-3.784);
  hook(a,0,0,-.079,.091);
  biner(a,0,-.052,.004,colors[(j+r)%7],.07);
  box(a,coal,0,-.15,0,.021,.12,.012);box(a,gold,0,-.144,.007,.004,.086,.003);
  biner(a,0,-.255,.008,metal,3.3)
 }
 // Shelf samples. Domed shells are open underneath, with a recessed rim, vents and chin straps.
 const shellColors=[ivory,0xd87921,0x797e5c,0x393f45,0xdddcd6,0xc5cb47,0x5f707b];
 for(let r=0;r<4;r++)for(let j=0;j<7;j++){
  const a=sub(group,2.452+j*.34,.515+r*.4,-3.425,-.27-.09*(j%3));
  const color=shellColors[(j+2*r)%7],shell=put(a,new T.SphereGeometry(1,28,16,0,tau,0,1.68),color,0,.056,0,0,.32);shell.scale.set(.113,.128,.135);
  const lip=put(a,new T.CylinderGeometry(.113,.103,.028,28,1,true),black,0,.030,0);lip.scale.z=1.19;
  const edge=put(a,new T.CylinderGeometry(.113,.111,.012,28),color,0,.047,.003);edge.scale.z=1.23;
  for(let s of [-1,1]){
   for(let k=0;k<3;k++){
    const angle=.78+.58*k,z=.135*.883*Math.cos(angle),x=.113*.883*Math.sin(angle)*s;
    const vent=ball(a,black,x,.115,z,.028,.010,.0026);vent.rotation.order='YXZ';vent.rotation.y=angle*s;vent.rotation.x=-.49
   }
   const upper=ball(a,coal,s*.036,.157,.059,.010,.003,.031);upper.rotation.z=-s*.4;upper.rotation.x=.43;
   path(a,black,[[s*.098,.041,.033],[s*.07,.009,.086],[s*.015,.007,.104],[s*.029,.024,.063]],.004);
  }
  box(a,coal,0,.078,.132,.027,.012,.002);box(a,metal,0,.078,.135,.012,.004,.001)
 }
 group.updateMatrixWorld(true);group.traverse(o=>{if(o.isMesh){collect(o.geometry,o.material,o.matrixWorld);o.geometry.dispose()}});
}


const starts=[
 [2.89,5.26,1.39,2.68],[3.58,3.34,.645,2.45],[8.67,3.10,7.58,.78],[9.072,7.851,7.67,5.07],
 [1.317,-1.030,.57,-3.97],[-1.25,-.47,-3.38,-3.86],[-1.655,8.235,-6.21,4.26],[-6.22,1.64,-6.33,-2.93]];
const viewsShop=[
 [[.64,4.631,3.21,5.667],[2.68,5.32,-.58,5.02]],
 [[1.49,2.87,3.49,.352],[2.98,1.22,.37,2.09]],
 [[6.76,1.31,9.28,1.96],[8.77,2.018,6.17,3.19]],
 [[8.92,5.312,6.07,6.13],[6.77,5.18,9.54,6.96]],
 [[2.72,-1.94,3.67,-3.59],[1.94,-2.65,-.36,-3.04]],
 [[-2.84,-3.90,-1.86,.92],[-1.01,2.48,-2.51,1.29]],
 [[-7.438,8.18,-3.14,6.13],[-1,5.15,-1.973,5.365]],
 [[-6.74,-1.74,-6.06,-3.98],[-6.3,.118,-4.375,1.58]]];
const marksShop=[
 ['До каси','Фасад','До Д6'],['Каса','Аксесуари','JYSK'],['Походи','Місто','Дрібниці'],['Кемпінг','Посуд','Спальники'],
 ['Скелі','Каски','Страховка'],['Взуття','Лава','Аксесуари'],['Ракурс 06','Ракурс 07','Від Д6'],['Примірочні','Лаунж','Шапки']];
let longCamping=false;
function changeCamp(){
 longCamping=!longCamping;for(let o of altCamping)o.visible=longCamping;for(let o of stdCamping)o.visible=!longCamping;
 $('variant').textContent=longCamping?'Повернути полиці':'На повну довжину';
 dirty=true;inform(longCamping?'№3 · Схема Яни, с. 7. Полиці на цій ділянці тимчасово приховано.':'№3 · 3D від 17.12. Полиці зі спальниками в чохлах.')
}
const player={x:0,z:0,y:1.60,angle:0,pitch:-.11},inputs=new Set(),joy={x:0,y:0},map=$('map').getContext('2d'),tolerance=.245;
let dirty=true,last=0,hideStatus,oldPos=4,first=true,firstMove=false;
const floorNums={'floor_т':0,'floor_№1':1,'floor_№2':2,'floor_№3':3,'floor_№4':4,'floor_№5':5,'floor_№6':6,'floor_№7':7};
function inside(x,z,a,b,c){
 const edge=(l,r)=>(r[0]-l[0])*(z-l[1])-(r[1]-l[1])*(x-l[0]);
 let u=edge(a,b),v=edge(b,c),w=edge(c,a);
 return (u>=-1e-7&&v>=-1e-7&&w>=-1e-7)||(u<=1e-7&&v<=1e-7&&w<=1e-7);
}
let mannequinsOn=true;
$('man6').onclick=()=>{
 if(!mannequinsOn&&block.some(r=>r[4]==='display6'&&Math.hypot(player.x-clamp(player.x,r[0],r[2]),player.z-clamp(player.z,r[1],r[3]))<tolerance))go(6);
 mannequinsOn=!mannequinsOn;
 for(const item of group6.children)if(item.name.startsWith('Капсула · '))item.visible=mannequinsOn;
 $('man6').textContent=mannequinsOn?'Сховати манекени':'Показати манекени';
 planBase();dirty=true;menu(false);
};
function ground(x,z){
 for(const {rect:r,tr} of floors){
  if(x<r[0]||x>r[2]||z<r[1]||z>r[3])continue;
  if(tr.some(t=>inside(x,z,...t)))return r[4]
 }
 return '';
}
function hit(x,z){
 if(!ground(x,z))return 'border';
 for(const r of block){if(!mannequinsOn&&r[4]==='display6')continue;
  let dx=x-clamp(x,r[0],r[2]),dz=z-clamp(z,r[1],r[3]);
  if(dx*dx+dz*dz<tolerance*tolerance)return r[4]
 }
 return ''
}
function eyeLevel(x,z){return 1.6+(z<-1.162&&x<-4.276?.227:z<-.862&&x<-5.6&&x>-6.8?.113:0)}
function pin(i){
 $('season').hidden=i!==1;
 $('season').setAttribute('aria-pressed',String(i===1&&shot6===8));
 $('season').title='Навпроти каси · біля скляного входу';
 current=i;$('num').textContent=i?('0'+i):'Т';$('label').textContent=names[i];
 $('thumb').src=photos[photoIndex()];
 for(let [idx,j] of [6,7,0].entries()){
 $('shot'+j).setAttribute('aria-pressed',String(shot6===j));$('shot'+j).textContent=marksShop[i][idx]
 }
 $('variant').hidden=i!==3;
 document.querySelectorAll('#menu button:not(#man6)').forEach((b,k)=>b.setAttribute('aria-current',String(k===i)))
}
function inform(s){
 const m=$('msg');m.textContent=s;m.hidden=false;clearTimeout(hideStatus);
 hideStatus=setTimeout(()=>m.hidden=true,2600)
}
function menu(open){if(open||!$('menu').hidden)stopKeys();$('menu').hidden=!open;$('jump').setAttribute('aria-expanded',String(open))}
function go(i,preset=6){shot6=preset;
 menu(false);if(i!==1&&preset===8)shot6=preset=6;let [x,z,a,b]=preset===8?[1.508,3.132,4.294,5.075]:preset===6?starts[i]:viewsShop[i][preset===7?0:1];let why=hit(x,z);
 if(why){
  let alt=false;for(let r=.05;r<1.5&&!alt;r+=.05)for(let j=0;j<16;j++){
   let q=x+r*Math.cos(j*tau/16),s=z+r*Math.sin(j*tau/16);
   if(!hit(q,s)&&floorNums[ground(q,s)]===i){x=q;z=s;alt=true;break}
  }
 }
 Object.assign(player,{x,z,y:eyeLevel(x,z),angle:Math.atan2(x-a,z-b),pitch:i===6?(shot6===0?-.084:shot6===6?-.184:-.147):i===4?-.116:i===2?-.196:i===3?-.212:i===1?(shot6===8?-.117:-.14):i===5?-.149:-.127});
 pin(i);dirty=true;$('msg').hidden=true;
 if(!first)view.focus({preventScroll:true});first=false
}
$('season').onclick=()=>go(1,8);
for(let k of [6,7,0])$('shot'+k).onclick=()=>go(current,k);
$('variant').onclick=()=>{if(shot6!==0)go(3,0);changeCamp()};
function move(dx,dz){
 let stuck='';
 for(const [px,pz] of [[dx,0],[0,dz]]){
  if(Math.abs(px)+Math.abs(pz)<1e-6)continue;
  const nx=player.x+px,nz=player.z+pz,k=hit(nx,nz);
  if(!k){player.x=nx;player.z=nz}else stuck=k
 }
 if(player.x>-5.12&&player.x<-3.55&&player.z>-.83&&player.z<.84)inform('№7 ↔ №5 · через модуль 7D у 3D залишається 541 мм. Потрібен обмір.');
 else if(player.x<-4.84&&player.x>-6.66&&player.z>2.51&&player.z<3.06)inform('№6 ↔ №7 · проєктний прохід у 3D. Демонтаж не погоджено.');
 else if(player.x>-.85&&player.x<.26&&player.z>4.47&&player.z<5.57)inform('Д6 · поріг умовний. Хід стулки у пробі не враховано.');
 else if(stuck==='stairs'||stuck==='unknown')inform('Сходи та необміряний кут. Рух обмежено.');
 else if(stuck&&['j_shelf','p6_keep','rw_plinth','k_tray','col5'].includes(stuck))inform('Перешкода в моделі. Потрібен контрольний замір.');
 if(player.x<-5.25&&player.x>-6.34&&player.z>3.58&&player.z<7.42&&stuck)inform('Чотири короткі стійки · штанги накладаються на 160 мм у кожному стику.');
 const area=floorNums[ground(player.x,player.z)];
 if(area!==undefined&&area!==current){shot6=6;pin(area)}
}
const mini=document.createElement('canvas');mini.width=576;mini.height=464;
const ux=x=>274+28.5*x,uz=z=>190+28.5*z;
function planBase(){
 let c=mini.getContext('2d');c.fillStyle='#68736a';
 for(const {tr} of floors)for(const tri of tr){
  c.beginPath();for(let [x,z] of tri)c.lineTo(ux(x),uz(z));c.closePath();c.fill();c.lineWidth=1;c.strokeStyle='#68736a';c.stroke()
 }
 for(const r of block){if(!mannequinsOn&&r[4]==='display6')continue;c.fillStyle=walls.includes(r)?'#f0f3ec':'#29392f';c.fillRect(ux(r[0]),uz(r[1]),max(2,(r[2]-r[0])*28.5),max(2,(r[3]-r[1])*28.5))}
 c.fillStyle='#eef0e7';c.font='bold 25px Arial';c.textAlign='center';c.textBaseline='middle';
 for(let [k,x,z] of [[1,2.42,1.37],[2,8.36,1.58],[3,7.76,5.46],[4,1.49,-2.52],[5,-2.96,0],[6,-6.99,5.65],[7,-6.27,.19]])c.fillText(k,ux(x),uz(z))
}
function drawMap(){
 map.clearRect(0,0,576,464);map.drawImage(mini,0,0);
 map.save();map.translate(ux(player.x),uz(player.z));map.rotate(-player.angle);
 const fade=map.createLinearGradient(0,0,0,-96);fade.addColorStop(0,'#c0fc6ce6');fade.addColorStop(1,'#c0fc6c00');
 map.fillStyle=fade;map.beginPath();map.moveTo(0,0);map.lineTo(-72,-92);map.lineTo(72,-92);map.closePath();map.fill();
 map.beginPath();map.fillStyle='#beff70';map.arc(0,0,13,0,tau);map.fill();map.lineWidth=4;map.strokeStyle='#1b2617';map.stroke();map.restore()
}
function stopKeys(){
 pressedAt=0;inputs.clear();joy.x=joy.y=0;$('stick').querySelector('b').style.transform=''
}
for(let i=0;i<8;i++){
 const b=document.createElement('button');b.innerHTML='<i>'+(i?'0'+i:'Т')+'</i>'+names[i];b.onclick=()=>go(i);$('menu').insertBefore(b,$('menu').querySelector('p'))
}
$('jump').onclick=$('mapbtn').onclick=()=>menu($('menu').hidden);
addEventListener('keydown',e=>{
 if(!e.repeat&&e.code==='Escape'){menu(false);document.body.classList.remove('clean');return}
 if(e.code==='KeyH'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){menu(false);document.body.classList.toggle('clean');return}
 if(e.code==='KeyR'&&!e.repeat){go(current,shot6);return}
 if(!e.repeat&&/^Digit[0-7]$/.test(e.code)){go(+e.code.slice(-1));return}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowDown','ArrowUp','ArrowRight','ArrowLeft','KeyQ','KeyE'].includes(e.code)&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();if(!$('menu').hidden)menu(false);
  if(!e.repeat)pressedAt=performance.now();inputs.add(e.code)
 }
});
addEventListener('keyup',e=>{if(inputs.has(e.code))releaseStep6();inputs.delete(e.code)});addEventListener('blur',stopKeys);
document.addEventListener('visibilitychange',()=>{last=0;stopKeys()});
$('reference').addEventListener('click',()=>menu(false));
let drag=null,stickPointer=null;
view.onpointerdown=e=>{
 menu(false);view.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
};
view.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const v=2.42/max(440,min(innerHeight,innerWidth));
 player.angle-=(e.clientX-drag.x)*v;
 player.pitch=clamp(player.pitch-(e.clientY-drag.y)*v,-1.21,1.16);
 drag.x=e.clientX;drag.y=e.clientY;dirty=true
};
view.onlostpointercapture=view.onpointercancel=()=>drag=null;
const stick=$('stick');
for(let k=0;k<4;k++){let el=document.createElement('button');el.setAttribute('tabindex','-1');el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24"><path d="m6 15 6-7 6 7"/></svg>';stick.insertBefore(el,stick.querySelector('b'))}
function updateStick(e){
 if(stickPointer!==e.pointerId)return;const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5,f=max(29,Math.hypot(x,y));
 joy.x=x/f;joy.y=y/f;stick.querySelector('b').style.transform='translate('+joy.x*30+'px,'+joy.y*30+'px)'
}
stick.onpointerdown=e=>{menu(false);pressedAt=performance.now();stickPointer=e.pointerId;stick.setPointerCapture(stickPointer);updateStick(e)};
stick.onpointermove=updateStick;stick.onlostpointercapture=stick.onpointercancel=()=>{releaseStep6();stickPointer=null;stopKeys()};
let settle6=0,pressedAt=0;
function moveStep6(dt){
 const pressed=(...keys)=>+keys.some(k=>inputs.has(k));
 let sx=pressed('KeyD')-pressed('KeyA')+joy.x,sz=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-joy.y;
 const turn=pressed('ArrowLeft','KeyQ')-pressed('ArrowRight','KeyE');
 if(!turn&&!sx&&!sz)return false;
 player.angle+=turn*dt*1.55;const a=player.angle;
 let len=max(1,Math.hypot(sx,sz)),fac=dt*1.24/len;
 const dx=(sx*Math.cos(a)-sz*Math.sin(a))*fac,dz=(-sz*Math.cos(a)-sx*Math.sin(a))*fac;
 const steps=Math.ceil(Math.hypot(dx,dz)/.043);
 for(let i=0;i<steps;i++)move(dx/steps,dz/steps);
 dirty=true;pressedAt=performance.now();return true
}
function releaseStep6(){
 if(pressedAt&&$('photo').hidden&&$('menu').hidden)moveStep6(clamp(.001*(performance.now()-pressedAt),.005,.19));
 pressedAt=0
}
function lod6(quick){
 for(let i=0;i<2;i++)for(const o of layers6[i])o.visible=(i===+quick)
}
function cycle(time){
 const dt=last?min((time-last)*.001,.075):.016;last=time;
 if(!time)planBase();
 if(!document.hidden&&$('photo').hidden&&$('menu').hidden){
  const active=tourStep(dt)||moveStep6(dt)||!!drag||!!stickPointer;
  if(!active&&settle6&&time>=settle6){dirty=true;settle6=0}
  const ty=eyeLevel(player.x,player.z);if(Math.abs(ty-player.y)>.0005){player.y+=(ty-player.y)*(1-Math.exp(-dt*10));dirty=true}
  if(dirty){
   camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.angle,0);
   camera.position.set(player.x,player.y,player.z);camera.updateMatrixWorld();
   const dst=active?quickTarget:renderTarget;
   if(active)settle6=time+115;
   const clothNear=player.x<5.38;
   group6.visible=clothNear;
   lod6(true);shine6();if(!active&&player.x<1.13)lod6(false);
   frame.uniforms.src.value=dst.texture;frame.uniforms.dep.value=dst.depthTexture;
   frame.uniforms.px.value.set(1/dst.width,1/dst.height);
   renderer.setRenderTarget(dst);renderer.render(scene,camera);
   renderer.setRenderTarget(null);renderer.render(screen,quad);drawMap();dirty=false
  }
 }
 requestAnimationFrame(cycle)
}

// Optional continuous tour. The track follows the free-space grid, with no teleports between rooms.
const stops=[{"k":0,"point":[2.89,5.26],"yaw":0.5266272714337508,"pitch":-0.127,"path":[]},{"k":3,"point":[3.58,3.34],"yaw":1.276372645332127,"pitch":-0.14,"path":[[2.89,5.26],[3.58,3.34]]},{"k":24,"point":[1.508,3.132],"yaw":-2.179785721211751,"pitch":-0.117,"path":[[3.58,3.34],[1.508,3.132]]},{"k":7,"point":[6.76,1.31],"yaw":-1.82323058337046,"pitch":-0.196,"path":[[1.508,3.132],[3.92,1.68],[6.76,1.44],[6.76,1.31]]},{"k":11,"point":[6.77,5.18],"yaw":-2.141951324878724,"pitch":-0.212,"path":[[6.76,1.31],[6.77,5.18]]},{"k":9,"point":[9.072,7.851],"yaw":0.46695029659039405,"pitch":-0.212,"path":[[6.77,5.18],[6.68,7.28],[7.96,7.8],[9.072,7.851]]},{"k":6,"point":[8.24573593128807,2.6757359312880715],"yaw":0.33772161272549317,"pitch":-0.196,"path":[[9.072,7.851],[9.16,7.08],[9.16,6.48],[9.120000000000001,6.16],[7.4,3.84],[7.76,2.64],[8.24573593128807,2.6757359312880715]]},{"k":4,"point":[1.49,2.87],"yaw":-0.671244113348746,"pitch":-0.14,"path":[[8.24573593128807,2.6757359312880715],[6.68,2.4],[6,1.68],[1.92,2.08],[1.49,2.87]]},{"k":12,"point":[1.317,-1.03],"yaw":0.2488164950878861,"pitch":-0.116,"path":[[1.49,2.87],[1.36,1.08],[0.84,0.2],[0.84,-0.68],[0.92,-1.08],[1.317,-1.03]]},{"k":5,"point":[2.98,1.22],"yaw":1.8925468811915387,"pitch":-0.14,"path":[[1.317,-1.03],[0.84,-1.04],[0.84,0.04],[1,0.96],[2.98,1.22]]},{"k":17,"point":[-1.01,2.48],"yaw":0.9001336653864705,"pitch":-0.149,"path":[[2.98,1.22],[-0.56,1.32],[-1.08,2.24],[-1.01,2.48]]},{"k":20,"point":[-1,5.15],"yaw":1.788267929167875,"pitch":-0.084,"path":[[-1.01,2.48],[-1.4000000000000001,2.24],[-1.8800000000000001,2.32],[-2.24,2.32],[-2.8000000000000003,3.08],[-2.4,5.08],[-1,5.15]]},{"k":18,"point":[-1.655,8.235],"yaw":0.8532889748109248,"pitch":-0.184,"path":[[-1,5.15],[-1.48,5.72],[-1.32,6.48],[-1.32,6.6000000000000005],[-1.36,6.84],[-1.52,6.92],[-1.84,7.5200000000000005],[-1.655,8.235]]},{"k":19,"point":[-7.438,8.18],"yaw":-1.12574510845486,"pitch":-0.147,"path":[[-1.655,8.235],[-3.44,7.4],[-7.438,8.18]]},{"k":21,"point":[-6.22,1.64],"yaw":0.024065375046670157,"pitch":-0.127,"path":[[-7.438,8.18],[-6.08,2.04],[-6.22,1.64]]},{"k":22,"point":[-6.74,-1.74],"yaw":-0.29473010520937765,"pitch":-0.127,"path":[[-6.22,1.64],[-6.74,-1.74]]},{"k":15,"point":[-1.25,-0.47],"yaw":0.5609821543603027,"pitch":-0.149,"path":[[-6.74,-1.74],[-4.96,0.28],[-4.28,0.16],[-3.04,0.2],[-2.2,0.32],[-1.76,0.32],[-1.12,0.32],[-1.25,-0.47]]},{"k":3,"point":[3.58,3.34],"yaw":1.276372645332127,"pitch":-0.14,"path":[[-1.25,-0.47],[-0.64,1.16],[3.3200000000000003,1.56],[3.58,3.34]]}];
for(let q of stops){
 q.length=0;q.ds=q.path.map((p,j)=>{if(j)q.length+=Math.hypot(p[0]-q.path[j-1][0],p[1]-q.path[j-1][1]);return q.length})
}
let touring=false,guideIndex=0,travelled=0,dwell=0,aimed=false;
function locateStop(q,d){
 if(d<=0)return q.path[0];
 if(d>=q.length)return q.point;
 let i=1;while(q.ds[i]<d)i++;
 let u=(d-q.ds[i-1])/(q.ds[i]-q.ds[i-1]);
 return q.path[i].map((v,j)=>v*u+q.path[i-1][j]*(1-u))
}
function endTour(){
 if(!touring)return;
 touring=false;
 $('tour').setAttribute('aria-pressed','false');$('tourText').textContent='Автотур';
 dirty=true
}
function beginTour(){
 if(touring){endTour();return}
 stopKeys();go(0);touring=true;guideIndex=0;travelled=0;dwell=1.35;aimed=false;
 $('tour').setAttribute('aria-pressed','true');$('tourText').textContent='Стоп';
 dirty=true
}
$('tour').onclick=beginTour;
function tourStep(dt){
 if(!touring)return false;
 let from=stops[guideIndex],to=stops[guideIndex+1];
 function turnTo(yaw,pitch,rate=3.9){
  let da=Math.atan2(Math.sin(yaw-player.angle),Math.cos(yaw-player.angle));
  let t=1-Math.exp(-dt*rate);
  player.angle+=clamp(da*t,-dt*1.79,dt*1.79);
  player.pitch+=(pitch-player.pitch)*t;
  return Math.abs(da)
 }
 if(dwell>0){
  const da=turnTo(from.yaw,from.pitch,4.15);
  if(da<.15)dwell-=dt;
  dirty=true;return true
 }
 if(!to){endTour();inform('Маршрут завершено · каса в залі №1');return false}
 let a=locateStop(to,travelled),b=locateStop(to,travelled+.74);
 let yaw=Math.atan2(a[0]-b[0],a[1]-b[1]);
 let da=turnTo(yaw,-.145);
 if(da<.35)aimed=true;
 if(!aimed){dirty=true;return true}
 const speed=1.24*(.49+.51*clamp(1-da/1.45,0,1))*Math.min(1,.46+Math.min(travelled,to.length-travelled)*1.3);
 travelled=Math.min(to.length,travelled+speed*dt);
 let [x,z]=locateStop(to,travelled);
 if(hit(x,z)){endTour();inform('Рух обмежено обладнанням. Можна продовжити вручну.');return false}
 player.x=x;player.z=z;
 move(0,0);
 if(travelled>=to.length-.00001){
   guideIndex++;travelled=0;aimed=false;dwell=to.k===24?3.2:1.75;shot6=to.k===24?8:[6,7,0][to.k%3];pin(to.k===24?1:Math.floor(to.k/3))
 }
 dirty=true;return true
}
addEventListener('keydown',e=>{
 if(e.code==='KeyT'&&$('photo').hidden&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat){beginTour();return}
 if(!['KeyH','ShiftLeft','ShiftRight'].includes(e.code))endTour()
},true);
addEventListener('pointerdown',e=>{if(!e.target.closest('#tour'))endTour()},true);
addEventListener('blur',endTour)


async function start(){
 prepare();initLight6();
 const [g]=await Promise.all([new GLTFLoader().loadAsync('../3d/new.glb'),init6()]);build(g);
 resize();addEventListener('resize',()=>{resize();dirty=true});go(1);
 cycle(0);
 sceneLoaded(choice=>{
  if(choice==='tour')beginTour();
  else if(choice==='season')go(1,8);
  else go(1);
  view.focus({preventScroll:true});
 });
}
start().catch(e=>{console.error(e);non3D()});
