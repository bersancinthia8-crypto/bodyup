// Palco 3D do BodyUp: um único canvas WebGL que se move entre as telas.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {V,std,loadBody,outfit,Athlete,expand,blend} from './athlete.js';
import {SETS,setOf,dumbbell,ik,dust,box,cyl,mesh,floor,beam} from './sets.js';
import {EX} from './exercises.js';
import {FOODS} from './data.js';
const {lerp,clamp,smoothstep:ss}=THREE.MathUtils,PI=Math.PI;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,BG='#080A0C';
const st=o=>({...expand({ua:[.2,-1,0],fa:[.12,-1,.2],ha:[.03,-1,.15],th:[.11,-1,.04],sh:[.05,-1,-.05]}),...expand(o)}),sn=(t,f,p=0)=>Math.sin(t*f+p);
export const sportName=k=>setOf(k);

/* ---------- estúdio neutro, usado pelo corpo, pelo técnico e pela garrafa ---------- */
const studio=(c='#efffcf',a=.13)=>{const G=new THREE.Group(),f=floor('float n=fb(vW*2.);vec3 k=mix(vec3(.05,.056,.064),vec3(.08,.088,.1),n);float r=length(vW.xz);k*=mix(1.5,.55,smoothstep(.3,2.6,r));diffuseColor.rgb=k*.34;',{roughness:.8});G.add(f,beam(-1.3,3.6,-1.3,0,.1,1.35,c,a));return G};
const drop=o=>o.traverse(x=>{x.geometry?.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m?.dispose?.())});

/* ---------- esporte ---------- */
async function makeSport(o){const sex=o.sex||'m',B=await loadBody(sex),root=new THREE.Group(),G=new THREE.Group(),xs=[],mk=(k,x={})=>{const kit=outfit(k,sex,x.ac||o.ac||'#C1FF00',x.bs||o.bs||'#16191D',o.young);if(x.belt)kit.belt=x.belt;const a=new Athlete(B,sex,kit,x.tone??o.tone??1);xs.push(a);return a};
  const A=mk(o.sport==='descanso'?'musculacao':o.sport);if(o.young)A.root.scale.setScalar(o.young==='c'?.8:.94);root.add(A.root,G);const r=SETS[setOf(o.sport)]({G,A,mk,k:o.sport}),S={root,A,r,f:V(),cam:{...r.cam},bg:r.bg,fog:r.fog,key:r.key};let first=true;
  S.update=(t,dt)=>{r.update(t,dt);xs.forEach(a=>a.live(t,dt));const h=A.at('hips'),k=first?1:1-Math.exp(-dt*3.2);if(r.follow){S.f.x+=(h.x-S.f.x)*k;S.f.z+=(h.z-S.f.z)*k}else S.f.set(r.cx||0,0,r.cz||0);first=false};return S}

