/* Experimental combat engine. Times in seconds, HP and mana in model units. */
(function(){
'use strict';
const E=id=>document.getElementById(id),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),fmt=(x,n=0)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:n}),pct=x=>fmt(x*100,1)+'%',STEP=.25,EPS=1e-8,LIMIT=180;
const CLASS_MAX=5;
const DAMAGE_VARIANCE=.20;
const REFERENCE_DPS=100000/45,REFERENCE_DURATION=60;
const calibration=window.COMBAT_CALIBRATION||{old:{},new:{}};
let referenceActive=false,labTempo=null,labJob=null;
function balanceFactor(d,f){return d.profile==='raw'?1:(calibration[d.v]?.[f.cls]||1);}
const skills={
bolt:{n:'Быстрая атака',kind:'attack',cast:0,cd:0,cost:300,power:5500,generate:1},
heavy:{n:'Мощный каст',kind:'attack',cast:2,cd:5,cost:650,power:12500,consume:3},
shortdot:{n:'Вспышка',kind:'dot',cast:0,cd:12,cost:550,power:3000,dur:4,interval:1,consume:2},
longdot:{n:'Истощение',kind:'dot',cast:0,cd:16,cost:550,power:2000,dur:12,interval:2,generate:2},
guard:{n:'Барьер',kind:'guard',cast:0,cd:20,cost:450,dur:5},
buff:{n:'Усиление',kind:'buff',cast:0,cd:25,cost:400,dur:8},
heal:{n:'Исцеление',kind:'heal',cast:1.5,cd:8,cost:900,power:16000},
interrupt:{n:'Прерывание',kind:'control',cast:0,cd:14,cost:200},
stun:{n:'Оглушение',kind:'control',cast:0,cd:22,cost:500,dur:3},
mana:{n:'Восстановление маны',kind:'resource',cast:2,cd:30,cost:0,power:3000}
};
const labKeys=Object.keys(skills),classes=window.COMBAT_CLASSES||{};
for(const group of Object.values(classes))for(const c of Object.values(group))Object.assign(skills,c.skills);
const getClass=(v,c)=>classes[v]?.[c]||null;
// Normalized, explicitly experimental 1000-point budget per fighter.
const STAT_BUDGET=1000;
const builds=window.COMBAT_BUILDS||{};
const ASPECTS={damage:{name:'Аспект Нападения',damage:1.3,heal:1,support:1},heal:{name:'Аспект Исцеления',damage:1,heal:1.3,support:1},support:{name:'Аспект Поддержки',damage:1,heal:1,support:3},none:{name:'Без аспекта',damage:1,heal:1,support:1}};
function aspectIds(v,cls){return v==='new'?[...new Set(Object.values(buildMap(v,cls)).map(b=>b.aspect||'none'))]:['none'];}
function aspectOpts(v,cls){return aspectIds(v,cls).map(k=>'<option value="'+k+'">'+ASPECTS[k].name+'</option>').join('');}
function aspectOf(v,cls,id){return v==='new'?(buildSpec(v,cls,id)?.aspect||'none'):'none';}
function aspectFactor(d,f,heal=false){return d.reference?1:ASPECTS[f.aspect||'none'][heal?'heal':'damage'];}
function supportDuration(f,a){return a.supportEffect?ASPECTS[f.aspect||'none'].support:1;}
const roleNames={damage:'Нанесение урона',hybrid:'Гибрид',defense:'Выживание',control:'Контроль',heal:'Исцеление'};
function buildMap(v,cls){return builds[v]?.[cls]||builds[v]?.lab||{};}
function buildId(v,cls,id){return Object.hasOwn(buildMap(v,cls),id)?id:'balanced';}
function buildSpec(v,cls,id){return buildMap(v,cls)[buildId(v,cls,id)];}
const statDefs={
old:{power:['Разум','Масштабирует базовый урон и лечение'],hp:['Выносливость','Максимальное здоровье'],mp:['Мудрость','Запас маны и регенерация'],hit:['Интуиция','Снижает шанс отражения'],pen:['Дух','Снижает защиту цели'],luck:['Удача','Критические и скользящие исходы'],evasion:['Проворство','Снижает входящий урон'],inst:['Инстинкт','Противодействует критическим ударам'],rage:['Ярость','Накопление ран'],will:['Воля','Сопротивление контролю'],control:['Упорство','Эффективность контроля']},
new:{master:['Мастерство','Постоянный множитель урона и лечения'],resolve:['Решимость','Бонус при накоплении шкалы'],brut:['Беспощадность','Бонус по мере потери HP цели'],luck:['Удача','Вероятность критического удара'],stamina:['Стойкость','Дополнительное HP, не меняет выносливость'],inst:['Инстинкт','Снижает критический урон'],caution:['Осторожность','Снижение урона при HP ниже 40%'],vital:['Живучесть','Увеличивает входящее лечение'],rage:['Ярость','Доля урона, переходящая в раны'],will:['Воля','Сокращает контроль'],control:['Упорство','Продлевает контроль'],blood:['Кровожадность','Самоисцеление от нанесённого урона; в готовых PvP-билдах 0']}
};
const weights={
old:{balanced:{power:100,hp:100,mp:100,hit:100,pen:100,luck:100,evasion:100,inst:100,rage:70,will:70,control:60},attack:{power:160,hp:70,mp:65,hit:125,pen:140,luck:150,evasion:55,inst:55,rage:100,will:40,control:40},tank:{power:70,hp:180,mp:90,hit:65,pen:65,luck:55,evasion:155,inst:150,rage:40,will:95,control:35},sustain:{power:85,hp:110,mp:200,hit:85,pen:85,luck:70,evasion:95,inst:100,rage:40,will:95,control:35}},
new:{balanced:{master:160,resolve:130,brut:130,luck:80,stamina:100,inst:80,caution:90,vital:80,rage:100,will:30,control:20,blood:0},attack:{master:210,resolve:190,brut:180,luck:100,stamina:60,inst:45,caution:55,vital:40,rage:100,will:10,control:10,blood:0},tank:{master:85,resolve:75,brut:65,luck:40,stamina:210,inst:160,caution:180,vital:100,rage:30,will:45,control:10,blood:0},sustain:{master:125,resolve:95,brut:85,luck:55,stamina:145,inst:100,caution:110,vital:170,rage:45,will:60,control:10,blood:0}}
};
// Additional templates reflect the role, not just the durability of the unit.
weights.old.heal={power:180,hp:120,mp:220,hit:30,pen:25,luck:115,evasion:90,inst:100,rage:15,will:80,control:25};
weights.old.control={power:85,hp:100,mp:130,hit:80,pen:75,luck:55,evasion:75,inst:75,rage:35,will:135,control:155};
weights.new.heal={master:200,resolve:140,brut:35,luck:80,stamina:135,inst:100,caution:100,vital:100,rage:20,will:75,control:15,blood:0};
weights.new.control={master:120,resolve:100,brut:90,luck:60,stamina:110,inst:85,caution:95,vital:60,rage:50,will:105,control:125,blood:0};
function statKeys(v,cls){return Object.keys(statDefs[v]).filter(k=>!(v==='old'&&cls==='bard'&&k==='mp'));}
function statName(v,cls,k){return v==='old'&&cls==='bard'?({power:'Сила',hit:'Ловкость',pen:'Точность'}[k]||statDefs[v][k][0]):statDefs[v][k][0];}
function presetPoints(v,cls,name){const keys=statKeys(v,cls),w=weights[v][buildSpec(v,cls,name)?.weights||'balanced']||weights[v].balanced,sum=keys.reduce((a,k)=>a+w[k],0),parts=keys.map(k=>({k,raw:w[k]*STAT_BUDGET/sum}));const result=Object.fromEntries(parts.map(({k,raw})=>[k,Math.floor(raw)]));let left=STAT_BUDGET-Object.values(result).reduce((a,b)=>a+b,0);parts.sort((a,b)=>(b.raw-Math.floor(b.raw))-(a.raw-Math.floor(a.raw)));for(let i=0;i<left;i++)result[parts[i].k]++;return result;}
function validPoints(v,cls,p){const keys=statKeys(v,cls);return !!p&&Object.keys(p).length===keys.length&&keys.every(k=>Number.isInteger(p[k])&&p[k]>=0&&p[k]<=STAT_BUDGET)&&keys.reduce((n,k)=>n+p[k],0)===STAT_BUDGET;}
function deriveStats(v,cls,p){if(v==='old'){const n=k=>p[k]*.5;return {hp:60000+400*p.hp,mp:cls==='bard'?100:5000+50*p.mp,regen:cls==='bard'?10:50+.45*p.mp,power:.6+.004*p.power,hit:n('hit'),pen:n('pen'),luck:n('luck'),evasion:n('evasion'),resist:50,inst:n('inst'),rage:n('rage'),woundRes:(n('hit')+n('pen'))/2,will:n('will'),control:n('control')};}
return {baseHp:100000,hp:Math.round(100000*(1+p.stamina*.0015)),power:1,master:p.master*.002725,resolve:p.resolve*(.703/130),brut:p.brut*(.508/130),luck:cl(p.luck*.0022,0,.8),armor:.2,inst:cl(p.inst*.002625,0,2/3),caution:cl(p.caution*.0032133333333,0,.8),vital:p.vital*.00362,blood:cl(p.blood*.0001335294118,0,.3),rage:cl(p.rage*.005,0,1),will:p.will*.005,control:p.control*.005};}
const customPoints={};
function selectedBuild(v,cls,c){return buildId(v,cls,c.build==='custom'?c.roleBuild:c.build);}
function roleValidation(v,cls,id,p){const role=buildSpec(v,cls,id)?.role, sum=(...keys)=>keys.reduce((a,k)=>a+(p[k]||0),0);let ok=true,reason='';if(role==='damage'){ok=v==='old'?sum('power','hit','pen','luck','rage')>=420:sum('master','resolve','brut','luck','rage')>=500;reason=v==='old'?'Для ДД не менее 420 очков в урон, точность, удачу и ярость.':'Для ДД не менее 500 очков в мастерство, решимость, беспощадность, удачу и ярость.';}else if(role==='defense'){ok=v==='old'?sum('hp','evasion','inst','will')>=400:sum('stamina','inst','caution','vital','will')>=500;reason='Для билда выживания минимум '+(v==='old'?400:500)+' очков в защитные характеристики.';}else if(role==='control'){ok=sum('will','control')>=180;reason='Для контроля не менее 180 очков суммарно в волю и упорство.';}else if(role==='heal'){ok=v==='old'?sum('power','mp','luck','hp','inst','will')>=650&&sum('hit','pen','rage')<=180:sum('master','resolve','luck','stamina','inst','caution','vital','will')>=760&&sum('brut','rage')<=150;reason=v==='old'?'Для хила не менее 650 очков в силу лечения, ману, удачу и выживание; атакующие точность/проникновение/ярость — до 180.':'Для хила не менее 760 очков в мастерство, решимость, удачу и выживание; беспощадность и ярость — до 150.';}return {ok,reason};}
function configuredPoints(v,cls,c){const id=selectedBuild(v,cls,c);return c.build==='custom'&&validPoints(v,cls,c.points)&&roleValidation(v,cls,id,c.points).ok?{...c.points}:presetPoints(v,cls,id);}

const names={balanced:'Сбалансированный',attack:'Атакующий',tank:'Защитный',sustain:'Ресурсный'},vs=['old','new'];
let clock=0,duels={},history=[],timer=null,running=false,batch=null,previousSeed=null,lastFrame=null,arenaBuilt={},nextSample=.5,runSpeed=1;
function newSeed(){let x;do{x=(typeof crypto!=='undefined'&&crypto.getRandomValues)?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296)>>>0;}while(x===previousSeed);previousSeed=x;return x;}
function opts(v,cls='lab',id='',aspect=null){aspect=aspect||aspectIds(v,cls)[0];const custom=customPoints[id],compatible=custom&&(v==='old'||aspectOf(v,cls,custom.roleBuild)===aspect);return Object.entries(buildMap(v,cls)).filter(([k,b])=>v==='old'||b.aspect===aspect).map(([k,b])=>'<option value="'+k+'">'+b.name+'</option>').join('')+'<option value="custom"'+(compatible?'':' disabled')+'>Свой билд'+(compatible?' · '+buildSpec(v,cls,custom.roleBuild).name:'')+'</option>';}
function statEffect(v,cls,k,s){const old={power:()=> '×'+fmt(s.power,3),hp:()=>fmt(s.hp)+' HP',mp:()=>fmt(s.mp)+' MP · '+fmt(s.regen,2)+'/с',hit:()=>fmt(s.hit,2),pen:()=>fmt(s.pen,2),luck:()=>fmt(s.luck,2),evasion:()=>fmt(s.evasion,2),inst:()=>fmt(s.inst,2),rage:()=>fmt(s.rage,2),will:()=>fmt(s.will,2),control:()=>fmt(s.control,2)};
const modern={master:()=>pct(s.master),resolve:()=>pct(s.resolve)+' при 100%',brut:()=>pct(s.brut)+' максимум',luck:()=>pct(s.luck),stamina:()=>fmt(s.hp)+' HP',inst:()=>pct(s.inst),caution:()=>pct(s.caution),vital:()=>pct(s.vital),rage:()=>pct(s.rage),will:()=>pct(s.will),control:()=>pct(s.control),blood:()=>pct(s.blood)};
return (v==='old'?old:modern)[k]();}
function statText(s,v,cls,p){const fixed=v==='old'?'Сопротивление '+s.resist+' · Сопротивление ранам (расч.) '+fmt(s.woundRes,2):'Могущество ×1 · Базовое HP от выносливости '+fmt(s.baseHp)+' · Защита '+pct(s.armor);return '<span class="stat-fixed">'+fixed+'</span><br>'+statKeys(v,cls).map(k=>statName(v,cls,k)+' '+p[k]+' ('+statEffect(v,cls,k,s)+')').join(' · ')+'<br><b>Распределено: 1 000 / 1 000</b>';}

