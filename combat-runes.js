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
