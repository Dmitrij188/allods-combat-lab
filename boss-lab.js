'use strict';
// Compatibility for cached pre-rune HTML: initialize only if its script tag is missing.
if(!window.CombatRunes){
/* Rune coefficients match the 2013 rune effect table; 0 = empty slot. */
window.CombatRunes=(function(){
'use strict';
const normalize=a=>Object.freeze(Array.from({length:3},(_,i)=>Math.max(0,Math.min(13,Math.round(Number(a?.[i])||0)))));
function calculate(raw){
 const attack=normalize(raw?.attack),defense=normalize(raw?.defense);
 const outgoing=1+attack.reduce((s,n)=>s+n,0)/30;
 const incoming=1-defense.reduce((s,n)=>s+n/(3*(n+10)),0);
 return Object.freeze({attack,defense,outgoing,incoming});
}
const pct=n=>Math.floor(n*100+1e-8).toLocaleString('ru-RU')+'%';
const exact=n=>(n*100).toLocaleString('ru-RU',{maximumFractionDigits:2})+'%';
function read(root){const get=k=>Array.from(root.querySelectorAll('[data-rune="'+k+'"]'),x=>Number(x.value));return {attack:get('attack'),defense:get('defense')};}
function markup(v){
 const options=Array.from({length:14},(_,n)=>'<option value="'+n+'">'+(n===0?'—':n)+'</option>').join('');
 const group=(k,label)=>'<div class="rune-group '+k+'"><span>'+label+'</span><div class="rune-slots">'+Array.from({length:3},(_,i)=>'<select data-config data-rune="'+k+'" id="'+v+'rune'+k+i+'" aria-label="'+label+' · руна '+(i+1)+'">'+options+'</select>').join('')+'</div><small data-rune-effect="'+k+'">0%</small></div>';
 return '<div class="rune-panel" id="'+v+'runes"><div class="rune-heading">Руны <span>0–13</span></div>'+group('attack','Атака')+group('defense','Защита')+'</div>';
}
function render(root,r){const a=root.querySelector('[data-rune-effect="attack"]'),d=root.querySelector('[data-rune-effect="defense"]');a.textContent='+'+pct(r.outgoing-1);d.textContent='−'+pct(1-r.incoming);a.title='Исходящий урон и прямое лечение: +'+exact(r.outgoing-1);d.title='Входящий урон: −'+exact(1-r.incoming);}
return {calculate,read,markup,render};
})();

}

