// Atleta 3D: corpo real (MakeHuman, CC0), roupas geradas por cima da malha, cabelo, calçados, luvas e mapa muscular.
import * as THREE from 'three';
export const V=(...a)=>new THREE.Vector3(...a);
const Q=()=>new THREE.Quaternion(),{lerp,clamp,smoothstep:ss}=THREE.MathUtils;
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);

/* ---------- ruído em GLSL ---------- */
export const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.55+ns(p*2.1)*.3+ns(p*4.3)*.15;}
vec3 bump(vec3 vp,vec3 n,float h,float k){vec3 dx=dFdx(vp),dy=dFdy(vp);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);return normalize(abs(d)*n-k*sign(d)*(hx*r1+hy*r2));}
`;

/* ---------- mapa muscular ---------- */
export const MUSCLES={peito:'Peito',ombros:'Ombros',biceps:'Bíceps',triceps:'Tríceps',antebraco:'Antebraços',abdomen:'Abdômen',obliquos:'Oblíquos',dorsais:'Dorsais',trapezio:'Trapézio',lombar:'Lombar',gluteos:'Glúteos',quadriceps:'Quadríceps',adutores:'Adutores',posterior:'Posterior de coxa',panturrilha:'Panturrilhas',canela:'Tibial'};
export const MK=Object.keys(MUSCLES);

function decode(meta,b64){
  const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  let o=0;const n=meta.n,take=(T,c)=>{const a=new T(u.buffer,o,c);o+=a.byteLength;return a},f=(a,k)=>{const r=new Float32Array(a.length);for(let i=0;i<a.length;i++)r[i]=a[i]/k;return r};
  const P=f(take(Int16Array,n*3),16000),M=[0,1,2].map(()=>f(take(Int16Array,n*3),60000)),I=take(Uint16Array,meta.i).slice(),SI=take(Uint8Array,n*4),SW=take(Uint8Array,n*4),AO=f(take(Uint8Array,n),255);
  return{n,P,M,I,SI:new Uint16Array(SI),SW:f(SW,255),AO};
}
const normals=(P,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();return g.attributes.normal.array};
const smoothF=(F,adj,k,l=.5)=>{let a=F;for(let r=0;r<k;r++){const b=new Float32Array(a.length);for(let i=0;i<a.length;i++){let s=0,n=adj[i];for(const j of n)s+=a[j];b[i]=n.length?lerp(a[i],s/n.length,l):a[i]}a=b}return a};

class Body{
  constructor(meta,b64){
    const D=this.D=decode(meta,b64);this.meta=meta;const n=D.n;if(meta.f){const adj=Array.from({length:n},()=>new Set);for(let i=0;i<D.I.length;i+=3)for(let k=0;k<3;k++)adj[D.I[i+k]].add(D.I[i+(k+1)%3]).add(D.I[i+(k+2)%3]);const L=adj.map(x=>[...x]);const id=[],hx=new Uint8Array(n);for(let i=0;i<n;i++){const x=Math.abs(D.P[i*3]),y=D.P[i*3+1],z=D.P[i*3+2];if(x<.165&&y>1.14&&y<1.375&&z>.03){id.push(i);hx[i]=1}}
      const fill=(A,st,k)=>{for(let r=0;r<420;r++)for(const i of id){let s=0;for(const j of L[i])s+=A[j*st+k];A[i*st+k]=s/L[i].length}};for(const A of[D.P,...D.M.slice(0,2)])for(let k=0;k<3;k++)fill(A,3,k);fill(D.AO,1,0);
      for(const i of id){const x=Math.abs(D.P[i*3]),y=D.P[i*3+1],e=ss(y,1.14,1.18)*(1-ss(y,1.33,1.375))*(1-ss(x,.13,.165));D.P[i*3+2]+=.034*e*Math.exp(-(((x-.07)/.075)**2)-((y-1.25)/.062)**2)}}const J=this.J={};for(const[b,p,x,y,z]of meta.bones)J[b]=V(x,y,z);this.BI=Object.fromEntries(meta.bones.map((b,i)=>[b[0],i]));
    this.N=normals(D.P,D.I);this.MN=D.M.map(m=>{const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=D.P[i]+m[i];const q=normals(p,D.I);for(let i=0;i<q.length;i++)q[i]-=this.N[i];return q});
    const S=Array.from({length:n},()=>new Set);for(let i=0;i<D.I.length;i+=3){const a=D.I[i],b=D.I[i+1],c=D.I[i+2];S[a].add(b).add(c);S[b].add(a).add(c);S[c].add(a).add(b)}this.adj=S.map(s=>[...s]);
    const w=(i,...bs)=>{let s=0;for(let k=0;k<4;k++)if(bs.includes(D.SI[i*4+k]))s+=D.SW[i*4+k];return s};this.w=w;const B=k=>['L','R'].map(s=>this.BI[k+s]);
    const cl=B('cl'),ua=B('ua'),fa=B('fa'),ha=B('ha'),th=B('th'),sh=B('sh'),ft=B('ft'),hd=[this.BI.head],nk=[this.BI.neck];
    // campos: arm (−0.35 no tronco, 0 ombro, 1 cotovelo, 2 punho), limb/lat e máscaras
    let arm=new Float32Array(n);this.f={arm,ft:new Float32Array(n),ha:new Float32Array(n),head:new Float32Array(n),ax:new Float32Array(n*3)};
    for(let i=0;i<n;i++){const p=V(D.P[i*3],D.P[i*3+1],D.P[i*3+2]),s=p.x>=0?'L':'R',aw=w(i,...ua,...fa,...ha);const a=J['ua'+s],e=J['fa'+s],h=J['ha'+s];let t=p.clone().sub(a).dot(e.clone().sub(a))/a.distanceToSquared(e),t2=p.clone().sub(e).dot(h.clone().sub(e))/e.distanceToSquared(h);const v=w(i,...fa,...ha)>w(i,...ua)?1+Math.max(-.1,t2):Math.min(1.1,t);arm[i]=lerp(-.35,v,ss(aw,.05,.75));this.f.ft[i]=w(i,...ft);this.f.ha[i]=w(i,...ha);this.f.head[i]=w(i,...hd)+.5*w(i,...nk);
      let d=V(0,1,0);if(aw>.5)d=(v>1?h.clone().sub(e):e.clone().sub(a)).normalize();else if(w(i,...th,...sh)>.5)d=w(i,...sh)>.5?J['ft'+s].clone().sub(J['sh'+s]).normalize():J['sh'+s].clone().sub(J['th'+s]).normalize();else if(D.P[i*3+1]>1.15&&aw<.5)d=V(p.x>0?1:-1,.25,0).normalize();this.f.ax.set([d.x,d.y,d.z],i*3)}
    this.f.arm=smoothF(arm,this.adj,3);this.muscles();
  }
  muscles(){const{P,n}=this.D,N=this.N,J=this.J,w=this.w,I=this.BI,F=MK.map(()=>new Float32Array(n));const idx=Object.fromEntries(MK.map((k,i)=>[k,i]));
    for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],p=V(x,y,z),nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2],nn=V(nx,ny,nz),s=x>=0?'L':'R',ax=Math.abs(x),on=(...b)=>w(i,...b.map(k=>I[k]));let k=null;
      const wa=on('ua'+s),wf=on('fa'+s),wh=on('ha'+s),wt=on('th'+s),ws=on('sh'+s),we=on('ft'+s),wc=on('cl'+s),hd=on('head'),nk=on('neck'),a=J['ua'+s],e=J['fa'+s],h=J['ha'+s];
      const back=e.clone().sub(a).normalize().sub(h.clone().sub(e).normalize());const ud=e.clone().sub(a).normalize();back.addScaledVector(ud,-back.dot(ud)).normalize();
      if(wh>.5||we>.5||hd>.5);
      else if(wf>.5){const t=p.clone().sub(e).dot(h.clone().sub(e))/e.distanceToSquared(h);if(t>.06&&t<.82)k='antebraco'}
      else{const t=p.clone().sub(a).dot(ud)/a.distanceTo(e),dd=p.distanceTo(a),out=(s==='L'?nx:-nx);
        if(wa+wc>.3&&t<.42&&(out>.25||ny>.5)&&dd<.135&&ax>.145)k='ombros';
        else if(wa>.5)k=t>.1&&t<.97?(nn.dot(back)>-.05?'triceps':'biceps'):null;
        else if(ws>.5){const c=J['sh'+s].z;k=nz<-.05||(z<c-.02)?(y>.2?'panturrilha':null):(nz>.25&&y<.44&&y>.14?'canela':null)}
        else if(wt>.5||y<.93){const inn=(s==='L'?-nx:nx);if(nz<-.1&&y>.8)k='gluteos';else if(inn>.72&&y>.62)k='adutores';else if(y>.545)k=nz>-.12?(y<.9?'quadriceps':null):'posterior'}
        else if(nz>.1&&y>1.235&&y<1.445&&ax<.2&&nk<.4)k=y<1.42?'peito':null;
        else if(nz>.15&&y>.955&&y<=1.235)k=ax<.078?'abdomen':'obliquos';
        else if(nz<=.1||nk>=.4){if(nk>.4)k=nz<.2?'trapezio':null;else if(y>1.37)k='trapezio';else if(y>1.3&&ax<.09)k='trapezio';else if(y>1.1&&ax>.03)k='dorsais';else if(y>.965)k=ax<.09?'lombar':'obliquos';else if(y>.8)k='gluteos'}
        else if(y>.96&&y<1.2)k='obliquos';}
      if(k)F[idx[k]][i]=1}
    this.mus=F.map(f=>smoothF(f,this.adj,4,.6));this.top=new Int8Array(n);this.edge=new Float32Array(n);for(let i=0;i<n;i++){let b=-1,v=.3,v2=0;for(let m=0;m<F.length;m++){const x=this.mus[m][i];if(x>v){v2=v;v=x;b=m}else if(x>v2)v2=x}this.top[i]=b;this.edge[i]=clamp(b<0?0:v-(v2>.3?v2:0),0,1)}}
  geo(idx,pos,extra={}){const D=this.D,g=new THREE.BufferGeometry(),map=new Map(),out=[],src=[];for(const i of idx){if(!map.has(i)){map.set(i,src.length);src.push(i)}out.push(map.get(i))}const pick=(a,k,T=Float32Array)=>{const r=new T(src.length*k);src.forEach((s,j)=>{for(let c=0;c<k;c++)r[j*k+c]=a[s*k+c]});return r},at=(n,a,k)=>g.setAttribute(n,new THREE.BufferAttribute(a,k));
    g.setIndex(out);at('position',pick(pos,3),3);at('rest',pick(D.P,3),3);at('skinIndex',pick(D.SI,4,Uint16Array),4);at('skinWeight',pick(D.SW,4),4);at('ao',pick(D.AO,1),1);for(const k in extra)at(k,pick(extra[k],1),1);g.userData.src=src;
    g.morphTargetsRelative=true;g.morphAttributes.position=D.M.map(m=>new THREE.BufferAttribute(pick(m,3),3));return[g,pick,src]}
}

/* ---------- materiais ---------- */
const hook=(m,u,vs,vb,fs,col,nor='')=>{m.userData.u=u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=vs+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vb);s.fragmentShader=fs+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+col).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+nor)};m.customProgramCacheKey=()=>vs+vb+fs+col+nor;return m};
const U=v=>({value:v}),C=c=>new THREE.Color(c);
function skinMat(J,ex,tone){
  const eye=ex.eyeL;return hook(new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.56,sheen:.35,sheenRoughness:.5,sheenColor:C('#ff8a66'),specularIntensity:.55}),
  {uT:U(C(tone[0])),uD:U(C(tone[1])),uL:U(C(tone[2])),uH:U(C(tone[3])),uE:U(V(eye[0],eye[1],eye[2])),uHi:U(0),uHc:U(C('#C1FF00')),uAn:U(0),uTm:U(0),uBr:U(0),uMo:U(0),uSm:U(0)},
  'attribute vec3 rest;attribute float ao,cov,hl,edge,mu;attribute vec3 fib;varying vec3 vR,vF;varying float vA,vC,vH,vE,vM;\n','vR=rest;vA=ao;vC=cov;vH=hl;vE=edge;vF=fib;vM=mu;',
  'varying vec3 vR,vF;varying float vA,vC,vH,vE,vM;uniform vec3 uT,uD,uL,uH,uE,uHc;uniform float uHi,uAn,uTm,uBr,uMo,uSm;\n'+NOISE,
  `if(vC>.02)discard;vec3 R=vR;float mott=fb(R*38.);vec3 sk=mix(uD,uT,.62+.5*(mott-.35));sk=mix(sk,uD,.22*(1.-vA));
  vec2 f=vec2(abs(R.x),R.y)-uE.xy;float face=step(1.52,R.y)*smoothstep(.12,.15,R.z);
  float ch=face*exp(-pow(length(f-vec2(.02,-.045))/.026,2.));sk=mix(sk,uL,.28*ch);
  float no=exp(-pow(length(vec2(R.x,R.y-uE.y+.045))/.016,2.))*face;sk=mix(sk,uL,.22*no);
  float lp=face*smoothstep(.0,.0035,.0098-abs(R.y-(uE.y-.0755)+R.x*R.x*(4.5-uSm*16.)))*smoothstep(.029+uSm*.006,.02+uSm*.006,abs(R.x));sk=mix(sk,uL,.72*lp);float op=face*smoothstep(.0012,-.0008,length(vec2(R.x*.36,R.y-(uE.y-.0755)))-.0066*uMo);sk=mix(sk,vec3(.055,.012,.012),op*step(.02,uMo));
  float by=f.y-uBr-(.0235-pow(abs(f.x-.006)*7.5,2.)*.28);float br=face*smoothstep(.0055,.0022,abs(by))*smoothstep(-.021,-.012,f.x)*smoothstep(.034,.02,f.x);br*=.55+.6*ns(vec3(R.x*900.,R.y*260.,1.));sk=mix(sk,uH,clamp(br,0.,.88));
  float es=face*exp(-pow(length(f*vec2(.8,1.25))/.0175,2.));sk=mix(sk,uD*.62,.5*es);
  sk*=mix(vec3(.5,.36,.32),vec3(1.),smoothstep(0.,.92,vA));
  float t1=length(R*vec3(1.,.55,1.)-vec3(0.));vec3 fd=normalize(vF);vec3 cr=normalize(cross(fd,vec3(.13,.21,.97)));float fr=ns(vec3(dot(R,cr)*420.,dot(R,fd)*14.,dot(R,normalize(cross(fd,cr)))*420.));
  vec3 cl=mix(vec3(.05,.056,.062),vec3(.115,.125,.14),.45*fr+.55*vE)*mix(.45,1.,vA);cl=mix(vec3(.16,.168,.178)*mix(.45,1.,vA),cl,smoothstep(.1,.3,vM));cl*=mix(.55,1.,smoothstep(.0,.16,vE));
  sk=mix(sk,cl,uAn);float pul=.82+.18*sin(uTm*2.6);vec3 hc=uHc*(.42+.75*fr)*mix(.55,1.,vA);sk=mix(sk,hc,smoothstep(.38,.62,vH)*uHi*pul*mix(1.,smoothstep(.0,.2,vE),uAn));
  diffuseColor.rgb=sk;`,
  `float bh=fb(vR*vec3(420.))*.6+ns(vR*1300.)*.4;normal=bump(-vViewPosition,normal,bh,.00022*(1.-uAn));if(uAn>0.){vec3 fd2=normalize(vF);vec3 c2=normalize(cross(fd2,vec3(.13,.21,.97)));normal=bump(-vViewPosition,normal,ns(vec3(dot(vR,c2)*420.,dot(vR,fd2)*14.,3.))*vM,.0011*uAn);}roughnessFactor*=mix(1.,.82,uAn);`)}
// kind: 0 malha esportiva, 1 cetim, 2 algodão pesado (kimono), 3 lycra
function clothMat(g){const k={malha:0,cetim:1,kimono:2,lycra:3}[g.tec||'malha'];
  return hook(new THREE.MeshPhysicalMaterial({color:'#fff',side:THREE.DoubleSide,roughness:[.78,.34,.94,.46][k],sheen:[.3,.5,.4,.15][k],sheenRoughness:.5,sheenColor:C(g.cor).lerp(C('#fff'),.4)}),
  {uC:U(C(g.cor)),uA:U(C(g.det||g.cor)),uB:U(C(g.bar||g.det||g.cor)),uK:U(k),uSt:U(g.lista??1),uGi:U(g.gi?1:0)},
  'attribute vec3 rest;attribute float ao,fld,sid;varying vec3 vR;varying float vA,vL,vS;\n','vR=rest;vA=ao;vL=fld;vS=sid;',
  'varying vec3 vR;varying float vA,vL,vS;uniform vec3 uC,uA,uB;uniform float uK,uSt,uGi;\n'+NOISE,
  `if(vL<0.)discard;float px=fwidth(vS)+1e-4;vec3 c=uC;if(uSt>.5)c=mix(c,uA,smoothstep(-px,px,vS));c=mix(c,uB,smoothstep(.0145,.013,vL)*(1.-uGi));
  if(uGi>.5){float d=vR.x*.86-(vR.y-1.12)*.42*step(1.0,vR.y);float fr=step(0.,vR.z-.03)*step(1.0,vR.y);float l1=smoothstep(.026,.024,abs(vR.x-(vR.y-1.10)*.30))*step(.0,vR.x+.012);float l2=smoothstep(.026,.024,abs(vR.x+(vR.y-1.10)*.30));float lp=fr*max(l1,l2)*step(1.02,vR.y);c*=1.-.10*lp;c*=1.-.45*fr*smoothstep(.003,.0,abs(abs(vR.x-(vR.y-1.10)*.30)-.026))*step(1.02,vR.y);}
  float w=uK>1.5&&uK<2.5?ns(vec3(vR.x*520.,vR.y*520.,vR.z*520.)):ns(vR*900.);c*=.9+.16*w;c*=mix(.42,1.,smoothstep(0.,.85,vA));if(!gl_FrontFacing)c*=.35;diffuseColor.rgb=c;`,
  `float wv=uK<.5?sin(vR.x*2600.)*sin(vR.y*2600.)*.5:uK<1.5?ns(vR*60.)*4.:uK<2.5?ns(vR*480.)*3.:ns(vR*1200.)*.3;normal=bump(-vViewPosition,normal,wv,.00022);`)}

/* ---------- ossos ---------- */
class Rig{
  constructor(meta){this.root=new THREE.Group();this.b={};this.list=[];const P={};for(const[n,p,x,y,z]of meta.bones){const b=new THREE.Bone(),w=V(x,y,z);b.name=n;b.userData.w=w;P[n]=w;p?(b.position.copy(w).sub(P[p]),this.b[p].add(b)):b.position.copy(w);this.b[n]=b;this.list.push(b)}
    this.root.add(this.b.hips);this.root.updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.list);this.P=P;this.wq={};this.hip0=this.b.hips.position.clone();const d=(a,b)=>b.clone().sub(a).normalize(),e=meta.ex;this.rest={};this.bend={};this.kn={};
    for(const s of'LR'){const r=this.rest;r['ua'+s]=d(P['ua'+s],P['fa'+s]);r['fa'+s]=d(P['fa'+s],P['ha'+s]);r['ha'+s]=d(P['ha'+s],V(...e['fin'+s]));r['th'+s]=d(P['th'+s],P['sh'+s]);r['sh'+s]=d(P['sh'+s],P['ft'+s]);r['ft'+s]=V((s==='L'?1:-1)*.12,0,1).normalize();r['cl'+s]=d(P['cl'+s],P['ua'+s]);
      this.bend['ua'+s]=perp(r['ua'+s].clone().sub(r['fa'+s]),r['ua'+s]);this.bend['th'+s]=perp(V(s==='L'?.06:-.06,0,1),r['th'+s]);this.kn[s]=perp(d(V(...e['kn2'+s]),V(...e['kn5'+s])),r['ha'+s])}
    this.leg=P.thL.distanceTo(P.shL)+P.shL.distanceTo(P.ftL)}
  // Tronco em rotações (Euler ou quaternion) e membros em direções no mundo; o cotovelo e o joelho definem a torção.
  apply(p){const b=this.b,w=this.wq,e=new THREE.Euler(),q=Q();
    const rot=(n,par)=>{const r=p[n]||[0,0,0];r.length===4?q.set(...r):q.setFromEuler(e.set(...r));if(p.wq&&r.length===4){w[n]=q.clone();b[n].quaternion.copy(par?w[par].clone().invert().multiply(q):q)}else{b[n].quaternion.copy(q);w[n]=(par?w[par].clone():Q()).multiply(q)}};
    rot('hips');rot('spine','hips');rot('chest','spine');rot('neck','chest');rot('head','neck');
    const put=(n,par,W)=>{b[n].quaternion.copy(w[par].clone().invert().multiply(W));w[n]=W},min=(n,par,D)=>w[par].clone().multiply(Q().setFromUnitVectors(this.rest[n],D.clone().applyQuaternion(w[par].clone().invert())));
    for(const s of'LR'){const D=k=>V(...(p[k+s]||[0,-1,0])).normalize();
      const du=D('ua'),df=D('fa'),dl=du.clone().applyQuaternion(w.chest.clone().invert()),el=clamp(Math.asin(clamp(dl.y,-1,1))+.75,0,2.2)*.34,fw=clamp(dl.z,-.6,1)*.22,sg=s==='L'?1:-1;
      put('cl'+s,'chest',w.chest.clone().multiply(Q().setFromEuler(e.set(0,-sg*fw,sg*(el+(p.shrug||0))))));
      put('ua'+s,'cl'+s,twist(min('ua'+s,'cl'+s,du),du,this.bend['ua'+s],perp(du.clone().sub(df),du),du.angleTo(df),1.9));
      let f=min('fa'+s,'ua'+s,df),dh=p['ha'+s]?D('ha'):df.clone();let h=(put('fa'+s,'ua'+s,f),min('ha'+s,'fa'+s,dh));
      const g=p['bar'+s]||p.bar;if(g){const k=this.kn[s].clone().applyQuaternion(h),t=perp(V(...g),dh);if(k.dot(t)<0)t.negate();const a=Math.atan2(k.clone().cross(t).dot(dh),k.dot(t));put('fa'+s,'ua'+s,Q().setFromAxisAngle(df,a*.5).multiply(f));h=Q().setFromAxisAngle(dh,a).multiply(h)}put('ha'+s,'fa'+s,h);
      const dt=D('th'),ds=D('sh');put('th'+s,'hips',twist(min('th'+s,'hips',dt),dt,this.bend['th'+s],perp(dt.clone().sub(ds),dt),dt.angleTo(ds),.9));put('sh'+s,'th'+s,min('sh'+s,'th'+s,ds));const ft=p['ft'+s]?D('ft'):V(sg*.12,0,1).normalize();
      let F=min('ft'+s,'sh'+s,ft);const up=Y.clone().applyQuaternion(F),want=perp(p['fu'+s]?V(...p['fu'+s]):up,ft);F=Q().setFromAxisAngle(ft,Math.atan2(up.clone().cross(want).dot(ft),up.dot(want))).multiply(F);put('ft'+s,'sh'+s,F)}
  }
}
const perp=(v,a)=>{const r=v.clone().addScaledVector(a,-v.dot(a));return r.lengthSq()<1e-6?perp(Math.abs(a.y)<.9?Y:Z,a):r.normalize()};
const twist=(W,dir,r0,t,ang,lim)=>{const k=ss(ang,.12,.5);if(!k)return W;const c=r0.clone().applyQuaternion(W),a=clamp(Math.atan2(c.clone().cross(t).dot(dir),c.dot(t)),-lim,lim);return Q().setFromAxisAngle(dir,a*k).multiply(W)};

/* ---------- peças soltas ---------- */
export const std=o=>new THREE.MeshPhysicalMaterial({roughness:.5,...o});
export function loft(rings,capA=1,capB=1){const m=rings[0].length,pos=[],ix=[];rings.forEach(r=>r.forEach(p=>pos.push(p.x,p.y,p.z)));for(let i=0;i<rings.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;ix.push(a,b,a+m,b,b+m,a+m)}
  const cap=(r,o,f)=>{const c=V();rings[r].forEach(p=>c.add(p));c.multiplyScalar(1/m);const k=pos.length/3;pos.push(c.x,c.y,c.z);for(let j=0;j<m;j++){const a=o+j,b=o+(j+1)%m;f?ix.push(k,b,a):ix.push(k,a,b)}};if(capA)cap(0,0,1);if(capB)cap(rings.length-1,(rings.length-1)*m,0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}
const BODIES={};
export const loadBody=async s=>BODIES[s]||(BODIES[s]=import(`./body-${s}.js`).then(m=>new Body({...m.default,f:s==='f'},m.data)));

/* ---------- uniformes ---------- */
// ac = destaque escolhido pela pessoa, bs = cor de base
export function outfit(kind,sex,ac='#C1FF00',bs='#16191D',young=false){
  const f=sex==='f',dk='#101317',o={cloth:[],shoe:null,glove:null,hair:f?'rabo':'curto'},add=(...a)=>o.cloth.push(...a),tee=(c,d,t='malha',x={})=>({t:'top',manga:.62,hem:.965,gola:.082,cor:c,det:d,tec:t,solto:.45,...x}),tank=(c,d,x={})=>({t:'top',manga:-.17,hem:.965,gola:.1,cor:c,det:d,tec:'malha',solto:.3,...x}),
  short=(c,d,l=.5,x={})=>({t:'bot',perna:l,cos:1.02,cor:c,det:d,tec:'malha',solto:.8,...x}),leg=(c,d,l=1.8,x={})=>({t:'bot',perna:l,cos:1.03,cor:c,det:d,tec:'lycra',solto:0,...x}),crop=(c,d)=>({t:'top',manga:-.1,hem:young?.965:1.13,gola:.098,cor:c,det:d,tec:'lycra',solto:.3,liso:1}),sock=(h,c)=>({t:'sock',alt:h,cor:c,det:c,tec:'malha',lista:0});
  const run={cor:'#F2F4F0',det:ac,sola:'#fff'},black={cor:'#15181b',det:ac,sola:'#e9ece6'};
  switch(kind){
   case'anatomia':add(f?crop('#1b1f24','#1b1f24'):null,{t:'bot',perna:.2,cos:.985,cor:'#1b1f24',det:'#1b1f24',tec:'lycra',solto:0,lista:0});break;
   case'jiujitsu':case'judo':case'karate':case'taekwondo':{const c=kind==='jiujitsu'?(bs==='#16191D'?'#23406f':bs):'#eceee9';add({t:'top',gi:1,manga:1.72,hem:.8,gola:.085,cor:c,det:c,bar:c,tec:'kimono',solto:1.25,lista:0},{t:'bot',perna:1.72,cos:1.04,cor:c,det:c,bar:c,tec:'kimono',solto:1.3,lista:0});o.belt=kind==='jiujitsu'?'#5a2d91':'#14161a';break}
   case'muaythai':if(f||young)add(young?tank(bs,ac):crop(bs,ac));add(short('#d9462a','#f4c64a',.36,{tec:'cetim',solto:1.5}));o.glove={cor:'#c7321f',det:'#f3f3ee'};o.wrap=1;break;
   case'boxe':if(f||young)add(young?tank(bs,ac):crop(bs,ac));add(short(ac==='#C1FF00'?'#14171a':bs,ac,.62,{tec:'cetim',solto:1.35}));o.glove={cor:'#16191D',det:ac};o.shoe={cor:'#16191D',det:ac,sola:'#e8e8e4',cano:1};break;
   case'futebol':case'handebol':add(tee(ac==='#C1FF00'?'#f2f4ef':ac,bs),short(bs,'#f2f4ef',.62),sock(.42,'#f2f4ef'));o.shoe={cor:'#16191D',det:ac,sola:'#C1FF00'};break;
   case'basquete':case'volei':add(tank(bs,ac,{solto:.7}),short(bs,ac,.78,{solto:1.2}),sock(.16,'#eceeea'));o.shoe={...run,cano:1};break;
   case'corrida':case'caminhada':case'trilha':add(f?tank(ac,bs,{solto:.15}):tank(ac,bs),f?leg(bs,ac,.55):short(bs,ac,.4),sock(.13,'#f1f3ee'));o.shoe={cor:'#FF6732',det:'#F8FAFC',sola:'#F8FAFC'};break;
   case'natacao':add(f?{t:'top',manga:-.1,hem:.9,gola:.1,cor:bs,det:ac,tec:'lycra',solto:0}:null,leg('#101418',ac,f?.5:.68));o.cap=ac;o.hair='touca';break;
   case'ciclismo':add(tee(ac,bs,'lycra',{solto:.08,manga:.55}),leg('#111417',ac,.72),sock(.17,'#f1f3ee'));o.shoe={cor:'#f1f3ee',det:'#111417',sola:'#111417'};o.helmet=ac;break;
   case'pilates':case'yoga':case'danca':case'balé':add(f?crop(bs,ac):tank(bs,ac,{tec:'lycra',solto:.05}),leg(f?'#2b3138':'#1b1f24',ac,1.72));if(kind==='danca')o.shoe=run,add(sock(.12,'#f1f3ee'));o.hair=f?'coque':'curto';break;
   default:add(f?crop(ac,bs):tank(bs,ac),f?leg(bs,ac,1.72):short('#22272c',ac,.56),sock(.13,'#eceeea'));o.shoe=black;
  }
  if(young&&!o.cloth.some(c=>c?.t==='top'))add(tee(bs,ac));o.cloth=o.cloth.filter(Boolean);return o}
export const TONES=[['#e2ab8a','#b87455','#b4544a','#3a2417'],['#c98d66','#95593a','#9d4a3c','#21150e'],['#a06a45','#6d4027','#7d3a2f','#160e0a'],['#6d432b','#432515','#5a2a22','#0d0908']];

/* ---------- atleta ---------- */
export class Athlete{
  constructor(B,sex,kit,tone=1){this.B=B;this.sex=sex;this.root=new THREE.Group();const m=B.meta,rig=this.rig=new Rig(m);this.root.add(rig.root);this.h=1.75;this.parts=[];this.inf=[0,0,0];this.blink=2;this.tone=TONES[tone]||TONES[1];
    const D=B.D,n=D.n;this.cov=new Float32Array(n);
    const all=D.I;const[g,pick]=B.geo(all,D.P,{edge:B.edge});g.setAttribute('normal',new THREE.BufferAttribute(pick(B.N,3),3));g.morphAttributes.normal=B.MN.map(a=>new THREE.BufferAttribute(pick(a,3),3));g.setAttribute('fib',new THREE.BufferAttribute(pick(B.f.ax,3),3));g.setAttribute('cov',new THREE.BufferAttribute(new Float32Array(n),1));g.setAttribute('hl',new THREE.BufferAttribute(new Float32Array(n),1));const mu=new Float32Array(n);for(let i=0;i<n;i++)mu[i]=B.top[i]>=0?1:0;g.setAttribute('mu',new THREE.BufferAttribute(pick(smoothF(mu,B.adj,2),1),1));this.src=g.userData.src;
    this.skin=this.sm(g,skinMat(B.J,m.ex,this.tone));this.skin.userData.keep=1;this.root.add(this.skin);this.face();this.wear(kit);
    // pontos de contato com o chão
    const ct=[];for(let i=0;i<n;i+=9)ct.push(i);for(let i=0;i<n;i++)if(B.D.P[i*3+1]<.03&&i%3===0)ct.push(i);this.ct=ct;this.pose(STAND)}
  sm(g,mat){const m=new THREE.SkinnedMesh(g,mat);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.bind(this.rig.sk,new THREE.Matrix4());m.morphTargetInfluences=this.inf;return m}
  on(bone,o,pos,rot){const w=this.rig.P[bone];o.position.copy(pos).sub(w);if(rot)o.rotation.copy(rot);o.traverse(x=>{if(x.isMesh)x.castShadow=true});this.rig.b[bone].add(o);this.parts.push(o);return o}
  face(){const ex=this.B.meta.ex,sph=new THREE.SphereGeometry(1,28,20),w=hook(std({color:'#fff',roughness:.08,clearcoat:1}),{uI:U(C(['#4a2f1c','#3a2416','#2a1a10','#1f130c'][TONES.indexOf(this.tone)]||'#3a2416')),uB:U(.12),uS:U(C(this.tone[1]))},'varying vec3 vR;\n','vR=position;','varying vec3 vR;uniform vec3 uI,uS;uniform float uB;\n'+NOISE,`float r=length(vR.xy);float a=atan(vR.y,vR.x);vec3 c=vec3(.86,.83,.8);c=mix(c,uI*(.7+.8*ns(vec3(a*9.,r*8.,1.))),smoothstep(.47,.43,r)*step(0.,vR.z));c=mix(c,vec3(.02),smoothstep(.2,.17,r)*step(0.,vR.z));c*=1.-.55*smoothstep(.36,.46,r)*smoothstep(.5,.46,r);c*=mix(.45,1.,smoothstep(.75,.05,vR.y));float ld=mix(.62,-.75,uB);c=mix(c,uS*.82,smoothstep(ld-.05,ld+.05,vR.y));c=mix(c,vec3(.03),smoothstep(.07,.0,abs(vR.y-ld))*.8);diffuseColor.rgb=c;`);this.eyeU=w.userData.u;this.lid=.12;this.eyes=[];
    for(const s of'LR'){const e=ex['eye'+s],o=new THREE.Mesh(sph,w);o.scale.setScalar(e[3]*.985);this.on('head',o,V(e[0],e[1],e[2]));this.eyes.push(o)}this.keep=this.parts.length}
  strip(){while(this.parts.length>this.keep){const o=this.parts.pop();o.removeFromParent();o.traverse?.(x=>x.geometry?.dispose())}for(const m of this.cl||[]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}this.cl=[];this.cov.fill(-1)}
  wear(kit){this.strip();this.kit=kit;const B=this.B,{P,n,I}=B.D,f=B.f;
    for(const g of kit.cloth)this.cloth(g);
    if(kit.shoe)for(const s of'LR')this.shoe(s,kit.shoe);
    if(kit.glove)for(const s of'LR')this.glove(s,kit.glove);if(kit.wrap)this.cloth({t:'wrap',cor:'#eceae2',det:'#eceae2',tec:'malha',lista:0});
    if(kit.belt)this.belt(kit.belt);this.hair(kit);if(kit.helmet)this.helmet(kit.helmet);this.fist(kit.glove?1:0);
    const a=this.skin.geometry.attributes.cov;this.src.forEach((s,j)=>a.array[j]=this.cov[s]);a.needsUpdate=true}
  // Casca de tecido: suaviza a malha, afasta do corpo e corta a barra por pixel
  cloth(g){const B=this.B,{P,n,I}=B.D,N=B.N,f=B.f,J=B.J,fld=new Float32Array(n),sid=new Float32Array(n).fill(-1);
    for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],ax=Math.abs(x),arm=f.arm[i];let v=-1;
      if(g.t==='top'){const nk=J.neck,front=z>nk.z-.01,r=Math.hypot(x*.92,(y-(nk.y+.012))*(front?.8:1.35),(z-nk.z+.01)*.9);v=Math.min(y-g.hem+(front?0:.0),(g.manga-arm)*.25,(r-g.gola)*(1));if(y>1.545||f.head[i]>.75)v=-1;if(arm>.05&&g.hem>.9&&y<g.hem)v=(g.manga-arm)*.25;if(arm>.35)v=(g.manga-arm)*.25;if(g.gi&&front&&arm<.2){const o=.056*ss(y,1.2,1.5);v=Math.min(v,ax-o+.004)}const sd=Math.abs(N[i*3+2]);sid[i]=arm>.02?.12-Math.abs(arm-.0)*.0-1:(ax>.09&&y<1.34?.30-sd:-1)}
      else if(g.t==='bot'){const l=y>J.shL.y?(J.thL.y-y)/(J.thL.y-J.shL.y):1+(J.shL.y-y)/(J.shL.y-J.ftL.y);v=Math.min(g.cos-y,(g.perna-l)*.42);if(arm>-.2||f.ha[i]>.1)v=-1;const out=N[i*3]*(x>0?1:-1),sd=Math.abs(N[i*3+2]);sid[i]=out>0?.3-sd:-1}
      else if(g.t==='sock'){v=Math.min(g.alt-y,1);if(f.ha[i]>0)v=-1}
      else{ // ataduras de tornozelo
        v=Math.min(.21-y,y-.045,P[i*3+2]<.14?1:.0);}
      fld[i]=v}
    const keep=[];for(let i=0;i<I.length;i+=3)if(Math.max(fld[I[i]],fld[I[i+1]],fld[I[i+2]])>0)keep.push(I[i],I[i+1],I[i+2]);
    const L=g.solto||0,pos=new Float32Array(n*3),it=Math.round(2+L*26),lay=(g.t==='top'?.0045:.0025)+(g.t==='sock'?-.0008:0);let S=P;
    if(L>.02||g.t==='sock'){const c=[0,1,2].map(k=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=P[i*3+k];const b=smoothF(a,B.adj,it,.6);if(L<.4)return b;const d=smoothF(b,B.adj,70,.65);for(let i=0;i<n;i++){const y=P[i*3+1],m=ss(y,.76,.83)*(1-ss(y,1.0,1.08))*(P[i*3+2]<.06?1:.75)*(f.arm[i]>0?0:1);b[i]=lerp(b[i],d[i],m)}return b});S=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)S[i*3+k]=c[k][i]}
    for(let i=0;i<n;i++){const nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2],x=P[i*3],y=P[i*3+1],z=P[i*3+2];let dx=S[i*3]-x,dy=S[i*3+1]-y,dz=S[i*3+2]-z,d=dx*nx+dy*ny+dz*nz;let flare=0;if(g.t==='bot'&&L){const l=clamp((J.thL.y-y)/(J.thL.y-J.shL.y)/g.perna,0,1);flare=L*.016*l}else if(g.t==='top'&&L){flare=g.liso?.002:L*(.006+.012*ss(f.arm[i],.1,g.manga)*(g.manga>0?1:0)+.010*ss(1.2-y,0,.25)*(f.arm[i]<0?1:0))}
      const a=Math.atan2(nx,nz),fold=L&&!g.liso?(Math.sin(a*5+y*16+(x>0?1:0))*Math.sin(a*3-y*11)*.5+.5)*.0075*L:0,want=lay+flare+fold;let k=want-Math.min(d,0)*1;if(d>0)k=want+d*.3;const t=Math.min(1,L*1.4);const tx=dx-d*nx,ty=dy-d*ny,tz=dz-d*nz;pos[i*3]=x+tx*t*.8+nx*(lay+(k-lay)*1+Math.min(d,0));pos[i*3+1]=y+ty*t*.8+ny*(k+Math.min(d,0));pos[i*3+2]=z+tz*t*.8+nz*(k+Math.min(d,0));if(d<0||(L>=.4&&P[i*3+1]>.78&&P[i*3+1]<1.05&&f.arm[i]<0&&d>0)){const want=d>0?d+lay+flare:lay+flare+fold;pos[i*3]=x+tx*t*.8+nx*want;pos[i*3+1]=y+ty*t*.8+ny*want;pos[i*3+2]=z+tz*t*.8+nz*want}
      this.cov[i]=Math.max(this.cov[i],fld[i]-(g.t==='top'||g.t==='bot'?L*.012:0))}
    if(g.t==='bot'){const nb=40,y0=.8,y1=1.06,pk=new Float32Array(nb).fill(9),bn=y=>clamp((y-y0)/(y1-y0)*nb|0,0,nb-1),S2=new Set(keep);for(const i of S2){const y=pos[i*3+1],x=Math.abs(pos[i*3]);if(y>y0&&y<y1&&pos[i*3+2]<0&&x<.13){const b=bn(y);pk[b]=Math.min(pk[b],pos[i*3+2])}}
      let q=pk.map(v=>v>8?0:v);for(let r=0;r<6;r++)q=q.map((v,i)=>(q[Math.max(0,i-1)]+v*2+q[Math.min(nb-1,i+1)])/4);for(const i of S2){const y=pos[i*3+1],x=Math.abs(pos[i*3]);if(y>y0&&y<y1&&pos[i*3+2]<0&&x<.11){const u=clamp((y-y0)/(y1-y0)*nb-.5,0,nb-1.01),b=u|0,z=lerp(q[b],q[b+1],u-b),w=ss(y,y0,y0+.05)*(1-ss(y,y1-.05,y1))*(1-ss(x,.05,.11));pos[i*3+2]=lerp(pos[i*3+2],Math.min(pos[i*3+2],z*.985),w)}}}
    const[geo]=B.geo(keep,pos,{fld,sid});geo.computeVertexNormals();const m=this.sm(geo,clothMat(g));this.cl.push(m);this.root.add(m)}
  shoe(s,k){const B=this.B,{P,n}=B.D,f=B.f,sg=s==='L'?1:-1,pt=[];for(let i=0;i<n;i++)if(P[i*3]*sg>0&&f.ft[i]>.5&&P[i*3+1]<.085)pt.push([P[i*3],P[i*3+1],P[i*3+2],i]);
    let hl=pt.reduce((a,p)=>p[2]<a[2]?p:a),to=pt.reduce((a,p)=>Math.hypot(p[0]-hl[0],p[2]-hl[2])>Math.hypot(a[0]-hl[0],a[2]-hl[2])?p:a);const ax=V(to[0]-hl[0],0,to[2]-hl[2]),L=ax.length();ax.normalize();const sd=V(ax.z,0,-ax.x),o=V(hl[0],0,hl[2]);const K=9,W=Array.from({length:K},()=>[9,-9,0]);for(const p of pt){const q=V(p[0],0,p[2]).sub(o),u=clamp(Math.floor(q.dot(ax)/L*K),0,K-1),l=q.dot(sd);W[u][0]=Math.min(W[u][0],l);W[u][1]=Math.max(W[u][1],l);W[u][2]=Math.max(W[u][2],p[1])}
    const at=(u,j)=>{const x=clamp(u*K-.5,0,K-1.001),i=Math.floor(x);return lerp(W[i][j],W[i+1][j],x-i)},M=26,ring=(u,fn)=>Array.from({length:M},(_,j)=>{const a=j/M*Math.PI*2,c=Math.cos(a),q=Math.sin(a);return fn(u,Math.sign(c)*Math.abs(c)**.72,Math.sign(q)*Math.abs(q)**.72,a)});
    const place=(u,l,y)=>o.clone().addScaledVector(ax,u*(L+.026)-.012).addScaledVector(sd,l).setY(y);const env=u=>Math.sqrt(clamp(1-((u-.5)*2)**2*(u>.5?.9:.72),.02,1))**.55;
    const up=[],so=[];for(let i=0;i<=22;i++){const u=i/22,e=env(u),l0=at(u,0)-.007,l1=at(u,1)+.007,c=(l0+l1)/2,r=(l1-l0)/2*lerp(.55,1,e),top=u<.42?lerp(.098,.088,u/.42)+(k.cano?.035*(1-ss(u,.2,.42)):0):lerp(.088,.036,ss(u,.42,1)),h=Math.max(.02,top*lerp(.55,1,Math.min(1,e*1.15)));up.push(ring(u,(u,cc,qq)=>place(u*.978+.011,c+cc*r*(qq>0?1-.34*qq*(u<.42?1:.8):1),.006+(qq*.5+.5)*h)));const r2=r+.006;so.push(ring(u,(u,cc,qq)=>place(u,c+cc*r2*lerp(.9,1,e),(qq>0?.021+.008*ss(u,.75,1)+.006*(1-ss(u,0,.25)):-.012+.012*ss(u,.8,1)*1.1)+0)))}
    const G=new THREE.Group(),um=hook(std({roughness:.72,sheen:.3}),{uC:U(C(k.cor)),uA:U(C(k.det)),uO:U(o),uX:U(ax),uL:U(L),uS:U(sd)},'varying vec3 vR;\n','vR=position;','varying vec3 vR;uniform vec3 uC,uA,uO,uX,uS;uniform float uL;\n'+NOISE,`vec3 q=vR-uO;float u=dot(q,uX)/uL,l=dot(q,uS);vec3 c=uC;float w=smoothstep(.013,.010,abs(u-.42-(vR.y-.03)*2.4))*step(.022,vR.y)*step(vR.y,.066);c=mix(c,uA,w);c=mix(c,uA,smoothstep(.13,.1,u)*step(.035,vR.y));float lace=step(.42,u)*step(u,.72)*step(.052,vR.y)*smoothstep(.02,.016,abs(l-.0));c=mix(c,mix(uC*.55,vec3(.93),step(.5,fract(u*22.))),lace*.85);c*=.86+.2*ns(vR*700.);diffuseColor.rgb=c;`,'normal=bump(-vViewPosition,normal,sin(vR.x*1900.)*sin(vR.z*1900.)+ns(vR*260.),.0003);');
    G.add(new THREE.Mesh(loft(up),um),new THREE.Mesh(loft(so),std({color:k.sola,roughness:.6,side:THREE.DoubleSide})));if(sg<0)G.children.forEach(m=>0);this.on('ft'+s,G,V(0,0,0));G.position.copy(this.rig.P['ft'+s]).negate();for(let i=0;i<n;i++)if(P[i*3]*sg>0&&f.ft[i]>.35&&P[i*3+1]<.075)this.cov[i]=1}
  glove(s,k){const r=this.rig,w=r.P['ha'+s],d=r.rest['ha'+s],kn=r.kn[s],nm=d.clone().cross(kn).normalize();const pal=nm.clone().multiplyScalar(nm.y>0?-1:1);const G=new THREE.Group(),m=std({color:k.cor,roughness:.3,clearcoat:.55,clearcoatRoughness:.35}),mt=std({color:k.det,roughness:.55});
    const S=(m,p,R,sc)=>{const x=new THREE.Mesh(new THREE.SphereGeometry(1,30,22),m);x.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(kn,d,kn.clone().cross(d)));x.scale.set(...sc);x.position.copy(w).addScaledVector(d,p[0]).addScaledVector(pal,p[1]).addScaledVector(kn,p[2]);G.add(x);return x};
    S(m,[.088,.004,0],0,[.066,.082,.062]);S(m,[.118,.022,0],0,[.063,.052,.05]);S(m,[.06,.03,-.05],0,[.026,.052,.03]);
    const ring=(a,r1,b,r2,m)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,b-a,30,1,false),m);c.quaternion.setFromUnitVectors(Y,d);c.position.copy(w).addScaledVector(d,(a+b)/2);G.add(c)};ring(-.055,.05,.03,.052,m);ring(-.052,.0515,-.012,.0535,mt);this.on('ha'+s,G,V());G.position.copy(w).negate();const{P,n}=this.B.D;for(let i=0;i<n;i++)if((s==='L')===(P[i*3]>0)&&this.B.f.ha[i]>.5)this.cov[i]=1}
  belt(c){const{P,n}=this.B.D,pts=[];const y0=.985;for(let k=0;k<40;k++){const a=k/40*Math.PI*2,dx=Math.sin(a),dz=Math.cos(a);let r=0;for(let i=0;i<n;i++)if(Math.abs(P[i*3+1]-y0)<.02&&this.B.f.arm[i]<-.2)r=Math.max(r,P[i*3]*dx+(P[i*3+2]-.03)*dz);pts.push([a,r+.036])}
    const rings=pts.map(([a,r])=>[[.006,.021],[.006,-.021],[-.004,-.021],[-.004,.021]].map(([e,h])=>V(Math.sin(a)*(r+e),y0+h,Math.cos(a)*(r+e)+.03)));rings.push(rings[0]);const G=new THREE.Group(),m=std({color:c,roughness:.85,side:THREE.DoubleSide});G.add(new THREE.Mesh(loft(rings,0,0),m));const z=.03+pts[0][1]+.012,kn=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),m);kn.scale.set(.036,.026,.02);kn.position.set(0,y0,z);G.add(kn);for(const s of[1,-1]){const t=new THREE.Mesh(new THREE.BoxGeometry(.036,.24,.007,1,6,1),m);t.position.set(s*.045,y0-.12,z+.006);t.rotation.set(-.06,0,s*.26);G.add(t);const e=new THREE.Mesh(new THREE.BoxGeometry(.037,.05,.008),std({color:s>0?'#14161a':c,roughness:.9}));e.position.y=-.075;t.add(e)}this.on('hips',G,V());G.position.copy(this.rig.P.hips).negate()}
  hair(kit){const B=this.B,{P,n,I}=B.D,N=B.N,f=B.f,st=kit.hair,fld=new Float32Array(n),ey=B.meta.ex.eyeL[1];
    for(let i=0;i<n;i++){const x=Math.abs(P[i*3]),y=P[i*3+1]-ey,z=P[i*3+2];const line=z>.165?.062+(.2-z)*.3-x*.12:z>.11?lerp(.012,.0725-x*.12,ss(z,.11,.165)):z>.075?lerp(.022,.012,(z-.075)/.035):lerp(-.072,.022,ss(z,.05,.078));fld[i]=f.head[i]<.4||(x>.0785&&y<.03)?-.02:y-line}
    const fl=smoothF(fld,B.adj,2),keep=[];for(let i=0;i<I.length;i+=3)if(Math.max(fl[I[i]],fl[I[i+1]],fl[I[i+2]])>-.004)keep.push(I[i],I[i+1],I[i+2]);
    const cap=st==='touca',layers=cap?1:st==='curto'?14:12,H=cap?.004:st==='curto'?.017:.012;const c=cap?kit.cap:this.tone[3];
    for(let k=0;k<layers;k++){const t=(k+1)/layers,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const y=P[i*3+1]-ey,z=P[i*3+2],top=st==='curto'?lerp(.22,1,ss(y,.035,.095)):.75+.25*ss(y,.0,.09);const h=H*t*top*ss(fl[i],-.004,.02);const bk=st==='curto'?.35:-.9;pos[i*3]=P[i*3]+N[i*3]*h;pos[i*3+1]=P[i*3+1]+N[i*3+1]*h+.0015*t;pos[i*3+2]=P[i*3+2]+N[i*3+2]*h+bk*h*.35}
      const[g]=B.geo(keep,pos,{fld:fl});g.computeVertexNormals();const m=hook(std({roughness:cap?.3:.62,clearcoat:cap?.5:0,sheen:cap?0:.12,specularIntensity:cap?1:.35,sheenColor:C('#a98a6a'),side:THREE.DoubleSide}),{uC:U(C(c)),uK:U(t),uM:U(cap?2:st==='curto'?0:1)},'attribute vec3 rest;attribute float ao,fld;varying vec3 vR;varying float vL,vA;\n','vR=rest;vL=fld;vA=ao;','varying vec3 vR;varying float vL,vA;uniform vec3 uC;uniform float uK,uM;\n'+NOISE,
        `float d;if(uM>1.5){if(vL<-.001)discard;d=1.;diffuseColor.rgb=uC*(.94+.06*ns(vR*500.));}else{vec3 q=uM<.5?vR*vec3(1250.,1250.,700.):vec3(vR.x*1500.,vR.y*1500.,vR.z*120.);float s=ns(q);float ed=smoothstep(-.004,.016,vL+(ns(vR*1100.)-.5)*.007);if(s*(.35+.65*ed)<uK*.72+(1.-ed)*.42)discard;diffuseColor.rgb=uC*(.55+1.1*uK*s)*(.7+.3*vA);}`);const h=this.sm(g,m);h.castShadow=k===layers-1||cap;this.cl.push(h);this.root.add(h)}
    this.tail=null;if(!cap&&(st==='rabo'||st==='coque')){const hm=hook(std({roughness:.55,specularIntensity:.4}),{uC:U(C(c))},'varying vec3 vR;\n','vR=position;','varying vec3 vR;uniform vec3 uC;\n'+NOISE,'float a=atan(vR.x,vR.z);float s=ns(vec3(a*14.,vR.y*7.,length(vR.xz)*30.))*.6+ns(vec3(a*40.,vR.y*10.,1.))*.4;diffuseColor.rgb=uC*(.5+.9*s);','float a2=atan(vR.x,vR.z);normal=bump(-vViewPosition,normal,ns(vec3(a2*30.,vR.y*8.,2.)),.0016);');const base=V(0,ey+.062,-.004);
      if(st==='coque'){const b=new THREE.Mesh(new THREE.SphereGeometry(.036,26,20),hm);b.scale.set(1.1,1,.9);this.on('head',b,V(0,ey+.085,-.018))}
      else{const g=new THREE.Group();const rs=[];for(let i=0;i<=22;i++){const u=i/22,r=.021*(1-.25*u)*(u>.8?Math.sqrt(1-((u-.8)/.2)**2)+.02:1)*(u<.12?lerp(.55,1,u/.12):1)+.003*Math.sin(u*9);rs.push(Array.from({length:16},(_,j)=>{const a=j/16*6.283;return V(Math.cos(a)*r*1.15,-u*.25+.0,Math.sin(a)*r)}))}const t=new THREE.Mesh(loft(rs),hm);g.add(t);const el=new THREE.Mesh(new THREE.TorusGeometry(.015,.006,10,24),std({color:kit.cloth[0]?.det||'#C1FF00'}));el.rotation.x=Math.PI/2;el.position.y=-.012;g.add(el);this.on('head',g,base);this.tail=g}}}
  helmet(c){const ey=this.B.meta.ex.eyeL[1],G=new THREE.Group(),m=std({color:c,roughness:.3,clearcoat:.8}),d=std({color:'#111417',roughness:.6});const sh=new THREE.Mesh(new THREE.SphereGeometry(1,40,20,0,6.3,0,1.62),m);sh.scale.set(.092,.092,.128);G.add(sh);for(let i=-2;i<=2;i++){const v=new THREE.Mesh(new THREE.CapsuleGeometry(.0068,.13-Math.abs(i)*.022,6,12),d);v.rotation.x=Math.PI/2;v.position.set(i*.027,.0905-Math.abs(i)**2*.0085,.005);G.add(v)}const r=new THREE.Mesh(new THREE.TorusGeometry(1,.05,10,50),d);r.scale.set(.092,.128,.12);r.rotation.x=Math.PI/2;r.position.y=-.004;G.add(r);G.position.y=0;G.rotation.x=.08;this.on('head',G,V(0,ey+.052,.095),new THREE.Euler(.08,0,0));
    const s=new THREE.Mesh(new THREE.TorusGeometry(.064,.0085,10,30,Math.PI),std({color:'#0b0d0f',roughness:.08,clearcoat:1}));s.scale.set(1.12,1.3,1.6);s.rotation.x=Math.PI/2;this.on('head',s,V(0,ey+.002,.138),new THREE.Euler(Math.PI/2,0,0))}
  fist(v){this.inf[2]=v}
  body(cm,kg){const m=cm/100,b=kg/(m*m);this.inf[0]=clamp((21.5-b)/5.5,0,1.1);this.inf[1]=clamp((b-24.5)/13,0,1.25);this.root.scale.setScalar(m/1.75)}
  anatomy(on){this.skin.material.userData.u.uAn.value=on?1:0}
  light(list,k=1){const B=this.B,ids=(list||[]).map(x=>MK.indexOf(x)).filter(x=>x>=0),a=this.skin.geometry.attributes.hl;this.src.forEach((s,j)=>{let v=0;for(const m of ids)v=Math.max(v,B.mus[m][s]);a.array[j]=v});a.needsUpdate=true;this.skin.material.userData.u.uHi.value=ids.length?k:0;this.lit=list}
  muscleAt(face){const a=[face.a,face.b,face.c].map(j=>this.B.top[this.src[j]]).filter(x=>x>=0);return a.length?MK[a[0]]:null}
  // centro do músculo no corpo em pé, para levar a câmera
  spot(k){const m=MK.indexOf(k),{P,n}=this.B.D,N=this.B.N,c=V(),d=V();let w=0;for(let i=0;i<n;i++){const x=this.B.mus[m][i];if(x>.5&&P[i*3]>=-.002){c.add(V(P[i*3],P[i*3+1],P[i*3+2]));d.add(V(N[i*3],N[i*3+1],N[i*3+2]));w++}}c.multiplyScalar(1/w);return{p:c,yaw:Math.atan2(d.x,d.z)}}
  low(){const s=this.skin,v=V();let lo=9;for(const i of this._ci||(this._ci=this.ct.map(c=>this.src.indexOf(c)))){s.getVertexPosition(i,v);if(v.y<lo)lo=v.y}return lo-(this.kit.shoe?.012:0)}
  pose(p,o={}){const r=this.rig,h=r.b.hips;r.apply(p);h.position.copy(r.hip0);if(o.root)h.position.set(...o.root);h.updateMatrixWorld(true);r.root.updateWorldMatrix(true,true);if(!o.root||o.ground){const inv=this.root.matrixWorld.clone().invert();this._f=(this._f||0)+1;h.position.y-=this.lowL(inv)-(o.lift||0);if(o.anchor){const b=r.b[o.anchor];h.updateMatrixWorld(true);const q=b.getWorldPosition(V()).applyMatrix4(inv);if(o.at){h.position.x+=o.at.x-q.x;h.position.z+=o.at.z-q.z}}h.updateMatrixWorld(true)}}
  lowL(inv){r_v.setFromMatrixPosition(this.root.matrixWorld);const k=this.root.scale.x;return(this.low0()-0)/1}
  low0(){ // altura mínima no espaço do atleta
    const r=this.rig,s=this.skin;const inv=M4.copy(this.root.matrixWorld).invert();let lo=9;const{P,SI,SW}=this.B.D;const T=this._T||(this._T=r.list.map(()=>new THREE.Matrix4()));r.list.forEach((b,i)=>T[i].multiplyMatrices(inv,b.matrixWorld).multiply(r.sk.boneInverses[i]));for(const i of this.ct){let y=0;for(let k=0;k<4;k++){const w=SW[i*4+k];if(!w)continue;const e=T[SI[i*4+k]].elements;y+=w*(e[1]*P[i*3]+e[5]*P[i*3+1]+e[9]*P[i*3+2]+e[13])}if(y<lo)lo=y}return lo-(this.kit.shoe?.012:0)}
  at(bone,off){const v=off?V(...off):V();return this.rig.b[bone].localToWorld(v)}
  grip(s,k=.085){return this.rig.b['ha'+s].localToWorld(this.rig.rest['ha'+s].clone().multiplyScalar(k).addScaledVector(this.pal(s),.022))}
  pal(s){const n=this.rig.rest['ha'+s].clone().cross(this.rig.kn[s]).normalize();return n.y>0?n.negate():n}
  live(t,dt){this.blink-=dt;if(this.blink<-.15)this.blink=2+Math.random()*3.5;this.eyeU.uB.value=this.blink<0?1:this.lid;if(this.skin.material.userData.u)this.skin.material.userData.u.uTm.value=t;if(this.tail){const p=this.at('head');const v=this.pv?p.clone().sub(this.pv).multiplyScalar(1/Math.max(dt,.008)):V();this.pv=p;this.ts=(this.ts||V()).lerp(v,.12);const q=this.rig.b.head.getWorldQuaternion(Q()).invert(),d=V(0,-1,0).add(V(0,0,-.35).applyQuaternion(q.clone().invert())).addScaledVector(this.ts,-.32).normalize().applyQuaternion(q);this.tail.quaternion.setFromUnitVectors(V(0,-1,0),d)}}
  mood({brow=0,mouth=0,smile=0,lid=.12}={}){const u=this.skin.material.userData.u;u.uBr.value=brow*.004;u.uMo.value=mouth;u.uSm.value=smile;this.lid=lid}
  dispose(){this.strip();this.root.removeFromParent()}
}
const M4=new THREE.Matrix4(),r_v=V();
const SIDES={ua:1,fa:1,ha:1,th:1,sh:1,ft:1};
export function expand(p){const o={};for(const k in p)if(SIDES[k]){o[k+'L']=p[k];o[k+'R']=[-p[k][0],p[k][1],p[k][2]]}for(const k in p)if(!SIDES[k])o[k]=p[k];return o}
export function blend(a,b,t){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const li=/[LR]$|^bar/.test(k),A=a[k]||(li?b[k]:[0,0,0]),B=b[k]||(li?a[k]:[0,0,0]);if(k==='wq'||typeof A==='number'){o[k]=lerp(+A||0,+B||0,t);continue}o[k]=A.map((x,i)=>lerp(x,B[i],t));if(li&&k[0]!=='b'&&k.length<5){const d=A[0]*B[0]+A[1]*B[1]+A[2]*B[2];if(d<0){const s=4*t*(1-t)*.75;o[k][0]+=(k.endsWith('L')?1:-1)*s*(k[0]==='u'||k[0]==='t'?1:.45);o[k][2]+=s*.4}}}return o}
export const STAND=expand({ua:[.2,-1,-.02],fa:[.1,-1,.2],ha:[.02,-1,.16],th:[.1,-1,.02],sh:[.05,-1,-.05]});
