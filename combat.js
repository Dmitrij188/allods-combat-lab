/* Experimental combat engine. Times in seconds, HP and mana in model units. */
(function(){
'use strict';
const E=id=>document.getElementById(id),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),fmt=(x,n=0)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:n}),pct=x=>fmt(x*100,1)+'%',dt=.25;
const CLASS_MAX=5;
const DAMAGE_VARIANCE=.20;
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
const ob={hp:100000,mp:10000,regen:95,power:1,hit:50,pen:50,luck:50,evasion:50,resist:50,inst:50,rage:50,woundRes:50,will:50,control:50};
const nb={hp:100000,power:1,master:.436,resolve:.703,brut:.508,luck:.176,armor:.2,inst:.21,caution:.2892,vital:.2896,blood:.0227,rage:.5,will:0,control:0};
const presets={
old:{balanced:ob,attack:{...ob,hp:90000,power:1.13,hit:60,pen:70,luck:70,evasion:35,resist:35,inst:35,rage:70,woundRes:35},tank:{...ob,hp:125000,power:.88,hit:40,pen:35,luck:35,evasion:70,resist:75,inst:75,woundRes:70,will:70},sustain:{...ob,hp:105000,mp:13500,regen:140,power:.93,hit:45,pen:45,luck:40,woundRes:70,will:60}},
new:{balanced:nb,attack:{...nb,master:.50,resolve:.82,brut:.60,luck:.22,armor:.15,inst:.14,caution:.18,vital:.18,rage:.65},tank:{...nb,master:.34,resolve:.54,brut:.40,luck:.12,armor:.32,inst:.30,caution:.43,vital:.38,will:.25},sustain:{...nb,master:.38,resolve:.59,brut:.44,luck:.14,vital:.40,blood:.05,will:.15}}
};
const names={balanced:'Сбалансированный',attack:'Атакующий',tank:'Защитный',sustain:'Ресурсный'},vs=['old','new'];
let clock=0,duels={},history=[],timer=null,running=false,batch=null,previousSeed=null,carry=0,lastFrame=null,arenaBuilt={};
function newSeed(){let x;do{x=(typeof crypto!=='undefined'&&crypto.getRandomValues)?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296)>>>0;}while(x===previousSeed);previousSeed=x;return x;}
const opts=v=>Object.entries(names).map(([k,n])=>'<option value="'+k+'">'+(v==='new'&&k==='sustain'?'Исцеление и выживаемость':n)+'</option>').join('');
const qualities={green:{n:'Зелёная',scale:.8},blue:{n:'Синяя',scale:.9},purple:{n:'Фиолетовая',scale:1},orange:{n:'Оранжевая',scale:1.1}};
const qualityOpts=()=>Object.entries(qualities).map(([k,q])=>'<option value="'+k+'"'+(k==='purple'?' selected':'')+'>'+q.n+'</option>').join('');
// Manual redistribution is a small, illustrative model budget, not historical stat conversion.
const manualStats={power:{n:'Разум',change:(s,x)=>{s.power+=x*.01;}},hp:{n:'Выносливость',change:(s,x)=>{s.hp+=x*1000;}},mp:{n:'Мудрость',change:(s,x)=>{s.mp+=x*100;s.regen+=x;}},hit:{n:'Интуиция'},pen:{n:'Дух'},luck:{n:'Удача'},evasion:{n:'Проворство'},inst:{n:'Инстинкт'},rage:{n:'Ярость'},will:{n:'Воля'},control:{n:'Упорство'}};
const manualOpts=()=>Object.entries(manualStats).map(([k,a])=>'<option value="'+k+'">'+a.n+'</option>').join('');
function manualFields(id,n){return '<div class="manual-actor"><b>'+n+'</b><label>Снять с<select id="'+id+'from">'+manualOpts()+'</select></label><label>Добавить к<select id="'+id+'to">'+manualOpts()+'</select></label><label>Очки<select id="'+id+'points">'+Array.from({length:6},(_,i)=>'<option value="'+i+'">'+i+'</option>').join('')+'</select></label></div>';}
function configuration(v,side){const id=v+side;return {build:E(id).value,quality:v==='new'?E(id+'quality').value:'purple',from:v==='old'?E(id+'from').value:'',to:v==='old'?E(id+'to').value:'',points:v==='old'?Number(E(id+'points').value):0};}
function configuredStats(v,c){if(typeof c==='string')c={build:c};c=c||{};const s={...(presets[v][c.build]||presets[v].balanced)};
if(v==='new'){const q=qualities[c.quality]||qualities.purple;s.power=nb.power*q.scale;s.hp=Math.round(nb.hp*q.scale);s.quality=q.n;}
else{const n=cl(Math.trunc(Number(c.points)||0),0,5),from=manualStats[c.from],to=manualStats[c.to];if(n&&from&&to&&c.from!==c.to){for(const [key,a,x] of [[c.from,from,-n],[c.to,to,n]]){if(a.change)a.change(s,x);else s[key]+=x;}}}
return s;}
const statText=(s,v)=>v==='old'?'Разум ×'+fmt(s.power,2)+' · Выносливость (HP) '+fmt(s.hp)+' · Мудрость (мана) '+fmt(s.mp)+' · Регенерация '+fmt(s.regen)+' / с · Интуиция '+s.hit+' · Дух '+s.pen+' · Удача '+s.luck+' · Проворство '+s.evasion+' · Сопротивление '+s.resist+' · Инстинкт '+s.inst+' · Воля '+s.will+' · Упорство '+s.control+' · Ярость '+s.rage:'Качество: '+s.quality+' · Могущество ×'+fmt(s.power,2)+' · Базовое HP от выносливости '+fmt(s.hp)+' · Мастерство '+pct(s.master)+' · Решимость '+pct(s.resolve)+' · Беспощадность '+pct(s.brut)+' · Удача '+pct(s.luck)+' · Снижение защитой '+pct(s.armor)+' · Инстинкт '+pct(s.inst)+' · Осторожность '+pct(s.caution)+' · Живучесть '+pct(s.vital)+' · Кровожадность '+pct(s.blood)+' · Ярость '+pct(s.rage)+' · Воля '+pct(s.will);
function gcd(v){return E('simtempo').value==='slow'?2:E('simtempo').value==='contrast'&&v==='new'?1:1.5;}
function manaOn(v){return v==='old';}
function availableSkills(v){return Object.entries(skills).filter(([k])=>v==='old'||k!=='mana');}
function skillEffect(k,a){if(a.kind==='dot')return fmt(a.power)+' / '+a.interval+' с · '+a.dur+' с';if(a.kind==='attack')return fmt(a.power)+' урона';return ({guard:'−60% урона · 5 с',buff:'+30% урона · 8 с',heal:fmt(a.power)+' HP',interrupt:'Срыв каста',stun:'Контроль · 3 с',mana:'+3 000 маны'})[k]||'—';}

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
function skillIcon(k){const [bg,accent,shape]=art[k];return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" fill="'+bg+'"/><circle cx="32" cy="32" r="29" fill="'+accent+'" opacity=".10"/><path d="M0 64L64 0M-16 64L48 0M16 64L80 0" stroke="'+accent+'" opacity=".09" stroke-width="8"/>'+shape+'<rect x="1" y="1" width="62" height="62" rx="4" fill="none" stroke="'+accent+'" opacity=".38"/></svg>';}

function skillDescription(k,a){const power=fmt(a.power||0);switch(k){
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
function tooltipHtml(v,k){const a=skills[k],kind={attack:'Атака',dot:'Периодический урон',guard:'Защита',buff:'Усиление',heal:'Исцеление',control:'Контроль',resource:'Восстановление ресурса'}[a.kind];
const rows=[['Применение',a.cast?fmt(a.cast,1)+' с':'Мгновенно'],['Восстановление',a.cd?a.cd+' с':'Нет собственного КД'],['GCD',fmt(gcd(v),1)+' с']];
if(v==='old')rows.push(['Мана',fmt(a.cost)]);else{if(a.generate)rows.push(['Генерирует ресурс','+'+a.generate]);if(a.consume)rows.push(['Расходует ресурс','−'+a.consume]);}
return '<div class="tip-heading">'+skillIcon(k)+'<div><b>'+a.n+'</b><small>'+kind+'</small></div></div><div class="tip-params">'+rows.map(([n,val])=>'<div><span>'+n+'</span><b>'+val+'</b></div>').join('')+'</div><p>'+skillDescription(k,a)+'</p>'+(['attack','dot','heal'].includes(a.kind)?'<small>Фактическое значение зависит от характеристик и разброса ±20%.</small>':'')+(k==='stun'&&v==='old'?'<small>В старой модели контроль может быть отражён.</small>':'');}
function hideTooltip(){E('skilltooltip').hidden=true;}
function showTooltip(slot,v,k){const tip=E('skilltooltip');tip.innerHTML=tooltipHtml(v,k);tip.hidden=false;const r=slot.getBoundingClientRect(),b=tip.getBoundingClientRect(),w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;let x=Math.max(8,Math.min(w-b.width-8,r.left+(r.width-b.width)/2)),y=r.top-b.height-10;if(y<8)y=r.bottom+10;if(y+b.height>h-8)y=Math.max(8,h-b.height-8);tip.style.left=x+'px';tip.style.top=y+'px';}
function bindTooltips(){for(const v of vs)for(const [k] of availableSkills(v))for(const prefix of [v,v+'enemy']){const slot=E(prefix+'slot'+k);slot.addEventListener('mouseenter',()=>showTooltip(slot,v,k));slot.addEventListener('mouseleave',hideTooltip);slot.addEventListener('focusin',()=>showTooltip(slot,v,k));slot.addEventListener('focusout',hideTooltip);}document.addEventListener('scroll',hideTooltip,true);window.addEventListener('resize',hideTooltip);document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTooltip();});}

function skillTile(v,k,a,enemy=false){const prefix=v+(enemy?'enemy':'');const resource=v==='old'?(a.cost||''):(a.generate?'+'+a.generate:a.consume?'−'+a.consume:'');const title=a.n+' · '+skillEffect(k,a)+' · Каст '+a.cast+' с · КД '+a.cd+' с'+(v==='old'?' · Мана '+a.cost:a.generate?' · Ресурс +'+a.generate:a.consume?' · Ресурс −'+a.consume:'');
const attrs=' class="skill-icon" id="'+prefix+'skill'+k+'" data-kind="'+a.kind+'" aria-label="'+title+' · '+skillDescription(k,a)+'"';
const content='<span class="skill-frame">'+skillIcon(k)+'<span class="skill-cd" id="'+prefix+'cd'+k+'"></span><span class="skill-gcd" id="'+prefix+'gcd'+k+'"></span><span class="skill-timer" id="'+prefix+'timer'+k+'"></span>'+(resource!==''?'<span class="skill-cost '+(v==='new'&&a.generate?'gain':'')+'">'+resource+'</span>':'')+'</span><span class="skill-name">'+a.n+'</span><small class="skill-state" id="'+prefix+'status'+k+'"></small>';
return '<div class="skill-slot" id="'+prefix+'slot'+k+'" tabindex="0">'+(enemy?'<div'+attrs+'>'+content+'</div>':'<button type="button"'+attrs+'>'+content+'</button>')+'</div>';}

function build(){
E('simduels').innerHTML=vs.map(v=>'<div class="duel '+v+'"><h3>'+(v==='old'?'До 5.0 · историческая модель':'Сегодня · современная модель')+'</h3><div class="setup"><label>'+ (v==='old'?'Комплект игрока':'Билд игрока') +'<select id="'+v+'p">'+opts(v)+'</select></label><label>'+ (v==='old'?'Комплект противника':'Билд противника') +'<select id="'+v+'e">'+opts(v)+'</select></label>'+(v==='new'?'<label>Качество экипировки игрока<select id="'+v+'pquality">'+qualityOpts()+'</select></label><label>Качество экипировки противника<select id="'+v+'equality">'+qualityOpts()+'</select></label>':'')+'</div>'+(v==='old'?'<details class="manual-settings"><summary>Ручное перераспределение характеристик</summary><p class="mini">Перенос до 5 условных очков между характеристиками. Сопротивляемость зависит только от комплекта.</p><div class="manual-grid">'+manualFields(v+'p','Персонаж')+manualFields(v+'e','Противник')+'</div></details>':'<p class="mini gear-note">Могущество и базовое HP от выносливости определяются качеством экипировки, а не билдом. Коэффициенты условные.</p>')+'<label><input id="'+v+'auto" type="checkbox" checked> Автобой персонажа</label><details><summary>Характеристики экипировки</summary><div id="'+v+'stats" class="stats"></div></details><div class="arena" id="'+v+'arena"></div><div class="last" id="'+v+'last"></div><div class="mini" id="'+v+'queue"></div><div class="skills">'+availableSkills(v).map(([k,a])=>skillTile(v,k,a)).join('')+'</div><details><summary>Панель умений противника</summary><div class="skills enemy-skills">'+availableSkills(v).map(([k,a])=>skillTile(v,k,a,true)).join('')+'</div></details><div class="log" id="'+v+'log"></div></div>').join('');
E('simskillsref').innerHTML=Object.entries(skills).map(([k,a])=>'<tr><td>'+a.n+'</td><td>'+skillEffect(k,a)+'</td><td>'+a.cast+'</td><td>'+a.cd+'</td><td>'+a.cost+'</td><td>'+(a.generate?'+'+a.generate:a.consume?'−'+a.consume:'—')+'</td></tr>').join('');
}
function fighter(v,c){const s=configuredStats(v,c);return {s,hp:s.hp,mp:manaOn(v)?s.mp:0,classResource:0,classGenerated:0,classSpent:0,resolve:0,wounds:0,dots:{},dotDamage:0,gcd:0,cd:{},cast:null,guard:0,buff:0,stun:0,queue:null,lastActive:-100,damage:0,healed:0,spent:0,actions:0,misses:0,crits:0,interrupts:0,oom:0,last:'Готов'};}
function fresh(v,seed,setup=null,silent=false){return {v,p:fighter(v,setup?setup.p:configuration(v,'p')),e:fighter(v,setup?setup.e:configuration(v,'e')),log:[],seed,initialSeed:seed,silent,done:null};}
function pause(){if(timer!==null)cancelAnimationFrame(timer);timer=null;lastFrame=null;running=false;}
function reset(){cancelBatch();pause();clock=0;carry=0;arenaBuilt={};const seed=newSeed();duels={old:fresh('old',seed),new:fresh('new',seed)};history=[];sample();render();}
function rng(d){d.seed=(Math.imul(d.seed,1664525)+1013904223)>>>0;return d.seed/4294967296;}
function log(d,t){if(d.silent)return;d.log.unshift(fmt(clock,2)+' с · '+t);if(d.log.length>150)d.log.length=150;}
const alive=f=>f.hp>1e-8,tag=(d,f)=>f===d.p?'Игрок':'Цель';
function can(d,f,k){return (d.v!=='new'||f.classResource>=(skills[k].consume||0))&& alive(f)&&!f.cast&&f.stun<=clock+1e-8&&f.gcd<=clock+1e-8&&(f.cd[k]||0)<=clock+1e-8&&(!manaOn(d.v)||f.mp+1e-8>=skills[k].cost)&&(k!=='mana'||manaOn(d.v));}
function status(d,f,k,t=clock){if(!alive(f))return 'Выбыл';if(k==='mana'&&!manaOn(d.v))return 'Без затрат';if(f.stun>t)return 'Контроль';if(f.cast)return 'Каст';if((f.cd[k]||0)>t)return 'КД '+fmt(f.cd[k]-t,2)+' с';if(f.gcd>t)return 'GCD '+fmt(f.gcd-t,2)+' с';if(manaOn(d.v)&&f.mp<skills[k].cost)return 'Нет маны';if(d.v==='new'&&f.classResource<(skills[k].consume||0))return 'Нет ресурса';return 'Готово';}
function cancel(d,f){if(!f.cast)return false;log(d,tag(d,f)+': '+skills[f.cast.k].n+' прервано');f.cast=null;return true;}
function start(d,f,k){if(!can(d,f,k))return false;const a=skills[k];if(manaOn(d.v)){f.mp=Math.max(0,f.mp-a.cost);f.spent+=a.cost;}if(d.v==='new'&&a.consume){f.classResource-=a.consume;f.classSpent+=a.consume;log(d,tag(d,f)+' · ресурс −'+a.consume);}f.gcd=clock+gcd(d.v);f.cd[k]=clock+a.cd;f.actions++;f.last=a.n;log(d,tag(d,f)+' → '+a.n);f.cast={k,end:clock+a.cast};return true;}
function calculate(d,f,t,power,heal){const s=f.s,ts=t.s;let amount=power*s.power*(1-DAMAGE_VARIANCE+2*DAMAGE_VARIANCE*rng(d)),crit=0,glance=0,miss=0,cm=1.5;
if(d.v==='old'){crit=cl(.2+(s.luck-(heal?50:ts.inst))/100,0,.8);glance=cl(.2-(s.luck-(heal?50:ts.inst))/100,0,1-crit);cm=2;if(!heal){miss=cl(.1+(ts.resist-s.hit)/100,0,.7);amount*=1-cl(.2+(ts.evasion-s.pen)/200,0,.8);}}
else{amount*=(1+s.master)*(1+s.resolve*f.resolve/100)*(1+s.brut*(1-t.hp/t.s.hp))/1.436;amount*=heal?1+ts.vital:(1-ts.armor)*(t.hp/t.s.hp<.4?1-ts.caution:1);crit=s.luck;cm=heal?1.5:Math.max(1,1.5*(1-ts.inst));}
if(!heal){if(f.buff>clock)amount*=1.3;if(t.guard>clock)amount*=.4;}
const u=rng(d),v=rng(d);let m=1,result='Обычный';
if(u<miss){m=0;result='Отражение';}else if(v<crit){m=cm;result='Крит';}else if(v<crit+glance){m=.5;result='Скользящий';}
return {amount:Math.max(0,amount*m),result};}
function deal(d,f,t,power,resolveGain){
const r=calculate(d,f,t,power,false),n=Math.min(t.hp,r.amount);
t.hp=Math.max(0,t.hp-n);f.damage+=n;
if(r.result==='Крит')f.crits++;if(r.result==='Отражение')f.misses++;
if(n>0){if(d.v==='new'){f.resolve=cl(f.resolve+resolveGain,0,100);f.lastActive=clock;f.hp=Math.min(f.s.hp,f.hp+n*f.s.blood);t.wounds=Math.min(t.s.hp,t.wounds+n*f.s.rage);}else t.wounds=Math.min(t.s.hp,t.wounds+n*cl(.25+(f.s.rage-t.s.woundRes)/200,0,.6));}
return {n,text:r.result+' · '+fmt(n)};
}
function tickDots(d,f,t){
for(const [k,e] of Object.entries(t.dots)){const a=skills[k];
while(alive(f)&&alive(t)&&e.next<=clock+1e-8&&e.next<=e.end+1e-8){const r=deal(d,f,t,a.power,15/(a.dur/a.interval));f.dotDamage+=r.n;log(d,tag(d,f)+' · '+a.n+' (тик) · '+r.text);e.next+=a.interval;}
if(e.next>e.end+1e-8)delete t.dots[k];
}
}
function finish(d,f,t){if(!f.cast||f.cast.end>clock+1e-8||!alive(f))return;const k=f.cast.k,a=skills[k];f.cast=null;
if(a.kind==='attack'){if(!alive(t))return;f.last=deal(d,f,t,a.power,15).text;}
else if(a.kind==='dot'){if(!alive(t))return;t.dots[k]={next:clock+a.interval,end:clock+a.dur};f.last=a.n+' · '+a.dur+' с';}
else if(k==='heal'){const r=calculate(d,f,f,a.power,true);let n=r.amount,divert=Math.min(f.wounds,n*(d.v==='new'?.4:.3));f.wounds-=divert;n-=divert;const gained=Math.min(f.s.hp-f.hp,n);f.hp+=gained;f.healed+=gained;if(d.v==='new'&&gained>0){f.resolve=cl(f.resolve+5.25,0,100);f.lastActive=clock;}f.last='Лечение +'+fmt(gained);}
else if(k==='guard'){f.guard=clock+a.dur;f.last='Барьер '+a.dur+' с';}
else if(k==='buff'){f.buff=clock+a.dur;f.last='Усиление '+a.dur+' с';}
else if(k==='mana'){const n=Math.min(f.s.mp-f.mp,a.power);f.mp+=n;f.last='Мана +'+fmt(n);}
else if(k==='interrupt'){const ok=cancel(d,t);if(ok)f.interrupts++;f.last=ok?'Каст сорван':'Нет каста';}
else if(k==='stun'){let chance=1,dur=a.dur;if(d.v==='old'){chance=cl(.85+(f.s.control-t.s.will)/100,.15,1);dur*=cl(1+(f.s.control-t.s.will)/100,.25,1.5);}else dur*=cl(1+f.s.control-t.s.will,.25,1.5);if(rng(d)>=chance)dur=0;if(dur>0){t.stun=Math.max(t.stun,clock+dur);if(cancel(d,t))f.interrupts++;f.last='Контроль '+fmt(dur,2)+' с';}else f.last='Контроль отражён';}
if(d.v==='new'&&a.generate){const gained=Math.min(CLASS_MAX-f.classResource,a.generate);f.classResource+=gained;f.classGenerated+=gained;if(gained)log(d,tag(d,f)+' · ресурс +'+gained);}
log(d,tag(d,f)+' · '+f.last);}
function policy(d,f,t){if(!alive(f)||!alive(t))return null;const h=f.hp/f.s.hp,m=manaOn(d.v)?f.mp/f.s.mp:1,choices=[];if(t.cast&&t.cast.end>clock)choices.push('interrupt','stun');if(h<.38&&f.guard<=clock)choices.push('guard');if(h<.58)choices.push('heal');if(manaOn(d.v)&&m<.30)choices.push('mana');if(t.buff>clock&&f.guard<=clock)choices.push('guard');if(h<.72&&f.guard<=clock)choices.push('guard');if(f.buff<=clock&&h>.3&&(!manaOn(d.v)||m>.30))choices.push('buff');if(d.v==='new'&&f.classResource===CLASS_MAX&&t.guard<=clock)choices.push('heavy','shortdot');if(!t.dots.shortdot&&t.guard<=clock)choices.push('shortdot');if(!t.dots.longdot&&(d.v!=='new'||f.classResource<=CLASS_MAX-2))choices.push('longdot');if(t.guard<=clock)choices.push('heavy','stun');choices.push('bolt','heavy');return choices.find(k=>can(d,f,k))||null;}
function settle(d){if(!d.done&&(!alive(d.p)||!alive(d.e)||clock>=180)){d.done=!alive(d.p)&&!alive(d.e)?'Ничья':!alive(d.e)?'Победа игрока':!alive(d.p)?'Победа цели':'Лимит времени';d.finished=clock;log(d,d.done);}}
function tickDuel(d,forceAuto=false){if(d.done)return;for(const f of [d.p,d.e]){if(manaOn(d.v)){f.mp=Math.min(f.s.mp,f.mp+f.s.regen*dt);if(f.mp<300)f.oom+=dt;}if(d.v==='new'&&clock-f.lastActive>3)f.resolve=cl(f.resolve-11*dt,0,100);}
const order=rng(d)<.5?[[d.p,d.e],[d.e,d.p]]:[[d.e,d.p],[d.p,d.e]];
for(const [f,t] of order){if(!alive(f)||!alive(t))break;tickDots(d,f,t);}settle(d);if(d.done)return;
for(const [f,t] of order){if(!alive(f)||!alive(t))break;finish(d,f,t);}settle(d);if(d.done)return;
const pk=(forceAuto||E(d.v+'auto').checked)?policy(d,d.p,d.e):d.p.queue,ek=policy(d,d.e,d.p);
if(pk&&start(d,d.p,pk))d.p.queue=null;if(ek)start(d,d.e,ek);
for(const [f,t] of order){if(!alive(f)||!alive(t))break;finish(d,f,t);}settle(d);}
function sample(){history.push([clock,...vs.flatMap(v=>[duels[v].p,duels[v].e].map(f=>f.hp/f.s.hp*100))]);}
function tick(draw=true){if(vs.every(v=>duels[v].done)){pause();if(draw)render();return;}clock=Math.min(180,clock+dt);vs.forEach(v=>tickDuel(duels[v]));if(Math.round(clock/dt)%2===0||vs.every(v=>duels[v].done))sample();if(vs.every(v=>duels[v].done))pause();if(draw)render();}
function speed(){return Number(E('simspeed').value)||1;}
function frame(now){timer=null;if(!running)return;const elapsed=lastFrame===null?0:Math.min(.25,Math.max(0,(now-lastFrame)/1000));lastFrame=now;carry+=elapsed*speed();let changed=false;while(running&&carry+1e-8>=dt){carry=Math.max(0,carry-dt);tick(false);changed=true;}if(!running)carry=0;if(changed)render();else renderVisual();if(running)timer=requestAnimationFrame(frame);}
function play(){if(batch)return;if(running){pause();render();return;}if(vs.every(v=>duels[v].done))reset();running=true;lastFrame=null;render();timer=requestAnimationFrame(frame);}

function bar(id,n,col,thin=false){return '<div class="fighter-label"><span>'+n+'</span><b id="'+id+'value"></b></div><div class="track'+(thin?' gcd-track':'')+'"><div id="'+id+'fill" class="fill" style="width:0%;background:'+col+'"></div></div>';}
function fx(f,t){const a=[];if(f.guard>t)a.push('Барьер '+fmt(f.guard-t,1)+'с');if(f.buff>t)a.push('Усиление '+fmt(f.buff-t,1)+'с');if(f.stun>t)a.push('Контроль '+fmt(f.stun-t,1)+'с');if(f.wounds>0)a.push('Раны '+fmt(f.wounds));for(const [k,e] of Object.entries(f.dots))a.push(skills[k].n+' '+fmt(Math.max(0,e.end-t),1)+'с');return a.map(t=>'<span class="effect">'+t+'</span>').join('');}
function classBar(id){return '<div class="fighter-label"><span>Классовый ресурс</span><b id="'+id+'resource"></b></div><div class="class-pips" id="'+id+'pips"></div>';}
function castBar(id){return '<div class="castbar" id="'+id+'castbar"><div class="cast-label"><span id="'+id+'castname">Каст</span><b id="'+id+'casttime">—</b></div><div class="cast-track"><div id="'+id+'castfill" class="cast-fill" style="width:0%"></div></div></div>';}
function actor(d,id,n,col){return '<div>'+bar(id+'hp',n,col)+(manaOn(d.v)?bar(id+'mp','Мана','#689cc8'):'')+(d.v==='new'?classBar(id)+bar(id+'resolve','Решимость','#d7b16d'):'')+bar(id+'global','GCD','#b49ae8',true)+castBar(id)+'<div id="'+id+'effects"></div></div>';}
function putText(id,value){const el=E(id);if(el.textContent!==value)el.textContent=value;}
function putHtml(id,value){const el=E(id);if(el.__lastHtml!==value){el.innerHTML=value;el.__lastHtml=value;}}
function fill(id,ratio){const el=E(id);const w=cl(ratio,0,1)*100+'%';if(el.style.width!==w)el.style.width=w;}
function updateBar(id,val,max,unit=''){putText(id+'value',fmt(val,2)+unit);fill(id+'fill',val/max);}
function actorState(d,f,id,initial){for(const [key,value,max,unit] of [['hp',f.hp,f.s.hp,''],...(manaOn(d.v)?[['mp',f.mp,f.s.mp,'']]:[['resolve',f.resolve,100,'%']])]){const el=E(id+key+'fill');el.style.transitionDuration=initial?'0ms':Math.min(180,250/speed())+'ms';updateBar(id+key,value,max,unit);}
if(d.v==='new'){putText(id+'resource',f.classResource+' / '+CLASS_MAX);putHtml(id+'pips',Array.from({length:CLASS_MAX},(_,i)=>'<span class="'+(i<f.classResource?'full':'')+'"></span>').join(''));}}
function actorTime(d,f,id,t){const global=Math.max(0,f.gcd-t);updateBar(id+'global',global,gcd(d.v),' с');const a=f.cast?skills[f.cast.k]:null,remaining=a?Math.max(0,f.cast.end-t):0;E(id+'castbar').className='castbar'+(a?' casting':'');putText(id+'castname',a?a.n:'Каст');putText(id+'casttime',a?fmt(remaining,2)+' с':'—');fill(id+'castfill',a&&a.cast?1-remaining/a.cast:0);putHtml(id+'effects',fx(f,t));}
function fig(x,c,f){return '<g transform="translate('+x+' 0)" opacity="'+(alive(f)?1:.22)+'" fill="'+c+'" stroke="'+c+'" stroke-width="3"><ellipse cx="0" cy="111" rx="33" ry="7" fill="#121720" stroke="none"/><circle cx="0" cy="38" r="13"/><path d="M-14 56H14L21 96H-21Z"/><path d="M-10 92L-15 108M10 92L15 108" stroke-linecap="round"/>'+(f.guard>clock?'<circle cx="0" cy="65" r="41" fill="#79bce8" fill-opacity=".08" stroke="#79bce8" stroke-dasharray="4 3"/>':'')+(f.buff>clock?'<circle cx="0" cy="65" r="33" fill="none" stroke="#e5b970" stroke-dasharray="3 5"/>':'')+'</g>';}
function updateTile(d,f,k,a,prefix,enemy){const btn=E(prefix+'skill'+k),resourceMissing=manaOn(d.v)?f.mp<a.cost:f.classResource<(a.consume||0);
if(!enemy)btn.disabled=!!d.done||E(d.v+'auto').checked||!!batch;
btn.className='skill-icon'+(resourceMissing?' resource-missing':'')+(!alive(f)||d.done?' inactive':'')+(!enemy&&f.queue===k?' queued':'')+(f.cast&&f.cast.k===k?' active-cast':'');
}
function tileTime(d,f,k,a,prefix,t){const cd=Math.max(0,(f.cd[k]||0)-t),global=Math.max(0,f.gcd-t),angle=cl(global/gcd(d.v),0,1)*360;
E(prefix+'cd'+k).style.height=cl(cd/Math.max(.25,a.cd),0,1)*100+'%';
E(prefix+'gcd'+k).style.background='conic-gradient(from 0deg, rgba(7,12,22,.58) 0deg, rgba(7,12,22,.58) '+angle+'deg, transparent '+angle+'deg, transparent 360deg)';
putText(prefix+'timer'+k,cd>0?fmt(Math.ceil(cd*10)/10,cd<10?1:0):'');
putText(prefix+'status'+k,status(d,f,k,t));
}
function renderD(d){const v=d.v,p=d.p,e=d.e,initial=!arenaBuilt[v];if(initial){E(v+'arena').innerHTML='<div class="fighters">'+actor(d,v+'p','Персонаж','#79b98c')+actor(d,v+'e','Противник','#d77d6e')+'</div><svg id="'+v+'fig" viewBox="0 0 320 130" aria-hidden="true"></svg>';arenaBuilt[v]=true;}actorState(d,p,v+'p',initial);actorState(d,e,v+'e',initial);putHtml(v+'fig',fig(70,v==='old'?'#d5aa67':'#79bce8',p)+fig(250,'#cf796c',e)+(p.cast||e.cast?'<path d="M120 59H200" stroke="#e5b970" stroke-width="2" stroke-dasharray="4 5"/>':''));
E(v+'stats').innerHTML='<div><b>Персонаж</b><br>'+statText(p.s,v)+'</div><div><b>Противник</b><br>'+statText(e.s,v)+'</div>';E(v+'last').textContent=d.done||p.last+' / '+e.last;E(v+'queue').textContent='Очередь: '+(p.queue?skills[p.queue].n:'—')+' · '+(E(v+'auto').checked?'AI':'ручное управление');
for(const [k,a] of availableSkills(v)){updateTile(d,p,k,a,v,false);updateTile(d,e,k,a,v+'enemy',true);}
E(v+'log').innerHTML=d.log.length?d.log.slice(0,25).map(x=>'<div>'+x+'</div>').join(''):'Бой ещё не начался.';}
function draw(){const xmax=Math.max(10,clock),x=t=>60+t/xmax*710,y=h=>270-h*2.4;let s='<path d="M60 30V270H770" stroke="#566174" fill="none"/>';for(let i=0;i<=100;i+=25)s+='<path d="M60 '+y(i)+'H770" stroke="#343c4b" stroke-dasharray="4 5"/><text x="50" y="'+(y(i)+4)+'" text-anchor="end">'+i+'%</text>';const st=Math.max(5,Math.ceil(xmax/25)*5);for(let t=0;t<=xmax;t+=st)s+='<text x="'+x(t)+'" y="298" text-anchor="middle">'+t+' с</text>';['#d5aa67','#d58b7a','#79bce8','#b49ae8'].forEach((col,i)=>{s+='<path d="'+history.map((h,j)=>(j?'L':'M')+x(h[0])+' '+y(h[i+1])).join(' ')+'" stroke="'+col+'" fill="none" stroke-width="2.5"/>';});E('simchart').innerHTML=s;}
function renderVisual(){const time=Math.min(180,clock+carry);putText('simclock',fmt(time,2)+' с');for(const v of vs){const d=duels[v],t=d.done?d.finished:time;actorTime(d,d.p,v+'p',t);actorTime(d,d.e,v+'e',t);for(const [k,a] of availableSkills(v)){tileTime(d,d.p,k,a,v,t);tileTime(d,d.e,k,a,v+'enemy',t);}}}
function render(){vs.forEach(v=>renderD(duels[v]));renderVisual();E('simplay').textContent=running?'Пауза':clock?'Продолжить':'Начать бой';E('simstep').disabled=running||!!batch;E('simplay').disabled=!!batch;E('simsummary').innerHTML='<b>Итоги поединков (модель)</b><div class="scroll"><table><thead><tr><th>Показатель</th><th>Старый игрок / цель</th><th>Новый игрок / цель</th></tr></thead><tbody>'+[['Урон','damage'],['В т.ч. периодический','dotDamage'],['Лечение','healed'],['Действия','actions'],['Криты','crits'],['Отражения','misses'],['Прерывания','interrupts'],['Потрачено маны','spent'],['Классовый ресурс получен','classGenerated'],['Классовый ресурс потрачен','classSpent'],['Время ниже 300 маны, с','oom']].map(([n,k])=>'<tr><td>'+n+'</td>'+vs.map(v=>'<td>'+((v==='old'&&(k==='classGenerated'||k==='classSpent')||v==='new'&&(k==='spent'||k==='oom'))?'—':fmt(duels[v].p[k],1)+' / '+fmt(duels[v].e[k],1))+'</td>').join('')+'</tr>').join('')+'<tr><td>Результат / время</td>'+vs.map(v=>'<td>'+(duels[v].done||'В процессе')+' · '+fmt(duels[v].finished??clock,2)+' с</td>').join('')+'</tr></tbody></table></div>';draw();}

function emptyStats(){return {win:0,loss:0,draw:0,timeout:0,durations:[],decisive:[],damage:0,actions:0,healed:0,mana:0,resource:0,hp:0};}
function addResult(st,d){const key=d.done==='Победа игрока'?'win':d.done==='Победа цели'?'loss':d.done==='Ничья'?'draw':'timeout';st[key]++;st.durations.push(d.finished);if(key==='win'||key==='loss')st.decisive.push(d.finished);st.damage+=d.p.damage;st.actions+=d.p.actions;st.healed+=d.p.healed;st.mana+=d.p.spent;st.resource+=d.p.classSpent;st.hp+=d.p.hp/d.p.s.hp*100;}
function simulatePair(seed,setup){const saved=clock;try{clock=0;const pair={old:fresh('old',seed,setup.old,true),new:fresh('new',seed,setup.new,true)};while(clock<180&&!vs.every(v=>pair[v].done)){clock=Math.min(180,clock+dt);vs.forEach(v=>tickDuel(pair[v],true));}return pair;}finally{clock=saved;}}
const average=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
function median(a){if(!a.length)return NaN;const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;}
function deviation(a){if(!a.length)return NaN;const m=average(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length);}
function batchReport(b,done=false){const n=b.count;E('batchprogress').value=n;E('batchprogress').max=b.total;E('batchstatus').textContent=(done?'Готово: ': 'Рассчитано: ')+n+' / '+b.total+' боёв в каждой системе';
const pretty=x=>Number.isFinite(x)?fmt(x,2):'—',rate=x=>n?fmt(100*x/n,1)+'% ('+x+')':'—',per=x=>n?pretty(x/n):'—';
const rows=[['Победы игрока',s=>rate(s.win)],['Победы противника',s=>rate(s.loss)],['Ничьи',s=>rate(s.draw)],['Лимит 180 с',s=>rate(s.timeout)],['Средняя длительность, с',s=>pretty(average(s.durations))],['Медиана завершённых победой/поражением, с',s=>pretty(median(s.decisive))],['Стандартное отклонение длительности, с',s=>pretty(deviation(s.durations))],['Средний урон игрока',s=>per(s.damage)],['Среднее лечение игрока',s=>per(s.healed)],['Среднее число действий игрока',s=>per(s.actions)],['Средний остаток HP игрока, %',s=>per(s.hp)]];
E('batchresults').innerHTML='<div class="scroll"><table><thead><tr><th>Метрика</th><th>Старая</th><th>Современная</th></tr></thead><tbody>'+rows.map(([n,fn])=>'<tr><td>'+n+'</td>'+vs.map(v=>'<td>'+fn(b.stats[v])+'</td>').join('')+'</tr>').join('')+'<tr><td>Средний расход маны</td><td>'+per(b.stats.old.mana)+'</td><td>—</td></tr><tr><td>Средний расход классового ресурса</td><td>—</td><td>'+per(b.stats.new.resource)+'</td></tr></tbody></table></div>';}
function cancelBatch(){if(!batch)return;const b=batch;batch=null;E('batchstart').disabled=false;E('batchcancel').disabled=true;E('batchstatus').textContent='Остановлено: '+b.count+' / '+b.total;E('simplay').disabled=false;E('simstep').disabled=running;}
function runBatch(){if(batch)return;pause();const total=Number(E('batchcount').value);if(![100,500,1000].includes(total))return;
const setup=Object.fromEntries(vs.map(v=>[v,{p:configuration(v,'p'),e:configuration(v,'e')}]));
const b={total,count:0,setup,stats:{old:emptyStats(),new:emptyStats()}};batch=b;E('batchstart').disabled=true;E('batchcancel').disabled=false;render();batchReport(b);
function chunk(){if(batch!==b)return;try{const end=Math.min(b.total,b.count+5);while(b.count<end){const pair=simulatePair(newSeed(),setup);vs.forEach(v=>addResult(b.stats[v],pair[v]));b.count++;}batchReport(b,b.count===b.total);if(b.count===b.total){batch=null;E('batchstart').disabled=false;E('batchcancel').disabled=true;render();}else setTimeout(chunk,0);}catch(err){cancelBatch();E('batchstatus').textContent='Ошибка расчёта: '+String(err.message||err);render();}}
setTimeout(chunk,0);}

build();bindTooltips();for(const v of vs){for(const side of ['p','e'])for(const suffix of v==='new'?['','quality']:['','from','to','points'])E(v+side+suffix).addEventListener('change',reset);E(v+'auto').addEventListener('change',()=>{duels[v].p.queue=null;render();});for(const [k] of availableSkills(v))E(v+'skill'+k).addEventListener('click',()=>{if(!duels[v].done&&!E(v+'auto').checked){duels[v].p.queue=k;render();}});}
for(const id of ['simtempo'])E(id).addEventListener('change',reset);
E('simspeed').addEventListener('change',()=>{if(running){pause();play();}});
E('simplay').addEventListener('click',play);E('simstep').addEventListener('click',()=>{if(!running&&!batch){carry=0;tick();}});E('simreset').addEventListener('click',reset);E('simauto').addEventListener('click',()=>{const on=!vs.every(v=>E(v+'auto').checked);vs.forEach(v=>{E(v+'auto').checked=on;duels[v].p.queue=null;});render();});E('batchstart').addEventListener('click',runBatch);E('batchcancel').addEventListener('click',()=>{cancelBatch();render();});reset();
})();