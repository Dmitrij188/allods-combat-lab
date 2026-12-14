/* Class resources, always active in the old ruleset. Initial balance values. */
window.CombatResources=(function(){
'use strict';
const elements=['fire','ice','lightning'],labels={fire:'Огонь',ice:'Лёд',lightning:'Молнии'},genitive={fire:'огня',ice:'льда',lightning:'молний'};
const warrior={weak:{energyCost:12,advGain:15},heavy:{energyCost:38,advGain:30},dot:{energyCost:26,advGain:10},mobility:{energyCost:10,advGain:15},instant:{energyCost:20,advCost:60},channel:{energyCost:15,advCost:40},control:{energyCost:10,advCost:20},guard:{energyCost:10,advCost:25}};
const mage={
 weak:{name:'Огненная стрела',element:'fire',cast:1.5,base:5100,cost:300,desc:'Маг выпускает огненную стрелу, нанося 5 100 ед. базового магического урона.'},
 icebolt:{name:'Ледяная стрела',element:'ice',cast:2,base:6200,cost:400,desc:'Маг выпускает ледяную стрелу, нанося 6 200 ед. базового магического урона.'},
 lightningbolt:{name:'Удар молнии',element:'lightning',cast:1,base:4400,cost:250,desc:'Маг поражает противника молнией, нанося 4 400 ед. базового магического урона.'},
 heavy:{name:'Огненный удар',element:'fire',elementCost:2,cast:0,base:14500,desc:'Маг высвобождает силу огня, нанося 14 500 ед. базового магического урона. Эффект «Магическая уязвимость» увеличивает этот урон на 25%.'},
 instant:{name:'Ледяная комета',element:'ice',elementCost:2,cast:0,base:19575,desc:'Маг обрушивает ледяную комету, нанося 19 575 ед. базового магического урона.'},
 channel:{name:'Шаровые молнии',element:'lightning',elementCost:2,cast:3,base:4200,desc:'Маг направляет в противника шаровые молнии, нанося 4 200 ед. базового магического урона каждую секунду в течение 3 сек. Прерывание отменяет оставшиеся тики.'},
 dot:{name:'Горение',element:'fire',desc:'Маг охватывает цель пламенем, нанося 2 200 ед. базового магического урона каждые 2 сек. в течение 10 сек.'},
 debuff:{desc:'Маг ослабляет защиту цели на 8 сек., увеличивая урон «Огненного удара» на 25%.'}
};
const oldMage=p=>p.v==='old'&&p.archetype==='magic';
function visible(p,k){return !['icebolt','lightningbolt','harmony'].includes(k)||oldMage(p);}
function decorate(p,k,a){return p.v!=='old'?a:{...a,...(oldMage(p)?mage[k]:warrior[k])};}
function random(r){r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;return r.seed/4294967296;}
function cycle(r){for(const e of elements){const n=r.elements[e]+2+Math.floor(random(r)*2);r.elements[e]=n>5?0:n;}}
function initial(v,archetype,seed){if(v!=='old')return null;if(archetype==='physical')return {adv:0};const r={elements:{fire:0,ice:0,lightning:0},next:30,seed:(seed^0x9e3779b9)>>>0};cycle(r);return r;}
function tick(p,t,log){const r=p.classResource;if(!r?.elements)return;while(t+1e-7>=r.next){cycle(r);r.next+=30;if(log)log('Стихийный цикл · '+elements.map(e=>labels[e]+' '+r.elements[e]).join(' / '));}}
function can(p,a){const r=p.classResource;if(!r)return true;return (!a.advCost||r.adv>=a.advCost)&&(!a.elementCost||r.elements?.[a.element]>=a.elementCost)&&(!a.harmony||!!r.elements&&elements.every(e=>r.elements[e]<2));}
function apply(p,a){const r=p.classResource;if(!r)return;if(a.advCost)r.adv-=a.advCost;if(a.advGain)r.adv=Math.min(100,r.adv+a.advGain);if(a.elementCost)r.elements[a.element]-=a.elementCost;if(a.harmony)for(const e of elements)r.elements[e]=5;}
function short(a){return a.harmony?'До 5 каждой стихии':a.advGain?'+'+a.advGain+' БП':a.advCost?'−'+a.advCost+' БП':a.elementCost?'−'+a.elementCost+' '+genitive[a.element]:'';}
function describe(a){return a.harmony?' Доступно, когда запас каждой из трёх стихий меньше 2.':a.advGain?' Применение накапливает '+a.advGain+' ед. боевого преимущества.':a.advCost?' Требует и расходует '+a.advCost+' ед. боевого преимущества.':a.elementCost?' Требует и расходует '+a.elementCost+' ед. силы '+genitive[a.element]+'.':'';}
function clone(r,seed){return !r?null:r.elements?{...r,elements:{...r.elements},seed:seed>>>0}:{...r};}
function utility(p){const r=p.classResource;return !r?0:r.elements?Object.values(r.elements).reduce((n,x)=>n+x,0)*.8:r.adv*.06;}
function render(el,p,t){
 const r=p.classResource;el.hidden=!r;if(!r){el.replaceChildren();delete el.dataset.signature;return;}
 const time=r.elements?Math.max(0,Math.ceil(r.next-t)):0;
 const sig=r.elements?elements.map(e=>r.elements[e]).join(':')+':'+time:String(r.adv);
 if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 if(r.elements){
  el.innerHTML='<div class="element-strip">'+elements.map(e=>'<div class="element-meter '+e+'"><span>'+labels[e]+' <b>'+r.elements[e]+'/5</b></span><div class="element-pips">'+Array.from({length:5},(_,i)=>'<i'+(i<r.elements[e]?' class="filled"':'')+'></i>').join('')+'</div></div>').join('')+'</div><div class="cycle-label">Следующий стихийный цикл <b>'+time+' с</b></div>';
 }else{
  el.innerHTML='<div class="adv-label">Боевое преимущество <b>'+r.adv+'/100</b></div><div class="adv-track"><i style="width:'+r.adv+'%"></i></div>';
 }
}
return {initial,tick,visible,decorate,can,apply,short,describe,clone,utility,oldMage,elements,labels,render};
})();