function gcd(v){if(referenceActive)return 1.5;const tempo=labTempo||E('simtempo').value;return tempo==='slow'?2:tempo==='contrast'&&v==='new'?1:1.5;}
function manaOn(v){return v==='old';}
function availableSkills(v,cls='lab',roleBuild='balanced'){const c=getClass(v,cls),all=c?Object.keys(c.skills):labKeys.filter(k=>v==='old'||k!=='mana'),ids=buildSpec(v,cls,roleBuild)?.skills||all;return ids.filter(k=>all.includes(k)&&(!skills[k].aspects||skills[k].aspects.includes(aspectOf(v,cls,roleBuild)))).map(k=>[k,skills[k]]);}
function classOpts(v){return '<option value="lab">Универсальный (контроль)</option>'+Object.entries(classes[v]||{}).map(([k,c])=>'<option value="'+k+'">'+c.name+'</option>').join('');}
const baseName=f=>f.cls==='bard'?'Энергия':'Мана';
function resSpec(v,f){return getClass(v,f.cls)?.resource|| (v==='new'&&f.cls==='lab'?{generic:['Классовый ресурс',CLASS_MAX]}:{});}
function resValue(f,k){return k==='generic'?f.classResource:(f.r[k]||0);}
function changeRes(d,f,k,delta){const max=resSpec(d.v,f)[k]?.[1]||0,before=resValue(f,k),after=cl(before+delta,0,max);if(k==='generic')f.classResource=after;else f.r[k]=after;if(k!=='stress'){if(after>before)f.classGenerated+=after-before;else f.classSpent+=before-after;}return after-before;}
function resourceMissing(d,f,a,t=clock){const mp=t>d.time?projected(d,f,t).mp:f.mp;return (manaOn(d.v)&&mp+EPS<a.cost)||(d.v==='new'&&(a.consume||0)>f.classResource)||Object.entries(a.spend||{}).some(([k,n])=>resValue(f,k)+EPS<n)||(f.cls==='mystic'&&d.v==='new'&&f.r.stress>80&&!a.stressSafe);}
function skillEffect(k,a){if(a.desc)return a.desc;if(a.kind==='dot')return fmt(a.power)+' / '+a.interval+' с · '+a.dur+' с';if(a.kind==='attack')return fmt(a.power)+' урона';return ({guard:'−60% урона · 5 с',buff:'+30% урона · 8 с',heal:fmt(a.power)+' HP',interrupt:'Срыв каста',stun:'Контроль · 3 с',mana:'+3 000 маны'})[k]||'—';}

const art={
bolt:['#18385c','#65d9ff','<path d="M37 5L12 35h17l-5 24 28-34H34z" fill="#e9fbff" stroke="#7ee8ff" stroke-width="2"/><path d="M4 13l12 9M48 43l12 9" stroke="#67d5ff" stroke-width="3"/>'],
heavy:['#42285e','#e7a6ff','<circle cx="33" cy="33" r="19" fill="#a457e7" stroke="#efc7ff" stroke-width="2"/><circle cx="33" cy="33" r="10" fill="#fff0ff"/><path d="M5 38Q21 5 53 13M11 53Q42 63 58 26" fill="none" stroke="#e4a6ff" stroke-width="3"/><path d="M33 2v10M33 54v8M2 32h10M54 32h8" stroke="#d7a4ff" stroke-width="2"/>'],
shortdot:['#642219','#ffb24a','<path d="M32 4Q45 21 41 29Q49 25 51 18Q62 44 43 57Q31 65 17 53Q4 40 18 24Q17 36 24 35Q21 19 32 4Z" fill="#ff8b32" stroke="#ffc46c" stroke-width="2"/><path d="M34 30Q46 46 34 56Q23 56 24 46Z" fill="#fff1a1"/>'],
longdot:['#263e25','#9fdf70','<path d="M32 5Q17 24 13 35a20 20 0 0 0 38 0Q47 24 32 5Z" fill="#79bd55" stroke="#d3ff9e" stroke-width="2"/><circle cx="25" cy="37" r="4" fill="#182b1e"/><circle cx="39" cy="37" r="4" fill="#182b1e"/><path d="M28 47h8M32 44v7" stroke="#182b1e" stroke-width="3"/><path d="M22 23l-5 9" stroke="#e8ffc5" stroke-width="3" stroke-linecap="round"/>'],
guard:['#183e50','#9ce9ff','<path d="M32 6L53 14V32Q51 49 32 59Q13 49 11 32V14Z" fill="#397f9f" stroke="#d3f6ff" stroke-width="3"/><path d="M32 13v37Q46 41 46 30V19Z" fill="#8bd3e6"/><path d="M32 17L22 27l10 12 10-12z" fill="#e2fbff"/>'],
buff:['#59401b','#ffd77b','<path d="M32 5L54 33H41V57H23V33H10Z" fill="#ffcc65" stroke="#fff4b0" stroke-width="2"/><path d="M7 8v9M3 12h8M54 44v12M48 50h12" stroke="#ffefae" stroke-width="2"/><path d="M32 17v30" stroke="#fff6c1" stroke-width="3"/>'],
heal:['#1e503b','#a5f4b4','<circle cx="32" cy="32" r="23" fill="none" stroke="#75ce94" stroke-width="2"/><path d="M25 12h14v13h13v14H39v13H25V39H12V25h13Z" fill="#e2ffe0" stroke="#a8f4b1" stroke-width="2"/><path d="M4 10l5 5M55 49l5 5" stroke="#e4ffd8" stroke-width="3"/>'],
interrupt:['#402d59','#d7adff','<path d="M27 8a25 25 0 0 0-17 36M39 8a25 25 0 0 1 17 36M18 53a25 25 0 0 0 28 0" fill="none" stroke="#bd8aed" stroke-width="5"/><path d="M35 2L19 30l15-3-7 34 23-38-16 4Z" fill="#f3e7ff" stroke="#d5b2ff" stroke-width="2"/>'],
stun:['#51334e','#ffc1ed','<path d="M32 4l7 19 21 1-17 13 6 21-17-12-17 12 6-21L4 24l21-1Z" fill="#efb0da" stroke="#fff0ff" stroke-width="2"/><circle cx="32" cy="32" r="7" fill="#fff4ff"/><path d="M5 6l8 8M51 50l8 8" stroke="#eebbe5" stroke-width="3"/>'],
mana:['#20365c','#90c7ff','<path d="M32 5Q11 31 12 39a20 20 0 0 0 40 0Q53 31 32 5Z" fill="#5b97ec" stroke="#c3e9ff" stroke-width="2"/><path d="M26 22Q18 32 19 40" fill="none" stroke="#e0f6ff" stroke-width="4" stroke-linecap="round"/><path d="M32 32v18M23 41h18" stroke="#effaff" stroke-width="3"/>']
};
function skillIcon(k){const [bg,accent,shape]=art[k]||art[skills[k]?.art]||art.bolt;return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" fill="'+bg+'"/><circle cx="32" cy="32" r="29" fill="'+accent+'" opacity=".10"/><path d="M0 64L64 0M-16 64L48 0M16 64L80 0" stroke="'+accent+'" opacity=".09" stroke-width="8"/>'+shape+'<rect x="1" y="1" width="62" height="62" rx="4" fill="none" stroke="'+accent+'" opacity=".38"/></svg>';}

function skillDescription(k,a){if(a.desc)return a.desc;const power=fmt(a.power||0);switch(k){
case 'bolt':return 'Мгновенно атакует противника, нанося '+power+' ед. базового урона.';
case 'heavy':return 'Подготавливает мощную атаку в течение '+fmt(a.cast,1)+' с и наносит '+power+' ед. базового урона.';
case 'shortdot':case 'longdot':return 'Накладывает на противника периодический эффект на '+a.dur+' с. Наносит '+power+' ед. базового урона каждые '+a.interval+' с ('+a.dur/a.interval+' тиков, '+fmt(a.power*a.dur/a.interval)+' ед. суммарно). Повторное применение обновляет эффект.';
case 'guard':return 'Снижает получаемый урон на 60% в течение '+a.dur+' с.';
case 'buff':return 'Увеличивает наносимый урон на 30% в течение '+a.dur+' с.';
case 'heal':return 'После подготовки восстанавливает собственное здоровье. Базовое исцеление: '+power+' ед. Часть лечения может расходоваться на устранение ран.';
case 'interrupt':return 'Прерывает текущее применение умения противника. Если противник ничего не кастует, эффект отсутствует.';
case 'stun':return 'Оглушает противника на '+a.dur+' с (до модификаторов контроля), прерывает его каст и не позволяет применять новые умения.';
case 'mana':return 'После подготовки восстанавливает до '+power+' ед. собственной маны, не превышая её максимальный запас.';
default:return '';}}
function tooltipHtml(v,k,cls='lab'){const a=skills[k],factor=balanceFactor({v,profile:E('balanceprofile').value},{cls}),kind={attack:'Атака',dot:'Периодический урон',guard:'Защита',shield:'Поглощение',buff:'Усиление',heal:'Исцеление',hot:'Периодическое исцеление',control:'Контроль',resource:'Восстановление ресурса',channel:'Поддерживаемое умение',mark:'Эффект на цели',charge:'Заряды усиления',dispel:'Рассеивание'}[a.kind];
const rows=[['Применение',a.cast?fmt(a.cast,2)+' с':'Мгновенно'],['Восстановление',a.cd?fmt(a.cd,2)+' с':'Нет собственного КД'],['GCD',fmt(gcd(v),1)+' с']];
if(v==='old')rows.push([cls==='bard'?'Энергия':'Мана',fmt(a.cost)]);const labels=getClass(v,cls)?.resource||{};for(const [r,n] of Object.entries(a.gain||{}))rows.push([labels[r]?.[0]||r,'+'+n]);for(const [r,n] of Object.entries(a.spend||{}))rows.push([labels[r]?.[0]||r,'−'+n]);if(v==='new'&&a.generate)rows.push(['Ресурс','+'+a.generate]);if(v==='new'&&a.consume)rows.push(['Ресурс','−'+a.consume]);if(a.power>0)rows.push([['dot','hot','channel'].includes(a.kind)?'База за тик':'Базовая величина',fmt(a.power*(a.kind==='resource'?1:factor))]);if(a.direct)rows.push(['Прямой урон',fmt(a.direct*factor)]);if(a.directHeal)rows.push(['Начальное лечение',fmt(a.directHeal*factor)]);if(a.shieldAbsorb)rows.push(['Поглощение'+(a.shieldHits?' за заряд':''),fmt(a.shieldAbsorb*factor)]);if(a.aspects)rows.push(['Доступность',a.aspects.map(x=>ASPECTS[x].name).join(', ')]);
return '<div class="tip-heading">'+skillIcon(k)+'<div><b>'+a.n+'</b><small>'+kind+'</small></div></div><div class="tip-params">'+rows.map(([n,val])=>'<div><span>'+n+'</span><b>'+val+'</b></div>').join('')+'</div><p>'+skillDescription(k,a)+'</p><small>Описание содержит исходные числа. Параметры выше учитывают коэффициент ×'+fmt(factor,3)+'. Разброс урона и лечения ±20%.</small>';}
function hideTooltip(){E('skilltooltip').hidden=true;}
function showTooltip(slot,v,k,cls){const tip=E('skilltooltip');tip.innerHTML=tooltipHtml(v,k,cls);tip.hidden=false;const r=slot.getBoundingClientRect(),b=tip.getBoundingClientRect(),w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;let x=Math.max(8,Math.min(w-b.width-8,r.left+(r.width-b.width)/2)),y=r.top-b.height-10;if(y<8)y=r.bottom+10;if(y+b.height>h-8)y=Math.max(8,h-b.height-8);tip.style.left=x+'px';tip.style.top=y+'px';}
function bindTooltips(){document.addEventListener('scroll',hideTooltip,true);window.addEventListener('resize',hideTooltip);document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTooltip();});}
function bindSlot(v,f,k,enemy){const prefix=v+(enemy?'enemy':''),slot=E(prefix+'slot'+k);slot.addEventListener('mouseenter',()=>showTooltip(slot,v,k,f.cls));slot.addEventListener('mouseleave',hideTooltip);slot.addEventListener('focusin',()=>showTooltip(slot,v,k,f.cls));slot.addEventListener('focusout',hideTooltip);if(!enemy)E(prefix+'skill'+k).addEventListener('click',()=>requestSkill(v,k));}
function skillTile(v,k,a,enemy=false,cls='lab'){const prefix=v+(enemy?'enemy':'');const resource=v==='old'?(a.cost||''):(a.generate?'+'+a.generate:a.consume?'−'+a.consume:Object.values(a.spend||{}).length?'−'+Object.values(a.spend)[0]:Object.values(a.gain||{}).length?'+'+Object.values(a.gain)[0]:'');const title=a.n+' · '+skillEffect(k,a)+' · Каст '+a.cast+' с · КД '+a.cd+' с'+(v==='old'?' · '+(cls==='bard'?'Энергия':'Мана')+' '+a.cost:a.generate?' · Ресурс +'+a.generate:a.consume?' · Ресурс −'+a.consume:'');
const attrs=' class="skill-icon" id="'+prefix+'skill'+k+'" data-kind="'+a.kind+'" aria-label="'+title+' · '+skillDescription(k,a)+'"';
const content='<span class="skill-frame">'+skillIcon(k)+'<span class="skill-cd" id="'+prefix+'cd'+k+'"></span><span class="skill-gcd" id="'+prefix+'gcd'+k+'"></span><span class="skill-timer" id="'+prefix+'timer'+k+'"></span>'+(resource!==''?'<span class="skill-cost '+(v==='new'&&a.generate?'gain':'')+'">'+resource+'</span>':'')+'</span><span class="skill-name">'+a.n+'</span><small class="skill-state" id="'+prefix+'status'+k+'"></small>';
return '<div class="skill-slot" id="'+prefix+'slot'+k+'" tabindex="0">'+(enemy?'<div'+attrs+'>'+content+'</div>':'<button type="button"'+attrs+'>'+content+'</button>')+'</div>';}