/* ---------- pessoa: anatomia, demonstração de exercícios e BodyView ---------- */
async function makeHuman(o){const sex=o.sex||'m',B=await loadBody(sex),root=new THREE.Group(),kit=outfit(o.look==='treino'?'musculacao':'anatomia',sex,o.ac||'#C1FF00',o.bs||'#16191D',o.young),A=new Athlete(B,sex,kit,o.tone??1);root.add(A.root,studio());const H={root,A,cam:{h:2.1,y:.9,yaw:.35,pitch:.03},f:V(),db:[]};
  if(o.young)A.root.scale.setScalar(o.young==='c'?.8:.94);
  if(o.look==='anatomia'){A.anatomy(true);H.anat=1}
  if(o.look==='figura'){A.skin.material=std({color:'#A9E800',roughness:.42,clearcoat:.5,clearcoatRoughness:.35,emissive:'#4c6b00',emissiveIntensity:.22});A.eyes.forEach(e=>e.visible=false);if(A.tail)A.tail.visible=false;A.cl.slice(kit.cloth.length).forEach(m=>m.visible=false)}
  for(const s of'LR'){const d=dumbbell(1.05),r=A.rig,p=r.rest['ha'+s].clone().multiplyScalar(.078).addScaledVector(A.pal(s),.024);d.position.copy(p);d.quaternion.setFromUnitVectors(V(0,0,1),r.kn[s].clone().normalize());d.traverse(x=>{x.castShadow=true});r.b['ha'+s].add(d);d.visible=false;H.db.push(d)}
  let k0=null,a0=null,fr=null;
  H.frame=(ex,u)=>{const E=EX[ex];if(k0!==ex){k0=ex;fr=E.f.map(f=>{const p={th:[.11,-1,.04],...f};if(E.db)p.bar=E.dbx?[1,0,0]:[0,0,1];return expand(p)});const an=E.a||'ftL';A.pose(fr[0]);a0=A.root.worldToLocal(A.at(an));H.db.forEach(d=>d.visible=!!E.db);A.fist(E.db?.92:0)}
    const n=fr.length-1,x=clamp(u,0,1)*n,i=Math.min(n-1,x|0);A.pose(blend(fr[i],fr[i+1],ss(x-i,0,1)),{anchor:E.a||'ftL',at:a0})};
  H.stand=t=>A.pose(st({chest:[.012*sn(t,1.9),0,0],spine:[0,.02*sn(t,.7),0],ua:[.3,-1,-.02],fa:[.16,-1,.16],head:[0,.05*sn(t,.5),0]}));
  H.stand(0);H.update=(t,dt)=>A.live(t,dt);H.body=(c,k)=>{A.body(c,k);if(o.look==='figura'){const b=k/(c/100)**2,g=1+clamp((b-22)*.011,-.08,.2);A.inf[0]*=1.3;A.inf[1]*=1.3;A.root.scale.x*=g;A.root.scale.z*=g}};
  H.focus=m=>{if(!m)return null;const s=A.spot(m),e=B.D;return{p:A.root.localToWorld(s.p.clone()),yaw:s.yaw}};
  H.pick=ray=>{A.skin.computeBoundingSphere();const h=ray.intersectObject(A.skin,false)[0];return h?A.muscleAt(h.face):null};return H}

