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

window.PvpLab = (function makeEngine(){
 const BUDGET=1000,DT=.1,LIMIT=240,cl=(n,a,b)=>Math.max(a,Math.min(b,n)),sum=o=>Object.values(o).reduce((a,b)=>a+b,0),round=n=>Math.round(n*10)/10;
 const defs={
 old:{str:['Сила',100,'Физический урон'],mind:['Разум',100,'Магический урон и лечение'],agi:['Ловкость',90,'Физическое попадание'],intu:['Интуиция',90,'Уменьшает долю отражённого магического урона'],prec:['Точность',80,'Преодоление брони'],spirit:['Дух',80,'Противодействует Проворству при расчёте магического урона'],luck:['Удача',100,'Крит и скользящий удар'],inst:['Инстинкт',70,'Противодействие криту'],evade:['Проворство',70,'Уклонение от физических атак и снижение магического урона'],hp:['Выносливость',90,'Запас здоровья'],mana:['Мудрость',80,'Мана и регенерация'],will:['Воля',25,'Сокращение контроля'],control:['Упорство',25,'Длительность контроля']},
 new:{master:['Мастерство',160,'Постоянный урон и лечение'],resolve:['Решимость',140,'Усиление по мере боевой активности'],brut:['Беспощадность',140,'Усиление по мере потери HP цели'],luck:['Удача',100,'Вероятность крита'],dom:['Господство',80,'Условный бонус профильных атак'],stamina:['Стойкость',100,'Дополнительное здоровье'],inst:['Инстинкт',70,'Снижение критического урона'],caution:['Осторожность',70,'Защита при низком HP'],vital:['Живучесть',50,'Входящее лечение'],blood:['Кровожадность',30,'Самоисцеление от урона'],will:['Воля',30,'Сокращение контроля'],control:['Упорство',30,'Длительность контроля']}
 };
 // exact integer apportionment, including zero-weight distributions
 function apportion(weights,total){const keys=Object.keys(weights),s=sum(weights),parts=keys.map((k,i)=>({k,i,n:total*(s?weights[k]/s:1/keys.length)})),out=Object.fromEntries(parts.map(p=>[p.k,Math.floor(p.n)]));parts.sort((a,b)=>(b.n-Math.floor(b.n))-(a.n-Math.floor(a.n))||a.i-b.i);const rest=total-sum(out);for(let i=0;i<rest;i++)out[parts[i].k]++;return out;}
 const magicKeys=['mind','intu','spirit','mana'],physicalKeys=['str','agi','prec'];
 function statGroup(v,k){return v==='new'?'common':magicKeys.includes(k)?'magic':physicalKeys.includes(k)?'physical':'common';}
 function preset(v,archetype='magic'){return apportion(Object.fromEntries(Object.entries(defs[v]).map(([k,d])=>[k,statGroup(v,k)==='common'||statGroup(v,k)===archetype?d[1]:0])),BUDGET);}
 function adjust(p,k,n){n=cl(Math.round(n),0,BUDGET);return {...apportion(Object.fromEntries(Object.entries(p).filter(([x])=>x!==k)),BUDGET-n),[k]:n};}
 const SPACE={melee:2.5,magic:40,charge:20,blink:25,speed:5,min:2,max:60,walkThreshold:2};
 const R=window.CombatResources;
 const skills={
 harmony:{name:'Гармония стихий',icon:'✧',type:'Ресурс',cast:0,cd:120,cost:850,harmony:true,desc:'Волшебник обращается к силам астрала и восполняет запас каждой стихии до пяти единиц. Доступно, только если каждой стихии осталось меньше двух.'},
 icebolt:{name:'Ледяная стрела',icon:'❄',type:'Атака',cast:2,cd:0,cost:400,base:6200,school:'magic',desc:'Ледяная стрела.'},
 lightningbolt:{name:'Удар молнии',icon:'ϟ',type:'Атака',cast:1,cd:0,cost:250,base:4400,school:'magic',desc:'Удар молнии.'},
 mobility:{name:'Перемещение',icon:'➜',type:'Движение',cast:0,cd:18,cost:450,desc:'Классовое перемещение.'},
 instant:{name:'Супермощная атака',icon:'✦',type:'Атака',cast:0,cd:12,cost:1450,spend:4,base:19575,school:'magic',desc:'Мгновенная атака, +35% базового урона; накладывает классовую уязвимость на 8 с.'},
 retreat:{name:'Отойти',icon:'←',type:'Движение',cast:0,cd:0,cost:0,off:true,desc:'Отход от цели; повторное нажатие останавливает движение.'},
 control:{name:'Контроль',icon:'✦',type:'Контроль',cast:0,cd:20,cost:450,dur:2.5,desc:'Прерывает текущий каст и ограничивает действия цели. Длительность зависит от Упорства и Воли.'},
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
 cleanse:{name:'Очищение',icon:'✧',type:'Снятие эффекта',cast:0,cd:18,cost:350,desc:'Снимает периодический урон и контроль с себя.'},
 dispel:{name:'Рассеивание',icon:'◇',type:'Снятие эффекта',cast:0,cd:26,cost:350,desc:'Снимает усиление противника.'},
 freecast:{name:'Тёмная магия',icon:'✧',type:'Усиление',cast:0,cd:75,off:true,cost:0,dur:12,desc:'На 12 с разрешает магу применять любые заклинания в движении и увеличивает скорость передвижения на 15%. Только старая система.'},
 restore:{name:'Восстановление',icon:'↻',type:'Ресурс',cast:2,cd:25,cost:0,desc:'Возвращает 35% маны или 3 классовых заряда.'}
 };
 function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
 function player(v,c,seed){const p={...c.points},archetype=c.archetype==='physical'?'physical':'magic',energy=v==='old'&&archetype==='physical',hp=v==='old'?60000+400*p.hp:100000*(1+.0015*p.stamina),maxMana=v==='old'?(energy?100:5000+50*p.mana):5;return {v,p,archetype,energy,runes:window.CombatRunes.calculate(c.runes),classResource:R.initial(v,archetype,seed),auto:c.auto,aiMode:c.aiMode==='baseline'?'baseline':'tactical',aiNext:0,aiDecisions:0,aiLast:null,gcd:c.gcd,hp,maxHp:hp,mana:v==='old'?maxMana:0,maxMana,regen:v==='old'?(energy?25:50+.45*p.mana):0,rng:rng(seed),cd:{},ready:0,cast:null,freecastUntil:0,buff:0,guard:0,shield:0,shieldUntil:0,mirrors:0,mirrorDodges:0,knockdownUntil:0,burn:0,burnNext:0,stunned:0,resolve:0,damage:0,skillDamage:Object.fromEntries(Object.entries(skills).map(([k])=>[k,{damage:0,attempts:0,hits:0,misses:0,crits:0,uses:0,absorbed:0,healed:0}])),healed:0,taken:0,actions:0,completed:0,interrupted:0,events:0,misses:0,crits:0,moving:false,moves:0,moveTime:0,cancelledCasts:0,aoeDodges:0,aoeHits:0,log:[],visualEvents:[],visualSeq:0,hits:[],burst:0,end:null,queued:null,last:'Готов к бою'};}
 function resourceCost(p,a){return p.v==='new'?(a.spend||0):p.energy?(a.energyCost??Math.round(a.cost/25)):a.cost;}
 // Cast preparation is class-specific, not a damage specialization.
 const classCasts={"magic":{"weak":1.5,"dot":1.5,"buff":1.5,"debuff":1.5,"heavy":2},"physical":{"heavy":1}};
 function baseSkillFor(p,k){return R.decorate(p,k,rawSkillFor(p,k));}
 function rawSkillFor(p,k){const physical=p.archetype==='physical',base=skills[k],cast=classCasts[p.archetype]?.[k],a=cast===undefined?base:{...base,cast};if(k==='move'||k==='retreat')return {...a,name:p.motion===(k==='move'?-1:1)?'Остановиться':k==='move'?'Сблизиться':'Отойти',desc:'Без затрат и GCD. '+(p.v==='old'&&p.archetype==='magic'?'Движение отменяет и блокирует касты.':'Касты разрешены в движении.')};if(k==='mobility')return {...a,name:physical?'Разбег':'Блинк',cd:physical?12:18,cost:physical?250:450,desc:physical?'Сближение с целью на расстоянии свыше 2,5 и до 20 м. Сбивает с ног на 2 с, прерывает каст. Не наносит урона. В автобое используется, только если до ближней дистанции пешком более 2 с.':'Телепортация на 25 м от цели (граница арены 60 м).'};if(k==='shield'&&!physical)return {...a,name:'Отражения',cd:30,desc:'4 заряда на 8 с. Каждый полностью отражает одну направленную атаку. Не защищает от дебаффов и периодического урона.'};if(k==='debuff')return {...a,name:physical?'Брешь в защите':'Магическая уязвимость',desc:'На 8 с увеличивает урон только '+(physical?'Мощного удара воина':'Мощного заклинания мага')+' на 25%. Не усиливает другие умения.'};if(k==='instant')return {...a,name:'Супермощная атака',desc:'Мгновенная атака: 19 575 базового урона (+35%). Накладывает на 8 с '+(physical?'Брешь в защите':'Магическую уязвимость')+': +25% только к обычному мощному умению в течение эффекта. Стоит 1450 маны / 58 энергии / 4 заряда; КД 12 с.'};if(k==='weak')return {...a,name:physical?'Быстрый удар':'Магический снаряд',icon:physical?'⚔':'✦',desc:physical?'Мгновенный физический удар.':'Магическая атака с подготовкой 1,5 с.'};if(k==='heavy')return {...a,name:physical?'Мощный удар':'Мощное заклинание',desc:physical?'Физический удар с подготовкой 1 с.':'Мощный магический каст (2 с).'};if(k==='dot')return {...a,name:physical?'Кровотечение':'Горение',desc:'5 тиков '+(physical?'физического':'магического')+' урона за 10 секунд.'};if(k==='channel')return {...a,name:physical?'Серия ударов':'Поток',desc:'Три тика '+(physical?'физического':'магического')+' урона; прерывание отменяет оставшиеся.'};if(k==='restore')return {...a,desc:p.v==='new'?'Восстанавливает 3 классовых заряда.':physical?'Восстанавливает 35 энергии.':'Восстанавливает 35% максимальной маны.'};return a;}


 // Talent mode: separate short-lived setup buffs, not a second stat budget.
 const talents={
   magic:{
     power:{name:'Магическая концентрация',max:3,dur:15,color:'#be9bef',builders:'Магический снаряд: +1 при попадании; Горение: +1 при наложении',consumer:'Мощное заклинание / Супермощная атака'},
     flow:{name:'Резонанс',max:2,dur:16,color:'#67c5e8',builders:'Мощное заклинание или Супермощная атака: +1 при попадании; Усиление: +1',consumer:'Поток'},
     defense:{name:'Сосредоточение',max:2,dur:18,color:'#79c6a1',builders:'Завершённый Поток: +1; Очищение: +1',consumer:'Исцеление'}
   },
   physical:{
     power:{name:'Боевой настрой',max:3,dur:15,color:'#e6b874',builders:'Быстрый удар: +1 при попадании; Контроль: +2',consumer:'Мощный удар / Супермощная атака'},
     flow:{name:'Боевой ритм',max:2,dur:16,color:'#e88e79',builders:'Кровотечение: +1; Мощный удар или Супермощная атака: +1 при попадании',consumer:'Серия ударов'},
     defense:{name:'Защитная стойка',max:2,dur:18,color:'#79c6a1',builders:'Барьер: +1; завершённая Серия ударов: +1',consumer:'Исцеление или Щит'}
   }
 };
 const talentRules={heavy:{stack:'power',base:.55,per:.20},instant:{stack:'power',base:.55,per:.20},channel:{stack:'flow',base:.60,per:.25},heal:{stack:'defense',base:.65,per:.20},shield:{stack:'defense',base:.60,per:.25}};
 function stackCount(p,key,t){const x=p.stacks?.[key];return x&&x.until>t?x.n:0;}
 function talentRuleFor(p,k){return k==='shield'&&p.archetype==='magic'?null:talentRules[k];}
 function talentFactor(p,k,t){const r=talentRuleFor(p,k);return p.talents&&r?r.base+r.per*stackCount(p,r.stack,t):1;}
 function gain(s,p,key,n=1){if(!p.talents)return;const d=talents[p.archetype][key],x=p.stacks[key];x.n=Math.min(d.max,stackCount(p,key,s.t)+n);x.until=round(s.t+d.dur);log(s,p,d.name+' · '+x.n+'/'+d.max);}
 function consume(s,p,k){const r=talentRuleFor(p,k);if(!p.talents||!r)return 1;const n=stackCount(p,r.stack,s.t),f=talentFactor(p,k,s.t);p.stacks[r.stack]={n:0,until:0};if(n){p.comboUses++;p.stacksSpent+=n;log(s,p,talents[p.archetype][r.stack].name+' · расход '+n+' · '+Math.round(f*100)+'% базы');}return f;}
 function skillFor(p,k,t=0){const a=baseSkillFor(p,k);if(!p.talents)return a;const rules=talentRuleFor(p,k),defs=talents[p.archetype];let desc=a.desc;
   if(rules){const d=defs[rules.stack];desc+=' Веха: '+Math.round(rules.base*100)+'% базовой эффективности, +'+Math.round(rules.per*100)+' п.п. за стак «'+d.name+'» (макс. '+d.max+'). Расход при '+(k==='channel'?'первом тике':'применении')+'.';}
   const builders=p.archetype==='magic'?{weak:'power',dot:'power',heavy:'flow',instant:'flow',buff:'flow',channel:'defense',cleanse:'defense'}:{weak:'power',control:'power',dot:'flow',heavy:'flow',instant:'flow',guard:'defense',channel:'defense'};
   if(builders[k])desc+=' Создаёт стаки: '+defs[builders[k]].builders+'.';
   return {...a,desc};
 }
 // PvP is deliberately isolated from the PvE engine. One ruleset per encounter.
 // Movement is now a real one-dimensional distance, shared by both combatants.
 const sides=['a','b'],other=slot=>slot==='a'?'b':'a';
 function create(c){
   if(!['old','new'].includes(c.era))throw Error('Выберите одну систему характеристик');
   const seed=c.seed>>>0,players={};
   for(const slot of sides){const x=c[slot];if(!x||x.era&&x.era!==c.era)throw Error('Смешанный бой запрещён');
     const expected=Object.keys(defs[c.era]);if(Object.keys(x.points).length!==expected.length||expected.some(k=>!Number.isInteger(x.points[k])||x.points[k]<0)||sum(x.points)!==BUDGET)throw Error('Некорректный бюджет характеристик');
     const p=player(c.era,x,(seed+(slot==='a'?11:7919))>>>0);p.slot=slot;p.motion=0;p.mobilityUses=0;p.rangeFails=0;p.talents=c.talents===true;p.stacks={power:{n:0,until:0},flow:{n:0,until:0},defense:{n:0,until:0}};p.comboUses=0;p.stacksSpent=0;p.dot=null;p.weakUntil={physical:0,magic:0};p.absorbed=0;p.interrupts=0;p.controlTime=0;players[slot]=p;
   }
   return {era:c.era,talents:c.talents===true,seed,t:0,distance:cl(Number.isFinite(c.distance)?c.distance:15,SPACE.min,SPACE.max),players,done:false,winner:null,history:[[0,players.a.hp,players.b.hp]]};
 }
 // Estimate time to melee range at current relative movement speed.
 function moveSpeed(s,p){return SPACE.speed*(p.freecastUntil>s.t?1.15:1);}
 function walkTime(s,p){const remaining=Math.max(0,s.distance-SPACE.melee);if(remaining===0)return 0;const b=target(s,p),motion=b.stunned>s.t?0:(b.motion||0),closingSpeed=moveSpeed(s,p)-moveSpeed(s,b)*motion;return closingSpeed>0?remaining/closingSpeed:Infinity;}
 function rangeFor(p,k){if(['weak','icebolt','lightningbolt','heavy','instant','dot','channel','control','debuff','dispel'].includes(k))return p.archetype==='physical'&&k!=='dispel'?SPACE.melee:SPACE.magic;return Infinity;}
 function inRange(s,p,k){return s.distance<=rangeFor(p,k)+1e-7;}
 function setMotion(s,p,dir){if(dir&&p.stunned>s.t)return false;if(p.motion===dir)return true;p.motion=dir;p.moving=dir!==0;if(dir){p.moves++;if(p.v==='old'&&p.archetype==='magic'&&p.freecastUntil<=s.t&&p.cast){interrupt(p);p.cancelledCasts++;log(s,p,'Каст отменён движением');}log(s,p,dir<0?'Сближение':'Отход');}return true;}
 function target(s,p){return s.players[other(p.slot)];}
 function active(s,p){return !s.done&&p.hp>0&&target(s,p).hp>0;}
 function visual(s,p,k,msg,kind='effect',source=p){if(!s.visual||!p.visualEvents||source===p)return;p.visualEvents.push({id:++p.visualSeq,k,msg,kind,archetype:source.archetype,v:source.v});if(p.visualEvents.length>256)p.visualEvents.shift();}
 function log(s,p,msg){if(s.forecast)return;p.last=msg;p.log.unshift([s.t,msg]);if(p.log.length>60)p.log.pop();}
 function heal(s,p,n,life=false){const q=p.p;const scale=p.v==='old'?.6+.004*(p.archetype==='physical'?q.str:q.mind):life?1+.00362*q.vital:(1+.002725*q.master)*(1+.00362*q.vital)*(1+.0054*q.resolve*p.resolve);const amt=Math.min(p.maxHp-p.hp,Math.max(0,n*scale*(life?1:p.runes.outgoing)));p.hp+=amt;p.healed+=amt;if(amt>0){const key=life?'blood':'heal';const row=p.skillDamage[key]||(p.skillDamage[key]={damage:0,attempts:0,hits:0,misses:0,crits:0,uses:0,absorbed:0,healed:0});row.healed+=amt;visual(s,p,key,'+'+Math.round(amt).toLocaleString('ru-RU'),'heal');}return amt;}
 // Model approximation, not the recovered server formula from 4.0.
 function magicReduction(spirit,evade){return cl(.20+(evade-spirit)/400,0,.8);}
 function magicReflection(intu,resist=50){return cl(.10+(resist-intu*.5)/100,0,.7);}
 function dodgeChance(p,b){return p.v==='old'&&p.archetype==='physical'?cl(.10+(b.p.evade*.5-p.p.agi*.5)/100,0,.7):0;}
 function hit(s,p,k,base){if(!active(s,p))return;const b=target(s,p),q=p.p,d=b.p,t=s.t,a=p.skillDamage[k];a.attempts++;p.events++;if(k!=='dot'&&b.mirrors>0&&b.shieldUntil>t){b.mirrors--;b.mirrorDodges++;p.misses++;a.misses++;visual(s,b,k,'Отражение','defense',p);log(s,p,skillFor(p,k).name+' · отражение');log(s,b,'Отражения · осталось '+b.mirrors);return;}let n=base*(.9+.2*p.rng()),result='';const isHeavy=k==='heavy'||k==='instant'||k==='channel';
   if(p.v==='old'){const physical=p.archetype==='physical',power=physical?q.str:q.mind,pen=(physical?q.prec:q.spirit)*.5,crit=cl(.20+(q.luck*.5-d.inst*.5)/100,0,.8),glance=cl(.20-(q.luck*.5-d.inst*.5)/100,0,1-crit);
     if(physical&&p.rng()<dodgeChance(p,b)){p.misses++;a.misses++;visual(s,b,k,'Уклонение','defense',p);log(s,p,skillFor(p,k).name+' · уклонение цели');log(s,b,'Уклонение');return;}
     n*=(.6+.004*power)*(physical?1-cl(.20+(50-pen)/200,0,.8):(1-magicReduction(q.spirit,d.evade))*(1-magicReflection(q.intu)));if(!physical&&magicReflection(q.intu)>0)result+=' · частичное отражение '+Math.round(magicReflection(q.intu)*100)+'%';const r=p.rng();if(r<crit){n*=2;p.crits++;a.crits++;result+=' · крит';}else if(r<crit+glance){n*=.5;result+=' · скользящий';}
   }else{n*=(1+.002725*q.master)*(1+.0054*q.resolve*p.resolve)*(1+.0039*q.brut*(1-b.hp/b.maxHp))*(1+(isHeavy?.0015*q.dom:0))/1.436*.8;if(b.hp/b.maxHp<.4)n*=1-cl(d.caution*.003213,0,.8);if(p.rng()<cl(.0022*q.luck,0,.8)){n*=1+.5*(1-cl(d.inst*.002625,0,2/3));p.crits++;a.crits++;result=' · крит';}p.resolve=cl(p.resolve+.12,0,1);b.resolve=cl(b.resolve+.15,0,1);}
   if(p.buff>t)n*=1.3;if(k==='heavy'&&b.weakUntil[p.archetype]>t)n*=1.25;n*=p.runes.outgoing*b.runes.incoming;const guarded=b.guard>t;if(guarded){n*=.4;visual(s,b,k,'Поглощение','defense',p);}if(b.shieldUntil>t&&b.shield>0){const absorb=Math.min(n,b.shield);b.shield-=absorb;b.absorbed+=absorb;a.absorbed+=absorb;visual(s,b,k,'Поглощение','defense',p);n-=absorb;}
   const amt=Math.min(b.hp,Math.max(0,n));b.hp-=amt;b.taken+=amt;p.damage+=amt;a.damage+=amt;a.hits++;if(amt>0)visual(s,b,k,Math.round(amt).toLocaleString('ru-RU'),guarded?(result.includes(' · крит')?'defcrit':'defdamage'):(result.includes(' · крит')?'crit':'damage'),p);p.hits.push([t,amt]);p.hits=p.hits.filter(x=>x[0]>t-5);p.burst=Math.max(p.burst,p.hits.reduce((acc,x)=>acc+x[1],0));
   if(p.v==='new'&&q.blood)heal(s,p,amt*cl(q.blood*.0001335,0,.3),true);
   log(s,p,skillFor(p,k).name+' · '+Math.round(amt).toLocaleString('ru-RU')+result);log(s,b,'Получено '+Math.round(amt).toLocaleString('ru-RU')+result);if(['weak','icebolt','lightningbolt'].includes(k))gain(s,p,'power');if(k==='heavy'||k==='instant')gain(s,p,'flow');
   if(b.hp<=1e-6){b.hp=0;log(s,b,'Персонаж погиб');log(s,p,'Победа');s.done=true;s.winner=p.slot;for(const fighter of Object.values(s.players))fighter.end=t;s.history.push([t,s.players.a.hp,s.players.b.hp]);}
 }
 function available(s,p,k){const a=skills[k]&&baseSkillFor(p,k),b=target(s,p),t=s.t;if(!a||!R.visible(p,k)||!R.can(p,a)||!active(s,p))return false;if(k==='move'||k==='retreat')return p.stunned<=t;if(k==='freecast'&&(p.v!=='old'||p.archetype!=='magic'))return false;if(p.v==='old'&&p.archetype==='magic'&&p.freecastUntil<=s.t&&p.moving&&a.cast>0)return false;if(!inRange(s,p,k))return false;if(k==='mobility'&&(p.archetype==='physical'?(s.distance<=SPACE.melee||s.distance>SPACE.charge):s.distance>=SPACE.max))return false;
   if(p.cast&&!a.off||p.stunned>t&&k!=='cleanse'||(!a.off&&p.ready>t+1e-7)||(p.cd[k]||0)>t+1e-7||p.mana<resourceCost(p,a)-1e-7)return false;
   if(k==='cleanse'&&!p.dot&&p.stunned<=t||k==='dispel'&&b.buff<=t||k==='control'&&b.stunned>t)return false;return true;
 }
 function spendResource(p,a){const cost=resourceCost(p,a);if(p.mana+1e-7<cost||!R.can(p,a))return false;p.mana=Math.max(0,p.mana-cost);R.apply(p,a);return true;}
 function interrupt(p){if(p.cast){p.cast=null;p.interrupted++;}}
 function finish(s,p,k){const a=baseSkillFor(p,k),b=target(s,p),t=s.t;if(!active(s,p)){p.interrupted++;return;}if(!inRange(s,p,k)){p.interrupted++;p.rangeFails++;log(s,p,'Цель вне радиуса: '+a.name);return;}if(k!=='channel'&&!spendResource(p,a)){p.interrupted++;return;}if(k!=='channel'){p.cd[k]=round(t+a.cd);p.skillDamage[k].uses++;}p.completed++;if(p.v==='new'&&a.gen)p.mana=cl(p.mana+a.gen,0,5);
   switch(k){case'harmony':log(s,p,'Гармония стихий · Огонь 5 / Лёд 5 / Молнии 5');break;case'icebolt':case'lightningbolt':case'weak':hit(s,p,k,a.base);break;case'heavy':hit(s,p,k,a.base*consume(s,p,k));break;case'instant':hit(s,p,k,a.base*consume(s,p,k));if(active(s,p)&&!R.oldMage(p)){b.weakUntil[p.archetype]=Math.max(b.weakUntil[p.archetype],round(t+8));log(s,p,baseSkillFor(p,'debuff').name+' · 8 с');}break;case'mobility':{const before=s.distance;s.distance=p.archetype==='physical'?SPACE.min:cl(s.distance+SPACE.blink,SPACE.min,SPACE.max);setMotion(s,p,0);if(p.archetype==='physical'){b.knockdownUntil=round(t+2);visual(s,b,k,'Контроль','defense',p);b.stunned=Math.max(b.stunned,b.knockdownUntil);setMotion(s,b,0);if(b.cast){interrupt(b);p.interrupts++;log(s,b,'Каст прерван разбегом');}log(s,b,'Сбит с ног · 2 с');}p.mobilityUses++;log(s,p,a.name+' · '+before.toFixed(1)+' → '+s.distance.toFixed(1)+' м');break;}case'dot':b.dot={next:round(t+a.interval),end:round(t+a.dur),k};visual(s,b,k,'', 'effect',p);log(s,p,skillFor(p,k).name+' наложено');gain(s,p,p.archetype==='magic'?'power':'flow');break;case'channel':gain(s,p,'defense');break;
   case'control':{const dur=cl(a.dur*(1+p.p.control*.005)/(1+b.p.will*.005),.5,5);b.stunned=round(t+dur);visual(s,b,k,'Контроль','defense',p);setMotion(s,b,0);if(b.cast){interrupt(b);p.interrupts++;log(s,b,'Каст прерван');}log(s,p,'Контроль · '+dur.toFixed(1)+' с');if(p.archetype==='physical')gain(s,p,'power',2);break;}
   case'freecast':visual(s,p,k,'','effect');p.freecastUntil=round(t+a.dur);log(s,p,'Тёмная магия · 12 с · скорость +15%');break;case'buff':visual(s,p,k,'','effect');p.buff=round(t+a.dur);log(s,p,'Усиление');if(p.archetype==='magic')gain(s,p,'flow');break;case'debuff':b.weakUntil[p.archetype]=Math.max(b.weakUntil[p.archetype],round(t+a.dur));visual(s,b,k,'Уязвимость','defense',p);log(s,p,a.name);break;case'guard':visual(s,p,k,'','effect');p.guard=round(t+a.dur);log(s,p,'Барьер');if(p.archetype==='physical')gain(s,p,'defense');break;case'shield':visual(s,p,k,'','effect');p.shieldUntil=round(t+a.dur);if(p.archetype==='magic'){p.mirrors=4;p.shield=0;log(s,p,'Отражения · 4 заряда');}else{p.shield=p.maxHp*.15*consume(s,p,k);log(s,p,'Щит');}break;
   case'heal':log(s,p,'Исцеление · '+Math.round(heal(s,p,a.base*consume(s,p,k))));break;case'cleanse':visual(s,p,k,'','effect');p.dot=null;p.stunned=0;p.knockdownUntil=0;log(s,p,'Очищение');if(p.archetype==='magic')gain(s,p,'defense');break;case'dispel':b.buff=0;visual(s,b,k,'Рассеивание','defense',p);log(s,p,'Усиление противника снято');break;case'restore':visual(s,p,k,'','effect');p.mana=cl(p.mana+(p.v==='old'?p.maxMana*.35:3),0,p.maxMana);log(s,p,'Ресурс восстановлен');break;}
 }
 function use(s,p,k){if(!available(s,p,k))return false;if(k==='move'||k==='retreat'){const d=k==='move'?-1:1;p.queued=null;const ok=setMotion(s,p,p.motion===d?0:d);return ok;}const a=baseSkillFor(p,k);p.actions++;if(!a.off)p.ready=round(s.t+p.gcd);p.queued=null;if(a.cast){p.cast={k,start:s.t,end:round(s.t+a.cast),next:round(s.t+1),paid:false};log(s,p,'Каст: '+skillFor(p,k).name);}else finish(s,p,k);return true;}
 // A mage only retreats when the melee opponent cannot immediately follow.
 // At equal running speed, continuous retreat would never create new distance.
 function chargeThreat(s,p,b){return b.archetype==='physical'&&b.stunned<=s.t&&s.distance>SPACE.melee&&s.distance<=SPACE.charge&&walkTime(s,b)>SPACE.walkThreshold+1e-7&&(b.cd.mobility||0)<=s.t+1e-7&&b.ready<=s.t+1e-7&&!b.cast&&b.mana>=resourceCost(b,baseSkillFor(b,'mobility'));}
 function autoMotion(s,p){const b=target(s,p),reach=p.archetype==='physical'?SPACE.melee:SPACE.magic-3;
 if(p.archetype==='magic'&&p.freecastUntil>s.t&&b.archetype==='physical'){const safe=SPACE.magic-3;if(s.distance<safe)return 1;if(s.distance>SPACE.magic-1)return -1;return 0;}
 if(p.archetype==='magic'&&b.archetype==='physical'&&(!p.cast||p.freecastUntil>s.t)&&s.distance<12.5&&(b.stunned>s.t+.2||b.v==='old'&&b.archetype==='magic'&&b.cast&&b.cast.end>s.t+.2))return 1;
 return s.distance>reach?-1:0;
 }
 function ai(s,p){const b=target(s,p),t=s.t,list=[];if(p.stunned>t)list.push('cleanse');if(p.archetype==='physical'&&s.distance>SPACE.melee&&s.distance<=SPACE.charge&&walkTime(s,p)>SPACE.walkThreshold+1e-7||p.archetype==='magic'&&b.archetype==='physical'&&(s.distance<=SPACE.melee||chargeThreat(s,p,b)))list.push('mobility');const interruptRisk=(b.cd.control||0)<=t+2&&inRange(s,b,'control')&&b.stunned<=t||chargeThreat(s,p,b);if(p.archetype==='magic'&&b.archetype==='physical'&&s.distance<=SPACE.melee&&b.stunned<=t&&!available(s,p,'mobility'))list.push('control');if(b.cast&&['heavy','channel','heal','restore'].includes(b.cast.k))list.push('control');if(b.cast&&['heavy','channel'].includes(b.cast.k)&&b.cast.end-t<=1.5&&p.guard<=t){if(p.archetype==='magic'&&!(p.mirrors>0&&p.shieldUntil>t))list.push('shield');list.push('guard','shield');}if(b.buff>t)list.push('dispel');if(p.hp/p.maxHp<.48)list.push('heal','shield');if(p.dot&&p.hp/p.maxHp<.7)list.push('cleanse');if(p.v==='old'&&p.mana/p.maxMana<.27||p.v==='new'&&p.mana<=1)list.push('restore');if(R.oldMage(p))list.push('harmony');const superReady=(p.cd.instant||0)<=t+1e-7,superSoon=(p.cd.instant||0)<=t+2*p.gcd+1e-7,mark=b.weakUntil[p.archetype],heavyInWindow=mark>t+baseSkillFor(p,'heavy').cast+1e-7;const reserve=p.v==='new'&&superSoon&&p.mana<4;const powerReady=!p.talents||stackCount(p,'power',t)>=3;if(p.v==='new'&&powerReady&&superReady&&p.mana>=4&&b.guard<=t)list.push('instant');if(powerReady&&heavyInWindow&&!superReady&&b.guard<=t)list.push('heavy');if(p.talents){const power=stackCount(p,'power',t),flow=stackCount(p,'flow',t);if(power>=3&&p.buff<=t&&b.guard<=t)list.push('buff');if(power>=3&&b.weakUntil[p.archetype]<=t&&b.guard<=t)list.push('debuff');if(power>=3){if(interruptRisk||p.moving)list.push('instant');list.push('heavy','instant');}if(flow>=2)list.push('channel');if(p.archetype==='physical'&&power<2)list.push('control');if(p.archetype==='magic'&&power<3||p.archetype==='physical'&&flow<2)list.push('dot');if(p.archetype==='magic'&&flow<2)list.push('buff');if(power<3)list.push('weak');list.push('debuff','dot','buff','weak');}else{if(b.weakUntil[p.archetype]<=t)list.push('debuff');if(!b.dot)list.push('dot');const prepared=p.v==='old'?p.mana>=resourceCost(p,skills.buff)+resourceCost(p,skills.heavy):p.mana>=3;if(b.guard<=t){if(p.buff<=t&&prepared&&((p.cd.heavy||0)<=t+p.gcd||(p.cd.channel||0)<=t+p.gcd))list.push('buff');if(interruptRisk||p.moving)list.push('instant');list.push('heavy','instant','channel');}list.push('weak','heavy','instant','channel');}if(R.oldMage(p)){list.push('icebolt','lightningbolt');}for(const k of list){if(k==='debuff'&&R.oldMage(p)&&p.classResource.elements.fire<2)continue;if(reserve&&(k==='heavy'||k==='channel'))continue;if(p.v==='new'&&superReady&&p.mana>=4&&powerReady&&b.guard<=t&&k==='heavy'&&available(s,p,'instant'))continue;if(use(s,p,k))break;}}
 function step(s){if(s.done)return;s.t=round(s.t+DT);const t=s.t,order=Math.round(t*10)%2?['a','b']:['b','a'];for(const p of Object.values(s.players)){if(!active(s,p))continue;R.tick(p,t,msg=>log(s,p,msg));if(p.shieldUntil<=t)p.mirrors=0;if(p.v==='old'&&p.archetype==='magic'&&p.moving&&p.freecastUntil<=t&&p.cast){p.cancelledCasts++;interrupt(p);log(s,p,'Каст отменён: действие тёмной магии закончилось');}if(p.stunned>t){setMotion(s,p,0);continue;}if(p.auto){if(!tactical(p)||window.CombatAI.freecast(s,p,tacticalApi))use(s,p,'freecast');setMotion(s,p,tactical(p)?window.CombatAI.motion(s,p,tacticalApi):autoMotion(s,p));}if(p.moving)p.moveTime=round(p.moveTime+DT);}s.distance=round(cl(s.distance+Object.values(s.players).reduce((n,p)=>n+(p.stunned>t?0:p.motion)*moveSpeed(s,p)*DT,0),SPACE.min,SPACE.max));
   for(const slot of order){const p=s.players[slot];if(!active(s,p))continue;p.mana=cl(p.mana+p.regen*DT,0,p.maxMana);if(p.stunned>t)p.controlTime=round(p.controlTime+DT);const c=p.cast;if(c){if(c.k==='channel'&&c.next<=t+1e-7&&c.next<=c.end+1e-7){if(!inRange(s,p,c.k)){interrupt(p);p.rangeFails++;log(s,p,'Канал прерван: цель вне радиуса');continue;}if(!c.paid){if(!spendResource(p,baseSkillFor(p,'channel'))){interrupt(p);continue;}c.paid=true;p.cd.channel=round(t+baseSkillFor(p,'channel').cd);p.skillDamage.channel.uses++;c.factor=consume(s,p,'channel');}hit(s,p,'channel',skills.channel.base*(c.factor??1));c.next=round(c.next+1);}if(c.end<=t+1e-7){p.cast=null;finish(s,p,c.k);}}}
   for(const slot of order){const b=s.players[slot],d=b.dot;if(!d||!active(s,b))continue;if(d.next<=t+1e-7&&d.next<=d.end+1e-7){hit(s,target(s,b),d.k,skills[d.k].base);d.next=round(d.next+skills[d.k].interval);}if(d.next>d.end+1e-7)b.dot=null;}
   for(const slot of order){const p=s.players[slot];if(!active(s,p))continue;if(p.queued&&available(s,p,p.queued))use(s,p,p.queued);else if(p.auto)act(s,p);}
   if(t>=LIMIT||sides.some(k=>s.players[k].hp<=0)){s.done=true;s.winner=s.players.a.hp<=0?'b':s.players.b.hp<=0?'a':null;for(const p of Object.values(s.players))p.end=t;}
   if(s.done)for(const p of Object.values(s.players))interrupt(p);
   if(Math.round(t*10)%10===0||s.done)s.history.push([t,s.players.a.hp,s.players.b.hp]);
 }
 const tacticalApi={skills,skillFor:baseSkillFor,resourceCost,available,use,step,talentFactor,rangeFor,walkTime,SPACE};
 function tactical(p){return p.aiMode!=='baseline'&&!!window.CombatAI;}
 function act(s,p){if((p.aiHoldUntil||0)>s.t+1e-7)return;if(s.forecast||!tactical(p))ai(s,p);else window.CombatAI.decide(s,p,tacticalApi);}
 return {defs,skills,preset,adjust,create,step,use,available,active,statGroup,resourceCost,skillFor,dodgeChance,magicReduction,magicReflection,talents,talentRules,talentRuleFor,stackCount,talentFactor,SPACE,rangeFor,inRange,walkTime,BUDGET,DT,LIMIT,sum};
})();