function build(){
E('simduels').innerHTML=vs.map(v=>'<div class="duel '+v+'"><h3>'+(v==='old'?'До 5.0 · историческая модель':'Сегодня · современная модель')+'</h3><div class="setup"><label>Класс игрока<select id="'+v+'pclass">'+classOpts(v)+'</select></label><label>Класс противника<select id="'+v+'eclass">'+classOpts(v)+'</select></label>'+(v==='new'?'<label>Аспект игрока<select id="'+v+'paspect">'+aspectOpts(v,'lab')+'</select></label><label>Аспект противника<select id="'+v+'easpect">'+aspectOpts(v,'lab')+'</select></label>':'')+'<label>'+'Билд игрока'+'<select id="'+v+'p">'+opts(v)+'</select></label><label>'+'Билд противника'+'<select id="'+v+'e">'+opts(v)+'</select></label></div><button type="button" class="stat-edit" id="'+v+'editstats">Настроить характеристики выбранного билда · 1 000</button><label><input id="'+v+'auto" type="checkbox" checked> Автобой персонажа</label><details><summary>Характеристики экипировки</summary><div id="'+v+'stats" class="stats"></div></details><div class="arena" id="'+v+'arena"></div><div class="last" id="'+v+'last"></div><div class="mini" id="'+v+'queue"></div><div class="skills" id="'+v+'playerskills"></div><details><summary>Панель умений противника</summary><div class="skills enemy-skills" id="'+v+'enemyskills"></div></details><div class="log" id="'+v+'log"></div></div>').join('');
}
function buildPanels(){hideTooltip();for(const v of vs){const d=duels[v];for(const [f,enemy] of [[d.p,false],[d.e,true]]){const entries=availableSkills(v,f.cls,f.roleBuild);E(v+(enemy?'enemy':'player')+'skills').innerHTML=entries.map(([k,a])=>skillTile(v,k,a,enemy,f.cls)).join('');for(const [k] of entries)bindSlot(v,f,k,enemy);}}
const entries=vs.flatMap(v=>[...new Map([duels[v].p,duels[v].e].map(f=>[f.cls+':'+f.roleBuild,f])).values()].flatMap(f=>availableSkills(v,f.cls,f.roleBuild).map(([k,a])=>[v,f.cls,k,a,f.roleBuild])));
E('simskillsref').innerHTML=entries.map(([v,cls,k,a,roleBuild])=>'<tr><td>'+a.n+'<br><small>'+(v==='old'?'Старая':'Современная')+' · '+(getClass(v,cls)?.name||'Универсальный')+' · '+buildSpec(v,cls,roleBuild).name+'</small></td><td>'+skillDescription(k,a)+'</td><td>'+a.cast+'</td><td>'+a.cd+'</td><td>'+(v==='old'?a.cost+(cls==='bard'?' эн.':' м.'):'—')+'</td><td>'+[...Object.entries(a.gain||{}).map(([r,n])=>'+'+n+' '+r),...Object.entries(a.spend||{}).map(([r,n])=>'−'+n+' '+r),...(v==='new'?(a.generate?['+'+a.generate]:a.consume?['−'+a.consume]:[]):[])].join(', ')+'</td></tr>').join('');}
function config(v,side){const id=v+side,build=E(id).value||'balanced',cls=E(id+'class').value||'lab',custom=customPoints[id];return {build,cls,roleBuild:build==='custom'?custom?.roleBuild:build,points:build==='custom'&&custom?{...custom.points}:null};}
let editor=null;
function openStats(v){if(batch)return;if(running){advanceWall(performance.now());pause();render();}hideTooltip();const sides=['p','e'];editor={v,cls:{},roleBuild:{},original:{},draft:{}};for(const side of sides){const c=config(v,side),p=configuredPoints(v,c.cls,c);editor.cls[side]=c.cls;editor.roleBuild[side]=selectedBuild(v,c.cls,c);editor.original[side]={...p};editor.draft[side]={...p};}
E('statdialogtitle').textContent=(v==='old'?'Историческая':'Современная')+' модель · характеристики';
E('statdialogbody').innerHTML=sides.map(side=>{const cls=editor.cls[side],points=editor.draft[side];return '<div class="stat-column"><h3>'+(side==='p'?'Игрок':'Противник')+' · '+(getClass(v,cls)?.name||'Универсальный')+'</h3><div class="stat-role">'+buildSpec(v,cls,editor.roleBuild[side]).name+'</div><div class="stat-budget"><b id="budget'+side+'"></b><span id="remain'+side+'"></span></div><div class="stat-meter"><span id="meter'+side+'"></span></div><div class="stat-preview" id="fixed'+side+'"></div><p class="stat-role-check" id="rolecheck'+side+'"></p>'+statKeys(v,cls).map(k=>'<div class="stat-row"><label for="stat'+side+k+'" title="'+statDefs[v][k][1]+'">'+statName(v,cls,k)+'</label><input id="stat'+side+k+'" type="number" min="0" max="1000" step="1" value="'+points[k]+'" inputmode="numeric"><span id="effect'+side+k+'"></span></div>').join('')+'<div class="stat-actions"><button type="button" id="clear'+side+'">Обнулить</button><button type="button" id="restore'+side+'">Вернуть исходное</button></div></div>';}).join('');
for(const side of sides){for(const k of statKeys(v,editor.cls[side]))E('stat'+side+k).addEventListener('input',()=>{const el=E('stat'+side+k),n=cl(Math.trunc(Number(el.value)||0),0,STAT_BUDGET);if(el.value!==''&&Number(el.value)!==n)el.value=n;editor.draft[side][k]=n;refreshEditor();});E('clear'+side).addEventListener('click',()=>setDraft(side,Object.fromEntries(statKeys(v,editor.cls[side]).map(k=>[k,0]))));E('restore'+side).addEventListener('click',()=>setDraft(side,editor.original[side]));}
refreshEditor();E('statdialog').showModal();}
function setDraft(side,p){if(!editor)return;editor.draft[side]={...p};for(const [k,n] of Object.entries(p))E('stat'+side+k).value=n;refreshEditor();}
function refreshEditor(){if(!editor)return;const {v,cls,draft,roleBuild}=editor;for(const side of ['p','e']){const p=draft[side],sum=Object.values(p).reduce((a,b)=>a+b,0),remaining=STAT_BUDGET-sum,s=deriveStats(v,cls[side],p);E('budget'+side).textContent=fmt(sum)+' / 1 000';E('remain'+side).textContent=remaining<0?'Превышено: '+fmt(-remaining):'Осталось: '+fmt(remaining);E('remain'+side).className=remaining<0?'over-budget':'';E('meter'+side).style.width=cl(sum/STAT_BUDGET,0,1)*100+'%';E('meter'+side).className=remaining<0?'over-budget':'';E('fixed'+side).textContent=v==='old'?'Сопротивление экипировки: '+s.resist+' · HP: '+fmt(s.hp)+(cls[side]==='bard'?' · Энергия: 100':' · Мана: '+fmt(s.mp)):'Могущество ×1 · Базовое HP 100 000 · Итоговое HP '+fmt(s.hp)+' · Защита 20%';for(const k of statKeys(v,cls[side]))E('effect'+side+k).textContent=statEffect(v,cls[side],k,s);const check=roleValidation(v,cls[side],roleBuild[side],p);E('rolecheck'+side).textContent=check.ok?'Соответствует специализации':check.reason;E('rolecheck'+side).className='stat-role-check'+(check.ok?'':' invalid');}
E('statapply').disabled=!['p','e'].every(side=>validPoints(v,cls[side],draft[side])&&roleValidation(v,cls[side],roleBuild[side],draft[side]).ok);}
function closeStats(){E('statdialog').close();editor=null;}
function applyStats(){if(!editor)return;const {v,cls,draft,original,roleBuild}=editor;if(!['p','e'].every(side=>validPoints(v,cls[side],draft[side])&&roleValidation(v,cls[side],roleBuild[side],draft[side]).ok))return;let changed=false;for(const side of ['p','e']){if(statKeys(v,cls[side]).every(k=>draft[side][k]===original[side][k]))continue;const id=v+side;customPoints[id]={roleBuild:roleBuild[side],points:{...draft[side]}};const sel=E(id);sel.innerHTML=opts(v,cls[side],id,aspectOf(v,cls[side],roleBuild[side]));sel.value='custom';changed=true;}closeStats();if(changed)reset();}
function bindStatEditor(){E('statapply').addEventListener('click',applyStats);E('statcancel').addEventListener('click',closeStats);E('statdialog').addEventListener('close',()=>{editor=null;});for(const v of vs)E(v+'editstats').addEventListener('click',()=>openStats(v));}
function fighter(v,c){if(typeof c==='string')c={build:c,cls:'lab'};c=c||{};const cls=getClass(v,c.cls)?c.cls:'lab',roleBuild=selectedBuild(v,cls,c),role=buildSpec(v,cls,roleBuild)?.role||'hybrid',aspect=aspectOf(v,cls,roleBuild),points=configuredPoints(v,cls,c),s=deriveStats(v,cls,points);const spec=getClass(v,cls);return {cls,roleBuild,role,aspect,meditation:0,sleep:0,vulnerable:null,points,s,hp:s.hp,mp:manaOn(v)?s.mp:0,r:Object.fromEntries(Object.keys(spec?.resource||{}).map(k=>[k,0])),cycle:spec?.cycle?(spec.cycle==='faith'?24:5):Infinity,cycleIndex:0,concentrationChance:.2,shield:null,mark:null,pyro:null,etude:null,judgment:null,rapture:null,hot:{},silence:0,guardKey:null,buffKey:null,controlKey:null,classResource:0,classGenerated:0,classSpent:0,resolve:0,wounds:0,dots:{},dotDamage:0,gcd:0,cd:{},cast:null,guard:0,buff:0,stun:0,queue:null,lastActive:-100,damage:0,healed:0,spent:0,actions:0,misses:0,crits:0,interrupts:0,oom:0,last:'Готов'};}
// AI randomness is independent of damage rolls and of the other fighter.
function aiRandom(f){f.ai.seed=(Math.imul(f.ai.seed,1664525)+1013904223)>>>0;return f.ai.seed/4294967296;}
function initAI(f,seed,salt){let x=(seed^salt)>>>0;x=Math.imul(x^(x>>>16),0x7feb352d)>>>0;x=Math.imul(x^(x>>>15),0x846ca68b)>>>0;x=(x^(x>>>16))>>>0;f.ai={seed:x,next:0,reaction:0,defense:0,aggression:0,variation:0};f.ai.reaction=.08+aiRandom(f)*.14;f.ai.defense=.9+aiRandom(f)*.2;f.ai.aggression=.85+aiRandom(f)*.3;f.ai.variation=.8+aiRandom(f)*.4;f.ai.next=.06+aiRandom(f)*.44;if(f.role==='heal'){f.ai.defense*=1.4;f.ai.aggression*=.8;}else if(f.role==='defense'){f.ai.defense*=1.2;}else if(f.role==='damage'){f.ai.aggression*=1.05;}}
function fresh(v,seed,setup=null,silent=false){const p=fighter(v,setup?setup.p:config(v,'p')),e=fighter(v,setup?setup.e:config(v,'e'));initAI(p,seed,0x243f6a88);initAI(e,seed,0x9e3779b9);return {v,p,e,log:[],seed,initialSeed:seed,silent,done:null,time:0,next:0,profile:E('balanceprofile')?.value==='raw'?'raw':'calibrated',reference:false};}
function pause(){if(timer!==null)cancelAnimationFrame(timer);timer=null;lastFrame=null;running=false;}
function reset(){cancelBatch();pause();clock=0;nextSample=.5;arenaBuilt={};const seed=newSeed();duels={old:fresh('old',seed),new:fresh('new',seed)};history=[];buildPanels();sample();render();}
function rng(d){d.seed=(Math.imul(d.seed,1664525)+1013904223)>>>0;return d.seed/4294967296;}
function log(d,t){if(d.silent)return;d.log.unshift(fmt(clock,2)+' с · '+t);if(d.log.length>150)d.log.length=150;}
const alive=f=>f.hp>1e-8,tag=(d,f)=>f===d.p?'Игрок':'Цель';
function can(d,f,k){const a=skills[k];return !!a&&availableSkills(d.v,f.cls,f.roleBuild).some(([id])=>id===k)&&alive(f)&&!f.cast&&f.stun<=clock+EPS&&f.gcd<=clock+EPS&&(f.cd[k]||0)<=clock+EPS&&!(f.silence>clock+EPS&&(a.cast>0||a.kind==='channel'))&&!(f.guard>clock&&skills[f.guardKey]?.blockPhysical&&a.school==='physical')&&!(a.kind==='shield'&&f.shield&&f.shield.end>clock)&&!resourceMissing(d,f,a);}
function status(d,f,k,t=clock){const a=skills[k];if(!alive(f)||d.done)return 'Выбыл';if(f.stun>t+EPS)return 'Контроль';if(f.silence>t+EPS&&(a.cast>0||a.kind==='channel'))return 'Немота';if(f.cast)return 'Каст';if((f.cd[k]||0)>t+EPS)return 'КД '+fmt(f.cd[k]-t,2)+' с';if(f.gcd>t+EPS)return 'GCD '+fmt(f.gcd-t,2)+' с';if(resourceMissing(d,f,a,t))return 'Нет ресурса';if(a.kind==='shield'&&f.shield?.end>t)return 'Активно';return 'Готово';}
function cancel(d,f){if(!f.cast)return false;log(d,tag(d,f)+': '+skills[f.cast.k].n+' прервано');f.cast=null;if(Number.isFinite(f.ai.next))f.ai.next=Math.min(f.ai.next,Math.max(clock,f.gcd,f.stun)+aiReaction(f));return true;}
function start(d,f,k){if(!can(d,f,k))return false;const a=skills[k],t=f===d.p?d.e:d.p;let duration=a.cast,mult=1,stressStart=f.r.stress||0;
if(manaOn(d.v)){f.mp=Math.max(0,f.mp-a.cost);f.spent+=a.cost;}
if(d.v==='new'&&a.consume)changeRes(d,f,'generic',-a.consume);for(const [r,n] of Object.entries(a.spend||{}))changeRes(d,f,r,-n);
if(a.instantWith&&resValue(f,a.instantWith)>0){changeRes(d,f,a.instantWith,-1);duration=0;}
if(a.bonusSpend&&resValue(f,a.bonusSpend)>0){changeRes(d,f,a.bonusSpend,-1);mult*=a.bonusMult||1;}
if(a.rapture&&f.rapture?.end>clock&&f.rapture.count>0){duration=0;if(--f.rapture.count===0)f.rapture=null;}
if(a.etude&&f.etude?.end>clock){mult*=f.etude.mult;f.etude=null;}
if(a.consumePyro&&t.pyro?.end>clock){mult*=1+.6*t.pyro.count;changeRes(d,f,'stress',15*t.pyro.count);t.pyro=null;}
if(a.psychosis)mult*=1+.015*stressStart;if(a.lowStress)mult*=1+.005*(100-stressStart);
if(a.light&&f.judgment?.end>clock&&f.judgment.count>0){mult*=1.2;if(--f.judgment.count===0)f.judgment=null;}
f.gcd=clock+gcd(d.v);f.cd[k]=clock+a.cd;if(a.shared)for(const [id,b] of availableSkills(d.v,f.cls,f.roleBuild))if(b.shared===a.shared)f.cd[id]=clock+Math.max(a.cd,2.5);
f.actions++;f.last=a.n;log(d,tag(d,f)+' → '+a.n);f.cast={k,start:clock,duration,end:clock+duration,mult,stressStart,ticks:0,nextTick:a.kind==='channel'?clock+duration/a.ticks:Infinity};return true;}
function calculate(d,f,t,power,heal){if(d.reference)return {amount:referenceAmount(d,f,t,power,heal,clock),result:'Эталон'};const s=f.s,ts=t.s;let amount=power*balanceFactor(d,f)*aspectFactor(d,f,heal)*s.power*(1-DAMAGE_VARIANCE+2*DAMAGE_VARIANCE*rng(d)),crit=0,glance=0,miss=0,cm=1.5;
if(d.v==='old'){crit=cl(.2+(s.luck-(heal?50:ts.inst))/100,0,.8);glance=cl(.2-(s.luck-(heal?50:ts.inst))/100,0,1-crit);cm=2;if(!heal){miss=cl(.1+(ts.resist-s.hit)/100,0,.7);amount*=1-cl(.2+(ts.evasion-s.pen)/200,0,.8);}}
else{amount*=(1+s.master)*(1+s.resolve*f.resolve/100)*(1+s.brut*(1-t.hp/t.s.hp))/1.436;amount*=heal?1+ts.vital:(1-ts.armor)*(t.hp/t.s.hp<.4?1-ts.caution:1);crit=s.luck;cm=heal?1.5:Math.max(1,1.5*(1-ts.inst));}
if(!heal){if(t.vulnerable?.end>clock)amount*=1+t.vulnerable.amount;if(f.buff>clock)amount*=1+(skills[f.buffKey]?.buffPct??.3);if(t.mark?.end>clock)amount*=t.mark.mult;if(t.guard>clock){const a=skills[t.guardKey];if(!a?.guardChance||rng(d)<a.guardChance)amount*=1-(a?.guardPct??.6);}}
const u=rng(d),v=rng(d);let m=1,result='Обычный';
if(u<miss){m=0;result='Отражение';}else if(v<crit){m=cm;result='Крит';}else if(v<crit+glance){m=.5;result='Скользящий';}
return {amount:Math.max(0,amount*m),result};}
function referenceAmount(d,f,t,power,heal,at){let n=power*balanceFactor(d,f)*(heal?1:.8);if(!heal){if(f.buff>at)n*=1+(skills[f.buffKey]?.buffPct??.3);if(t.mark?.end>at)n*=t.mark.mult;}return n;}
function deal(d,f,t,power,resolveGain,k=null,periodic=false){const a=skills[k],r=calculate(d,f,t,power,false);let raw=r.amount;if(d.reference){f.damage+=raw;return {n:raw,text:r.result+' · '+fmt(raw)};}
if(t.shield&&t.shield.end>clock&&(!t.shield.magicOnly||(!periodic&&a?.school!=='physical'))&&raw>0){const sh=t.shield,absorbed=Math.min(raw,sh.remaining);raw-=absorbed;if(sh.hits>0){sh.hits--;if(sh.hits>0)sh.remaining=sh.perHit;else sh.remaining=0;}else sh.remaining-=absorbed;if(sh.remaining<=EPS){if(sh.recharge)t.cd[sh.key]=clock+sh.recharge;t.shield=null;}}
const n=Math.min(t.hp,raw);t.hp=Math.max(0,t.hp-n);f.damage+=n;recordDamage(f,n);
if(r.result==='Крит')f.crits++;if(r.result==='Отражение')f.misses++;
if(n>0){if(t.sleep>clock&&t.hp/t.s.hp<.9){t.sleep=0;t.stun=clock;}if(d.v==='new'){f.resolve=cl(f.resolve+resolveGain,0,100);f.lastActive=clock;f.hp=Math.min(f.s.hp,f.hp+n*f.s.blood);t.wounds=Math.min(t.s.hp,t.wounds+n*f.s.rage);}else t.wounds=Math.min(t.s.hp,t.wounds+n*cl(.25+(f.s.rage-t.s.woundRes)/200,0,.6));
const reflect=t.guard>clock?(skills[t.guardKey]?.reflect||0):0;if(reflect){const back=Math.min(f.hp,n*reflect);f.hp-=back;t.damage+=back;recordDamage(t,back);}}
return {n,text:r.result+' · '+fmt(n)};}
function healing(d,f,power){const r=calculate(d,f,f,power,true);let n=r.amount,divert=Math.min(f.wounds,n*(d.v==='new'?.4:.3));f.wounds-=divert;n-=divert;const gained=Math.min(f.s.hp-f.hp,n);f.hp+=gained;f.healed+=gained;if(d.v==='new'&&gained>0){f.resolve=cl(f.resolve+5.25,0,100);f.lastActive=clock;}return gained;}
function tickDots(d,f,t){for(const [k,e] of Object.entries(t.dots)){const a=skills[k];while(alive(f)&&alive(t)&&e.next<=clock+EPS&&e.next<=e.end+EPS){const r=deal(d,f,t,a.power*(e.mult||1),15/Math.max(1,a.dur/a.interval),k,true);f.dotDamage+=r.n;log(d,tag(d,f)+' · '+a.n+' (тик) · '+r.text);e.next+=a.interval;}if(e.next>e.end+EPS)delete t.dots[k];}}
function tickHot(d,f){for(const [k,e] of Object.entries(f.hot)){const a=skills[k];while(alive(f)&&e.next<=clock+EPS&&e.next<=e.end+EPS){const gained=healing(d,f,a.power);log(d,tag(d,f)+' · '+a.n+' +'+fmt(gained));e.next+=a.interval;}if(e.next>e.end+EPS)delete f.hot[k];}}
function tickChannel(d,f,t){const c=f.cast;if(!c)return;const a=skills[c.k];if(a.kind!=='channel')return;while(f.cast===c&&alive(f)&&alive(t)&&c.ticks<a.ticks&&c.nextTick<=clock+EPS){const r=deal(d,f,t,a.power*c.mult,15/a.ticks,c.k,true);f.dotDamage+=r.n;c.ticks++;log(d,tag(d,f)+' · '+a.n+' (тик) · '+r.text);if(a.stressTick)changeRes(d,f,'stress',a.stressTick);c.nextTick=c.ticks<a.ticks?c.start+(c.ticks+1)*c.duration/a.ticks:Infinity;}}
function applyControl(d,f,t,k,a){let chance=1,dur=a.controlDur||a.dur||0;if(d.v==='old'){chance=cl(.85+(f.s.control-t.s.will)/100,.15,1);dur*=cl(1+(f.s.control-t.s.will)/100,.25,1.5);}else dur*=cl(1+f.s.control-t.s.will,.25,1.5);if(rng(d)>=chance)dur=0;if(dur>0){if(a.silence)t.silence=Math.max(t.silence,clock+dur);else {t.stun=Math.max(t.stun,clock+dur);t.sleep=a.breakOnDamage?clock+dur:0;}t.controlKey=k;if(cancel(d,t))f.interrupts++;f.last='Контроль '+fmt(dur,2)+' с';}else f.last='Контроль отражён';}
function finish(d,f,t){if(!f.cast||f.cast.end>clock+EPS||!alive(f))return;const c=f.cast,k=c.k,a=skills[k];f.cast=null;
if(a.kind==='attack'){if(!alive(t))return;let p=a.power*c.mult;if(a.execute&&t.hp/t.s.hp<a.execute)p*=a.executeMult;for(let i=0;i<(a.hits||1)&&alive(f)&&alive(t);i++)f.last=deal(d,f,t,p,15/(a.hits||1),k).text;}
else if(a.kind==='dot'){if(!alive(t))return;if(a.direct)deal(d,f,t,a.direct*c.mult,15,k);if(alive(t))t.dots[k]={next:clock+a.interval,end:clock+a.dur,mult:c.mult};f.last=a.n+' · '+a.dur+' с';}
else if(a.kind==='channel'){f.last=a.n+' завершено';}
else if(a.kind==='heal'){f.last='Лечение +'+fmt(healing(d,f,a.power*c.mult));}
else if(a.kind==='hot'){if(a.directHeal)healing(d,f,a.directHeal);f.hot[k]={next:clock+a.interval,end:clock+a.dur};f.last=a.n;}
else if(a.kind==='guard'){f.guard=clock+a.dur;f.guardKey=k;f.last=a.n+' · '+a.dur+' с';}
else if(a.kind==='shield'){f.shield={key:k,end:clock+a.dur,remaining:a.shieldAbsorb*balanceFactor(d,f)*aspectFactor(d,f,true),hits:a.shieldHits||0,perHit:a.shieldAbsorb*balanceFactor(d,f)*aspectFactor(d,f,true),recharge:a.shieldRecharge||0,magicOnly:!!a.magicOnly};f.last=a.n;}
else if(a.kind==='buff'){f.buff=clock+a.dur*supportDuration(f,a);f.buffKey=k;f.last=a.n;}
else if(a.kind==='mark'){t.mark={key:k,end:clock+a.dur,mult:a.markMult};f.last=a.n;}
else if(a.kind==='charge'){f.rapture={key:k,end:clock+a.dur,count:a.charges};f.last=a.n;}
else if(k==='mana'){const n=Math.min(f.s.mp-f.mp,a.power);f.mp+=n;f.last='Мана +'+fmt(n);}
else if(k==='interrupt'){const ok=cancel(d,t);if(ok)f.interrupts++;f.last=ok?'Каст сорван':'Нет каста';}
else if(a.kind==='dispel'){const options=[];if(t.buff>clock)options.push(()=>{t.buff=clock;t.buffKey=null;});if(t.guard>clock)options.push(()=>{t.guard=clock;t.guardKey=null;});if(t.shield?.end>clock)options.push(()=>{t.shield=null;});if(t.etude?.end>clock)options.push(()=>{t.etude=null;});if(t.rapture?.end>clock)options.push(()=>{t.rapture=null;});if(options.length)options[Math.floor(rng(d)*options.length)]();f.last=options.length?'Эффект рассеян':'Нет эффектов для рассеивания';}
else if(a.kind==='control'){if(a.power)deal(d,f,t,a.power*c.mult,15,k);if(alive(t))applyControl(d,f,t,k,a);}
if(a.controlDur&&a.kind!=='control'&&alive(t))applyControl(d,f,t,k,a);
if(d.v==='new'&&a.generate)changeRes(d,f,'generic',a.generate);for(const [r,n] of Object.entries(a.gain||{}))changeRes(d,f,r,n);
for(const [r,chance] of Object.entries(a.gainChance||{}))if(rng(d)<chance)changeRes(d,f,r,1);
if(a.concentration){if(rng(d)<f.concentrationChance){changeRes(d,f,'concentration',1);f.concentrationChance=.2;}else f.concentrationChance=Math.min(1,f.concentrationChance+.2);}
if(a.stressDelta)changeRes(d,f,'stress',a.stressDelta);if(a.meditationDur)f.meditation=clock+a.meditationDur;else if(f.meditation>clock)changeRes(d,f,'stress',-2);if(a.vulnerability&&alive(t))t.vulnerable={key:k,end:clock+a.vulnerabilityDur*supportDuration(f,a),amount:a.vulnerability};
if(a.pyroStack&&alive(t))t.pyro={key:k,count:Math.min(3,(t.pyro?.end>clock?t.pyro.count:0)+a.pyroStack),end:clock+8};
if(a.nextEtude)f.etude={key:k,end:clock+a.dur,mult:a.nextEtude};
if(a.judgment)f.judgment={key:k,end:clock+12,count:2};
log(d,tag(d,f)+' · '+f.last);}
// Keep class-specific priorities but select among useful alternatives rather
// than blindly executing the same first available ability on both sides.
// Utility-based AI: compare useful effects per occupied second, without
// consuming the combat RNG or predicting future random rolls.
function aiCastTime(f,a){return (a.instantWith&&resValue(f,a.instantWith)>0)||(a.rapture&&f.rapture?.end>clock&&f.rapture.count>0)?0:a.cast;}
function expectedAmount(d,f,t,power,heal=false,at=clock){if(d.reference)return referenceAmount(d,f,t,power,heal,at);const s=f.s,ts=t.s;let n=power*balanceFactor(d,f)*aspectFactor(d,f,heal)*s.power,crit,glance=0,miss=0,cm;
if(d.v==='old'){crit=cl(.2+(s.luck-(heal?50:ts.inst))/100,0,.8);glance=cl(.2-(s.luck-(heal?50:ts.inst))/100,0,1-crit);cm=2;if(!heal){miss=cl(.1+(ts.resist-s.hit)/100,0,.7);n*=1-cl(.2+(ts.evasion-s.pen)/200,0,.8);}}
else{n*=(1+s.master)*(1+s.resolve*f.resolve/100)*(1+s.brut*(1-t.hp/t.s.hp))/1.436;n*=heal?1+ts.vital:(1-ts.armor)*(t.hp/t.s.hp<.4?1-ts.caution:1);crit=s.luck;cm=heal?1.5:Math.max(1,1.5*(1-ts.inst));}
if(!heal){if(t.vulnerable?.end>at)n*=1+t.vulnerable.amount;if(f.buff>at)n*=1+(skills[f.buffKey]?.buffPct??.3);if(t.mark?.end>at)n*=t.mark.mult;if(t.guard>at){const a=skills[t.guardKey];n*=1-(a?.guardPct??.6)*(a?.guardChance??1);}}
return Math.max(0,n*(1-miss)*(1+crit*(cm-1)-.5*glance));}
function aiDamageBase(f,t,a){let n=(a.power||0)*(a.hits||1);
if(a.kind==='dot')n=(a.direct||0)+(a.power||0)*Math.min(a.dur/a.interval,Math.ceil(8/a.interval))*.75;
if(a.kind==='channel')n=(a.power||0)*a.ticks;
if(a.execute&&t.hp/t.s.hp<a.execute)n*=a.executeMult;
if(a.bonusSpend&&resValue(f,a.bonusSpend)>0)n*=a.bonusMult||1;
if(a.etude&&f.etude?.end>clock)n*=f.etude.mult;
if(a.consumePyro&&t.pyro?.end>clock)n*=1+.6*t.pyro.count;
if(a.psychosis)n*=1+.015*(f.r.stress||0);if(a.lowStress)n*=1+.005*(100-(f.r.stress||0));
if(a.light&&f.judgment?.end>clock)n*=1.2;return n;}
function aiPressure(d,f,t){const rates=availableSkills(d.v,f.cls,f.roleBuild).filter(([k,a])=>['attack','dot','channel'].includes(a.kind)).map(([k,a])=>expectedAmount(d,f,t,aiDamageBase(f,t,a),false,clock+aiCastTime(f,a))/Math.max(gcd(d.v),aiCastTime(f,a),a.kind==='dot'?Math.min(8,a.dur):a.cd>10?4:1)).sort((a,b)=>b-a).slice(0,3);return Math.max(500,.65*rates.reduce((a,b)=>a+b,0)/Math.max(1,rates.length));}
function aiThreat(d,t,f){const c=t.cast;if(!c||c.end<=clock+EPS)return 0;const a=skills[c.k];if(a.kind==='heal')return Math.min(t.s.hp-t.hp,expectedAmount(d,t,t,a.power,true));
if(a.kind==='channel')return expectedAmount(d,t,f,a.power*(a.ticks-c.ticks)*c.mult);
if(['shield','guard','buff','charge','mark'].includes(a.kind))return aiPressure(d,t,f)*2;
return expectedAmount(d,t,f,aiDamageBase(t,f,a)*c.mult);}
function aiCastRisk(d,f,t,duration){if(duration<=0||t.stun>=clock+duration||t.silence>=clock+duration)return 1;
const ready=Math.max(clock,t.gcd,t.cast?.end||0,t.stun);
return availableSkills(d.v,t.cls,t.roleBuild).some(([k,a])=>(k==='interrupt'||a.kind==='control'||a.controlDur)&&Math.max(ready,t.cd[k]||0)+aiCastTime(t,a)<clock+duration&&!resourceMissing(d,t,a,clock))?.60:1;}
function aiScore(d,f,t,k,ctx){const a=skills[k],duration=aiCastTime(f,a),arrival=clock+duration,occupied=Math.max(gcd(d.v),duration)+f.ai.reaction;
const h=f.hp/f.s.hp,eh=t.hp/t.s.hp,missing=f.s.hp-f.hp,mp=manaOn(d.v)?f.mp/f.s.mp:1,{incoming,outgoing,threat}=ctx;
let value=0;
if(a.kind==='dot'&&t.dots[k]&&t.dots[k].end-clock>a.interval)return -Infinity;
if(a.kind==='hot'&&f.hot[k]&&f.hot[k].end-clock>a.interval)return -Infinity;
if(['guard','shield'].includes(a.kind)&&(f.guard>clock||f.shield?.end>clock))return -Infinity;
if(a.kind==='mark'&&t.mark?.end>clock+2)return -Infinity;if(a.kind==='dispel'){if(!(t.buff>clock||t.guard>clock||t.shield?.end>clock||t.etude?.end>clock||t.rapture?.end>clock))return -Infinity;value+=incoming*2.8;}if(a.vulnerability)value+=outgoing*a.vulnerability*a.vulnerabilityDur*supportDuration(f,a);
if(a.kind==='charge'&&f.rapture?.end>clock&&f.rapture.count>0)return -Infinity;
if(k==='interrupt'&&!threat)return -Infinity;
if(['attack','dot','channel','control'].includes(a.kind)&&a.power>0){let dmg=expectedAmount(d,f,t,aiDamageBase(f,t,a),false,arrival);
if(t.shield?.end>arrival&&(!t.shield.magicOnly||a.school!=='physical'&&!['dot','channel'].includes(a.kind)))dmg=Math.max(dmg*.18,dmg-t.shield.remaining);
value+=Math.min(t.hp,dmg)*f.ai.aggression;if(a.kind==='attack'&&dmg>=t.hp)value+=t.s.hp*.15;
if(t.guard>arrival&&!a.execute&&Object.keys(a.spend||{}).length)value*=.75;}
if(a.kind==='heal'||a.kind==='hot'){if(missing<f.s.hp*.08)return -Infinity;const raw=a.kind==='heal'?a.power:(a.directHeal||0)+a.power*Math.min(a.dur/a.interval,Math.ceil(8/a.interval));let heal=expectedAmount(d,f,f,raw,true,arrival);heal-=Math.min(f.wounds,heal*(d.v==='new'?.4:.3));value+=Math.min(missing+incoming*Math.min(duration,1),heal)*(a.kind==='hot'?.7:1)*f.ai.defense*(.8+1.6*(1-h));if(duration>0&&incoming*duration>f.hp)value*=.35;}
if(a.kind==='guard'||a.kind==='shield'){const window=Math.min(a.dur||5,7),activeEnemy=Math.max(0,window-Math.max(0,t.stun-arrival)),expected=incoming*activeEnemy+threat;value+=a.kind==='guard'?expected*(a.guardPct??.6)*(a.guardChance??1):Math.min(expected,a.shieldAbsorb*balanceFactor(d,f)*aspectFactor(d,f,true)*(a.shieldHits||1))*(a.magicOnly?.75:1);value*=f.ai.defense*(.40+1.15*(1-h)+(t.buff>clock?.65:0)+(threat>f.hp*.30?.65:0));if(a.cd>=25&&h>.8&&!threat&&t.buff<=clock&&a.kind!=='shield')value*=.35;}
if(k==='interrupt'||a.kind==='control'||a.controlDur){const remaining=Math.max(0,(a.silence?t.silence:t.stun)-clock),interruptible=t.cast&&t.cast.end>arrival+EPS;let dur=a.controlDur||a.dur||0;if(a.breakOnDamage)dur=Math.min(dur,t.hp/t.s.hp<.9?1.5:5);if(a.silence&&(!t.cast||skills[t.cast.k]?.school==='physical'))dur*=.45;value+=(interruptible?threat*1.35:0)+Math.max(0,dur-remaining)*incoming*.58;if(a.cd>=20&&!interruptible&&h>.65&&eh>.4)value*=.45;}
if(a.kind==='buff'||a.kind==='mark'){if(a.kind==='buff'&&f.buff>clock&&!a.nextEtude)return -Infinity;value+=outgoing*Math.min((a.dur||8)*supportDuration(f,a),10)*(a.markMult?a.markMult-1:(a.buffPct??.3))*.85;if(t.guard>clock+gcd(d.v))value*=.75;}
if(a.kind==='charge')value+=outgoing*Math.min(a.charges||1,4)*1.1*(f.r.faith>0?1.1:1);
if(a.nextEtude)value+=outgoing*1.35*(a.nextEtude-1)*3;
if(k==='mana'){if(mp>.72)return -Infinity;value+=Math.min(f.s.mp-f.mp,a.power)/f.s.mp*f.s.hp*(mp<.25?.65:.27);}
const spec=resSpec(d.v,f),gains={...(a.gain||{})},spends={...(a.spend||{})};if(d.v==='new'&&a.generate)gains.generic=a.generate;if(d.v==='new'&&a.consume)spends.generic=a.consume;
for(const [r,n] of Object.entries(gains)){const max=spec[r]?.[1]||5,current=resValue(f,r);value+=Math.min(n,Math.max(0,max-current))*outgoing*.70*(1-current/max*.65);}
for(const [r,n] of Object.entries(spends)){const max=spec[r]?.[1]||5,current=resValue(f,r);value-=n*outgoing*.24*(1+(max-current)/max);}
if(a.concentration)value+=outgoing*.8*f.concentrationChance;
if(a.judgment)value+=outgoing*(f.judgment?.count>0?.25:1);
if(a.pyroStack)value+=outgoing*(t.pyro?.count>=3?.15:.85);
const stress=f.r.stress||0;if(a.stressDelta<0)value+=Math.min(stress,-a.stressDelta)*outgoing/35*(stress>75?2.1:stress>45?1:.25);
if(a.stressDelta>0||a.stressTick)value-=((a.stressDelta||0)+(a.stressTick||0)*(a.ticks||0))*outgoing/100*(stress>55?1.4:.5);
if(a.consumePyro&&(!t.pyro||t.pyro.end<=clock))value-=outgoing*.8;
if(manaOn(d.v)&&a.cost>0)value-=a.cost/f.s.mp*f.s.hp*(mp<.25?.45:.12);
if(duration>0&&threat>f.hp*.65&&a.kind!=='heal'&&a.kind!=='guard')value*=.35;
if(f.role==='control'&&(a.kind==='control'||a.controlDur||k==='interrupt'))value*=1.25;return value*aiCastRisk(d,f,t,duration)/occupied;}
function policy(d,f,t){if(!alive(f)||!alive(t))return null;const ctx={incoming:aiPressure(d,t,f),outgoing:aiPressure(d,f,t),threat:aiThreat(d,t,f)};
const entries=availableSkills(d.v,f.cls,f.roleBuild).filter(([k])=>can(d,f,k));
const ranked=entries.map(([k])=>({k,score:aiScore(d,f,t,k,ctx)})).filter(a=>Number.isFinite(a.score)&&a.score>0).sort((a,b)=>b.score-a.score);
if(!ranked.length)return null;
// A significant enemy cast can justify an immediate interrupt instead of DPS.
if(t.cast&&ctx.threat>Math.min(f.hp*.35,f.s.hp*.10)){const stops=ranked.filter(({k})=>{const a=skills[k];return (k==='interrupt'||a.kind==='control'||a.controlDur)&&aiCastTime(f,a)<t.cast.end-clock;});if(stops.length&&stops[0].score>=ranked[0].score*.65)return stops[0].k;}
const top=skills[ranked[0].k],remaining=t.guard-clock;
if(remaining>EPS&&remaining<.38&&['attack','channel','dot'].includes(top.kind)&&(top.consume||Object.keys(top.spend||{}).length)&&t.hp>f.s.hp*.12&&f.hp>f.s.hp*.3)return null;
const near=ranked.filter(x=>x.score>=ranked[0].score*.94);
return near[Math.floor(aiRandom(f)*near.length)].k;}
function settle(d){if(!d.done&&(!alive(d.p)||!alive(d.e)||clock>=180)){d.done=!alive(d.p)&&!alive(d.e)?'Ничья':!alive(d.e)?'Победа игрока':!alive(d.p)?'Победа цели':'Лимит времени';d.finished=clock;log(d,d.done);}}
// Event calendar: independent deadlines per duel; display clock is not a scheduling grid.
function projected(d,f,t){const elapsed=Math.max(0,t-d.time);
return {mp:manaOn(d.v)?Math.min(f.s.mp,f.mp+f.s.regen*elapsed):0,
resolve:d.v==='new'?cl(f.resolve-11*Math.max(0,t-Math.max(d.time,f.lastActive+3)),0,100):f.resolve};}
function integrate(d,t){const elapsed=Math.max(0,t-d.time);for(const f of [d.p,d.e]){if(f.metrics){f.metrics.control+=Math.max(0,Math.min(t,Math.max(f.stun,f.silence))-d.time);if(f.cast&&f.cast.duration>0)f.metrics.cast+=Math.max(0,Math.min(t,f.cast.end)-d.time);}const p=projected(d,f,t);if(manaOn(d.v)){const threshold=f.s.mp*.03;if(f.mp<threshold)f.oom+=Math.min(elapsed,f.s.regen>0?(threshold-f.mp)/f.s.regen:elapsed);f.mp=p.mp;}if(d.v==='new')f.resolve=p.resolve;}d.time=t;}
function aiReaction(f){return f.ai.reaction+.02+aiRandom(f)*.12;}
function aiDecision(d,f,t,enabled){if(!enabled){f.ai.next=Infinity;return f.queue;}if(!Number.isFinite(f.ai.next))f.ai.next=clock+aiReaction(f);if(f.ai.next>clock+EPS)return null;const busy=Math.max(f.gcd,f.stun,f.cast?.end||0);if(busy>clock+EPS){f.ai.next=busy+aiReaction(f);return null;}const k=policy(d,f,t);if(!k){f.ai.next=clock+.12+aiRandom(f)*.22;return null;}f.ai.next=clock+aiReaction(f);return k;}
function scheduleAfterAction(f){f.ai.next=Math.max(f.gcd,f.stun,f.cast?.end||0)+aiReaction(f);}
function nextDeadline(d){if(d.done)return Infinity;let next=LIMIT;const at=t=>{if(Number.isFinite(t)&&t>d.time+EPS&&t<next)next=t;};
for(const f of [d.p,d.e]){
at(f.ai.next);at(f.gcd);at(f.stun);at(f.silence);at(f.guard);at(f.buff);at(f.cycle);at(f.meditation);for(const e of [f.shield,f.mark,f.pyro,f.etude,f.rapture,f.judgment,f.vulnerable])if(e)at(e.end);if(f.cast){at(f.cast.end);at(f.cast.nextTick);}for(const hot of Object.values(f.hot))at(hot.next);
for(const t of Object.values(f.cd))at(t);for(const dot of Object.values(f.dots))at(dot.next);
if(manaOn(d.v)&&f.s.regen>0){for(const cost of [...availableSkills(d.v,f.cls,f.roleBuild).map(([k,a])=>a.cost),.3*f.s.mp])if(f.mp+EPS<cost&&cost<=f.s.mp)at(d.time+(cost-f.mp)/f.s.regen);}
}
return next;}
function eventAt(d,t,forceAuto=false){if(d.done)return;const saved=clock;clock=t;try{
integrate(d,t);
for(const f of [d.p,d.e]){for(const key of ['shield','mark','pyro','etude','rapture','judgment','vulnerable'])if(f[key]?.end<=t+EPS)f[key]=null;if(f.cycle<=t+EPS){if(f.cls==='mage'){const r=['fire','ice','light'][f.cycleIndex++%3];changeRes(d,f,r,1);f.cycle+=5;}else if(f.cls==='priest'){changeRes(d,f,'faith',1);f.cycle+=24;}}}
const order=rng(d)<.5?[[d.p,d.e],[d.e,d.p]]:[[d.e,d.p],[d.p,d.e]];
// Equal-time events: periodic effects, completed casts, decisions, instant effects.
for(const [f,target] of order){if(!alive(f)||!alive(target))break;tickHot(d,f);tickDots(d,f,target);tickChannel(d,f,target);}settle(d);if(d.done)return;
for(const [f,target] of order){if(!alive(f)||!alive(target))break;finish(d,f,target);}settle(d);if(d.done)return;
const auto=forceAuto||E(d.v+'auto').checked,pk=aiDecision(d,d.p,d.e,auto),ek=d.reference?null:aiDecision(d,d.e,d.p,true);
if(pk&&start(d,d.p,pk)){d.p.queue=null;if(auto)scheduleAfterAction(d.p);}if(ek&&start(d,d.e,ek))scheduleAfterAction(d.e);
for(const [f,target] of order){if(!alive(f)||!alive(target))break;finish(d,f,target);}settle(d);
}finally{d.next=nextDeadline(d);clock=saved;}}
function advanceDuel(d,target,forceAuto=false){let n=0;while(!d.done&&d.next<=target+EPS){if(++n>10000)throw Error('Event calendar did not advance');eventAt(d,d.next,forceAuto);}return n;}
function sample(){history.push([clock,...vs.flatMap(v=>[duels[v].p,duels[v].e].map(f=>f.hp/f.s.hp*100))]);}
function advanceLiveTo(target){target=Math.min(LIMIT,Math.max(clock,target));let changed=false;
function process(t){for(const v of vs)if(advanceDuel(duels[v],t))changed=true;clock=vs.every(v=>duels[v].done)?Math.max(...vs.map(v=>duels[v].finished)):t;}
while(nextSample<=target+EPS&&!vs.every(v=>duels[v].done)){process(nextSample);sample();nextSample+=.5;changed=true;}
if(!vs.every(v=>duels[v].done))process(target);
if(vs.every(v=>duels[v].done)){if(history[history.length-1]?.[0]!==clock)sample();pause();changed=true;}
return changed;}
function tick(draw=true){advanceLiveTo(clock+STEP);if(draw)render();}
function speed(){return Number(E('simspeed').value)||1;}
function advanceWall(now){const elapsed=lastFrame===null?0:Math.max(0,(now-lastFrame)/1000);lastFrame=lastFrame===null?now:Math.max(now,lastFrame);return advanceLiveTo(clock+elapsed*runSpeed);}
function frame(now){timer=null;if(!running)return;const changed=advanceWall(now);if(changed)render();else renderVisual();if(running)timer=requestAnimationFrame(frame);}
function play(){if(batch||labJob)return;if(running){advanceWall(performance.now());pause();render();return;}if(vs.every(v=>duels[v].done))reset();running=true;runSpeed=speed();lastFrame=performance.now();advanceLiveTo(clock);render();if(running)timer=requestAnimationFrame(frame);}
function wake(d){if(d.done)return;d.next=Math.min(d.next,Math.max(d.time,clock));if(running)advanceDuel(d,clock);}
function requestSkill(v,k){if(batch||duels[v].done||E(v+'auto').checked||!alive(duels[v].p)||!availableSkills(v,duels[v].p.cls,duels[v].p.roleBuild).some(([id])=>id===k))return;if(running)advanceWall(performance.now());const d=duels[v];if(d.done||!alive(d.p))return;d.p.queue=k;wake(d);render();}

