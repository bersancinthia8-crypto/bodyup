// Motor determinístico do BODYUP: nenhum número aqui vem da inteligência artificial.
import {FOODS,RECIPES,SLOTS,SPORTS,LEVELS,FLAMES,HABITS} from './data.js';
import {EX} from './exercises.js';import {MUS} from './muscles.js';
export const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const day=(s,n=0)=>{const[y,m,d]=s.split('-').map(Number);return iso(new Date(y,m-1,d+n))};
export const wd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).getDay()};
export const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m}, hhmm=m=>{m=(Math.round(m)%1440+1440)%1440;return `${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9: ]+/g,' ').replace(/\s+/g,' ').trim();
export const band=a=>a<8?'x':a<13?'c':a<18?'t':'a';
// Situações em que o app não define metas numéricas sozinho
export const triage=p=>(p.cond||[]).filter(c=>['renal','cardiaca','diabetes','gestante','alimentar','outra'].includes(c));
export const noNumbers=p=>band(p.age)!=='a'||(p.cond||[]).includes('alimentar');
export const bmi=(cm,kg)=>kg/((cm/100)**2);
export const bmr=p=>10*p.kg+6.25*p.cm-5*p.age+(p.sex==='m'?5:p.sex==='f'?-161:-78);           // Mifflin-St Jeor, adultos
export function energy(p){
  if(band(p.age)!=='a'||!p.kg||!p.cm||triage(p).length)return null;
  const b=bmr(p),daily=b*({1:1.3,2:1.45,3:1.6}[p.act]||1.3);                                      // rotina, sem contar esporte
  const sport=(p.sports||[]).reduce((s,x)=>s+((SPORTS[x.k]?.[2]||5)*({leve:.8,forte:1.15}[x.int]||1)-1)*p.kg*(x.min/60)*x.days.length,0)/7;
  const tot=daily+sport,B=bmi(p.cm,p.kg);let k=1,why='Manutenção';
  if(p.goal==='emagrecer'){if(B<20)why='Manutenção. Para reduzir peso, fale com um nutricionista';else{k=.88;why='Redução leve de 12%'}}
  if(p.goal==='massa'){k=1.08;why='Aumento leve de 8%'}
  const target=Math.round(Math.max(tot*k,b*1.1)/10)*10;
  const pr=Math.round(p.kg*(p.goal==='massa'?1.6:p.goal==='emagrecer'?1.5:1.2)),ft=Math.round(target*.28/9),cb=Math.round((target-pr*4-ft*9)/4);
  return{bmr:Math.round(b),sport:Math.round(sport),total:Math.round(tot),target,why,p:pr,c:cb,f:ft,fib:25};
}
export function water(p){
  if((p.cond||[]).some(c=>['renal','cardiaca'].includes(c))||p.hid==='restrita')return{ml:p.waterPro||0,auto:false,why:'Sua condição pede uma meta definida por profissional de saúde.'};
  const b=band(p.age);let ml,why;
  if(b==='a'&&p.kg){ml=Math.min(3000,Math.max(1500,p.kg*30));why='30 ml por kg, entre 1,5 e 3 litros de bebidas'}
  else{ml=p.age<9?1300:p.age<14?1600:1800;why='Referência por idade para bebidas'}
  const w=(p.sports||[]).reduce((s,x)=>s+x.min*x.days.length,0)/7,ex=Math.min(500,w/60*400);if(p.clima==='quente')ml+=250;ml+=ex;
  if(p.waterPro)return{ml:p.waterPro,auto:false,why:'Meta informada por você ou por profissional'};
  return{ml:Math.round(ml/50)*50,auto:true,why:why+(ex>20?', mais um ajuste pelo esporte':'')+(p.clima==='quente'?' e pelo calor':'')}
}
export function waterTable(p,goal,size){const a=mins(p.wake||'07:00')+20;let b=mins(p.sleep||'23:00')-75;if(b<=a)b+=1440;const n=Math.max(1,Math.ceil(goal/size));return Array.from({length:n},(_,i)=>({t:hhmm(n>1?a+(b-a)*i/(n-1):a),ml:i===n-1?goal-size*(n-1):size}))}

/* Alimentação */
const GR=['feijao','preto','lentilha','graobico'],LAN={fruta:['banana','maca','mamao','morango','laranja'],iogurte:['iogurte'],pao:['pao','paointegral'],queijo:['queijo'],castanha:['castanha','caju','amendoim']};
const bad=(p,k)=>{const f=FOODS[k],r=p.restr||[],v=p.diet;if(f.a==='lactose'&&(r.includes('lactose')||v==='vegano'))return 1;if(f.g&&r.includes('gluten'))return 1;if(f.a==='ovo'&&(r.includes('ovo')||v==='vegano'))return 1;if(f.a==='nozes'&&r.includes('nozes'))return 1;if(f.a==='peixe'&&(r.includes('peixe')||v&&v!=='pescetariano'))return 1;if(f.a==='carne'&&v)return 1;if(k==='soja'||k==='tofu')if(r.includes('soja'))return 1;const g=p.dig||[];if(g.includes('leite')&&f.a==='lactose')return 1;if(g.includes('trigo')&&f.g)return 1;if(g.includes('graos')&&GR.includes(k))return 1;return (p.no||[]).includes(k)};
// Parte da energia do dia que cabe a cada refeição, repartida entre as que a pessoa faz
export const share=(p,s)=>{const r=p.refs;return r?.length>1&&r.includes(s)?SLOTS[s][1]/r.reduce((a,k)=>a+SLOTS[k][1],0):SLOTS[s][1]};
export const slotsOf=p=>p.refs?.length>1?Object.keys(SLOTS).filter(s=>p.refs.includes(s)):Object.keys(SLOTS);
export const allowed=(p,k)=>!bad(p,k);
export const subsFor=(p,k)=>FOODS[k].s.filter(x=>!bad(p,x));
export const nut=it=>it.reduce((s,[k,g])=>s.map((x,i)=>x+FOODS[k].v[i]*g/100),[0,0,0,0,0]);
export const measure=(k,g)=>{const[q,u]=FOODS[k].m,n=Math.round(g/q*2)/2||.5,w=n===.5?'½':n%1?`${n|0}½`:n;return `${w} ${n>1.5?u.replace(/^(unidade|fatia|concha|folha|copo|filé|ramo|pote|bife|pedaço)/,'$1s').replace('concha','concha').replace(/s médio/,'s médios'):u}`};
export function fit(p,r,swap={}){
  let ok=true;let it=r.it.map(([k,g])=>{let n=swap[k]&&!bad(p,swap[k])?swap[k]:k;if(bad(p,n)){const s=subsFor(p,k)[0];if(!s){ok=false;return[k,g]}n=s}if(n!==k){const same=FOODS[k].cat===FOODS[n].cat||FOODS[k].v[0]>40;g=same?Math.min(220,Math.max(15,g*FOODS[k].v[0]/Math.max(20,FOODS[n].v[0]))):FOODS[n].m[0]}return[n,g,n!==k?k:null]});
  if(!ok)return null;const uniq={};for(const x of it){if(uniq[x[0]])uniq[x[0]][1]+=x[1];else uniq[x[0]]=[...x]}it=Object.values(uniq);
  const e=energy(p);if(e){const k=Math.min(1.8,Math.max(.7,e.target*share(p,r.slot)/nut(it)[0]));it=it.map(([f,g,o])=>{const F=FOODS[f],veg=['Verduras','Legumes'].includes(F.cat)&&F.v[0]<45;if(!veg)g*=k;if(/unidade|fatia|pote|concha|copo/.test(F.m[1])){const u=F.m[0]*(F.m[0]>=100?.5:F.m[0]<20?1:.5);g=Math.max(u,Math.round(g/u)*u)}else g=Math.max(5,Math.round(g/5)*5);return[f,g,o]})}
  else it=it.map(([f,g,o])=>[f,Math.round(g/5)*5||5,o]);
  return{...r,it,nut:nut(it),adapt:it.some(x=>x[2])}
}
export function options(p,slot,swaps={},seed=0){const t=p.budget||1,c=RECIPES.filter(r=>r.slot===slot&&r.tier<=t&&(!p.cook||r.min<=p.cook+5||r.min<=15)).map(r=>fit(p,r,swaps[r.id])).filter(Boolean);
  let l=c;if(l.length<4)l=l.concat(RECIPES.filter(r=>r.slot===slot&&!l.some(x=>x.id===r.id)).sort((a,b)=>a.tier-b.tier||a.min-b.min).map(r=>fit(p,r,swaps[r.id])).filter(Boolean));
  const gos=[...(p.gos||[]),...(slot==='lm'||slot==='lt'?(p.lanche||[]).flatMap(x=>LAN[x]||[]):[])],pt=r=>r.it.filter(x=>gos.includes(x[0])).length/r.it.length,rd=p.cozinha==='pronto';
  const s=[...l].sort((a,b)=>(gos.length?Math.round((pt(b)-pt(a))*4):0)||(rd?a.min-b.min:0)||(b.tier===t)-(a.tier===t)||b.tier-a.tier||(a.id>b.id?1:-1)),n=s.length;return n<=4?s:Array.from({length:4},(_,i)=>s[(i+seed*4)%n])}
export const recipe=(p,id,sw)=>{const r=RECIPES.find(x=>x.id===id);return r&&fit(p,r,sw)};
export function fridge(p,have){return RECIPES.map(r=>fit(p,r)).filter(Boolean).map(r=>({...r,miss:r.it.filter(x=>!have.includes(x[0])).map(x=>x[0])})).filter(r=>r.miss.length<r.it.length).sort((a,b)=>a.miss.length-b.miss.length||b.it.length-a.it.length).slice(0,6)}
export function shopping(items,have=[]){const m={};for(const it of items)for(const[k,g]of it)if(!have.includes(k))m[k]=(m[k]||0)+g;const o={};for(const k in m)(o[FOODS[k].cat]||=[]).push([k,Math.round(m[k])]);return o}

/* Esportes por linguagem natural */
const lev=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));return d[a.length][b.length]};
const DW=[['domingo','dom'],['segunda','seg'],['terca','ter'],['quarta','qua'],['quinta','qui'],['sexta','sex'],['sabado','sab']];
export function parseSport(txt){const t=norm(txt),w=t.split(' ');let best=null;
  for(const k in SPORTS)for(const al of SPORTS[k][3].split('|')){const n=al.split(' ').length;for(let i=0;i+n<=w.length;i++){const s=w.slice(i,i+n).join(' '),c=s.replace(/ /g,''),a=al.replace(/ /g,'');if(c.length<3&&c!==a)continue;const d=lev(c,a),lim=a.length<=4?0:a.length<=6?1:2;if(d<=lim){const sc=a.length-d*3;if(!best||sc>best.sc)best={k,sc,sure:d===0}}}}
  const days=[];DW.forEach((x,i)=>{if(x.some(q=>w.some(z=>z===q||z===q+'s')))days.push(i)});if(/todo(s os)? dias?|diariamente/.test(t))days.push(0,1,2,3,4,5,6);const sg=t.match(/(seg\w*|ter\w*|qua\w*) a (qui\w*|sex\w*|sab\w*|dom\w*)/);if(sg){const ix=s=>DW.findIndex(x=>s.startsWith(x[1]));for(let i=ix(sg[1]),e=ix(sg[2])||7;i<=e;i++)if(!days.includes(i%7))days.push(i%7)}
  const tm=t.match(/\b(?:as |das )?(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?!\w)/);let min=0;const dm=t.match(/(\d{2,3}) ?min/),dh=t.match(/(\d|uma|duas) hora/);if(dm)min=+dm[1];if(dh)min=(dh[1]==='uma'?1:dh[1]==='duas'?2:+dh[1])*60+(/hora e meia/.test(t)?30:0);
  return{k:best?.k||null,sure:!!best?.sure,name:best?SPORTS[best.k][0]:txt.trim().slice(0,30),days:[...new Set(days)].sort(),time:tm&&+tm[1]<24?`${tm[1].padStart(2,'0')}:${tm[2]||tm[3]||'00'}`:null,min:min||null}}

/* Calendário e treino */
export function weekPlan(p){const w=Array.from({length:7},()=>[]);(p.sports||[]).forEach(s=>s.days.forEach(d=>w[d].push({ty:'esporte',k:s.k,n:s.name,t:s.time,min:s.min})));
  const busy=d=>w[d].length>0,want=band(p.age)==='c'?0:Math.max(0,p.freq?p.freq-w.filter(x=>x.length).length:Math.min(3,(p.goal==='massa'?4:3)-w.filter(x=>x.length).length));let n=0;
  for(const tight of[0,1])for(const d of[1,3,5,2,4,6]){if(n>=want||tight&&!p.freq)break;const near=!tight&&[(d+6)%7,(d+1)%7].some(q=>w[q].some(x=>x.ty==='treino'));if(!busy(d)&&!near){w[d].push({ty:'treino',n:p.gym==='sim'?'Treino na academia':p.gym==='ar'?'Treino ao ar livre':'Treino em casa',t:null,min:p.dur||30});n++}}
  const cnt=()=>w.filter(x=>x.some(y=>y.ty!=='descanso')).length;for(let d=0;d<7;d++)if(!busy(d))w[d].push(d===0||p.freq&&cnt()>=p.freq||w[(d+6)%7].some(x=>x.ty!=='descanso')?{ty:'descanso',n:'Descanso',min:0}:{ty:'mobilidade',n:p.age<13?'Treino livre':'Caminhada e mobilidade',min:20});if(p.freq)for(const d of[2,4,6])if(cnt()<p.freq&&w[d][0]?.ty==='descanso')w[d]=[{ty:'mobilidade',n:p.age<13?'Treino livre':'Caminhada e mobilidade',min:20}];return w}
export function workout(p,dateKey){const eq=[...(p.equip||[]),...(p.gym==='sim'?['halteres']:[])],mx=Math.min(3,(p.level||1)+(p.stage||0)),ok=k=>EX[k].eq.every(e=>eq.includes(e))&&EX[k].lv<=mx&&!(p.lim||[]).some(l=>({joelho:['agachamento','afundo','polichinelo','joelho','escalador'],ombro:['flexao','ombros','lateral','supino','escalador','birddog'],coluna:['terra','remada','agachamento']}[l]||[]).includes(k));
  const A=[['agachamento','ponte'],['supino','flexao'],['remada','birddog'],['ombros','panturrilha'],['prancha','deadbug']],B=[['terra','ponte'],['ombros','lateral','flexao'],['rosca','birddog'],['afundo','panturrilha'],['deadbug','prancha']];
  const T=(+dateKey.slice(-2))%2?A:B,out=[];for(const g of T){const k=g.find(k=>ok(k)&&!out.includes(k));if(k)out.push(k)}const w=['joelho','polichinelo'].find(ok)||'mobilidade',dur=p.dur||30;if(dur<30)out.splice(3);if(dur>30){const more=(T===A?B:A).flat().concat('escalador').filter(k=>ok(k)&&!out.includes(k));for(const k of more){if(out.length>=(dur>45?8:7))break;if(!out.includes(k))out.push(k)}}return[w,...out,...(w==='mobilidade'?[]:['mobilidade'])]}
// Duração estimada em minutos: execução, descanso e troca de exercício
export const est=l=>Math.round(l.reduce((a,k)=>{const e=EX[k];return a+e.s*((e.t||e.r*3.6)+e.d)+40},0)/60);
// Dias desde o último estímulo de cada músculo, pelas séries registradas. Estimativa simples: 2 dias para o principal, 1 para o apoio.
export function recovery(days,t){const o={};for(let i=0;i<4;i++)for(const a of days[day(t,-i)]?.act||[])for(const[k]of a.sets||[]){const m=MUS[k];if(!m)continue;m[0].forEach(x=>o[x]=Math.max(o[x]||0,2-i));m[1].forEach(x=>o[x]=Math.max(o[x]||0,1-i))}return o}
// Última vez e melhor marca de um exercício
export function marks(days,k){let last=null,best=null;for(const d of Object.keys(days).sort().reverse())for(const a of days[d].act||[])for(const[x,l]of a.sets||[])if(x===k&&l.length){last||={d,l};for(const[r,kg]of l)if(!best||kg>best.kg||kg===best.kg&&r>best.r)best={r,kg:kg||0,d}}return{last,best}}

/* Capítulos: três tarefas reais por vez, contadas nos registros */
export function chapters(p,S){const L=Object.values(S.days),sum=f=>L.reduce((a,x)=>a+f(x),0),me=x=>Object.values(x.meals||{}).filter(y=>y.eaten).length+(x.extra?.length||0),ac=x=>(x.act||[]).length,kid=band(p.age)==='c',tr=x=>(x.act||[]).filter(a=>a.sets?.length).length;
  const V={agua:['Registrar água',L.filter(x=>x.water?.length).length,'agua'],ref:['Registrar refeições',sum(me),'nutricao'],mov:['Registrar atividades',sum(ac)+(kid?L.filter(x=>x.play).length:0),'treino'],sono:['Registrar noites de sono',L.filter(x=>x.sleep).length,'inicio'],cha:['Acender a chama do dia',L.filter(x=>x.flame).length,'foguinho'],tre:[kid?'Brincar ou treinar':'Concluir treinos guiados',kid?sum(ac)+L.filter(x=>x.play).length:sum(tr),'treino'],pas:[kid?'Contar o treino do dia':'Registrar passos',kid?L.filter(x=>x.play).length:L.filter(x=>x.steps).length,'inicio'],dia:['Escrever no diário',L.filter(x=>x.note).length,'inicio']};
  const C={ini:['Começar bem',['agua',1],['ref',1],['mov',1]],com:['Comer com variedade',['ref',12],['agua',5],['dia',2]],for:['Ganhar força',['tre',4],['cha',4],['sono',4]],rit:['Encontrar seu ritmo',['cha',7],['sono',6],['pas',5]],com2:['Cozinha em dia',['ref',35],['agua',12],['cha',14]],for2:['Treino constante',['tre',12],['mov',18],['sono',12]],man:['Manter o que funciona',['cha',30],['ref',70],['mov',30]]};
  const O={comida:['ini','com','rit','for','com2','for2','man'],forca:['ini','for','rit','com','for2','com2','man']}[p.jor]||['ini','rit','com','for','for2','com2','man'];
  return O.map((k,i)=>{const[t,...x]=C[k],q=x.map(([v,m])=>({t:m>1?`${V[v][0]}, ${m} vezes`:V[v][0],v:Math.min(m,V[v][1]),max:m,go:V[v][2]}));return{k,i:i+1,t,q,n:q.filter(y=>y.v>=y.max).length,done:q.every(y=>y.v>=y.max)}})}

/* Descrição de refeição em texto livre, interpretada no aparelho */
const AL={arroz:'arroz branco|arroz',integral:'arroz integral',quinoa:'quinoa',feijao:'feijao carioca|feijao|feijoes',preto:'feijao preto',lentilha:'lentilha',graobico:'grao de bico|graos de bico',macarrao:'macarrao|massa|espaguete|macarronada',cuscuz:'cuscuz',tapioca:'tapioca|beiju',aveia:'aveia|mingau',pao:'pao frances|pao de sal|pao|paes|paozinho',paointegral:'pao integral|torrada integral|torrada|pao de forma',batatadoce:'batata doce|batatas doces',batata:'batata|batatas|pure',mandioca:'mandioca|aipim|macaxeira',frango:'peito de frango|frango|file de frango',carne:'carne moida|carne|bife|patinho',ovo:'ovo|ovos|omelete|ovo mexido',sardinha:'sardinha|sardinhas',atum:'atum',tilapia:'tilapia|peixe',salmao:'salmao',camarao:'camarao|camaroes',tofu:'tofu',leite:'leite',soja:'leite de soja|bebida de soja|soja',iogurte:'iogurte|iogurtes',queijo:'queijo|queijo minas',ricota:'ricota',banana:'banana|bananas',maca:'maca|macas',mamao:'mamao',morango:'morango|morangos',laranja:'laranja|laranjas|suco de laranja',abacate:'abacate',alface:'alface|salada|folhas',couve:'couve',brocolis:'brocolis',tomate:'tomate|tomates',cenoura:'cenoura|cenouras',beterraba:'beterraba',pepino:'pepino',abobrinha:'abobrinha',abobora:'abobora|jerimum',milho:'milho',castanha:'castanha do para|castanha|castanhas',caju:'castanha de caju|caju',amendoim:'pasta de amendoim|amendoim',azeite:'azeite'};
const NU={meio:.5,meia:.5,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6};
export const portion=k=>{const[g,u]=FOODS[k].m;return/^(col|folha|fatia|ramo|unidade)/.test(u)&&g<35?g*(u[0]==='c'?(FOODS[k].cat==='Outros'?1:4):g<6?3:4):g};
export function parseFood(txt){const t=txt.toLowerCase().replace(/(\d),(\d)/g,'$1.$2').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ovos? mexidos?/g,m=>m.replace(/ mexidos?/,'')),items=[],unknown=[];
  for(let s of t.split(/[,;+\n]| e (?!meia)| com | mais /)){s=' '+s.replace(/[^a-z0-9. ]/g,' ').replace(/\s+/g,' ').trim()+' ';if(!s.trim())continue;let b=null;for(const k in AL)for(const a of AL[k].split('|'))if(s.includes(` ${a} `)&&(!b||a.length>b.a.length))b={k,a};
    if(!b){const w=s.replace(/\b(eu|comi|hoje|no|na|de|do|da|um|uma|almoco|jantar|cafe|manha|lanche|tomei|bebi|depois|e|o|a|prato|\d+)\b/g,' ').replace(/\s+/g,' ').trim();if(w.length>2)unknown.push(w);continue}
    const q=s.replace(` ${b.a} `,' ').match(/(\d+(?:\.\d+)?|\b(?:meio|meia|uma?|dois|duas|tres|quatro|cinco|seis)\b)\s*(kg|gramas?|gr?|ml|litros?|colher\w*|conchas?|fatias?|copos?|xicaras?|pratos?|files?|unidades?|pedacos?|potes?)?/),n=q?(NU[q[1]]??+q[1]):null,u=q?.[2]||'',m=FOODS[b.k].m;
    let g=n==null?portion(b.k):/^(g|ml)/.test(u)?n:u==='kg'||/^litro/.test(u)?n*1000:/^col/.test(u)?n*(/^col/.test(m[1])?m[0]:20):/^conc/.test(u)?n*80:/^(copo|xic)/.test(u)?n*(FOODS[b.k].sh==='milk'?200:160):/^prato/.test(u)?n*portion(b.k)*1.5:/^col/.test(m[1])?n*portion(b.k):n*m[0];
    g=Math.round(Math.min(1500,Math.max(1,g)));const h=items.find(x=>x.k===b.k);h?h.g+=g:items.push({k:b.k,g})}
  return{items,unknown}}

/* Missões, chama, XP */
export function missions(p,d,date){const plan=(p.plan||weekPlan(p))[wd(date)][0]||{ty:'descanso'},b=band(p.age);d=d||{};
  const m=[['agua','Registrar água 3 vezes',(d.water||[]).length>=3,'agua','drop'],['refeicao','Registrar uma refeição',Object.values(d.meals||{}).some(x=>x.eaten)||(d.extra||[]).length>0,'nutricao','fork']];
  m.push(plan.ty==='descanso'?['descanso','Respeitar seu dia de descanso',!!d.rest,null,'moon']:['mover',plan.ty==='esporte'?`Praticar ${plan.n}`:plan.ty==='treino'?'Fazer o treino do dia':plan.n,(d.act||[]).length>0,'treino','bolt']);
  m.push(['passos',b==='c'?'Contar seu treino do dia':'Registrar seus passos',b==='c'?!!d.play:d.steps>0,b==='c'?null:'passos','shoe'],['sono','Registrar o sono',d.sleep>0,'sono','moon'],['habito',HABITS[(+date.slice(-2)+wd(date))%HABITS.length],!!d.habit,null,'heart']);
  return m.map(([id,t,done,go,ic])=>({id,t,done,go,ic}))}
export const need=n=>Math.ceil(n/2);
export function streak(days,today){let c=0,d=today;const on=x=>days[x]&&(days[x].flame||days[x].saved);if(!on(d))d=day(d,-1);while(on(d)){if(days[d].flame)c++;d=day(d,-1)}return c}
// Sequência interrompida que ainda pode ser recuperada (72 h, até 3 dias)
export function lost(days,today){let d=day(today,-1),gap=[];const on=x=>days[x]&&(days[x].flame||days[x].saved);while(gap.length<4&&!on(d)){gap.push(d);d=day(d,-1)}if(!gap.length||gap.length>3||!on(d))return null;return{gap,n:streak(days,d)}}
export const flameOf=n=>{let i=0;FLAMES.forEach((f,j)=>{if(n>=f[0])i=j});return i};
export const levelOf=x=>{let i=0;LEVELS.forEach((l,j)=>{if(x>=l[0])i=j});const a=LEVELS[i][0],b=LEVELS[i+1]?.[0];return{n:i+1,name:LEVELS[i][1],p:b?(x-a)/(b-a):1,next:b||null}};
// Índice de consistência: % das missões elegíveis nos últimos 14 dias. Nunca usa corpo ou peso.
export function consistency(p,days,today){let a=0,b=0;for(let i=0;i<14;i++){const k=day(today,-i);if(!days[k]&&i)if(p.start&&k<p.start)break;const m=missions(p,days[k],k);a+=m.filter(x=>x.done).length;b+=m.length}return b?Math.round(a/b*100):0}
export const DIV=[[0,'Bronze','#D98B52'],[25,'Prata','#C9D3D8'],[45,'Ouro','#FFD54A'],[62,'Esmeralda','#00E5A0'],[78,'Diamante','#32C5FF'],[92,'Lendário','#FF5A3C']];
export const divOf=c=>[...DIV].reverse().find(d=>c>=d[0]);
export const ageOf=(b,t)=>{const[y,m,d]=b.split('-').map(Number),[Y,M,D]=t.split('-').map(Number);return Y-y-(M<m||M===m&&D<d?1:0)};