/* ---------- Flash AI, o técnico ---------- */
// cada estado: pose por tempo, expressão e objeto na mão
export const COACH={
  parado:{p:t=>st({ua:[.26,-1,-.04],fa:[.14,-1,.18],hips:[0,.03*sn(t,.6),.012*sn(t,.6)],head:[.01*sn(t,1.1),.07*sn(t,.45),0]}),smile:.35},
  oi:{p:t=>st({uaR:[-.78,-.28,.3],faR:[-.16+.26*sn(t,7),1,.3],haR:[-.1+.42*sn(t,7),1,.15],head:[0,-.05,.05]}),smile:1,brow:.5},
  ouvindo:{p:t=>st({ua:[.24,-1,.06],faL:[-.55,.06,.9],uaR:[-.42,-1,.34],faR:[.42,1,.42],haR:[.2,1,.1],head:[.07,.1,.1+.015*sn(t,1.4)],spine:[.06,0,0]}),smile:.4,brow:.6},
  pensando:{p:t=>st({uaR:[-.28,-1,.42],faR:[.4,.96,.36],haR:[.3,.8,.0],uaL:[.3,-1,.26],faL:[-1,.12,.42],haL:[-1,.1,.1],head:[-.05+.02*sn(t,.8),.16,.07]}),brow:-.3},
  falando:{p:t=>st({ua:[.32,-1,.2],faL:[.34+.14*sn(t,2.3),.1+.2*sn(t,3.1),1],faR:[-.34+.12*sn(t,2.7,1),.0+.22*sn(t,2.1,2),1],ha:[.1,.25,1],head:[.03*sn(t,2.6),.08*sn(t,1.1),.03*sn(t,1.7)]}),talk:1,smile:.5,brow:.3},
  explicando:{p:t=>st({uaL:[.62,-.62,.42],faL:[.5,.62+.1*sn(t,2.4),.7],haL:[.7,.6,.4],uaR:[-.26,-1,.1],faR:[.28,-.2,1],head:[0,.16,.03]}),talk:.8,smile:.5,brow:.4},
  comemorando:{p:t=>st({ua:[.62,.86+.08*sn(t,8),.08],fa:[.1,1,.12],ha:[0,1,0],head:[-.14,0,0],spine:[-.06,0,0]}),jump:.11,smile:1,brow:.7,mouth:.7,fist:.9},
  treinando:{p:t=>{const u=.5-.5*Math.cos(t*2.3);return st({ua:[.14,-1,.02+.1*u],fa:[.1,-1+1.85*u,.14+.62*Math.sin(u*PI)+.3*u],bar:[1,0,0]})},db:1,brow:-.25,fist:.92},
  alongando:{p:t=>{const u=sn(t,.9);return st({ua:[.34,1,.02],fa:[-.26,1,.02],ha:[0,1,0],spine:[0,0,.16*u],chest:[0,0,.18*u],th:[.2,-1,.02],sh:[.08,-1,-.03]})},smile:.4,lid:.35},
  surpreso:{p:t=>st({ua:[.42,-.9,.22],fa:[.18,.8,.75],ha:[.3,1,.2],head:[-.08,0,0],spine:[-.05,0,0]}),brow:1,mouth:1,lid:-.1},
  descansando:{sit:1,p:t=>st({hips:[.2,0,0],spine:[.14+.012*sn(t,1.2),0,0],neck:[.05,0,0],th:[.3,-.16,1],sh:[.06,-1,.02],ua:[.34,-.8,.62],fa:[-.36,-.3,.8],ha:[-.3,-.5,.7],head:[.04+.02*sn(t,.6),.1*sn(t,.35),0]}),lid:.4,smile:.4},
  agua:{p:t=>st({uaR:[-.46,-.72,.56],faR:[.32,.86,.42],haR:[.7,.5,.1],head:[-.16,-.04,0],ua2:0}),garrafa:1,fist2:.8,lid:.5}
};
const ALIAS={conversando:'falando',halteres:'treinando',cozinhando:'explicando',medalha:'comemorando',chama:'comemorando'};
async function makeCoach(o){const B=await loadBody('m'),root=new THREE.Group(),A=new Athlete(B,'m',outfit('musculacao','m',o.ac,o.bs),2),bench=box(.52,.42,.42,std({color:'#20262b',roughness:.75}),0,.21,-.08),bar=box(.5,.02,.4,std({color:o.ac,roughness:.5}),0,.43,-.08);bench.add(bar);bar.position.set(0,.215,0);root.add(A.root,studio(),bench);bench.visible=false;
  const C={root,A,cam:{h:2.15,y:.92,yaw:-.18,pitch:.02},f:V(),state:'parado',db:[],look:[0,0]},bt=new THREE.Group(),bm=std({color:'#6fd0ff',roughness:.12,clearcoat:1,transparent:true,opacity:.8});bt.add(cyl(.034,.17,bm,0,0,0),cyl(.02,.03,std({color:'#C1FF00'}),0,.1,0));
  for(const s of'LR'){const d=dumbbell(1.05),r=A.rig,p=r.rest['ha'+s].clone().multiplyScalar(.078).addScaledVector(A.pal(s),.024),q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),r.kn[s].clone().normalize());d.position.copy(p);d.quaternion.copy(q);r.b['ha'+s].add(d);d.visible=false;C.db.push(d);if(s==='R'){bt.position.copy(p);bt.quaternion.setFromUnitVectors(V(0,1,0),r.kn[s].clone().normalize());r.b.haR.add(bt)}}bt.visible=false;
  let from=null,mix=1,now=null,fv=0,mo={brow:0,mouth:0,smile:.3,lid:.12};
  C.set=n=>{n=ALIAS[n]||n;if(!COACH[n])n='parado';if(n===C.state&&now)return;from=now;mix=0;C.state=n;const S=COACH[n];C.db.forEach(d=>d.visible=!!S.db);bt.visible=!!S.garrafa;bench.visible=!!S.sit};
  C.skin=(ac,bs)=>{A.wear(outfit('musculacao','m',ac,bs));bar.material.color.set(ac);now=null};
  C.update=(t,dt)=>{const S=COACH[C.state],T=calm?.9:t;let p=S.p(T);if(from&&mix<1){mix=calm?1:Math.min(1,mix+dt*2.6);p=blend(from,p,1-(1-mix)**3)}now=p;const k=calm?1:1-Math.exp(-dt*8);C.look[0]+=((C.gaze?.[0]||0)-C.look[0])*k;C.look[1]+=((C.gaze?.[1]||0)-C.look[1])*k;const h=p.head||[0,0,0];p={...p,head:[h[0]-C.look[1]*.25,h[1]+C.look[0]*.4,h[2]],chest:[(p.chest?.[0]||0)+(calm?0:.012*sn(t,1.9)),0,p.chest?.[2]||0]};
    fv+=((S.fist||S.fist2||0)-fv)*k;A.fist(fv);const j=S.jump&&!calm?Math.abs(sn(t,4))*S.jump:0;A.pose(p);if(S.sit){const y=A.rig.b.hips.position.y-.13;bench.scale.y=y/.42;bench.position.y=y/2}A.root.position.y=j;
    const tk=S.talk&&!calm&&C.voice!==false?Math.max(0,.45*sn(t,11)*sn(t,3.7)+.35*sn(t,17,1)+.12)*S.talk:0;const g={brow:S.brow||0,smile:S.smile||0,mouth:S.mouth||tk,lid:S.lid??.3};for(const q in g)mo[q]+=(g[q]-mo[q])*(q==='mouth'?Math.min(1,dt*22+(calm?1:0)):k);A.mood(mo);A.live(t,dt)};
  return C}