window.BossLab = (function makeEngine(){
 const BUDGET=1000,DT=.1,LIMIT=240,cl=(n,a,b)=>Math.max(a,Math.min(b,n)),sum=o=>Object.values(o).reduce((a,b)=>a+b,0),round=n=>Math.round(n*10)/10;
 const defs={
 old:{str:['Сила',100,'Физический урон'],mind:['Разум',100,'Магический урон и лечение'],agi:['Ловкость',90,'Физическое попадание'],intu:['Интуиция',90,'Уменьшает долю отражённого магического урона'],prec:['Точность',80,'Преодоление брони'],spirit:['Дух',80,'Противодействует Проворству при расчёте магического урона'],luck:['Удача',100,'Крит и скользящий удар'],inst:['Инстинкт',70,'Противодействие криту'],evade:['Проворство',70,'Уклонение от физических атак и снижение магического урона'],hp:['Выносливость',90,'Запас здоровья'],mana:['Мудрость',80,'Мана и регенерация'],will:['Воля',25,'Сокращение контроля'],control:['Упорство',25,'Длительность контроля']},
 new:{master:['Мастерство',160,'Постоянный урон и лечение'],resolve:['Решимость',140,'Усиление по мере боевой активности'],brut:['Беспощадность',140,'Усиление по мере потери HP цели'],luck:['Удача',100,'Вероятность крита'],dom:['Господство',80,'Условный бонус профильных атак'],stamina:['Стойкость',100,'Дополнительное здоровье'],inst:['Инстинкт',70,'Снижение критического урона'],caution:['Осторожность',70,'Защита при низком HP'],vital:['Живучесть',50,'Входящее лечение'],blood:['Кровожадность',30,'Самоисцеление от урона'],will:['Воля',30,'Сокращение контроля'],control:['Упорство',30,'Длительность контроля']}
 };
 // exact integer apportionment, including zero-weight distributions
 function apportion(weights,total){const keys=Object.keys(weights),s=sum(weights),parts=keys.map((k,i)=>({k,i,n:total*(s?weights[k]/s:1/keys.length)})),out=Object.fromEntries(parts.map(p=>[p.k,Math.floor(p.n)]));parts.sort((a,b)=>(b.n-Math.floor(b.n))-(a.n-Math.floor(a.n))||a.i-b.i);const rest=total-sum(out);for(let i=0;i<rest;i++)out[parts[i].k]++;return out;}
 const magicKeys=['mind','intu','spirit','mana'],physicalKeys=['str','agi','prec'];
 function statGroup(v,k){return k==='control'?'unused':v==='new'?'common':magicKeys.includes(k)?'magic':physicalKeys.includes(k)?'physical':'common';}
 function preset(v,archetype='magic'){return apportion(Object.fromEntries(Object.entries(defs[v]).map(([k,d])=>[k,statGroup(v,k)==='common'||statGroup(v,k)===archetype?d[1]:0])),BUDGET);}
 function adjust(p,k,n){n=cl(Math.round(n),0,BUDGET);return {...apportion(Object.fromEntries(Object.entries(p).filter(([x])=>x!==k)),BUDGET-n),[k]:n};}
 const R=window.CombatResources;
 const skills={
 harmony:{name:'Гармония стихий',icon:'✧',type:'Ресурс',cast:0,cd:120,cost:850,harmony:true,desc:'Волшебник обращается к силам астрала и восполняет запас каждой стихии до пяти единиц. Доступно, только если каждой стихии осталось меньше двух.'},
 icebolt:{name:'Ледяная стрела',icon:'❄',type:'Атака',cast:2,cd:0,cost:400,base:6200,school:'magic',desc:'Ледяная стрела.'},
 lightningbolt:{name:'Удар молнии',icon:'ϟ',type:'Атака',cast:1,cd:0,cost:250,base:4400,school:'magic',desc:'Удар молнии.'},
 instant:{name:'Супермощная атака',icon:'✦',type:'Атака',cast:0,cd:12,cost:1450,spend:4,base:19575,school:'magic',desc:'Мгновенная атака, +35% базового урона; накладывает классовую уязвимость на 8 с.'},
 weak:{name:'Быстрая атака',icon:'⚔',type:'Атака',cast:0,cd:0,cost:300,gen:1,base:5100,school:'physical',desc:'Мгновенный физический удар; генерирует заряд в новой модели.'},
 heavy:{name:'Мощная атака',icon:'✦',type:'Атака',cast:2,cd:6,cost:950,spend:3,base:14500,school:'magic',desc:'Мощный магический каст; расходует 3 заряда в новой модели.'},
 dot:{name:'Горение',icon:'♨',type:'ДоТ',cast:0,cd:12,cost:650,gen:1,base:2200,dur:10,interval:2,school:'magic',desc:'5 тиков магического урона за 10 секунд.'},
 channel:{name:'Поток',icon:'ϟ',type:'Канал',cast:3,cd:14,cost:800,spend:2,base:4200,school:'magic',desc:'Три тика через 1, 2 и 3 секунды; прерывание отменяет оставшиеся.'},
 buff:{name:'Усиление',icon:'↑',type:'Бафф',cast:0,cd:30,cost:450,dur:8,desc:'Увеличивает исходящий урон на 30% на 8 секунд.'},
 debuff:{name:'Уязвимость',icon:'↓',type:'Дебафф',cast:0,cd:24,cost:450,dur:8,desc:'Мощная атака своего класса наносит на 25% больше урона по цели.'},
 guard:{name:'Барьер',icon:'⛨',type:'Защита',cast:0,cd:16,cost:450,dur:5,desc:'Снижает входящий урон на 60% на 5 секунд.'},
 shield:{name:'Щит',icon:'◈',type:'Защита',cast:0,cd:24,cost:550,dur:8,desc:'Поглощает до 15% максимального HP в течение 8 секунд.'},
 heal:{name:'Исцеление',icon:'✚',type:'Лечение',cast:1.5,cd:12,cost:1000,base:16000,desc:'Восстанавливает здоровье; зависит от статов.'},
 move:{name:'Переместиться',icon:'➜',type:'Движение',cast:0,cd:0,cost:0,off:true,desc:'Переключает движение без расхода ресурса и GCD.'},
 cleanse:{name:'Очищение',icon:'✧',type:'Снятие эффекта',cast:0,cd:18,cost:350,desc:'Снимает ожог и контроль с себя.'},
 dispel:{name:'Рассеивание',icon:'◇',type:'Снятие эффекта',cast:0,cd:26,cost:350,desc:'Снимает усиление босса.'},
 freecast:{name:'Тёмная магия',icon:'✧',type:'Усиление',cast:0,cd:75,off:true,cost:0,dur:12,desc:'На 12 с разрешает магу применять любые заклинания в движении и увеличивает скорость передвижения на 15%. Только старая система.'},
 restore:{name:'Восстановление',icon:'↻',type:'Ресурс',cast:2,cd:25,cost:0,desc:'Возвращает 35% маны или 3 классовых заряда.'}
 };
 function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
 function player(v,c,seed){const p={...c.points},archetype=c.archetype==='physical'?'physical':'magic',energy=v==='old'&&archetype==='physical',hp=v==='old'?60000+400*p.hp:100000*(1+.0015*p.stamina),maxMana=v==='old'?(energy?100:5000+50*p.mana):5;return {v,p,archetype,energy,runes:window.CombatRunes.calculate(c.runes),classResource:R.initial(v,archetype,seed),auto:c.auto,aiMode:c.aiMode==='baseline'?'baseline':'tactical',aiNext:0,aiDecisions:0,aiLast:null,gcd:c.gcd,hp,maxHp:hp,mana:v==='old'?maxMana:0,maxMana,regen:v==='old'?(energy?25:50+.45*p.mana):0,rng:rng(seed),cd:{},ready:0,cast:null,freecastUntil:0,buff:0,guard:0,shield:0,shieldUntil:0,mirrors:0,mirrorDodges:0,burn:0,burnNext:0,stunned:0,resolve:0,damage:0,skillDamage:Object.fromEntries(Object.entries(skills).map(([k])=>[k,{damage:0,attempts:0,hits:0,misses:0,crits:0,uses:0,absorbed:0,healed:0}])),healed:0,taken:0,actions:0,completed:0,interrupted:0,events:0,misses:0,crits:0,moving:false,moves:0,moveTime:0,cancelledCasts:0,aoeDodges:0,aoeHits:0,log:[],visualEvents:[],visualSeq:0,hits:[],burst:0,end:null,queued:null,last:'Готов к бою'};}
 function resourceCost(p,a){return p.v==='new'?(a.spend||0):p.energy?(a.energyCost??Math.round(a.cost/25)):a.cost;}
 // Cast preparation is class-specific, not a damage specialization.
 const classCasts={"magic":{"weak":1.5,"dot":1.5,"buff":1.5,"debuff":1.5,"heavy":2},"physical":{"heavy":1}};
 function skillFor(p,k){return R.decorate(p,k,rawSkillFor(p,k));}
 function rawSkillFor(p,k){const physical=p.archetype==='physical',base=skills[k],cast=classCasts[p.archetype]?.[k],a=cast===undefined?base:{...base,cast};if(k==='move')return {...a,name:p.moving?'Остановиться':'Переместиться',desc:'Без затрат и GCD. '+(p.v==='old'&&p.archetype==='magic'?'Начало движения отменяет текущий каст и запрещает новые касты до остановки.':'Движение не прерывает и не блокирует касты.')};if(k==='shield'&&!physical)return {...a,name:'Отражения',cd:30,desc:'4 заряда на 8 с. Каждый полностью отражает одну направленную атаку. Не защищает от дебаффов, периодического урона и AoE.'};if(k==='debuff')return {...a,name:physical?'Брешь в защите':'Магическая уязвимость',desc:'На 8 с увеличивает урон только '+(physical?'Мощного удара воина':'Мощного заклинания мага')+' на 25%. Не усиливает другие умения.'};if(k==='instant')return {...a,name:'Супермощная атака',desc:'Мгновенная атака: 19 575 базового урона (+35%). Накладывает на 8 с '+(physical?'Брешь в защите':'Магическую уязвимость')+': +25% только к обычному мощному умению в течение эффекта. Стоит 1450 маны / 58 энергии / 4 заряда; КД 12 с.'};if(k==='weak')return {...a,name:physical?'Быстрый удар':'Магический снаряд',icon:physical?'⚔':'✦',desc:physical?'Мгновенный физический удар.':'Магическая атака с подготовкой 1,5 с.'};if(k==='heavy')return {...a,name:physical?'Мощный удар':'Мощное заклинание',desc:physical?'Физический удар с подготовкой 1 с.':'Мощный магический каст (2 с).'};if(k==='dot')return {...a,name:physical?'Кровотечение':'Горение',desc:'5 тиков '+(physical?'физического':'магического')+' урона за 10 секунд.'};if(k==='channel')return {...a,name:physical?'Серия ударов':'Поток',desc:'Три тика '+(physical?'физического':'магического')+' урона; прерывание отменяет оставшиеся.'};if(k==='restore')return {...a,desc:p.v==='new'?'Восстанавливает 3 классовых заряда.':physical?'Восстанавливает 35 энергии.':'Восстанавливает 35% максимальной маны.'};return a;}
 function boss(hp){return {hp,maxHp:hp,visualEvents:[],visualSeq:0,cast:null,next:5,enrage:0,count:0,targetedCount:0,weakUntil:{physical:0,magic:0},dots:{},log:[],end:null};}
 function create(c){for(const v of ['old','new']){const x=c[v]?.points,keys=Object.keys(defs[v]);if(!x||Object.keys(x).length!==keys.length||keys.some(k=>!Number.isInteger(x[k])||x[k]<0)||sum(x)!==BUDGET)throw Error('Некорректный бюджет характеристик: '+v);}const hp=cl(Math.round(c.hp),1000,1e9),seed=c.seed>>>0,shared=c.mode==='shared',a=boss(hp),b=shared?a:boss(hp);return {t:0,mode:c.mode,seed,players:{old:player('old',c.old,seed+11),new:player('new',c.new,seed+11)},bosses:{old:a,new:b},def:c.def,interval:c.interval,castTime:c.castTime,bossPower:c.bossPower,aoePower:c.aoePower??160000,aoeCastTime:c.aoeCastTime??3,done:false,history:[],targetIndex:0};}
 const active=(s,p)=>p.hp>0&&p.end===null&&s.bosses[p.v].hp>0;
 function visual(s,p,k,msg,kind='effect',source=p){if(!s.visual||!p.visualEvents||source===p)return;p.visualEvents.push({id:++p.visualSeq,k,msg,kind,archetype:source.archetype,v:source.v});if(p.visualEvents.length>256)p.visualEvents.shift();}
 function log(s,p,msg){if(s.forecast)return;p.last=msg;p.log.unshift([s.t,msg]);if(p.log.length>60)p.log.pop();}
 function blog(s,b,msg){if(s.forecast)return;b.log.unshift([s.t,msg]);if(b.log.length>40)b.log.pop();}
 function heal(s,p,n,life=false){const q=p.p,scale=p.v==='old'?.6+.004*(p.archetype==='physical'?q.str:q.mind):life?1+.00362*q.vital:(1+.002725*q.master)*(1+.00362*q.vital)*(1+.0054*q.resolve*p.resolve);const amt=Math.min(p.maxHp-p.hp,Math.max(0,n*scale*(life?1:p.runes.outgoing)));p.hp+=amt;p.healed+=amt;if(amt>0){const key=life?'blood':'heal';const row=p.skillDamage[key]||(p.skillDamage[key]={damage:0,attempts:0,hits:0,misses:0,crits:0,uses:0,absorbed:0,healed:0});row.healed+=amt;visual(s,p,key,'+'+Math.round(amt).toLocaleString('ru-RU'),'heal');}return amt;}
 // Model approximation, not the recovered server formula from 4.0.
 function magicReduction(spirit,evade){return cl(.20+(evade-spirit)/400,0,.8);}
 function magicReflection(intu,resist=50){return cl(.10+(resist-intu*.5)/100,0,.7);}
 function hit(s,p,k,base,school){school=p.archetype;const b=s.bosses[p.v];if(!active(s,p))return;const q=p.p,d=s.def,t=s.t,entry=p.skillDamage[k]||(p.skillDamage[k]={damage:0,attempts:0,hits:0,misses:0,crits:0});entry.attempts++;let n=base*(.9+.2*p.rng()),result='';const isHeavy=k==='heavy'||k==='instant'||k==='channel';
 if(p.v==='old'){const physical=school==='physical',power=physical?q.str:q.mind,hitRating=(physical?q.agi:q.intu)*.5,pen=(physical?q.prec:q.spirit)*.5,avoid=physical?d.evasion:d.resist,armor=physical?d.armor:d.resist;const miss=cl(.10+(avoid-hitRating)/100,0,.7),crit=cl(.20+(q.luck*.5-d.inst)/100,0,.8),glance=cl(.20-(q.luck*.5-d.inst)/100,0,1-crit);p.events++;if(physical&&p.rng()<miss){p.misses++;entry.misses++;visual(s,b,k,'Промах','miss',p);log(s,p,skillFor(p,k).name+' · промах');return;}n*= (.6+.004*power)*(physical?1-cl(.20+(armor-pen)/200,0,.8):(1-magicReduction(q.spirit,2*d.evasion))*(1-magicReflection(q.intu,d.resist)));if(!physical&&magicReflection(q.intu,d.resist)>0)result+=' · частичное отражение '+Math.round(magicReflection(q.intu,d.resist)*100)+'%';const r=p.rng();if(r<crit){n*=2;p.crits++;entry.crits++;result+=' · крит';}else if(r<crit+glance){n*=.5;result+=' · скользящий';}}
 else{p.events++;n*=(1+.002725*q.master)*(1+.0054*q.resolve*p.resolve)*(1+.0039*q.brut*(1-b.hp/b.maxHp))*(1+(isHeavy?.0015*q.dom:0))/1.436*(1-d.modArmor/100);if(b.hp/b.maxHp<.4)n*=1-d.modCaution/100;if(p.rng()<cl(.0022*q.luck,0,.8)){n*=1+.5*(1-d.modInst/100);p.crits++;entry.crits++;result=' · крит';}p.resolve=cl(p.resolve+.12,0,1);}
 if(p.buff>t)n*=1.3;if(k==='heavy'&&b.weakUntil[p.archetype]>t)n*=1.25;n*=p.runes.outgoing;const amt=Math.min(b.hp,Math.max(0,n));b.hp-=amt;p.damage+=amt;entry.damage+=amt;entry.hits++;if(amt>0)visual(s,b,k,Math.round(amt).toLocaleString('ru-RU'),result.includes(' · крит')?'crit':'damage',p);p.hits.push([t,amt]);p.hits=p.hits.filter(x=>x[0]>t-5);p.burst=Math.max(p.burst,p.hits.reduce((a,x)=>a+x[1],0));if(p.v==='new'&&q.blood)heal(s,p,amt*cl(q.blood*.0001335,0,.3),true);log(s,p,skillFor(p,k).name+' · '+Math.round(amt).toLocaleString('ru-RU')+result);if(b.hp<=1e-6){b.hp=0;b.end=t;blog(s,b,'Босс повержен');}}
 function incoming(s,p,b,n,school='physical',canCrit=true){if(!active(s,p))return;if(canCrit&&p.mirrors>0&&p.shieldUntil>s.t){p.mirrors--;p.mirrorDodges++;visual(s,p,'boss','Отражение','defense',b);log(s,p,'Отражения · осталось '+p.mirrors);return;}const q=p.p;let crit=false;if(p.v==='old'){if(school==='physical'&&p.rng()<cl(.10+(q.evade*.5-50)/100,0,.7)){visual(s,p,'boss','Уклонение','defense',b);log(s,p,'Уклонение от атаки босса');return;}n*=school==='physical'?.8:(1-magicReduction(100,q.evade))*(1-magicReflection(100));if(canCrit&&p.rng()<cl(.20+(50-q.inst*.5)/100,0,.8)){n*=2;crit=true;}}else{n*=.8;if(canCrit&&p.rng()<.2){n*=1+.5*(1-cl(q.inst*.002625,0,2/3));crit=true;}if(p.hp/p.maxHp<.4)n*=1-cl(q.caution*.003213,0,.8);p.resolve=cl(p.resolve+.15,0,1);}n*=p.runes.incoming;const guarded=p.guard>s.t;if(guarded){n*=.4;visual(s,p,'boss','Поглощение','defense',b);}if(p.shieldUntil>s.t&&p.shield>0){const absorb=Math.min(n,p.shield);p.shield-=absorb;visual(s,p,'boss','Поглощение','defense',b);n-=absorb;}const amt=Math.min(p.hp,n);p.hp-=amt;p.taken+=amt;if(amt>0)visual(s,p,'boss',Math.round(amt).toLocaleString('ru-RU'),guarded?(crit?'defcrit':'defdamage'):(crit?'crit':'damage'),b);log(s,p,'Босс → '+Math.round(amt).toLocaleString('ru-RU')+(crit?' · крит':'')+' урона');if(p.hp<=1e-6){p.hp=0;p.end=s.t;log(s,p,'Персонаж погиб');}}
 function setMoving(s,p,on){if(p.moving===on)return true;if(on&&p.stunned>s.t)return false;p.moving=on;if(on){p.moves++;if(p.v==='old'&&p.archetype==='magic'&&p.freecastUntil<=s.t&&p.cast){p.cancelledCasts++;log(s,p,'Каст отменён движением: '+skillFor(p,p.cast.k).name);interrupt(p);}log(s,p,'Перемещение начато');}else log(s,p,'Перемещение завершено');return true;}
 function available(s,p,k){const a=skills[k]&&skillFor(p,k),b=s.bosses[p.v];if(!a||!R.visible(p,k)||!R.can(p,a)||!active(s,p)||s.done)return false;if(k==='move')return p.moving||p.stunned<=s.t;if(k==='freecast'&&(p.v!=='old'||p.archetype!=='magic'))return false;if(p.v==='old'&&p.archetype==='magic'&&p.freecastUntil<=s.t&&p.moving&&a.cast>0)return false;if(p.cast&&!a.off||p.stunned>s.t&&k!=='cleanse'||(!a.off&&p.ready>s.t+1e-7)||(p.cd[k]||0)>s.t+1e-7)return false;if(p.mana<resourceCost(p,a)-1e-7)return false;if(k==='cleanse'&&p.burn<=s.t&&p.stunned<=s.t||k==='dispel'&&b.enrage<=s.t)return false;return true;}
 function spendResource(p,a){const cost=resourceCost(p,a);if(p.mana+1e-7<cost||!R.can(p,a))return false;p.mana=Math.max(0,p.mana-cost);R.apply(p,a);return true;}
 function interrupt(p){if(p.cast){p.cast=null;p.interrupted++;}}
 function finish(s,p,k){const a=skillFor(p,k),b=s.bosses[p.v],t=s.t;if(!active(s,p)){p.interrupted++;return;}if(k!=='channel'&&!spendResource(p,a)){p.interrupted++;return;}if(k!=='channel'){p.cd[k]=round(t+a.cd);p.skillDamage[k].uses++;}p.completed++;if(p.v==='new'&&a.gen)p.mana=cl(p.mana+a.gen,0,5);
 switch(k){case'harmony':log(s,p,'Гармония стихий · Огонь 5 / Лёд 5 / Молнии 5');break;case'icebolt':case'lightningbolt':case'weak':case'heavy':hit(s,p,k,a.base,a.school);break;case'instant':hit(s,p,k,a.base,a.school);if(active(s,p)&&!R.oldMage(p)){b.weakUntil[p.archetype]=Math.max(b.weakUntil[p.archetype],round(t+8));log(s,p,skillFor(p,'debuff').name+' · 8 с');}break;case'dot':b.dots[p.v]={next:round(t+a.interval),end:round(t+a.dur),k};visual(s,b,k,'','effect',p);log(s,p,skillFor(p,k).name+' наложено');break;case'channel':break;case'freecast':visual(s,p,k,'','effect');p.freecastUntil=round(t+a.dur);log(s,p,'Тёмная магия · 12 с · скорость +15%');break;case'buff':visual(s,p,k,'','effect');p.buff=round(t+a.dur);log(s,p,'Усиление');break;case'debuff':b.weakUntil[p.archetype]=Math.max(b.weakUntil[p.archetype],round(t+a.dur));visual(s,b,k,'Уязвимость','defense',p);log(s,p,a.name);break;case'guard':visual(s,p,k,'','effect');p.guard=round(t+a.dur);log(s,p,'Барьер');break;case'shield':visual(s,p,k,'','effect');p.shieldUntil=round(t+a.dur);if(p.archetype==='magic'){p.mirrors=4;p.shield=0;log(s,p,'Отражения · 4 заряда');}else{p.shield=p.maxHp*.15;log(s,p,'Щит');}break;case'heal':log(s,p,'Исцеление · '+Math.round(heal(s,p,a.base)));break;case'cleanse':visual(s,p,k,'','effect');p.burn=0;p.stunned=0;log(s,p,'Очищение');break;case'dispel':b.enrage=0;visual(s,b,k,'Рассеивание','defense',p);log(s,p,'Усиление босса снято');break;case'restore':visual(s,p,k,'','effect');p.mana=cl(p.mana+(p.v==='old'?p.maxMana*.35:3),0,p.maxMana);log(s,p,'Ресурс восстановлен');break;}}
 function use(s,p,k){if(!available(s,p,k))return false;if(k==='move'){p.queued=null;const ok=setMoving(s,p,!p.moving);return ok;}const a=skillFor(p,k);p.actions++;if(!a.off)p.ready=round(s.t+p.gcd);p.queued=null;if(a.cast){p.cast={k,start:s.t,end:round(s.t+a.cast),next:round(s.t+1),paid:false};log(s,p,'Каст: '+skillFor(p,k).name);}else finish(s,p,k);return true;}
 function ai(s,p){
 const b=s.bosses[p.v],t=s.t,threat=b.cast&&b.cast.target===p.v,soon=threat&&b.cast.end-t<=1.5,can=k=>available(s,p,k),list=[];
 if(soon){if(p.archetype==='magic'&&!(p.mirrors>0&&p.shieldUntil>t))list.push('shield');list.push('guard','shield');}
 if(p.burn>t||p.stunned>t)list.push('cleanse');if(b.enrage>t)list.push('dispel');if(p.hp/p.maxHp<.48)list.push('heal','shield');
 if(p.v==='old'){
   if(R.oldMage(p))list.push('harmony');
  if(p.mana/p.maxMana<.27)list.push('restore');
  if(b.weakUntil[p.archetype]<=t&&(!R.oldMage(p)||p.classResource.elements.fire>=2))list.push('debuff');if(!b.dots[p.v])list.push('dot');
  if(p.buff<=t&&p.mana>=resourceCost(p,skills.buff)+resourceCost(p,skills.heavy)&&((p.cd.heavy||0)<=t+p.gcd||(p.cd.channel||0)<=t+p.gcd))list.push('buff');
  if(p.moving)list.push('instant');list.push('heavy','instant','channel','weak','icebolt','lightningbolt');
 }else{
  const mark=b.weakUntil[p.archetype],heavyCast=skillFor(p,'heavy').cast;
  const heavyInWindow=mark>t+heavyCast+1e-7;
  const superReady=(p.cd.instant||0)<=t+1e-7;
  const superSoon=(p.cd.instant||0)<=t+2*p.gcd+1e-7;
  // Do not drain three charges with Heavy while an available Super is ready.
  // Exploit an active class mark with Heavy between Super uses.
  if(superReady&&p.mana>=resourceCost(p,skills.instant))list.push('instant');
  if(heavyInWindow&&!superReady)list.push('heavy');
  const reserve=superSoon&&p.mana<resourceCost(p,skills.instant);
  if(p.mana<=1)list.push('restore');
  if(!b.dots[p.v]&&p.mana<p.maxMana)list.push('dot');
  if(reserve){list.push('weak');}
  else{
   if(mark<=t&&!superReady)list.push('debuff');
   if(p.buff<=t&&p.mana>=3&&((p.cd.heavy||0)<=t+p.gcd||(p.cd.channel||0)<=t+p.gcd))list.push('buff');
   list.push('heavy','instant','channel','weak');
  }
 }
 for(const k of list)if(can(k)){use(s,p,k);break;}
 }
 function step(s){if(s.done)return;s.t=round(s.t+DT);const t=s.t,ps=Object.values(s.players),bs=[...new Set(Object.values(s.bosses))];for(const p of ps){if(!active(s,p))continue;R.tick(p,t,msg=>log(s,p,msg));if(p.auto&&(!tactical(p)||window.CombatAI.freecast(s,p,tacticalApi)))use(s,p,'freecast');if(p.shieldUntil<=t)p.mirrors=0;if(p.v==='old'&&p.archetype==='magic'&&p.moving&&p.freecastUntil<=t&&p.cast){p.cancelledCasts++;interrupt(p);log(s,p,'Каст отменён: действие тёмной магии закончилось');}if(p.moving)p.moveTime=round(p.moveTime+DT);p.mana=cl(p.mana+p.regen*DT,0,p.maxMana);if(p.burn>=t&&p.burnNext<=t+1e-7){incoming(s,p,s.bosses[p.v],s.bossPower*.07,'magic',false);p.burnNext=round(t+1);}const c=p.cast;if(c&&active(s,p)){if(c.k==='channel'&&c.next<=t+1e-7&&c.next<=c.end+1e-7){if(!c.paid){if(!spendResource(p,skillFor(p,'channel'))){interrupt(p);log(s,p,'Канал отменён: недостаточно ресурса');continue;}c.paid=true;p.cd.channel=round(t+skillFor(p,'channel').cd);p.skillDamage.channel.uses++;}hit(s,p,'channel',skills.channel.base,'magic');c.next=round(c.next+1);}if(c.end<=t+1e-7){p.cast=null;finish(s,p,c.k);}}}
 for(const b of bs){if(b.hp<=0)continue;for(const [v,d] of Object.entries(b.dots)){if(d.next<=t+1e-7&&d.next<=d.end+1e-7){hit(s,s.players[v],d.k,skills[d.k].base,skills[d.k].school);d.next=round(d.next+skills[d.k].interval);}if(d.next>d.end+1e-7)delete b.dots[v];}if(b.hp<=0)continue;if(b.cast&&b.cast.end<=t+1e-7){const c=b.cast;if(c.kind==='aoe'){for(const p of ps.filter(p=>active(s,p)&&s.bosses[p.v]===b)){if(p.moving&&p.stunned<=t){p.aoeDodges++;visual(s,p,'boss','Уклонение','defense',b);log(s,p,'Уход из области поражения');}else{p.aoeHits++;log(s,p,'Попадание под атаку по площади');incoming(s,p,b,s.aoePower,'magic',false);}}blog(s,b,'Атака по площади завершена');}else{const p=s.players[c.target];if(active(s,p)){incoming(s,p,b,s.bossPower*(b.enrage>t?1.35:1));if(p.hp>0){p.burn=round(t+4);p.burnNext=round(t+1);if(b.targetedCount%3===0){p.stunned=round(t+1.5/(1+p.p.will*.005));interrupt(p);p.moving=false;}}}blog(s,b,'Удар по '+(p.v==='old'?'старому':'новому')+' персонажу');}b.cast=null;b.next=round(t+s.interval);}
 if(!b.cast&&b.next<=t+1e-7){const eligible=ps.filter(p=>active(s,p)&&s.bosses[p.v]===b);if(eligible.length){b.count++;if(b.count%3===0){b.cast={kind:'aoe',target:null,start:t,end:round(t+s.aoeCastTime)};blog(s,b,'Каст: атака по площади — всем переместиться');}else{const p=eligible[s.mode==='shared'?s.targetIndex++%eligible.length:0];b.targetedCount++;if(b.targetedCount%3===0)b.enrage=round(t+s.castTime+5);b.cast={kind:'targeted',target:p.v,start:t,end:round(t+s.castTime)};blog(s,b,'Каст: сокрушительный удар → '+(p.v==='old'?'старый':'новый'));}}}}
 for(const p of ps){if(!active(s,p))continue;if(p.auto){const aoe=tactical(p)?window.CombatAI.motion(s,p,tacticalApi):s.bosses[p.v].cast?.kind==='aoe';if(aoe!==p.moving)setMoving(s,p,aoe);}if(p.queued&&available(s,p,p.queued))use(s,p,p.queued);else if(p.auto)act(s,p);}
 for(const p of ps)if(p.end===null&&(p.hp<=0||s.bosses[p.v].hp<=0)){p.end=t;interrupt(p);}
 if(t>=LIMIT||ps.every(p=>!active(s,p))){s.done=true;for(const p of ps)if(p.end===null)p.end=t;}
 if(s.done)for(const p of ps)interrupt(p);
 if(Math.round(t*10)%10===0||s.done)s.history.push([t,s.bosses.old.hp,s.bosses.new.hp,ps[0].hp,ps[1].hp]);}
 const tacticalApi={skills,skillFor,resourceCost,available,use,step};
 function tactical(p){return p.aiMode!=='baseline'&&!!window.CombatAI;}
 function act(s,p){if((p.aiHoldUntil||0)>s.t+1e-7)return;if(s.forecast||!tactical(p))ai(s,p);else window.CombatAI.decide(s,p,tacticalApi);}
 return {defs,skills,preset,adjust,create,step,use,available,active,statGroup,resourceCost,skillFor,magicReduction,magicReflection,BUDGET,DT,LIMIT,sum};
})();
