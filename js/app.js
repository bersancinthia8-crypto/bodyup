// Entrada do app: junta os módulos, liga os eventos e inicia.
import * as E from './engine.js';
import {S,D,today,commit,onChange,connect} from './store.js';
import {FLAMES} from './data.js';
import {esc} from './ui.js';
import * as AI from './flash.js';
import {X,A,F,IN,OBR,$,V,route,arg,go,back,close,setRoute,stage,render,sheet,toast,buzz} from './core.js';
import './home.js';import './train.js';import './food.js';import './photos.js';import './me.js';
import {screens as OB} from './onboarding.js';
OBR.render=OB.render;Object.assign(A,{back,close,go:(v,e)=>go(v,e.dataset.x||null),tab:v=>{if(v===route)return scrollTo({top:0});setRoute(route);go(v,null,true)}});
onChange((ev,full)=>{const fl=ev.find(x=>x.ty==='flame'&&(x.up||x.n===1)),md=ev.filter(x=>x.ty==='medal'),xs=ev.filter(x=>x.ty==='xp');
  if(route!=='questionario'||full)render(full);
  if(xs.length){buzz([14,40,14]);toast(xs[0].why.length>34?'Missão concluída':xs[0].why,`+${xs.reduce((a,x)=>a+x.xp,0)} XP`,'star')}
  if(ev.find(x=>x.ty==='flame')&&!fl)toast('Chama de hoje acesa','','bolt');
  if(fl)sheet(`<div class="party"><img src="assets/badges/chama${fl.i}.webp" alt=""><h1>${fl.n===1?'Sua chama acendeu':FLAMES[fl.i][1]}</h1><p style="margin:10px 0 22px">${fl.n===1?'Primeiro dia feito. Volte amanhã para manter.':`${fl.n} dias cuidando de você.`}</p><button class="bt" data-a="close">Continuar</button></div>`);
  else if(md.length)sheet(`<div class="party"><img src="assets/badges/${md[0].k}.webp" alt=""><h1>${esc(md[0].nm)}</h1><p style="margin:10px 0 22px">Medalha nova na sua coleção.</p><button class="bt" data-a="close">Continuar</button></div>`)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=A[b.dataset.a]||OB.act[b.dataset.a];if(f){if(b.type!=='submit')e.preventDefault();f(b.dataset.v,b)}});
document.addEventListener('submit',e=>{e.preventDefault();F[e.target.dataset.f]?.(e.target)});
document.addEventListener('input',e=>{const k=e.target.dataset.i;if(k)(IN[k]||OB.input[k])?.(e.target)});
const deep=['refeicao','receita','exercicio','sessao','resumo'];
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(X[h]&&h!==route&&!deep.includes(h))go(h)});
function rollover(){const p=S.prof;if(!p)return;if(p.birth){const a=E.ageOf(p.birth,today());if(a!==p.age)commit(s=>{s.prof.age=a},true)}const y=E.day(today(),-1),yy=E.day(today(),-2);p.plan||=E.weekPlan(p);const on=k=>S.days[k]&&(S.days[k].flame||S.days[k].saved);if(!on(y)&&on(yy)){if(p.plan[E.wd(y)][0].ty==='descanso'){commit(()=>{D(y).saved=1},true)}else if(S.prot>0){commit(s=>{s.prot--;D(y).saved=1},true);toast('Sua proteção guardou a chama','','shield')}}}
let dayK=today();setInterval(()=>{if(today()!==dayK){dayK=today();rollover();if(!document.activeElement||!/INPUT|TEXTAREA/.test(document.activeElement.tagName))render(route==='agua'||route==='inicio')}},30000);
const h0=location.hash.slice(1);if(X[h0]&&!deep.includes(h0))setRoute(h0);
rollover();render(true);
AI.load().then(()=>{if(route==='flash'&&S.prof){const v=$('#cin')?.value;render();if(v)$('#cin').value=v}});connect().then(()=>rollover());
try{const h=window.claude?.hot;h?.snapshot?.(()=>({route,arg}));h?.ready?.(d=>{if(d?.route&&X[d.route]&&S.prof)go(d.route,d.arg,true)})}catch{}