/* ---------- garrafa ---------- */
function makeBottle(){
  const root=new THREE.Group(),g=new THREE.Group(),pr=[[0,0],[.4,0],[.46,.03],[.48,.1],[.48,.62],[.45,.7],[.45,.86],[.48,.94],[.48,1.42],[.44,1.56],[.3,1.7],[.24,1.76],[.24,1.86]],L=(a,s=64)=>new THREE.LatheGeometry(new THREE.SplineCurve(a.map(p=>new THREE.Vector2(...p))).getPoints(90).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),s);root.add(g,studio('#bfe6ff',.16));
  const glass=new THREE.MeshPhysicalMaterial({color:'#dfefff',roughness:.05,transparent:true,opacity:.2,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:2.2});
  const B={root,cam:{h:2.5,y:1.06,yaw:.3,pitch:.1},f:V(),lv:{value:0},target:0,t:{value:0},amp:{value:.006}},inn=pr.map(([x,y])=>[Math.max(0,x-.035),y*.985+.03]),liq=new THREE.MeshPhysicalMaterial({color:'#38BDF8',roughness:.08,transparent:true,opacity:.86,clearcoat:.6,emissive:'#0a5f9a',emissiveIntensity:.42});
  liq.onBeforeCompile=s=>{Object.assign(s.uniforms,{uL:B.lv,uT:B.t,uA:B.amp});s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader='varying vec3 vP;uniform float uL,uT,uA;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(vP.y>uL+uA*sin(vP.x*9.+uT*4.)+uA*sin(vP.z*7.-uT*3.))discard;')};
  const body=new THREE.Mesh(L(inn),liq);body.renderOrder=1;g.add(body);const top=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshPhysicalMaterial({color:'#8fdcff',roughness:.05,transparent:true,opacity:.9}));top.rotation.x=-PI/2;top.renderOrder=2;g.add(top);
  const shell=new THREE.Mesh(L(pr),glass);shell.renderOrder=3;g.add(shell);
  const cap=mesh(new THREE.CylinderGeometry(.29,.29,.2,48),std({color:'#C1FF00',roughness:.35,clearcoat:.6}),0,1.95,0),loop=mesh(new THREE.TorusGeometry(.17,.035,14,40,PI),std({color:'#16191D',roughness:.5}),0,2.04,0);g.add(cap,loop);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.468,.468,.15,64,1,true),std({color:'#16191D',roughness:.7}));band.position.y=.78;band.renderOrder=4;g.add(band);
  const mk=std({color:'#ffffff'});for(let i=1;i<=3;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(i===2?.13:.09,.012,.01),mk);m.position.set(.1,i===2?.9:1.62*i/4+.03,.475);m.renderOrder=5;g.add(m)}
  B.bub=[];const bm=new THREE.MeshBasicMaterial({color:'#dff7ff',transparent:true,opacity:.7});for(let i=0;i<12;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.012+.012*(i%3),12,10),bm);b.userData={a:i*2.4,r:.08+.24*((i*7%10)/10),s:.35+.3*(i%4)/4,o:i*.17};b.renderOrder=2;b.visible=false;g.add(b);B.bub.push(b)}
  const rad=y=>{const a=inn;for(let i=2;i<a.length;i++)if(y<a[i][1]){const u=(y-a[i-1][1])/(a[i][1]-a[i-1][1]);return lerp(a[i-1][0],a[i][0],clamp(u,0,1))}return .2};
  B.pour=0;B.set=(p,now)=>{const n=p<=0?0:.05+clamp(p,0,1)*1.6;if(n>B.target+.001&&!now)B.pour=2.2;B.target=n;if(now||calm)B.lv.value=n};
  B.update=(t,dt)=>{B.t.value=t;B.lv.value+=(B.target-B.lv.value)*(1-Math.exp(-dt*2.8));B.pour=Math.max(0,B.pour-dt);B.amp.value=calm?0:.004+.016*Math.min(1,B.pour);const y=B.lv.value;body.visible=top.visible=y>.03;top.position.y=y;top.scale.setScalar(rad(y)*.99);
    for(const b of B.bub){const u=b.userData,k=(t*u.s+u.o)%1;b.visible=B.pour>0&&y>.1;b.position.set(Math.cos(u.a)*u.r,.05+k*(y-.08),Math.sin(u.a)*u.r)}};return B}

