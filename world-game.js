/* Adventure state and combat adapter. No changes to the laboratory engines. */
window.WorldGame=(()=>{
'use strict';
const D=window.WorldData,P=window.PvpLab,B=window.BossLab;
const slots=['weapon','body','feet','ring'];
const slotNames={weapon:'Оружие',body:'Доспех',feet:'Обувь',ring:'Кольцо'};
const storage='allods-world-v1',maxLevel=10;
const clone=x=>JSON.parse(JSON.stringify(x));
const required=l=>100+80*(l-1);
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const find=(a,id)=>a.find(x=>x.id===id);
function add(g,id,n=1){if(!D.items[id])throw Error('Неизвестный предмет');g.inventory[id]=(g.inventory[id]||0)+n;}
function remove(g,id,n=1){if((g.inventory[id]||0)<n)return false;g.inventory[id]-=n;if(!g.inventory[id])delete g.inventory[id];return true;}
function log(g,t){g.log.unshift(t);g.log=g.log.slice(0,30);}
function newGame(id){
 const h=find(D.heroes,id);if(!h)throw Error('Неизвестный герой');
 const g={version:1,hero:id,level:1,xp:0,gold:80,x:7,y:21,hp:1,mana:1,inventory:{},gear:{},quests:{},kills:{},respawn:{},battles:0,log:[]};
 for(const item of h.gear)g.gear[D.items[item].slot]=item;
 add(g,'potion',3);log(g,'Добро пожаловать в Сосновку. Поговори со старостой Мироном.');return g;
}
function hero(g){return find(D.heroes,g.hero);}
function stats(g){
 const h=hero(g),base=P.preset('old',h.archetype),points={...base};
 for(const k of Object.keys(points))points[k]=Math.round(points[k]*(1+.075*(g.level-1)));
 for(const id of Object.values(g.gear)){const item=D.items[id];if(item)for(const [k,v] of Object.entries(item.stats||{}))if(k in points)points[k]+=v;}
 return points;
}
function maxHP(g){return 60000+400*stats(g).hp;}
function maxMana(g){return hero(g).archetype==='physical'?100:5000+50*stats(g).mana;}
function xp(g,n){g.xp+=n;while(g.level<maxLevel&&g.xp>=required(g.level)){g.xp-=required(g.level);g.level++;g.hp=1;g.mana=1;log(g,'Новый уровень: '+g.level+'! Здоровье и ресурсы восстановлены.');}if(g.level===maxLevel)g.xp=Math.min(g.xp,required(g.level));}
function equipped(g,id){return Object.values(g.gear).includes(id);}
function equip(g,id){
 const i=D.items[id];if(!i?.slot||!g.inventory[id]||g.level<(i.level||1)||i.archetype&&i.archetype!==hero(g).archetype)return false;
 const prev=g.gear[i.slot];if(!remove(g,id))return false;if(prev)add(g,prev);g.gear[i.slot]=id;log(g,'Надето: '+i.name);return true;
}
function unequip(g,slot){const id=g.gear[slot];if(!id)return false;add(g,id);delete g.gear[slot];return true;}
function buy(g,id){const i=D.items[id];if(!i||g.gold<i.price)return false;g.gold-=i.price;add(g,id);log(g,'Куплено: '+i.name);return true;}
function sell(g,id){const i=D.items[id];if(!i||!remove(g,id))return false;g.gold+=Math.max(1,Math.floor(i.price*.5));for(const [qid,s] of Object.entries(g.quests)){const q=D.quests[qid];if(!s.done&&q.gather===id)s.progress=Math.min(q.count,g.inventory[id]||0);}log(g,'Продано: '+i.name);return true;}
function potion(g){if(g.hp>=1||!remove(g,'potion'))return false;g.hp=Math.min(1,g.hp+.35);log(g,'Восстановлено здоровье.');return true;}
function heal(g){const fee=8;if(g.gold<fee)return false;g.gold-=fee;g.hp=1;g.mana=1;log(g,'Лекарь восстановил здоровье и ресурс.');return true;}
function accept(g,id){if(!D.quests[id]||g.quests[id])return false;g.quests[id]={progress:D.quests[id].gather?Math.min(D.quests[id].count,g.inventory[D.quests[id].gather]||0):0,done:false};log(g,'Получено задание: '+D.quests[id].name);return true;}
function turnIn(g,id){const q=D.quests[id],s=g.quests[id];if(!q||!s||s.done||s.progress<q.count)return false;if(q.gather&&!remove(g,q.gather,q.count))return false;s.done=true;g.gold+=q.gold;xp(g,q.xp);if(q.item)add(g,q.item);log(g,'Задание выполнено: '+q.name);return true;}
function gather(g,o){if(o.type!=='gather'||!alive(g,o))return false;add(g,'herb');g.respawn[o.id]=Date.now()+45000;for(const [id,s] of Object.entries(g.quests)){const q=D.quests[id];if(!s.done&&q.gather==='herb')s.progress=Math.min(q.count,g.inventory.herb||0);}log(g,'Собрана луговая трава.');return true;}
function deliver(g,o){const s=g.quests.delivery;if(!s||s.done||o.id!==D.quests.delivery.delivery)return false;s.progress=1;return turnIn(g,'delivery');}
function award(g,e){g.kills[e.id]=(g.kills[e.id]||0)+1;g.gold+=e.gold;for(const item of e.loot||[])add(g,item);xp(g,e.xp);for(const [id,s] of Object.entries(g.quests)){const q=D.quests[id];if(!s.done&&(q.target===e.id||q.kind===e.kind))s.progress=Math.min(q.count,s.progress+1);}g.respawn[e.id]=Date.now()+(e.kind==='boss'?120000:30000);log(g,'Победа над '+e.name+' · +'+e.xp+' опыта, +'+e.gold+' золота.');}
function alive(g,e){return !g.respawn[e.id]||g.respawn[e.id]<=Date.now();}
function save(g){try{localStorage.setItem(storage,JSON.stringify(g));return true;}catch{return false;}}
function load(){try{const g=JSON.parse(localStorage.getItem(storage));if(g?.version===1&&hero(g)&&D.passable(g.x,g.y)&&g.inventory&&g.gear&&g.quests&&g.respawn&&g.log)return g;}catch{}return null;}
function clear(){try{localStorage.removeItem(storage);}catch{}}
function combat(g,e,auto=false,seed=Date.now()>>>0){
 const h=hero(g),points=stats(g),duel=e.kind==='duel';
 // Engine validates the original 1000-point budget. Apply adventure bonuses only after creation.
 const base={points:P.preset('old',h.archetype),archetype:h.archetype,auto,gcd:1.5,aiMode:'tactical'};
 let s,E,p,b;
 if(duel){
 E=P;s=E.create({era:'old',talents:false,seed,distance:15,a:base,b:{points:P.preset('old',e.archetype),archetype:e.archetype,auto:true,gcd:1.5,aiMode:'tactical'}});p=s.players.a;b=s.players.b;
 const enemyPts=Object.fromEntries(Object.entries(b.p).map(([k,v])=>[k,Math.round(v*(1+.075*(e.level-1)))]));
 configure(b,enemyPts,1,1);
 }else{
 E=B;s=E.create({mode:'parallel',seed,hp:e.hp,bossPower:e.power,interval:e.interval,castTime:e.cast||1.8,aoePower:e.aoe||e.power*3,aoeCastTime:2.5,def:{evasion:Math.min(50,12+e.level*5),resist:Math.min(50,12+e.level*5),armor:Math.min(50,12+e.level*5),inst:Math.min(50,12+e.level*5),modArmor:20,modCaution:20,modInst:20},old:base,new:{points:B.preset('new','magic'),archetype:'magic',auto:false,gcd:1.5}});
 p=s.players.old;b=s.bosses.old;
 // Inactive comparison slot: no actions, no second encounter, excluded from forecasts.
 s.players.new.hp=0;s.players.new.end=0;s.bosses.new.hp=0;s.bosses.new.end=0;
 }
 configure(p,points,g.hp,g.mana);return {E,s,p,b,e,duel,settled:false};
}
function configure(p,points,hp,mana){p.p={...points};p.maxHp=60000+400*points.hp;p.hp=Math.max(1,p.maxHp*cap(hp,0,1));p.maxMana=p.energy?100:5000+50*points.mana;p.mana=p.maxMana*cap(mana,0,1);p.regen=p.energy?25:50+.45*points.mana;}
function finish(g,c){if(c.settled||!c.s.done)return null;c.settled=true;g.battles++;const win=c.p.hp>0&&c.b.hp<=0;g.hp=cap(c.p.hp/c.p.maxHp,0,1);g.mana=cap(c.p.mana/c.p.maxMana,0,1);
 if(win)award(g,c.e);else if(c.p.hp<=0){g.x=7;g.y=21;g.hp=1;g.mana=1;g.gold=Math.max(0,g.gold-Math.min(g.gold,10));log(g,'Поражение. Ты вернулся в Сосновку, потеряв до 10 золота.');}else log(g,'Бой завершён без победителя.');
 save(g);return win?'win':c.p.hp<=0?'loss':'draw';
}
return {slots,slotNames,maxLevel,required,newGame,hero,stats,maxHP,maxMana,xp,equip,unequip,buy,sell,potion,heal,accept,turnIn,gather,deliver,award,alive,save,load,clear,combat,finish,log};
})();