function bar(id,n,col,thin=false){const hp=n==='HP';return '<div class="unit-meter'+(thin?' unit-gcd':'')+(hp?' unit-hp':'')+'"><div class="track'+(thin?' gcd-track':'')+'"><div id="'+id+'fill" class="fill" style="width:0%;background:'+col+'"></div></div>'+(hp?'<div class="wound-drops" id="'+id+'wounds"></div>':'')+'<div class="unit-meter-label">'+(hp?'':'<span>'+n+'</span>')+'<b id="'+id+'value"></b></div></div>';}
function effectIcon(k,name,end,t,negative=false,count=0){if(end<=t+EPS)return '';const time=skills[k]?.persistent?'∞':fmt(Math.max(0,end-t),1)+' с';return '<span class="effect-icon '+(negative?'negative':'positive')+'" title="'+name+(count?' · '+count+' ур.':'')+'">'+skillIcon(k)+'<span class="effect-time">'+time+'</span>'+(count?'<span class="effect-stack">'+count+'</span>':'')+'</span>';}
function fx(f,t){let a=[];const add=(k,n,end,neg=false,count=0)=>{a.push(effectIcon(k,n,end,t,neg,count));};if(f.guard>t)add(f.guardKey||'guard',skills[f.guardKey]?.n||'Барьер',f.guard);if(f.buff>t)add(f.buffKey||'buff',skills[f.buffKey]?.n||'Усиление',f.buff);if(f.stun>t)add(f.controlKey||'stun','Контроль',f.stun,true);if(f.silence>t)add(f.controlKey||'interrupt','Немота',f.silence,true);
if(f.shield)add(f.shield.key,skills[f.shield.key].n,f.shield.end,false,f.shield.hits);if(f.mark)add(f.mark.key,'Контакт разумов',f.mark.end,true);if(f.pyro)add(f.pyro.key,'Пиролиз',f.pyro.end,true,f.pyro.count);if(f.etude)add(f.etude.key,'Соло',f.etude.end);if(f.vulnerable)add(f.vulnerable.key,'Уязвимость',f.vulnerable.end,true);if(f.meditation>t)add('np_meditation','Медитация',f.meditation);if(f.rapture)add(f.rapture.key,'Исступление',f.rapture.end,false,f.rapture.count);if(f.judgment)add(f.judgment.key,'Приговор',f.judgment.end,false,f.judgment.count);
for(const [k,e] of Object.entries(f.dots))add(k,skills[k].n,e.end,true);for(const [k,e] of Object.entries(f.hot))add(k,skills[k].n,e.end);
return a.join('');}
function classBar(id,d,f){return Object.entries(resSpec(d.v,f)).map(([k,[name,max]])=>{const color=({fire:'#df825b',ice:'#6fb7e7',light:'#b8a0f1',faith:'#e1b765',stress:'#b49ae8',tempo:'#74c8ad',concentration:'#ab90e6'})[k]||'#b49ae8';return '<div class="unit-resource" style="--resource-color:'+color+'">'+(max>10?bar(id+'r'+k,name,color):'<div class="fighter-label"><span>'+name+'</span><b id="'+id+'r'+k+'value"></b></div><div class="class-pips" id="'+id+'r'+k+'pips"></div>')+'</div>';}).join('');}
function castBar(id){return '<div class="castbar" id="'+id+'castbar"><div class="cast-label"><span id="'+id+'castname">Каст</span><b id="'+id+'casttime">—</b></div><div class="cast-track"><div id="'+id+'castfill" class="cast-fill" style="width:0%"></div></div></div>';}
function portrait(f){const cls=f.cls,colors={mage:['#233d60','#a5d6ff'],bard:['#21483f','#a9dbc2'],mystic:['#3e2d55','#d2b1f5'],priest:['#56472d','#f6d79a'],lab:['#344150','#aabccd']},[bg,c]=colors[cls]||colors.lab;
const head=cls==='mage'?'<path d="M13 25 30 5 47 25 39 29H21Z" fill="'+c+'"/><path d="M20 24Q30 19 40 24L37 39 30 44 23 39Z" fill="'+bg+'" stroke="'+c+'"/>':cls==='mystic'?'<path d="M12 32Q12 10 30 8Q48 10 48 32L40 44H20Z" fill="'+c+'" opacity=".65"/><path d="M20 25 30 17 40 25 37 39 30 44 23 39Z" fill="'+bg+'" stroke="'+c+'"/>':cls==='priest'?'<circle cx="30" cy="18" r="12" fill="none" stroke="'+c+'" stroke-width="2"/><path d="M20 24Q30 14 40 24L37 39 30 44 23 39Z" fill="'+c+'" stroke="'+bg+'"/>':'<path d="M15 23 28 11 44 18 42 27 19 27Z" fill="'+c+'"/><path d="M20 25 40 25 37 39 30 44 23 39Z" fill="'+bg+'" stroke="'+c+'"/>';
return '<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="'+bg+'"/><circle cx="30" cy="30" r="27" stroke="'+c+'" stroke-opacity=".3" fill="none"/><path d="M4 60Q6 42 23 42L30 49 37 42Q54 42 56 60Z" fill="'+c+'" opacity=".8"/>'+head+'<path d="M24 30h4m4 0h4" stroke="'+(cls==='priest'?bg:c)+'" stroke-width="1.8"/></svg>';}
function actor(d,f,id,n,col){const cls=getClass(d.v,f.cls)?.name||'Универсальный',hasRes=Object.keys(resSpec(d.v,f)).length>0;return '<div class="unit-frame '+(f===d.e?'unit-target':'unit-player')+'"><div class="unit-header"><div class="unit-portrait" id="'+id+'portrait" title="'+cls+'">'+portrait(f)+'</div><div class="unit-vitals"><div class="unit-name">'+n+' · '+cls+'<small class="unit-build">'+(d.v==='new'?ASPECTS[f.aspect].name+' · ':'')+buildSpec(d.v,f.cls,f.roleBuild).name+'</small></div>'+bar(id+'hp','HP',col)+(manaOn(d.v)?bar(id+'mp',baseName(f),f.cls==='bard'?'#d2ac61':'#689cc8'):'')+(d.v==='new'?bar(id+'resolve','Решимость','#d7b16d'):'')+'</div></div>'+(hasRes?'<div class="unit-resources">'+classBar(id,d,f)+'</div>':'')+'<div class="unit-effects" id="'+id+'effects"></div>'+bar(id+'global','GCD','#b49ae8',true)+castBar(id)+'</div>';}
function putText(id,value){const el=E(id);if(el.textContent!==value)el.textContent=value;}
function putHtml(id,value){const el=E(id);if(el.__lastHtml!==value){el.innerHTML=value;el.__lastHtml=value;}}
function fill(id,ratio){const el=E(id);const w=cl(ratio,0,1)*100+'%';if(el.style.width!==w)el.style.width=w;}
function updateBar(id,val,max,unit=''){putText(id+'value',unit?fmt(val,unit==='%'?0:2)+unit:fmt(val)+' / '+fmt(max));fill(id+'fill',val/max);}
// Wounds are normalized to maximum HP, not current HP.
const WOUND_DROPS=5;
function woundView(wounds,maxHp){const ratio=cl(wounds/Math.max(1,maxHp),0,1),count=ratio>EPS?Math.min(WOUND_DROPS,Math.ceil(ratio*WOUND_DROPS-EPS)):0;
// Interpolate green -> ochre -> red, preserving a continuous severity cue.
const stops=[[92,175,105],[190,155,66],[190,55,49]],i=ratio<=.5?0:1,t=ratio<=.5?ratio*2:(ratio-.5)*2;
const color='rgb('+stops[i].map((n,j)=>Math.round(n+(stops[i+1][j]-n)*t)).join(',')+')';
return {count,ratio,color};}
function updateWounds(f,id){const view=woundView(f.wounds,f.s.hp),el=E(id+'hpwounds');E(id+'hpfill').style.backgroundColor=view.color;el.title='Раны: '+fmt(f.wounds)+' / '+fmt(f.s.hp)+' ('+fmt(view.ratio*100,1)+'%)';el.setAttribute('aria-label',el.title);
putHtml(id+'hpwounds',Array.from({length:view.count},()=>'<span class="wound-drop"><svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1C4.8 4 1 7.5 1 10.1a5 5 0 0 0 10 0C11 7.5 7.2 4 6 1Z" fill="#ed3939" stroke="#ffe0d4" stroke-width=".8"/><path d="M3.3 8.7Q2.5 11 4.1 12.2" fill="none" stroke="#ffc3b1" stroke-width=".8" stroke-linecap="round"/></svg></span>').join(''));}
function actorState(d,f,id,initial){E(id+'portrait').className='unit-portrait'+(alive(f)?'':' defeated');for(const [key,value,max,unit] of [['hp',f.hp,f.s.hp,'']]){const el=E(id+key+'fill');el.style.transitionDuration=initial?'0ms':Math.min(180,250/speed())+'ms';updateBar(id+key,value,max,unit);}updateWounds(f,id);
for(const [k,[name,max]] of Object.entries(resSpec(d.v,f))){const value=resValue(f,k);if(max>10)updateBar(id+'r'+k,value,max);else{putText(id+'r'+k+'value',fmt(value,1)+' / '+max);putHtml(id+'r'+k+'pips',Array.from({length:max},(_,i)=>'<span class="'+(i<value?'full':'')+'"></span>').join(''));}}}
function actorTime(d,f,id,t){const q=projected(d,f,t),key=manaOn(d.v)?'mp':'resolve';E(id+key+'fill').style.transitionDuration='0ms';updateBar(id+key,q[key],manaOn(d.v)?f.s.mp:100,manaOn(d.v)?'':'%');const global=Math.max(0,f.gcd-t);updateBar(id+'global',global,gcd(d.v),' с');const a=f.cast?skills[f.cast.k]:null,remaining=a?Math.max(0,f.cast.end-t):0;E(id+'castbar').className='castbar'+(a?' casting':'');putText(id+'castname',a?a.n:'Каст');putText(id+'casttime',a?fmt(remaining,2)+' с':'—');fill(id+'castfill',a&&f.cast.duration?1-remaining/f.cast.duration:0);putHtml(id+'effects',fx(f,t));}
function updateTile(d,f,k,a,prefix,enemy){const btn=E(prefix+'skill'+k),missing=resourceMissing(d,f,a,clock);
if(!enemy)btn.disabled=!!d.done||E(d.v+'auto').checked||!!batch;
btn.className='skill-icon'+(missing?' resource-missing':'')+(!alive(f)||d.done?' inactive':'')+(!enemy&&f.queue===k?' queued':'')+(f.cast&&f.cast.k===k?' active-cast':'');
}
function tileTime(d,f,k,a,prefix,t){const cd=Math.max(0,(f.cd[k]||0)-t),global=Math.max(0,f.gcd-t),angle=cl(global/gcd(d.v),0,1)*360;
E(prefix+'cd'+k).style.height=cl(cd/Math.max(.25,a.cd),0,1)*100+'%';
E(prefix+'gcd'+k).style.background='conic-gradient(from 0deg, rgba(7,12,22,.58) 0deg, rgba(7,12,22,.58) '+angle+'deg, transparent '+angle+'deg, transparent 360deg)';
putText(prefix+'timer'+k,cd>0?fmt(Math.ceil(cd*10)/10,cd<10?1:0):'');
putText(prefix+'status'+k,status(d,f,k,t));
}
function renderD(d){const v=d.v,p=d.p,e=d.e,initial=!arenaBuilt[v];E(v+'editstats').disabled=!!batch;if(initial){E(v+'arena').innerHTML='<div class="fighters">'+actor(d,p,v+'p','Персонаж','#79b98c')+actor(d,e,v+'e','Цель','#79b98c')+'</div>';arenaBuilt[v]=true;}actorState(d,p,v+'p',initial);actorState(d,e,v+'e',initial);
E(v+'stats').innerHTML='<div><b>Персонаж</b><br>'+buildSpec(v,p.cls,p.roleBuild).name+'<br>'+statText(p.s,v,p.cls,p.points)+'</div><div><b>Противник</b><br>'+buildSpec(v,e.cls,e.roleBuild).name+'<br>'+statText(e.s,v,e.cls,e.points)+'</div>';E(v+'last').textContent=d.done||p.last+' / '+e.last;E(v+'queue').textContent='Очередь: '+(p.queue?skills[p.queue].n:'—')+' · '+(E(v+'auto').checked?'AI':'ручное управление');
for(const [k,a] of availableSkills(v,p.cls,p.roleBuild))updateTile(d,p,k,a,v,false);for(const [k,a] of availableSkills(v,e.cls,e.roleBuild))updateTile(d,e,k,a,v+'enemy',true);
E(v+'log').innerHTML=d.log.length?d.log.slice(0,25).map(x=>'<div>'+x+'</div>').join(''):'Бой ещё не начался.';}
function draw(){const xmax=Math.max(10,clock),x=t=>60+t/xmax*710,y=h=>270-h*2.4;let s='<path d="M60 30V270H770" stroke="#566174" fill="none"/>';for(let i=0;i<=100;i+=25)s+='<path d="M60 '+y(i)+'H770" stroke="#343c4b" stroke-dasharray="4 5"/><text x="50" y="'+(y(i)+4)+'" text-anchor="end">'+i+'%</text>';const st=Math.max(5,Math.ceil(xmax/25)*5);for(let t=0;t<=xmax;t+=st)s+='<text x="'+x(t)+'" y="298" text-anchor="middle">'+t+' с</text>';['#d5aa67','#d58b7a','#79bce8','#b49ae8'].forEach((col,i)=>{s+='<path d="'+history.map((h,j)=>(j?'L':'M')+x(h[0])+' '+y(h[i+1])).join(' ')+'" stroke="'+col+'" fill="none" stroke-width="2.5"/>';});E('simchart').innerHTML=s;}
function renderVisual(){const time=clock;putText('simclock',fmt(Math.floor(time+EPS))+' с');for(const v of vs){const d=duels[v],t=d.done?d.finished:time;actorTime(d,d.p,v+'p',t);actorTime(d,d.e,v+'e',t);for(const [k,a] of availableSkills(v,d.p.cls,d.p.roleBuild))tileTime(d,d.p,k,a,v,t);for(const [k,a] of availableSkills(v,d.e.cls,d.e.roleBuild))tileTime(d,d.e,k,a,v+'enemy',t);}}
function render(){vs.forEach(v=>renderD(duels[v]));renderVisual();E('simplay').textContent=running?'Пауза':clock?'Продолжить':'Начать бой';E('simstep').disabled=running||!!batch||!!labJob;E('simplay').disabled=!!batch||!!labJob;E('batchstart').disabled=!!batch||!!labJob;E('labstart').disabled=!!batch||!!labJob;E('simsummary').innerHTML='<b>Итоги поединков (модель)</b><div class="scroll"><table><thead><tr><th>Показатель</th><th>Старый игрок / цель</th><th>Новый игрок / цель</th></tr></thead><tbody>'+[['Урон','damage'],['В т.ч. периодический','dotDamage'],['Лечение','healed'],['Действия','actions'],['Криты','crits'],['Отражения','misses'],['Прерывания','interrupts'],['Потрачено маны / энергии','spent'],['Дискретный ресурс получен','classGenerated'],['Дискретный ресурс потрачен','classSpent'],['Время ниже 3% основного ресурса, с','oom']].map(([n,k])=>'<tr><td>'+n+'</td>'+vs.map(v=>'<td>'+((v==='new'&&(k==='spent'||k==='oom'))?'—':([duels[v].p,duels[v].e].map(f=>(k==='classGenerated'||k==='classSpent')&&!Object.keys(resSpec(v,f)).some(r=>r!=='stress')?'—':fmt(f[k],1)).join(' / ')))+'</td>').join('')+'</tr>').join('')+'<tr><td>Результат / время</td>'+vs.map(v=>'<td>'+(duels[v].done||'В процессе')+' · '+fmt(duels[v].finished??clock,2)+' с</td>').join('')+'</tr></tbody></table></div>';draw();}

