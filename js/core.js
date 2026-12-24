// Núcleo da interface: rotas, desenho, folhas, avisos e ajudantes comuns.
import * as E from './engine.js';
import {S,D,today} from './store.js';
import {SPORTS} from './data.js';
import {ic,esc,nf,plate,thumbs,pend} from './ui.js';
export const X={},A={},F={},IN={},OBR={};
export const $=s=>document.querySelector(s),app=$('#app'),WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],WDL=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
export let stage=null;export const stageP=import('./scene3d.js').then(m=>{stage=m.stage;stage.lite=!!S.lite;return m}).catch(e=>{console.warn(e);return null});
export const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()},adult=()=>E.band(S.prof.age)==='a',nums=()=>adult()&&!E.noNumbers(S.prof),kcalOk=()=>!E.noNumbers(S.prof)&&!E.triage(S.prof).length,waterOf=d=>(d?.water||[]).reduce((a,x)=>a+x.ml,0),minOf=d=>(d?.act||[]).reduce((a,x)=>a+(x.min||0),0);
export const fmtMin=m=>m>=60?`${m/60|0} h${m%60?` ${m%60} min`:''}`:`${m} min`;
export const stk=()=>E.streak(S.days,today()),locked=()=>S.plan==='gratis';
export let route='inicio',arg=null,V={};let hist=[];
export const setRoute=r=>{route=r;arg=null;hist=[]};
export function go(r,a=null,rep){if(!rep&&(r!==route||a!==arg))hist.push([route,arg]);route=r;arg=a;clearInterval(V.iv);clearTimeout(V.t);V={};render(true);scrollTo(0,0);try{history.replaceState(null,'','#'+r)}catch{}}
export const back=()=>{const h=hist.pop();h?go(h[0],h[1],true):go('inicio',null,true)};
export const top=(t='',r='')=>`<header class="hd"><button class="ibt" data-a="back" aria-label="Voltar">${ic('back')}</button><b>${t}</b><span class="r">${r}</span></header>`;
export const tabTop=(t,r='')=>`<header class="hd tab"><h1>${t}</h1><span class="r row">${r}</span></header>`;
export const ck=(on,x='')=>`<span class="ck ${on?'on':''}" ${x}>${ic('check',18)}</span>`;
export const coachImg=(n='parado',c='coach')=>`<img class="${c}" src="assets/coach/${n}.webp" alt="" loading="lazy">`;
export const lock=t=>`<div class="tile c" style="padding:24px 18px">${coachImg('explicando')}<h3 style="margin:8px 0 6px">${t} faz parte do Premium</h3><p class="s" style="margin-bottom:14px">R$ 19,90 por mês, igual para todo mundo.</p><button class="bt" data-a="go" data-v="planos">Conhecer os planos</button></div>`;
export const load3=(sel,o,then)=>{const e=$(sel);if(!e)return;stageP.then(async m=>{if(!m||!document.contains(e))return e.classList.add('no3d');const a=await stage.mount(e,o);if(a&&document.contains(e)){setTimeout(()=>e.querySelector('.fb')?.remove(),450);then?.(a)}})};
/* atleta escolhido */
const SET=['musculacao','corrida','futebol','jiujitsu','muaythai','boxe','natacao','volei','basquete','ciclismo','danca','yoga','pilates','crossfit','calistenia','caminhada','judo','karate','taekwondo'];
const EXTRA={calistenia:'Calistenia',taekwondo:'Taekwondo',estudio:'Aquecimento'};
export const spName=k=>SPORTS[k]?.[0]||EXTRA[k]||'Treino',spSet=k=>SET.includes(k)?k:k==='trilha'?'caminhada':'estudio';
export const poster=(k,sex='m')=>`assets/sport/${spSet(k)}-${sex}.webp`;
export const ath=()=>{const p=S.prof||{},a=S.ath||{},b=p.age?E.band(p.age):'a',t=p.plan?.[E.wd(today())]?.find(x=>x.ty==='esporte')?.k,sk=S.skin[0]!=='#FF7138'?{ac:S.skin[0]==='#C4FF32'?'#C1FF00':S.skin[0],bs:S.skin[1]}:{};return{sport:a.sport||t||p.sports?.[0]?.k||(b==='a'?'musculacao':'futebol'),sex:a.sex||(p.sex==='f'?'f':'m'),tone:a.tone??1,...sk,...(b==='a'?{}:{young:b==='t'?'t':'c'})}};
export const sportOpt=(a,o={})=>({kind:'sport',...a,sport:spSet(a.sport),...o});
export const sportCards=(sel,act)=>{const p=S.prof,a=ath(),mine=(p?.sports||[]).map(s=>s.k).filter(k=>SPORTS[k]),l=[...new Set([...(S.ath?.sport?[S.ath.sport]:[]),...mine,...SET])];return`<div class="scx" style="scroll-padding-left:16px">${l.map(k=>`<button class="pst ${sel===k?'on':''}" data-a="${act}" data-v="${k}" aria-pressed="${sel===k}"><img src="${poster(k,a.sex)}" alt="" loading="lazy">${spName(k)}</button>`).join('')}</div>`};
/* gráficos simples */
export const bars=(n,f,c,dec=0)=>{const v=Array.from({length:n},(_,i)=>{const k=E.day(today(),i-n+1);return[k,+f(S.days[k])||0]}),mx=Math.max(...v.map(x=>x[1]),.001);return`<div class="bars" style="--c:${c}" role="img" aria-label="${v.map(([k,x])=>`dia ${+k.slice(-2)}: ${nf(x,dec)}`).join('; ')}">${v.map(([k,x])=>`<div>${x&&n<10?nf(x,dec):''}<i style="height:${x/mx*76}%;${x?'':'background:var(--sf2)'}"></i>${n<10?WD[E.wd(k)]:+k.slice(-2)%5===0?+k.slice(-2):'&nbsp;'}</div>`).join('')}</div>`};
export const dt=k=>{const[,m,d]=k.split('-');return`${+d} ${'jan fev mar abr mai jun jul ago set out nov dez'.split(' ')[m-1]}`};
export const line=(h,g)=>{const v=h.map(x=>x.kg),a=Math.min(...v,g||1e3)-1,b=Math.max(...v,g||0)+1,P=h.map((x,i)=>[14+i/Math.max(1,h.length-1)*292,104-(x.kg-a)/(b-a)*78]);return`<svg viewBox="0 0 320 134" width="100%" role="img" aria-label="Peso de ${nf(v[0],1)} a ${nf(v.at(-1),1)} kg"><path d="M14 110H306" stroke="var(--line)"/>${g?`<path d="M14 ${(104-(g-a)/(b-a)*78).toFixed(1)}H306" stroke="var(--mut)" stroke-dasharray="7 6" stroke-width="2"/>`:''}<path d="M${P.map(p=>p.map(x=>x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--ok)" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>${P.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--sf)" stroke="var(--ok)" stroke-width="3"/>`).join('')}<text x="14" y="${P[0][1]-12}" fill="var(--ink)" font-size="14">${nf(v[0],1)}</text>${h.length>1?`<text x="306" y="${P.at(-1)[1]-12}" text-anchor="end" fill="var(--ink)" font-size="14">${nf(v.at(-1),1)}</text>`:''}<text x="14" y="129" fill="var(--mut)" font-size="13">${dt(h[0].d)}</text>${h.length>1?`<text x="306" y="129" text-anchor="end" fill="var(--mut)" font-size="13">${dt(h.at(-1).d)}</text>`:''}</svg>`};
/* desenho */
const TAB={nutricao:'nutricao',refeicao:'nutricao',receita:'nutricao',compras:'nutricao',geladeira:'nutricao',restaurante:'nutricao',perfilcomida:'nutricao',semana:'nutricao',alimento:'nutricao',flash:'flash',treino:'treino',biblioteca:'treino',exercicio:'treino',calendario:'treino',anatomia:'treino',perfil:'perfil',ajustes:'perfil',planos:'perfil',nutri:'perfil',loja:'perfil',corpo:'perfil',conquistas:'perfil',relatorio:'perfil',transformacao:'perfil',foto:'perfil'},FULL=['sessao','resumo'];
const nav=()=>{const t=TAB[route]||'inicio';return`<div class="nv"><nav aria-label="Principal">${[['inicio','Início','home'],['nutricao','Nutrição','fork'],['flash','Flash AI','chat'],['treino','Treino','halter'],['perfil','Perfil','user']].map(([r,n,i])=>`<button class="${t===r?'on':''}" data-a="tab" data-v="${r}" ${t===r?'aria-current="page"':''}>${ic(i,24)}${n}</button>`).join('')}</nav><button class="plus" data-a="reg" aria-label="Registrar">${ic('plus',28)}</button></div>`};
export function render(full){
  document.documentElement.dataset.tab=route==='agua'?'agua':!S.prof||route==='questionario'?'cad':TAB[route]||'inicio';document.documentElement.dataset.app=S.theme==='escuro'?'escuro':'claro';
  if(!S.prof||route==='questionario'){OBR.render(app,full);return}
  let s=X[route]||X[route='inicio'];if(['refeicao','receita','exercicio'].includes(route)&&!arg)s=X[route='inicio'];if(s.guard&&!s.guard())s=X[route=s.to];
  const keepY=document.querySelector('.ses .pn')?.scrollTop;
  if(full||!$('#bd')){stage?.unmount();app.innerHTML=FULL.includes(route)?s.hero():s.hero()+`<main class="bd ${full?'en':''}" id="bd"></main>${nav()}`}
  const f=document.activeElement?.id,sel=f&&document.activeElement.selectionStart,sx=[...document.querySelectorAll('#bd .scx,#bd .car,#bd .pg')].map(e=>e.scrollLeft);$('#bd').innerHTML=s.body();if(!full)document.querySelectorAll('#bd .scx,#bd .car,#bd .pg').forEach((e,i)=>e.scrollLeft=sx[i]||0);
  s.live?.();if(full)s.mount?.();if(keepY)$('.ses .pn').scrollTop=keepY;
  if(f&&f!==document.activeElement?.id){const e=document.getElementById(f);if(e&&/INPUT|TEXTAREA/.test(e.tagName)){e.focus({preventScroll:true});try{e.setSelectionRange(sel,sel)}catch{}}}
  lazy()}
/* imagens desenhadas na hora: pratos adaptados e a figura com as medidas da pessoa */
let lz=false;const imgs=new Map();
export const figKey=()=>{const p=S.prof;return['fig',p.sex,p.cm,p.kg].join()},figImg=()=>`<img src="${imgs.get(figKey())||'assets/guia/corpo-figura.webp'}" alt="" ${imgs.has(figKey())?'':`data-fig="${figKey()}"`}>`;
export async function lazy(){if(lz)return;lz=true;try{const m=await stageP;if(m)for(;;){await new Promise(r=>setTimeout(r,stage.cur?900:60));const e=document.querySelector('[data-th]:not([data-x]),[data-fig]:not([data-x])');if(!e)break;e.dataset.x=1;
  if(e.dataset.fig){const k=e.dataset.fig,p=S.prof,u=await stage.thumb({kind:'human',look:'figura',sex:p.sex==='f'?'f':'m',yaw:.5,h:2.2,y:1,tick:a=>{a.stand(0);a.body(p.cm,p.kg)}},270,330).catch(()=>null);if(u){imgs.set(k,u);if(e.isConnected)e.src=u}continue}
  const k=e.dataset.th,r=pend.get(k);if(!r)continue;const u=thumbs.get(k)||await stage.thumb({kind:'food',id:r.id,v:r.v,it:r.it},220,220).catch(()=>null);if(u){thumbs.set(k,u);document.querySelectorAll('[data-th]').forEach(x=>{if(x.dataset.th!==k)return;const i=document.createElement('img');i.className=x.className.replace('wait','');i.alt='';i.src=u;x.replaceWith(i)})}}}finally{lz=false}}
/* folhas e avisos */
const dl=$('#dl');export function sheet(h){dl.innerHTML=h;if(!dl.open)dl.showModal();dl.scrollTop=0;lazy()}export const close=()=>dl.open&&dl.close();dl.addEventListener('click',e=>{if(e.target===dl)close()});
let q=[];export function toast(t,x='',i='check'){q.push([t,x,i]);if(q.length===1)showT()}
function showT(){const[t,x,i]=q[0],e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.innerHTML=`${ic(i,22)}<span>${esc(t)}</span>${x?`<b>${x}</b>`:''}`;(dl.open?dl:document.body).append(e);setTimeout(()=>{e.remove();q.shift();if(q.length)showT()},q.length>2?1300:2400)}
export const buzz=(p=12)=>{try{navigator.vibrate?.(p)}catch{}};