/* ---------- prato ---------- */
async function makeFood(o){const{dish}=await import('./food3d.js'),root=new THREE.Group(),D=dish(o.it,FOODS,o.id,o.v);const fl=floor('float n=fb(vW*vec3(3.,1.,22.));vec3 k=mix(vec3(.02,.021,.023),vec3(.05,.048,.046),n);diffuseColor.rgb=k*1.1;',{roughness:.6},'',5);fl.position.y=-.002;root.add(D,fl);
  const F={root,cam:{h:1.5,y:.06,yaw:.25,pitch:.95,w:2.2},f:V(),light:'food',sel:null,items:D.userData.items||[]};D.traverse(x=>{x.castShadow=x.receiveShadow=true});
  F.update=(t,dt)=>{const k=calm?1:1-Math.exp(-dt*9);for(const i of F.items){const h=F.sel===i.k?.2:0;i.g.position.y+=(i.y+h-i.g.position.y)*k;const s=F.sel===i.k?1.14:1;i.g.scale.setScalar(i.g.scale.x+(s-i.g.scale.x)*k)}};
  F.pick=ray=>{for(const h of ray.intersectObject(D,true)){let x=h.object;while(x&&x!==D){const i=F.items.find(q=>q.g===x);if(i)return i.k;x=x.parent}return null}return null};return F}

/* ---------- chama ---------- */
let fg=null;async function flameMesh(a,b){if(!fg){const{default:m,data}=await import('./mesh-flame.js'),s=atob(data),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);let o=0;const N=m.n,tk=(T,n)=>{const r=new T(u.buffer,o,n);o+=r.byteLength;return r},P=tk(Int16Array,N*3);for(let i=0;i<m.m;i++)tk(Int16Array,N*3);const I=tk(Uint16Array,m.i),NN=tk(Int8Array,N*3);for(let i=0;i<m.m;i++)tk(Int8Array,N*3);const C=tk(Uint8Array,N*3),f=(x,k)=>Float32Array.from(x,v=>v/k);fg=new THREE.BufferGeometry();fg.setIndex(new THREE.BufferAttribute(I.slice(),1));fg.setAttribute('position',new THREE.BufferAttribute(f(P,16000),3));fg.setAttribute('normal',new THREE.BufferAttribute(f(NN,127),3));fg.userData.C=C.slice()}
  const g=new THREE.Group();for(const[s,z,c1,c2,e]of[[1,0,a,b,.35],[.55,.15,b,'#fff6d0',.75]]){const G=fg.clone(),C=fg.userData.C,n=G.attributes.position.count,arr=new Float32Array(n*3),x=new THREE.Color(c2),y=new THREE.Color(c1),t=new THREE.Color();for(let i=0;i<n;i++){t.copy(x).lerp(y,Math.min(1,C[i*3+2]/255*1.7));arr.set([t.r,t.g,t.b],i*3)}G.setAttribute('color',new THREE.BufferAttribute(arr,3));const m=new THREE.Mesh(G,std({vertexColors:true,roughness:.22,clearcoat:1,emissive:c1,emissiveIntensity:e*.6}));m.scale.setScalar(s);m.position.set(0,s<1?.05:0,z);g.add(m)}return g}