function emptyStats(){return {win:0,loss:0,draw:0,timeout:0,durations:[],decisive:[],damage:0,actions:0,healed:0,mana:0,resource:0,hp:0};}
function addResult(st,d){const key=d.done==='Победа игрока'?'win':d.done==='Победа цели'?'loss':d.done==='Ничья'?'draw':'timeout';st[key]++;st.durations.push(d.finished);if(key==='win'||key==='loss')st.decisive.push(d.finished);st.damage+=d.p.damage;st.actions+=d.p.actions;st.healed+=d.p.healed;st.mana+=d.p.spent;st.resource+=d.p.classSpent;st.hp+=d.p.hp/d.p.s.hp*100;}
function referenceRun(v,cls,seed,profile='raw'){const saved=referenceActive;referenceActive=true;try{const cfg={build:'balanced',cls},d=fresh(v,seed,{p:cfg,e:cfg},true);d.profile=profile;d.reference=true;d.e.ai.next=Infinity;d.e.hp=d.e.s.hp=100000;d.p.hp=d.p.s.hp=100000;if(manaOn(v)){d.p.mp=d.p.s.mp=1e9;d.p.s.regen=0;}advanceDuel(d,REFERENCE_DURATION,true);return d.p.damage/REFERENCE_DURATION;}finally{referenceActive=saved;}}
function simulatePair(seed,setup,profile){const pair={old:fresh('old',seed,setup.old,true),new:fresh('new',seed,setup.new,true)};for(const v of vs){if(profile)pair[v].profile=profile;advanceDuel(pair[v],LIMIT,true);}return pair;}
const average=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
function median(a){if(!a.length)return NaN;const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;}
function deviation(a){if(!a.length)return NaN;const m=average(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length);}
function batchReport(b,done=false){const n=b.count;E('batchprogress').value=n;E('batchprogress').max=b.total;E('batchstatus').textContent=(done?'Готово: ': 'Рассчитано: ')+n+' / '+b.total+' боёв в каждой системе';
const pretty=x=>Number.isFinite(x)?fmt(x,2):'—',rate=x=>n?fmt(100*x/n,1)+'% ('+x+')':'—',per=x=>n?pretty(x/n):'—';
const rows=[['Победы игрока',s=>rate(s.win)],['Победы противника',s=>rate(s.loss)],['Ничьи',s=>rate(s.draw)],['Лимит 180 с',s=>rate(s.timeout)],['Средняя длительность, с',s=>pretty(average(s.durations))],['Медиана завершённых победой/поражением, с',s=>pretty(median(s.decisive))],['Стандартное отклонение длительности, с',s=>pretty(deviation(s.durations))],['Средний урон игрока',s=>per(s.damage)],['Среднее лечение игрока',s=>per(s.healed)],['Среднее число действий игрока',s=>per(s.actions)],['Средний остаток HP игрока, %',s=>per(s.hp)]];
E('batchresults').innerHTML='<div class="scroll"><table><thead><tr><th>Метрика</th><th>Старая</th><th>Современная</th></tr></thead><tbody>'+rows.map(([n,fn])=>'<tr><td>'+n+'</td>'+vs.map(v=>'<td>'+fn(b.stats[v])+'</td>').join('')+'</tr>').join('')+'<tr><td>Средний расход маны / энергии</td><td>'+per(b.stats.old.mana)+'</td><td>—</td></tr><tr><td>Средний расход дискретного ресурса</td><td>'+ (['mage','mystic','priest'].includes(b.setup.old.p.cls)?per(b.stats.old.resource):'—')+'</td><td>'+ (b.setup.new.p.cls==='mystic'?'—':per(b.stats.new.resource))+'</td></tr></tbody></table></div>';}
function cancelBatch(){if(!batch)return;const b=batch;batch=null;E('batchstart').disabled=false;E('batchcancel').disabled=true;E('batchstatus').textContent='Остановлено: '+b.count+' / '+b.total;E('simplay').disabled=false;E('simstep').disabled=running;}
function runBatch(){if(batch||labJob)return;pause();const total=Number(E('batchcount').value);if(![100,500,1000].includes(total))return;
const setup=Object.fromEntries(vs.map(v=>[v,{p:config(v,'p'),e:config(v,'e')}]));
const b={total,count:0,setup,profile:E('balanceprofile').value,stats:{old:emptyStats(),new:emptyStats()}};batch=b;E('batchstart').disabled=true;E('batchcancel').disabled=false;render();batchReport(b);
function chunk(){if(batch!==b)return;try{const end=Math.min(b.total,b.count+5);while(b.count<end){const pair=simulatePair(newSeed(),setup,b.profile);vs.forEach(v=>addResult(b.stats[v],pair[v]));b.count++;}batchReport(b,b.count===b.total);if(b.count===b.total){batch=null;E('batchstart').disabled=false;E('batchcancel').disabled=true;render();}else setTimeout(chunk,0);}catch(err){cancelBatch();E('batchstatus').textContent='Ошибка расчёта: '+String(err.message||err);render();}}
setTimeout(chunk,0);}


