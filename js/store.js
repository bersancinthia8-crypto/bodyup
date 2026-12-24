// Estado, gravação no aparelho e sincronização privada por pessoa.
import * as E from './engine.js';import {MEDALS} from './data.js';
const K='bodyup1';export const today=()=>E.iso();
export const blank=()=>({v:1,u:0,prof:null,days:{},led:{},xp:0,gems:0,prot:0,med:{},sel:{},swap:{},have:[],bought:[],body:[],chat:[],plan:'teste',theme:'auto',skin:['#FF7138','#15190F'],own:[],size:250,done:0,ref:0});
export let S=blank();const subs=[];export const onChange=f=>subs.push(f);let events=[];
export const D=(k=today())=>S.days[k]||(S.days[k]={});
try{const r=JSON.parse(localStorage.getItem(K));if(r?.v)S={...blank(),...r}}catch{}
const local=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}};
let db=null,uid=null,busy=false,dirty=false,tm;export let cloud='local';
const ref=()=>db.doc(`data/users/${uid}/estado`);
async function push(){if(!db||busy){dirty=true;return}busy=true;dirty=false;try{await ref().set({u:S.u,json:JSON.stringify(S)});cloud='nuvem'}catch(e){cloud='local'}busy=false;if(dirty)push()}
export async function connect(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;db=d;uid=id;const s=await ref().get();if(s.exists){const r=s.data();if(r.u>S.u){const v=JSON.parse(r.json);if(v?.v){S={...blank(),...v};local();subs.forEach(f=>f([],true))}}else if(S.u>r.u)push();cloud='nuvem'}else if(!s.metadata?.fromCache){cloud='nuvem';if(S.prof)push()}}catch{db=null;cloud='local'}}
export function give(id,xp,g,why){if(S.led[id])return false;S.led[id]=1;if(id.startsWith('m:')&&S.x2>Date.now()&&id.split(':')[1].length===10)xp*=2;S.xp+=xp;S.gems+=g;events.push({ty:'xp',xp,g,why});return true}
function rules(){
  const p=S.prof;if(!p)return;const t=today(),d=D(t),m=E.missions(p,d,t);
  for(const x of m)if(x.done&&give(`m:${t}:${x.id}`,20,5,x.t))S.done++;
  const n=m.filter(x=>x.done).length;if(n>=E.need(m.length)&&!d.flame){d.flame=1;const q=E.streak(S.days,t),a=E.flameOf(q);give(`f:${t}`,50,10,'Chama do dia');events.push({ty:'flame',n:q,up:q===1||E.flameOf(q-1)!==a,i:a});for(const[k,xp]of[[7,100],[15,200],[30,500],[60,1000],[90,1500],[180,3000],[365,10000]])if(q>=k)give(`s:${k}`,xp,xp/10,`${k} dias de sequência`)}
  for(const c of challenges())if(c.v>=c.max)give(c.id,c.xp,c.g,c.t);
  for(const c of E.chapters(p,S))if(c.done)give(`cap:${c.k}`,100,20,`Capítulo ${c.i} completo`);else break;
  const D_=Object.values(S.days),st=E.streak(S.days,t),C={passo:S.done>=1,agua:D_.filter(x=>x.water?.length).length>=7,movimento:D_.reduce((a,x)=>a+(x.act?.length||0),0)>=5,sono:D_.filter(x=>x.sleep).length>=7,nutricao:D_.reduce((a,x)=>a+Object.values(x.meals||{}).filter(y=>y.eaten).length+(x.extra?.length||0),0)>=15,missoes:S.done>=100,lenda:E.levelOf(S.xp).n>=7};for(const k of[7,30,60,90,180,365])C['d'+k]=st>=k;
  for(const[k,nm]of MEDALS)if(C[k]&&!S.med[k]){S.med[k]=t;events.push({ty:'medal',k,nm})}
}
export function challenges(){const t=today(),w0=E.day(t,-((E.wd(t)+6)%7)),mo=t.slice(0,7),W=Array.from({length:7},(_,i)=>S.days[E.day(w0,i)]).filter(Boolean),M=Object.keys(S.days).filter(k=>k.startsWith(mo)).map(k=>S.days[k]),c=(a,f)=>a.filter(f).length;
  return[{id:`w:${w0}:f`,per:'Semana',t:'Acender a chama em 5 dias',v:c(W,x=>x.flame),max:5,xp:120,g:40},{id:`w:${w0}:a`,per:'Semana',t:'Registrar água em 5 dias',v:c(W,x=>x.water?.length),max:5,xp:80,g:25},{id:`w:${w0}:s`,per:'Semana',t:'Registrar o sono em 4 noites',v:c(W,x=>x.sleep),max:4,xp:80,g:25},{id:`m:${mo}:f`,per:'Mês',t:'Acender a chama em 20 dias',v:c(M,x=>x.flame),max:20,xp:400,g:120},{id:`m:${mo}:m`,per:'Mês',t:'Registrar 40 refeições',v:M.reduce((a,x)=>a+Object.values(x.meals||{}).filter(y=>y.eaten).length+(x.extra?.length||0),0),max:40,xp:300,g:90}]}
