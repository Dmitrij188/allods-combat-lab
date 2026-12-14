/* Adventure interface: deterministic illustrated terrain, click-to-walk and combat. */
(()=>{
'use strict';
const D=window.WorldData,G=window.WorldGame,$=id=>document.getElementById(id);
const canvas=$('map'),ctx=canvas.getContext('2d'),T=24;
let g=G.load(),tab='character',route=[],target=null,combat=null,battleTimer=null,dialogNPC=null,walking=0;
const fmt=n=>Math.round(n).toLocaleString('ru-RU'),esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const heroIcon=h=>h.archetype==='magic'?'✦':'⚔';
const enemyIcon=e=>({wolf:'🐺',boar:'🐗',boss:e.id==='hydra'?'🐉':e.id==='golem'?'🗿':'🐺',bandit:'⚔',spider:'🕷',lizard:'🦎',duel:'⚔'}[e.kind]||'⚔');
const bar=(kind,part,label)=>'<div class="bar '+kind+'"><i style="width:'+Math.max(0,Math.min(100,part*100))+'%"></i><span>'+esc(label)+'</span></div>';
const near=o=>Math.abs(g.x-o.x)+Math.abs(g.y-o.y)<=1;
const statText=i=>Object.entries(i.stats||{}).map(([k,v])=>esc(window.PvpLab.defs.old[k]?.[0]||k)+' +'+v).join(' · ');
const itemText=id=>'<b class="'+D.items[id].rarity+'">'+esc(D.items[id].name)+'</b><small>'+statText(D.items[id])+'</small>';
const btn=(action,id,label,disabled=false)=>'<button data-action="'+action+'" data-id="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
function save(){G.save(g);}
function renderHero(){
 const h=G.hero(g);$('hero-avatar').textContent=heroIcon(h);$('hero-avatar').style.color=h.color;$('hero-name').textContent=h.name;$('hero-level').textContent=h.title+' · уровень '+g.level;$('gold').textContent='◈ '+g.gold;
 $('world-vitals').innerHTML=bar('hp',g.hp,'Здоровье '+fmt(G.maxHP(g)*g.hp)+' / '+fmt(G.maxHP(g)))+bar(h.archetype==='magic'?'mana':'energy',g.mana,(h.archetype==='magic'?'Мана ':'Энергия ')+fmt(G.maxMana(g)*g.mana)+' / '+fmt(G.maxMana(g)))+bar('xp',g.xp/G.required(g.level),g.level===G.maxLevel?'Максимальный уровень':'Опыт '+g.xp+' / '+G.required(g.level));
 $('position').textContent='Координаты '+g.x+' · '+g.y;
 $('journal').innerHTML=g.log.map(x=>'<div>'+esc(x)+'</div>').join('');
 let html='';
 if(tab==='character'){
 html='<div class="equipment">'+G.slots.map(slot=>'<div class="gear"><small>'+G.slotNames[slot]+'</small>'+(g.gear[slot]?itemText(g.gear[slot])+btn('unequip',slot,'Снять'):'—')+'</div>').join('')+'</div><h3>Характеристики 1.0–4.0</h3><div class="statlist">'+Object.entries(G.stats(g)).map(([k,v])=>'<div><span>'+esc(window.PvpLab.defs.old[k][0])+'</span><b>'+v+'</b></div>').join('')+'</div>';
 }else if(tab==='bag'){
 html=Object.entries(g.inventory).map(([id,n])=>{const i=D.items[id];return '<div class="item">'+itemText(id)+'<small>Количество: '+n+(i.level?' · уровень '+i.level:'')+'</small>'+(i.slot?btn('equip',id,'Надеть',g.level<(i.level||1)||i.archetype&&i.archetype!==h.archetype):i.consumable?btn('potion',id,'Выпить',g.hp>=1):'')+'</div>';}).join('')||'<p>Сумка пуста.</p>';
 }else{
 html=Object.entries(g.quests).map(([id,s])=>{const q=D.quests[id];return '<div class="quest"><b>'+esc(q.name)+'</b><small>'+esc(q.text)+'</small><small>'+ (s.done?'Завершено':s.progress+' / '+q.count+(s.progress>=q.count?' · Вернись к заказчику':''))+'</small></div>';}).join('')||'<p>Поговори с персонажем, отмеченным знаком !.</p>';
 }
 $('side-content').innerHTML=html;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
}
function hash(x,y){return ((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>0)%1000/1000;}
function tree(x,y,s){ctx.fillStyle='#182f24';ctx.fillRect(x-1,y+4,3,7);ctx.fillStyle='#2d5640';ctx.beginPath();ctx.arc(x,y-2,s,0,Math.PI*2);ctx.fill();ctx.fillStyle='#456b45';ctx.beginPath();ctx.arc(x-2,y-5,s*.66,0,Math.PI*2);ctx.fill();}
function house(x,y,s=1){ctx.fillStyle='#342e29';ctx.fillRect(x-8*s,y-1*s,16*s,11*s);ctx.fillStyle='#b49b77';ctx.fillRect(x-7*s,y,14*s,9*s);ctx.fillStyle='#754737';ctx.beginPath();ctx.moveTo(x-10*s,y);ctx.lineTo(x,y-10*s);ctx.lineTo(x+10*s,y);ctx.closePath();ctx.fill();ctx.fillStyle='#46362d';ctx.fillRect(x-2*s,y+4*s,4*s,5*s);ctx.fillStyle='#e2c47a';ctx.fillRect(x+4*s,y+2*s,2*s,3*s);}
function label(text,x,y,color='#f7e9c9',size=11){ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#14241edd';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);}
const ground=document.createElement('canvas');ground.width=canvas.width;ground.height=canvas.height;
function makeGround(){
 for(let y=0;y<D.H;y++)for(let x=0;x<D.W;x++){
  const t=D.terrain(x,y),r=hash(x,y),px=x*T,py=y*T;
  const colors={grass:['#55774b','#5b7c50','#527449'],forest:['#355d3d','#36583b','#3d6241'],marsh:['#4b6657','#506c58','#526f5c'],stone:['#777d70','#85877a','#6e796c'],water:['#326d89','#397b95','#2e667f'],road:['#a68e66','#a9956d','#9c885f'],bridge:['#a18457','#957b50','#aa8a5a']};
  const cs=colors[t]||colors.grass;ctx.fillStyle=cs[Math.floor(r*3)];ctx.fillRect(px,py,T,T);
  if(t==='water'){ctx.strokeStyle='#74b4c955';ctx.beginPath();ctx.moveTo(px+3,py+5+r*9);ctx.quadraticCurveTo(px+9,py+2+r*9,px+19,py+5+r*9);ctx.stroke();}
  if(t==='bridge'){ctx.strokeStyle='#59452e99';for(let j=3;j<T;j+=6){ctx.beginPath();ctx.moveTo(px+j,py);ctx.lineTo(px+j,py+T);ctx.stroke();}}
  if(t==='forest'&&r>.12)tree(px+T/2,py+T/2,7+r*3);
  if(t==='grass'&&r>.55){ctx.fillStyle='#adc27d77';ctx.fillRect(px+4+r*8,py+5,2,2);ctx.fillRect(px+14,py+17,2,2);}
  if(t==='marsh'&&r>.4){ctx.fillStyle='#294e4b66';ctx.beginPath();ctx.ellipse(px+T/2,py+T/2,8,4,0,0,Math.PI*2);ctx.fill();}
  if(t==='stone'&&r>.5){ctx.fillStyle='#4f5852';ctx.fillRect(px+7,py+9,10,7);}
 }
 for(const p of D.places){
  const x=(p.x+.5)*T,y=(p.y+.5)*T;
  if(p.type==='city'){ctx.fillStyle='#968f77';ctx.fillRect(x-46,y-32,92,64);ctx.strokeStyle='#464c48';ctx.lineWidth=5;ctx.strokeRect(x-46,y-32,92,64);for(const [dx,dy] of [[-25,-17],[0,-17],[25,-17],[-25,12],[25,12]])house(x+dx,y+dy,1.05);ctx.fillStyle='#777b75';ctx.fillRect(x-7,y+6,14,18);}
  if(p.type==='village'){for(const [dx,dy] of [[-17,-14],[17,-12],[-19,15],[17,15]])house(x+dx,y+dy,.9);}
  if(p.type==='ruins'){ctx.strokeStyle='#444f49';ctx.lineWidth=5;ctx.strokeRect(x-25,y-22,50,44);ctx.fillStyle='#9da297';ctx.fillRect(x-20,y-12,9,25);ctx.fillRect(x+10,y-20,9,25);}
  label(p.name,x,y-36,p.type==='city'?'#ffde91':'#eee7c6',p.type==='city'?14:12);
 }
 ground.getContext('2d').drawImage(canvas,0,0);
}
function marker(o,color,symbol,name){
 const x=(o.x+.5)*T,y=(o.y+.5)*T;ctx.fillStyle='#0a171bc9';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle=color;ctx.font='14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbol,x,y+1);if(name)label(name,x,y+16,color,9);
}
function draw(){
 if(!g)return;ctx.drawImage(ground,0,0);
 if(route.length){ctx.strokeStyle='#f0d99caa';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo((g.x+.5)*T,(g.y+.5)*T);for(const p of route)ctx.lineTo((p.x+.5)*T,(p.y+.5)*T);ctx.stroke();ctx.setLineDash([]);}
 for(const n of D.npcs){let symbol=n.type==='quest'?'!':n.type==='shop'?'◈':n.type==='delivery'?'✉':'✚';if(n.type==='quest'&&g.quests[n.quest]?.done)symbol='·';else if(n.type==='quest'&&g.quests[n.quest]?.progress>=D.quests[n.quest].count)symbol='?';marker(n,n.type==='quest'?'#f3d16f':n.type==='shop'?'#8fdbcb':'#b2d8ab',symbol);}
 for(const n of D.nodes)if(G.alive(g,n))marker(n,'#b7df8b','✿');
 for(const e of D.enemies)if(G.alive(g,e))marker(e,e.kind==='boss'?'#edb177':e.kind==='duel'?'#b9b1e8':'#e9958f',e.kind==='boss'?'♛':enemyIcon(e),e.kind==='boss'?e.name:'');
 const x=(g.x+.5)*T,y=(g.y+.5)*T;ctx.fillStyle='#f9edb7';ctx.strokeStyle='#23343c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+9,y);ctx.lineTo(x,y+12);ctx.lineTo(x-9,y);ctx.closePath();ctx.fill();ctx.stroke();label(G.hero(g).name,x,y-19,'#fff6d2',11);
}
function center(){if(!g)return;const s=$('map-scroll'),r=canvas.getBoundingClientRect();s.scrollLeft=(g.x+.5)*r.width/D.W-s.clientWidth/2;s.scrollTop=(g.y+.5)*r.height/D.H-s.clientHeight/2;}
function stopWalk(){route=[];target=null;if(walking){clearInterval(walking);walking=0;}draw();}
function walk(to,obj=null){
 if(!g||combat||!$('dialog').hidden)return;
 stopWalk();
 if(obj&&near(obj)){interact(obj);return;}
 let dest=to;
 if(obj){const around=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:obj.x+dx,y:obj.y+dy})).filter(p=>D.passable(p.x,p.y));const options=around.map(p=>({p,steps:D.pathfind(g,p)})).filter(a=>a.steps.length||a.p.x===g.x&&a.p.y===g.y).sort((a,b)=>a.steps.length-b.steps.length);if(!options.length)return;dest=options[0].p;}
 route=D.pathfind(g,dest);target=obj;
 if(!route.length){if(obj&&near(obj))interact(obj);else if(!D.passable(dest.x,dest.y))G.log(g,'Здесь пройти нельзя. Найди мост.');renderHero();draw();return;}
 draw();walking=setInterval(()=>{if(!route.length){const o=target;stopWalk();save();if(o&&near(o))interact(o);return;}
 const p=route.shift();g.x=p.x;g.y=p.y;g.mana=Math.min(1,g.mana+.012);$('position').textContent='Координаты '+g.x+' · '+g.y;draw();center();if(!route.length){renderHero();save();}},115);
}
function showDialog(title,html){$('dialog-title').textContent=title;$('dialog-content').innerHTML=html;$('dialog').hidden=false;}
function closeDialog(){dialogNPC=null;$('dialog').hidden=true;}
function interact(o){
 if(!near(o))return;stopWalk();dialogNPC=o;
 if(o.type==='quest'){const q=D.quests[o.quest],s=g.quests[o.quest];showDialog(o.name,'<h3>'+esc(q.name)+'</h3><p>'+esc(q.text)+'</p><p>Награда: '+q.xp+' опыта · '+q.gold+' золота · '+esc(D.items[q.item].name)+'</p>'+(s?.done?'Задание выполнено.':s?'<p>Прогресс '+s.progress+' / '+q.count+'</p>'+btn('turnin',o.quest,'Получить награду',s.progress<q.count):btn('accept',o.quest,'Принять задание')));}
 else if(o.type==='shop'){showDialog(o.name,'<p>Твоё золото: '+g.gold+'</p><div class="shop-grid">'+o.stock.map(id=>'<div class="item">'+itemText(id)+'<small>'+D.items[id].price+' золота'+(D.items[id].level?' · уровень '+D.items[id].level:'')+'</small>'+btn('buy',id,'Купить',g.gold<D.items[id].price)+'</div>').join('')+'</div><h3>Продать из сумки</h3>'+Object.entries(g.inventory).map(([id,n])=>'<div class="item">'+itemText(id)+'<small>'+n+' шт. · '+Math.floor(D.items[id].price/2)+' золота</small>'+btn('sell',id,'Продать')+'</div>').join(''));}
 else if(o.type==='gather'){if(G.alive(g,o)){G.gather(g,o);renderHero();draw();save();}dialogNPC=null;}
 else if(o.type==='delivery')showDialog(o.name,g.quests.delivery&&!g.quests.delivery.done?'<p>Письмо от посыльного Тима? Отлично.</p>'+btn('deliver',o.id,'Передать письмо'):'<p>Приветствую путника!</p>');
 else if(o.type==='heal')showDialog(o.name,'<p>Полностью восстановить здоровье и ресурсы за 8 золота.</p>'+btn('heal',o.id,'Восстановиться',g.gold<8));
 else if(G.alive(g,o))showDialog(o.name,'<p>Уровень '+o.level+' · '+(o.kind==='duel'?'Дуэль с AI-персонажем':o.kind==='boss'?'Босс':'Монстр')+'</p><p>Награда: '+o.xp+' опыта · '+o.gold+' золота</p>'+btn('fight',o.id,'Вступить в бой'));
}
function beginBattle(e){
 if(!near(e)||!G.alive(g,e)||combat)return;closeDialog();stopWalk();
 combat=G.combat(g,e,false);$('battle-auto').checked=false;$('battle-speed').value='1';$('battle-return').hidden=true;$('battle-flee').hidden=false;$('battle-title').textContent=G.hero(g).name+' против '+e.name;$('combat').hidden=false;
 const p=combat.p,E=combat.E;const keys=Object.keys(E.skills).filter(k=>window.CombatResources.visible(p,k)&&(k!=='freecast'||p.archetype==='magic'));
 $('battle-skills').innerHTML=keys.map(k=>{const a=E.skillFor(p,k);return '<button class="skill-button" data-skill="'+k+'" title="'+esc(a.desc)+'"><span data-icon="'+k+'"></span><span class="cooldown"></span><span>'+esc(a.name)+'</span><small>'+E.resourceCost(p,a)+' '+(p.energy?'эн.':'маны')+(window.CombatResources.short(a)?' · '+esc(window.CombatResources.short(a)):'')+'</small></button>';}).join('');
 for(const k of keys)window.SkillIcons.set(document.querySelector('[data-icon="'+k+'"]'),p,k,E.skillFor(p,k).icon);
 renderBattle();battleTimer=setInterval(()=>{if(!combat||combat.s.done)return;for(let i=0;i<Number($('battle-speed').value)&&!combat.s.done;i++)combat.E.step(combat.s);renderBattle();if(combat.s.done){clearInterval(battleTimer);battleTimer=null;const result=G.finish(g,combat);$('battle-title').textContent=result==='win'?'Победа!':result==='loss'?'Поражение':'Ничья';$('battle-return').hidden=false;$('battle-flee').hidden=true;renderHero();}},100);
}
function renderBattle(){
 const {s,p,b,e,E,duel}=combat;
 $('battle-time').textContent=s.t.toFixed(1)+' с';$('distance').textContent=duel?s.distance.toFixed(1)+' м':'PvE';
 const h=G.hero(g);$('battle-hero').innerHTML='<div class="combat-portrait" style="color:'+h.color+'">'+heroIcon(h)+'</div><h3>'+esc(h.name)+'</h3>'+bar('hp',p.hp/p.maxHp,fmt(p.hp)+' / '+fmt(p.maxHp))+bar(p.energy?'energy':'mana',p.mana/p.maxMana,fmt(p.mana)+' / '+fmt(p.maxMana));
 $('battle-enemy').innerHTML='<div class="combat-portrait">'+enemyIcon(e)+'</div><h3>'+esc(e.name)+'</h3>'+bar('hp',b.hp/b.maxHp,fmt(b.hp)+' / '+fmt(b.maxHp))+(duel?bar(b.energy?'energy':'mana',b.mana/b.maxMana,fmt(b.mana)+' / '+fmt(b.maxMana)):'');
 window.CombatResources.render($('battle-resources'),p,s.t);
 $('battle-cast').textContent=(p.cast?'Каст: '+E.skillFor(p,p.cast.k).name+' · '+Math.max(0,p.cast.end-s.t).toFixed(1)+' с':p.stunned>s.t?'Контроль':p.moving?'В движении':'Готов')+' | '+(b.cast?'Противник: '+(duel?E.skillFor(b,b.cast.k).name:b.cast.kind==='aoe'?'Атака по площади — двигайся!':'Сокрушительный удар')+' · '+Math.max(0,b.cast.end-s.t).toFixed(1)+' с':'');
 for(const el of document.querySelectorAll('[data-skill]')){const k=el.dataset.skill,cd=Math.max(0,(p.cd[k]||0)-s.t);el.disabled=s.done||!E.available(s,p,k);el.querySelector('.cooldown').textContent=cd>0?Math.ceil(cd):'';}
 $('battle-log').textContent=(p.log||[]).slice(0,12).map(x=>typeof x==='string'?x:Array.isArray(x)?x.join(' '):JSON.stringify(x)).join(' · ');
}
function returnWorld(){if(battleTimer)clearInterval(battleTimer);battleTimer=null;combat=null;$('combat').hidden=true;renderHero();draw();center();save();}
function start(id){g=id?G.newGame(id):g;tab='character';$('chooser').hidden=true;$('game').hidden=false;renderHero();draw();center();save();}
$('hero-choices').innerHTML=D.heroes.map(h=>'<button class="hero-choice" data-hero="'+h.id+'"><span class="crest" style="color:'+h.color+'">'+heroIcon(h)+'</span><b>'+h.name+'</b>'+h.title+'<small>'+h.desc+'</small></button>').join('');
$('continue').hidden=!g;$('continue').onclick=()=>start(null);
$('hero-choices').onclick=e=>{const h=e.target.closest('[data-hero]');if(h&&(!g||confirm('Начать заново? Предыдущее приключение будет заменено.')))start(h.dataset.hero);};
$('restart').onclick=()=>{if(combat)return;if(confirm('Начать новую игру? Текущее сохранение будет удалено.')){stopWalk();G.clear();g=null;$('continue').hidden=true;$('game').hidden=true;$('chooser').hidden=false;}};
$('close-dialog').onclick=closeDialog;$('center').onclick=center;
canvas.addEventListener('click',e=>{if(!g)return;const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*D.W/r.width),y=Math.floor((e.clientY-r.top)*D.H/r.height);const o=[...D.npcs,...D.nodes.filter(e=>G.alive(g,e)),...D.enemies.filter(e=>G.alive(g,e))].find(o=>o.x===x&&o.y===y);walk({x,y},o||null);});
document.addEventListener('keydown',e=>{if(!g||combat||!$('dialog').hidden||!$('chooser').hidden||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;const dirs={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};const p=dirs[e.key];if(p){e.preventDefault();walk({x:g.x+p[0],y:g.y+p[1]});}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.tab&&g){tab=b.dataset.tab;renderHero();}if(b.dataset.dir&&g){const [x,y]=b.dataset.dir.split(',').map(Number);walk({x:g.x+x,y:g.y+y});}
 if(b.dataset.skill&&combat&&!combat.s.done){combat.E.use(combat.s,combat.p,b.dataset.skill);renderBattle();return;}
 const a=b.dataset.action,id=b.dataset.id;if(!a||!g||combat)return;const npc=dialogNPC;
 if(a==='fight'){const enemy=D.enemies.find(x=>x.id===id);if(enemy)beginBattle(enemy);return;}
 if(a==='equip')G.equip(g,id);else if(a==='unequip')G.unequip(g,id);else if(a==='potion')G.potion(g);else if(a==='buy'&&npc?.type==='shop'&&npc.stock.includes(id))G.buy(g,id);else if(a==='sell'&&npc?.type==='shop')G.sell(g,id);else if(a==='heal'&&npc?.type==='heal')G.heal(g);else if(a==='deliver'&&npc?.type==='delivery')G.deliver(g,npc);else if(a==='accept'&&npc?.quest===id)G.accept(g,id);else if(a==='turnin'&&npc?.quest===id)G.turnIn(g,id);
 renderHero();draw();save();if(npc&&near(npc))interact(npc);
});
$('battle-auto').onchange=()=>{if(combat)combat.p.auto=$('battle-auto').checked;};
$('battle-flee').onclick=()=>{if(!combat||combat.s.done)return;if(!confirm('Отступить? Текущее здоровье и ресурсы сохранятся.'))return;g.hp=Math.max(.01,combat.p.hp/combat.p.maxHp);g.mana=combat.p.mana/combat.p.maxMana;G.log(g,'Ты отступил от '+combat.e.name);returnWorld();};
$('battle-return').onclick=returnWorld;
makeGround();if(g)start(null);setInterval(()=>{if(g&&!combat)draw();},1000);
})();