const LAB_CLASSES=['mage','bard','mystic','priest'],LAB_PROFILES=['raw','calibrated'];
const LAB_NAMES={mage:'Маг',bard:'Бард',mystic:'Мистик',priest:'Жрец'};
function recordDamage(f,n){if(f.metrics&&n>0)f.metrics.hits.push([clock,n]);}
function burstFive(hits){let sum=0,best=0,start=0;for(let i=0;i<hits.length;i++){sum+=hits[i][1];while(start<=i&&hits[i][0]-hits[start][0]>5){sum-=hits[start][1];start++;}best=Math.max(best,sum);}return best;}
function measureLab(v,profile,p,e,seed,tempo){const saved=labTempo;labTempo=tempo;try{const d=fresh(v,seed,{p:{build:'balanced',cls:p},e:{build:'balanced',cls:e}},true);d.profile=profile;for(const f of [d.p,d.e])f.metrics={hits:[],control:0,cast:0};advanceDuel(d,LIMIT,true);return {win:d.done==='Победа игрока'?1:d.done==='Победа цели'?0:null,timeout:d.done==='Лимит времени'?1:0,duration:d.finished,apm:d.p.actions/Math.max(.001,d.finished)*60,burst:burstFive(d.p.metrics.hits)/d.e.s.hp*100,damage:d.p.damage/Math.max(.001,d.finished),heal:d.p.healed/Math.max(.001,d.finished),oom:d.p.oom,control:d.p.metrics.control,cast:d.p.metrics.cast};}finally{labTempo=saved;}}
function labKey(v,p,a,b){return [v,p,a,b].join(':');}
function labReport(job,done=false){const n=job.count;E('labprogress').max=job.total;E('labprogress').value=n;E('labstatus').textContent=(done?'Готово: ':'Выполнено: ')+fmt(n)+' / '+fmt(job.total)+' боёв · GCD '+(job.tempo==='slow'?'2 / 2 с':job.tempo==='same'?'1,5 / 1,5 с':'1,5 / 1 с');
if(!done)return;const pretty=x=>Number.isFinite(x)?fmt(x,1):'—';
E('labresults').innerHTML=vs.map(v=>'<div class="lab-era"><h3>'+(v==='old'?'Историческая система':'Современная система')+'</h3><div class="lab-matrices">'+LAB_PROFILES.map(p=>'<div><b>'+(p==='raw'?'Исходная':'Калиброванная')+'</b><div class="scroll"><table class="matchup"><thead><tr><th>Игрок / цель</th>'+LAB_CLASSES.map(c=>'<th>'+LAB_NAMES[c]+'</th>').join('')+'</tr></thead><tbody>'+LAB_CLASSES.map(a=>'<tr><th>'+LAB_NAMES[a]+'</th>'+LAB_CLASSES.map(b=>{const r=job.results[labKey(v,p,a,b)],win=r.filter(x=>x.win===1).length/r.length*100,timeout=average(r.map(x=>x.timeout))*100,ttk=median(r.map(x=>x.duration));return '<td class="'+(a===b?'mirror':win>60?'advantage':win<40?'disadvantage':'')+'" title="Победы '+pretty(win)+'%; лимит '+pretty(timeout)+'%; DPS '+pretty(average(r.map(x=>x.damage)))+'; HPS '+pretty(average(r.map(x=>x.heal)))+'; APM '+pretty(average(r.map(x=>x.apm)))+'; бурст за 5 с '+pretty(average(r.map(x=>x.burst)))+'% HP цели; мана/энергия ниже 3%: '+pretty(average(r.map(x=>x.oom)))+' с; контроль '+pretty(average(r.map(x=>x.control)))+' с"><b>'+pretty(win)+'%</b><small>'+pretty(ttk)+' с</small></td>';}).join('')+'</tr>').join('')+'</tbody></table></div></div>').join('')+'</div><div class="scroll"><table><thead><tr><th>Зеркальные бои</th><th>Медиана, с (исх. → кал.)</th><th>APM</th><th>Бурст 5 с, % HP</th><th>Касты, с</th><th>Контроль, с</th><th>Истощение, с</th><th>Лимит, %</th></tr></thead><tbody>'+LAB_CLASSES.map(c=>{const a=job.results[labKey(v,'raw',c,c)],b=job.results[labKey(v,'calibrated',c,c)],pair=k=>pretty(average(a.map(x=>x[k])))+' → '+pretty(average(b.map(x=>x[k])));return '<tr><td>'+LAB_NAMES[c]+'</td><td>'+pretty(median(a.map(x=>x.duration)))+' → '+pretty(median(b.map(x=>x.duration)))+'</td><td>'+pair('apm')+'</td><td>'+pair('burst')+'</td><td>'+pair('cast')+'</td><td>'+pair('control')+'</td><td>'+(v==='old'?pair('oom'):'—')+'</td><td>'+pretty(100*average(a.map(x=>x.timeout)))+' → '+pretty(100*average(b.map(x=>x.timeout)))+'</td></tr>';}).join('')+'</tbody></table></div></div>').join('');}
function cancelLab(){if(!labJob)return;const j=labJob;labJob=null;E('labcancel').disabled=true;E('labstatus').textContent='Остановлено: '+fmt(j.count)+' / '+fmt(j.total);render();}
function runLab(){if(batch||labJob)return;pause();const per=Number(E('labcount').value);if(![10,30,100].includes(per))return;const tasks=vs.flatMap(v=>LAB_PROFILES.flatMap(p=>LAB_CLASSES.flatMap(a=>LAB_CLASSES.map(b=>({v,p,a,b})))));const j={per,tasks,total:tasks.length*per,count:0,tempo:E('simtempo').value,results:{}};for(const t of tasks)j.results[labKey(t.v,t.p,t.a,t.b)]=[];labJob=j;E('labresults').innerHTML='';E('labcancel').disabled=false;render();labReport(j);function chunk(){if(labJob!==j)return;try{const stop=Math.min(j.total,j.count+4);while(j.count<stop){const t=j.tasks[Math.floor(j.count/per)],i=j.count%per,seed=Math.imul(i+1001,2654435761)>>>0;j.results[labKey(t.v,t.p,t.a,t.b)].push(measureLab(t.v,t.p,t.a,t.b,seed,j.tempo));j.count++;}labReport(j,j.count===j.total);if(j.count===j.total){labJob=null;E('labcancel').disabled=true;render();}else setTimeout(chunk,0);}catch(err){cancelLab();E('labstatus').textContent='Ошибка: '+String(err.message||err);}}setTimeout(chunk,0);}
function referenceReport(){E('referencecalibration').innerHTML='<div class="scroll"><table><thead><tr><th>Класс</th><th>Старый DPS (исходный)</th><th>Коэфф.</th><th>Новый DPS (исходный)</th><th>Коэфф.</th></tr></thead><tbody>'+['lab',...LAB_CLASSES].map(c=>'<tr><td>'+(LAB_NAMES[c]||'Универсальный')+'</td>'+vs.map(v=>{const k=calibration[v]?.[c]||1;return '<td>'+fmt(REFERENCE_DPS/k)+'</td><td>×'+fmt(k,3)+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div>';}

build();bindTooltips();bindStatEditor();referenceReport();E('labstart').addEventListener('click',runLab);E('labcancel').addEventListener('click',cancelLab);for(const v of vs){for(const side of ['p','e']){const id=v+side;const refreshBuild=(classChanged=false)=>{const cls=E(id+'class').value||'lab',sel=E(id);let aspect='none';if(v==='new'){const a=E(id+'aspect');if(classChanged){a.innerHTML=aspectOpts(v,cls);a.value=aspectIds(v,cls)[0];}aspect=a.value||aspectIds(v,cls)[0];}const options=Object.keys(buildMap(v,cls)).filter(k=>v==='old'||aspectOf(v,cls,k)===aspect);sel.innerHTML=opts(v,cls,id,aspect);sel.value=options[0]||'balanced';};refreshBuild(true);E(id).addEventListener('change',reset);E(id+'class').addEventListener('change',()=>{delete customPoints[id];refreshBuild(true);reset();});if(v==='new')E(id+'aspect').addEventListener('change',()=>{refreshBuild(false);reset();});}E(v+'auto').addEventListener('change',()=>{if(running)advanceWall(performance.now());duels[v].p.queue=null;wake(duels[v]);render();});}
for(const id of ['simtempo','balanceprofile'])E(id).addEventListener('change',reset);
E('simspeed').addEventListener('change',()=>{if(running)advanceWall(performance.now());runSpeed=speed();render();});
E('simplay').addEventListener('click',play);E('simstep').addEventListener('click',()=>{if(!running&&!batch&&!labJob)tick();});E('simreset').addEventListener('click',reset);E('simauto').addEventListener('click',()=>{const on=!vs.every(v=>E(v+'auto').checked);if(running)advanceWall(performance.now());vs.forEach(v=>{E(v+'auto').checked=on;duels[v].p.queue=null;wake(duels[v]);});render();});E('batchstart').addEventListener('click',runBatch);E('batchcancel').addEventListener('click',()=>{cancelBatch();render();});reset();
})();