export function commit(fn,quiet){events=[];fn?.(S);rules();S.u=Date.now();local();clearTimeout(tm);tm=setTimeout(push,1200);if(!quiet)subs.forEach(f=>f(events))}
export function reset(){S={...blank(),u:Date.now()};try{localStorage.removeItem(K);indexedDB.deleteDatabase('bodyup-fotos')}catch{}if(db)push();subs.forEach(f=>f([],true))}
export function replace(n){S={...blank(),...n};commit(null,true);subs.forEach(f=>f([],true))}
// Fotos: ficam somente neste aparelho
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('bodyup-fotos',1);q.onupgradeneeded=()=>q.result.createObjectStore('f',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(m,f)=>{const d=await idb();return new Promise((r,j)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)})};
export const photos={all:()=>tx('readonly',s=>s.getAll()).catch(()=>[]),add:o=>tx('readwrite',s=>s.put(o)),del:id=>tx('readwrite',s=>s.delete(id))};
// Perfil de demonstração, sempre identificado como exemplo
export function demo(){const t=today(),p={demo:1,name:'Ana',age:29,cm:168,kg:66,sex:'f',goal:'saude',wake:'06:30',sleep:'22:45',act:1,level:2,sleepq:2,sports:[{k:'jiujitsu',name:'Jiu-jitsu',days:[2,4],time:'19:00',min:60,int:'normal'}],gym:'casa',equip:['halteres','colchonete'],budget:2,diet:null,restr:[],no:[],cond:[],lim:[],cook:30,clima:'ameno',ok:1,start:E.day(t,-12)};p.plan=E.weekPlan(p);const n={...blank(),prof:p,xp:1720,gems:285,done:46,body:[{d:E.day(t,-40),cm:168,kg:67.2},{d:E.day(t,-20),cm:168,kg:66.4},{d:E.day(t,-2),cm:168,kg:66}]};
  for(let i=11;i>0;i--){const k=E.day(t,-i),h=n.days[k]={flame:1,water:[7,10,13,16,19].slice(0,3+i%3).map(h=>({t:`${String(h).padStart(2,'0')}:10`,ml:i%2?400:350})),steps:5200+(i*1733)%4200,sleep:6.5+(i%4)*.5,meals:{almoco:{id:['a5','a6','a7'][i%3],eaten:1},cafe:{id:'c6',eaten:1}},habit:1,act:i%2?[{n:i%4===1?'Jiu-jitsu':'Treino BodyUp',min:i%4===1?60:32,rpe:5,...(i%4===3?{sets:[['agachamento',[[12,0],[12,0],[10,0]]],['remada',[[10,6],[10,6]]],['ombros',[[10,4],[9,4]]]]}:{})}]:[]};if(!h.act.length)h.rest=1}
  for(const k of['passo','agua','movimento','sono','nutricao','d7'])n.med[k]=E.day(t,-3);n.days[t]={water:[{t:'06:50',ml:250},{t:'09:30',ml:250}],sleep:7.5};for(const k of[7])n.led['s:'+k]=1;for(const c of E.chapters(p,n))if(c.done)n.led['cap:'+c.k]=1;n.ath={sport:'jiujitsu',sex:'f',tone:1};for(const c of['f','a','s'])n.led[`w:${E.day(t,-((E.wd(t)+6)%7))}:${c}`]=1;n.led[`m:${t.slice(0,7)}:f`]=n.led[`m:${t.slice(0,7)}:m`]=1;return n}