export const FLAMES3=[['#FF6732','#FFC04A'],['#F2A71B','#FFE58A'],['#2C9BE8','#9BE4FF'],['#7C5CE0','#D2C2FF'],['#12B886','#A8F5D8'],['#F4431F','#FFD54A']];
async function makeFlame(o){const root=new THREE.Group(),m=await flameMesh(...FLAMES3[o.i||0]);root.add(m,studio('#ffd9b0',.1));m.position.y=.55;m.scale.setScalar(.95);const F={root,cam:{h:2.3,y:.72,yaw:.1,pitch:.05},f:V(),key:'#fff0dc'};F.update=t=>{m.rotation.y=calm?0:.35*sn(t,.8);m.scale.set(.95+.02*sn(t,3.1),.95+.035*sn(t,4.3),.95)};return F}

/* ---------- palco ---------- */
let R,cam,scene,cv,cur=null,slot=null,raf=0,last=0,idleAt=0,drag=null,ro,io,seen=true,tok=0,key,rim,r2,amb,ptr=[0,0],clock=0;
const c={yaw:0,pitch:0,zoom:1,x:0,y:0,z:0},g={yaw:0,pitch:0,zoom:1,x:0,y:0,z:0},A={},LRU=[],Z=[.7,3.4];
let dpr=1,slow=0,fast=0,shOn=true,intro=1;
const MAKE={sport:makeSport,human:makeHuman,coach:makeCoach,bottle:async()=>makeBottle(),food:makeFood,flame:makeFlame};
const idOf=o=>o.kind+':'+JSON.stringify([o.sport,o.sex,o.tone,o.ac,o.bs,o.young,o.look,o.id,o.i,o.it]);
async function actor(o){const k=idOf(o);if(A[k]){LRU.splice(LRU.indexOf(k),1);LRU.push(k);return A[k]}const a=await MAKE[o.kind](o);if(A[k])return A[k];A[k]=a;a.id=k;LRU.push(k);while(LRU.length>4){const i=LRU.findIndex(x=>A[x]!==cur?.a&&x!==k);if(i<0)break;const[d]=LRU.splice(i,1);A[d].root.removeFromParent();drop(A[d].root);delete A[d]}return a}
const maxDpr=()=>stage.lite?1:Math.min(devicePixelRatio||1,2);
export const stage={
  ok:true,A,calm,lite:false,
  init(){if(R)return true;if(!this.ok)return false;try{cv=document.createElement('canvas');cv.className='gl';cv.setAttribute('aria-hidden','true');R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){this.ok=false;return false}
    dpr=maxDpr();R.setPixelRatio(dpr);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;scene=new THREE.Scene();scene.background=new THREE.Color(BG);scene.fog=new THREE.Fog(BG,5,11);const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.28;
    key=new THREE.DirectionalLight('#fff4e6',2.7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.8,right:1.8,top:2.4,bottom:-1.6,near:.5,far:9});key.shadow.bias=-.0004;key.shadow.normalBias=.014;rim=new THREE.DirectionalLight('#c9ff4a',2.5);r2=new THREE.DirectionalLight('#ffffff',1.3);scene.add(key,key.target,rim,rim.target,r2,r2.target);cam=new THREE.PerspectiveCamera(30,1,.05,40);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.ok=false;slot?.classList.add('no3d')});
    const pos=new Map;cv.addEventListener('pointerdown',e=>{if(!cur)return;pos.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,moved:0};if(cur.orbit)try{cv.setPointerCapture(e.pointerId)}catch{}});
    cv.addEventListener('pointermove',e=>{const b=cv.getBoundingClientRect();ptr=[(e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2];if(cur?.a.gaze!==undefined||cur?.gaze)cur.a.gaze=ptr;if(!pos.has(e.pointerId)){if(cur?.gaze)stage.wake(1);return}const p=pos.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];
      if(pos.size===2&&cur.orbit===1){const[o]=[...pos].filter(q=>q[0]!==e.pointerId).map(q=>q[1]),d0=Math.hypot(p[0]-o[0],p[1]-o[1])||1,d1=Math.hypot(e.clientX-o[0],e.clientY-o[1]);g.zoom=clamp(g.zoom*d1/d0,...Z)}
      else if(cur.orbit===1){g.yaw-=dx*.009;g.pitch=clamp(g.pitch+dy*.005,cur.pmin??-.12,cur.pmax??.75)}else if(cur.orbit)g.yaw=clamp(g.yaw-dx*.006,cur.y0-.75,cur.y0+.75);
      if(drag)drag.moved+=Math.abs(dx)+Math.abs(dy);pos.set(e.pointerId,[e.clientX,e.clientY]);stage.wake(2)});
    const up=e=>{if(pos.delete(e.pointerId)&&drag&&drag.moved<8&&e.type==='pointerup'&&cur){const b=cv.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);cur.tap?.(cur.a.pick?.(ray)??null)}if(!pos.size)drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('wheel',e=>{if(cur?.orbit!==1||!e.ctrlKey&&!cur.wheel)return;e.preventDefault();g.zoom=clamp(g.zoom*(1-e.deltaY*.001),...Z);stage.wake()},{passive:false});
    ro=new ResizeObserver(()=>{size();stage.wake(.3)});io=new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;if(seen)stage.wake(.3)});document.addEventListener('visibilitychange',()=>document.hidden?(cancelAnimationFrame(raf),raf=0):stage.wake(1));return true},
  // o: {kind, …opções do ator, h, w, y, x, yaw, pitch, orbit (1 livre, 'lado' limitado), tap(alvo), live, tick(a,t,dt), awake}
  async mount(el,o){const my=++tok;if(!this.init()){el.classList.add('no3d');return null}let a;try{a=await actor(o)}catch(e){console.warn(e);el.classList.add('no3d');return null}if(my!==tok||!document.contains(el))return null;
    if(slot&&slot!==el){ro.unobserve(slot);io.unobserve(slot)}slot=el;cv.style.opacity=0;el.appendChild(cv);cv.style.touchAction=o.orbit===1?'none':'pan-y';ro.observe(el);io.observe(el);seen=true;for(const k in A)A[k].root.removeFromParent();scene.add(a.root);const d=a.cam;cur={...o,a};dress(a);
    c.yaw=g.yaw=cur.y0=o.yaw??d.yaw;c.pitch=g.pitch=o.pitch??d.pitch;c.zoom=g.zoom=1;c.x=g.x=0;c.y=g.y=0;c.z=g.z=0;intro=o.still||calm?1:0;if(!intro){c.yaw+=.42;c.zoom=.84}clock=o.t0??clock;last=performance.now();size();a.update?.(clock,.016);o.tick?.(a,clock,0);frame(last);frame(last+16);requestAnimationFrame(()=>{cv.style.opacity=1});this.wake(o.awake??3);return a},
  async preload(o){if(this.init())try{await actor(o)}catch{}},
  unmount(){tok++;cur=null;cancelAnimationFrame(raf);raf=0;cv?.remove()},
  view(y,p){const d=((y-g.yaw+PI)%(2*PI)+2*PI)%(2*PI)-PI;g.yaw+=d;if(p!=null)g.pitch=p;this.wake(2)},turn(d){g.yaw+=d;this.wake(2)},zoom(k){g.zoom=clamp(g.zoom*k,...Z);this.wake(2)},
  // leva a câmera a um músculo; sem músculo, volta ao corpo inteiro
  focus(m){if(!cur)return;const f=m&&cur.a.focus?.(m);if(f){const y0=cur.y??cur.a.cam.y;g.x=f.p.x*.8;g.y=f.p.y-y0;g.z=f.p.z*.5;g.zoom=2.35;this.view(clamp(f.yaw,-PI,PI)*1+(Math.abs(f.yaw)<.3?.25:0),.02)}else{g.x=g.y=g.z=0;g.zoom=1}this.wake(2)},
  set(o){Object.assign(cur||{},o);this.wake()},get cur(){return cur},get dpr(){return dpr},
  wake(s=4){idleAt=Math.max(idleAt,performance.now()+s*1000);if(!raf&&cur&&seen&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}},
  quality(){if(R){dpr=maxDpr();shOn=!this.lite;key.castShadow=shOn;size();this.wake(1)}},
  async thumb(o,w=180,h=180){if(!this.init())return null;await actor(o);const keep=cur,had=keep?.a,cc={...c},sl=slot;const u=await this.still(o,w,h,.5,true);if(keep&&cur===null){for(const k in A)A[k].root.removeFromParent();scene.add(had.root);dress(had);cur=keep;Object.assign(c,cc);slot=sl;size();place();R.render(scene,cam);this.wake(.5)}return u},
  async still(o,w,h,t=1){this.init();const a=await actor(o);for(const k in A)A[k].root.removeFromParent();scene.add(a.root);dress(a);R.setPixelRatio(2);R.setSize(w,h,false);cam.aspect=w/h;if(o.state){a.set(o.state);for(let i=0;i<20;i++)a.update(t,.05)}for(let i=0;i<5;i++){a.update?.(t+i*.03,.03);o.tick?.(a,t+i*.03,.03)}cur={...o,a};Object.assign(c,{yaw:o.yaw??a.cam.yaw,pitch:o.pitch??a.cam.pitch,zoom:o.zoom||1,x:o.tx||0,y:0,z:0});place();R.render(scene,cam);const u=cv.toDataURL('image/png');cur=null;return u}
};
function dress(a){const f=a.light==='food';scene.background.set(a.bg||BG);scene.fog.color.set(a.fog?.[0]||a.bg||BG);scene.fog.near=a.fog?.[1]||5;scene.fog.far=a.fog?.[2]||11;key.color.set(a.key||'#fff4e6');key.userData.p=f?[-2,3,1.2]:[2.2,3.6,2.6];key.intensity=f?2.5:2.7;scene.environmentIntensity=f?.36:a.anat?.5:.28;rim.color.set(f?'#ffe2b8':'#c9ff4a');rim.intensity=f?.7:2.3;r2.intensity=f?.4:1.3}
function size(){if(!slot||!cur)return;const w=slot.clientWidth||1,h=slot.clientHeight||1;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function loop(n){raf=0;const d=n-last;frame(n);
  if(d>0&&d<200){if(d>30){slow++;fast=0}else{fast++;if(fast>90)slow=0}if(slow>40&&(dpr>1||shOn)){slow=0;if(dpr>1){dpr=Math.max(1,dpr-.35);size()}else{shOn=false;key.castShadow=false}}}
  if(cur&&seen&&!document.hidden&&((cur.live&&!calm)||n<idleAt))raf=requestAnimationFrame(loop)}
function frame(n){if(!cur)return;const dt=Math.max(0,Math.min(.05,(n-last)/1000));last=n;if(!cur.hold)clock+=dt;intro=Math.min(1,intro+dt/1.4);const s=intro<1?3.2:9,k=calm?1:1-Math.exp(-dt*s);for(const q in c)c[q]+=(g[q]-c[q])*k;cur.a.update?.(clock,dt);cur.tick?.(cur.a,clock,dt);place();R.render(scene,cam)}
function place(){const a=cur.a,d=a.cam,H=(cur.h||d.h)/c.zoom,W=(cur.w??d.w??0)/c.zoom,tan=Math.tan(15*PI/180),D=Math.max(H/2/tan,W/2/tan/cam.aspect),y=(cur.y??d.y)+c.y,fx=a.f.x+c.x,fz=a.f.z+c.z+(d.z||0),cp=Math.cos(c.pitch),sx=Math.cos(c.yaw),sz=-Math.sin(c.yaw),o=(cur.x||0),u=(cur.up||0);
  cam.position.set(fx+Math.sin(c.yaw)*cp*D-sx*o,Math.max(.06,y+Math.sin(c.pitch)*D),fz+Math.cos(c.yaw)*cp*D-sz*o);cam.lookAt(fx-sx*o,y,fz-sz*o);if(u){const h=cam.aspect?1:1;cam.setViewOffset(1000*cam.aspect,1000,0,u*1000*h,1000*cam.aspect,1000)}else cam.clearViewOffset();cam.updateProjectionMatrix();
  const ly=/human|coach/.test(cur.kind)?c.yaw*.9:0,lc=Math.cos(ly),ls=Math.sin(ly),L=(l,x,yy,z)=>l.position.set(fx+x*lc+z*ls,yy,fz-x*ls+z*lc);L(key,...key.userData.p);key.target.position.set(fx,0,fz);L(rim,-2.6,2.2,-2.4);rim.target.position.set(fx,.8,fz);L(r2,2.4,2.6,-3);r2.target.position.set(fx,.8,fz)}
