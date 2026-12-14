/* World prototype: immutable content definitions and deterministic terrain. */
window.WorldData=(()=>{
'use strict';
const W=42,H=28;
const heroes=[
{id:'mage',name:'Ариэль',title:'Волшебник',archetype:'magic',desc:'Магия стихий, мана, дальний бой.',color:'#a6c5ff',gear:['staff','robe']},
{id:'warrior',name:'Ратмир',title:'Воин',archetype:'physical',desc:'Энергия, боевое преимущество, ближний бой.',color:'#e4b475',gear:['sword','armor']},
{id:'warden',name:'Велена',title:'Страж',archetype:'physical',desc:'Воин с защитным снаряжением и высоким здоровьем.',color:'#a5d4a3',gear:['sword','guardmail']},
{id:'scholar',name:'Элиан',title:'Чародей',archetype:'magic',desc:'Маг с запасом маны и посохом ученика.',color:'#d2a4e7',gear:['wand','robe']}
];
const items={
 staff:{name:'Посох ученика',slot:'weapon',price:40,rarity:'common',archetype:'magic',stats:{mind:18}},
 wand:{name:'Жезл странника',slot:'weapon',price:45,rarity:'common',archetype:'magic',stats:{mind:9,mana:20}},
 sword:{name:'Железный меч',slot:'weapon',price:40,rarity:'common',archetype:'physical',stats:{str:18}},
 robe:{name:'Льняная роба',slot:'body',price:35,rarity:'common',stats:{hp:12,mana:10}},
 armor:{name:'Кожаный доспех',slot:'body',price:35,rarity:'common',stats:{hp:18,evade:5}},
 guardmail:{name:'Кольчуга стража',slot:'body',price:55,rarity:'common',stats:{hp:28,inst:8}},
 boots:{name:'Походные сапоги',slot:'feet',price:30,rarity:'common',stats:{evade:12}},
 ring:{name:'Медное кольцо',slot:'ring',price:45,rarity:'common',stats:{luck:16}},
 moonstaff:{name:'Посох лунного камня',slot:'weapon',price:150,level:3,rarity:'rare',archetype:'magic',stats:{mind:65,spirit:24}},
 blade:{name:'Клинок дозорного',slot:'weapon',price:150,level:3,rarity:'rare',archetype:'physical',stats:{str:65,prec:24}},
 mantle:{name:'Мантия лесного хранителя',slot:'body',price:160,level:3,rarity:'rare',stats:{hp:42,mana:24,inst:18}},
 greaves:{name:'Сапоги из болотной кожи',slot:'feet',price:100,level:2,rarity:'rare',stats:{evade:30,hp:14}},
 crystal:{name:'Астральный перстень',slot:'ring',price:240,level:4,rarity:'epic',stats:{luck:45,will:18,hp:25}},
 herb:{name:'Луговая трава',price:3,rarity:'common'},
 trophy:{name:'Клык вожака',price:12,rarity:'common'},hide:{name:'Волчья шкура',price:8,rarity:'common'},
 scale:{name:'Чешуя гидры',price:35,rarity:'rare'},ore:{name:'Речная руда',price:12,rarity:'common'},
 potion:{name:'Лечебное зелье',price:18,rarity:'common',consumable:true}
};
const places=[
{id:'start',name:'Сосновка',type:'village',x:7,y:21},
{id:'city',name:'Белокамень',type:'city',x:11,y:7},
{id:'east',name:'Береговая',type:'village',x:30,y:20},
{id:'ruins',name:'Старые руины',type:'ruins',x:33,y:5},
{id:'marsh',name:'Туманная топь',type:'landmark',x:32,y:14},
{id:'wood',name:'Северный лес',type:'landmark',x:6,y:3}
];
const npcs=[
{id:'elder',name:'Староста Мирон',type:'quest',x:7,y:20,quest:'wolves'},
{id:'merchant',name:'Торговец Савва',type:'shop',x:9,y:21,stock:['potion','boots','ring','staff','sword','armor','robe']},
{id:'captain',name:'Капитан Лада',type:'quest',x:11,y:8,quest:'bandits'},
{id:'smith',name:'Кузнец Борис',type:'shop',x:13,y:7,stock:['blade','moonstaff','mantle','guardmail','ring','potion']},
{id:'fisher',name:'Рыбак Фома',type:'quest',x:30,y:19,quest:'hydra'},
{id:'trader',name:'Купчиха Зоя',type:'shop',x:29,y:21,stock:['potion','greaves','crystal','ring']},
{id:'healer',name:'Лекарь',type:'heal',x:6,y:22},
{id:'cityheal',name:'Городской лекарь',type:'heal',x:10,y:9},
{id:'eastheal',name:'Травница',type:'heal',x:31,y:21},
{id:'herbalist',name:'Алхимик Ива',type:'quest',x:8,y:23,quest:'herbs'},
{id:'courier',name:'Посыльный Тим',type:'quest',x:12,y:9,quest:'delivery'},
{id:'recipient',name:'Почтмейстер Рада',type:'delivery',x:30,y:22}
];
const nodes=[{id:'herb1',name:'Луговая трава',type:'gather',x:4,y:23},{id:'herb2',name:'Луговая трава',type:'gather',x:13,y:19},{id:'herb3',name:'Луговая трава',type:'gather',x:15,y:25},{id:'herb4',name:'Луговая трава',type:'gather',x:10,y:14}];
const enemies=[
{id:'wolf1',name:'Серый волк',kind:'wolf',x:4,y:17,level:1,hp:21000,power:2800,interval:5,xp:45,gold:12,loot:['hide']},
{id:'wolf2',name:'Серый волк',kind:'wolf',x:10,y:16,level:1,hp:23000,power:3200,interval:5,xp:45,gold:12,loot:['hide']},
{id:'wolf3',name:'Лесной волк',kind:'wolf',x:5,y:13,level:2,hp:31000,power:4000,interval:5,xp:60,gold:16,loot:['hide']},
{id:'boar',name:'Дикий кабан',kind:'boar',x:15,y:17,level:2,hp:37000,power:4800,interval:6,xp:70,gold:20,loot:['hide','potion']},
{id:'alpha',name:'Кровавый Клык',kind:'boss',x:5,y:5,level:3,hp:105000,power:9500,interval:5,cast:1.6,aoe:90000,xp:190,gold:65,loot:['trophy','greaves']},
{id:'bandit1',name:'Разбойник',kind:'bandit',x:15,y:4,level:2,hp:39000,power:5200,interval:4.5,xp:70,gold:24,loot:['ore']},
{id:'bandit2',name:'Лесной разбойник',kind:'bandit',x:16,y:10,level:2,hp:43000,power:5400,interval:5,xp:75,gold:24,loot:['ore']},
{id:'spider',name:'Болотный паук',kind:'spider',x:27,y:14,level:3,hp:52000,power:6500,interval:4,xp:90,gold:27,loot:['potion']},
{id:'lizard',name:'Речная ящерица',kind:'lizard',x:25,y:23,level:3,hp:60000,power:6800,interval:5,xp:100,gold:30,loot:['ore']},
{id:'hydra',name:'Трёхглавая гидра',kind:'boss',x:34,y:14,level:4,hp:170000,power:14000,interval:4,cast:2.4,aoe:150000,xp:320,gold:110,loot:['scale','mantle']},
{id:'golem',name:'Каменный голем',kind:'boss',x:35,y:5,level:5,hp:260000,power:21000,interval:7,cast:3,aoe:210000,xp:490,gold:170,loot:['crystal']},
{id:'duelist',name:'Герман · воин',kind:'duel',x:13,y:11,level:2,archetype:'physical',xp:85,gold:30,loot:[]},
{id:'sorcerer',name:'Мира · маг',kind:'duel',x:29,y:17,level:3,archetype:'magic',xp:130,gold:45,loot:[]}
];
const quests={
 wolves:{name:'Волчьи тропы',text:'Защити пастбища Сосновки. Победи трёх волков.',kind:'wolf',count:3,xp:110,gold:45,item:'boots'},
 bandits:{name:'Дорога к столице',text:'Устрани двух разбойников у Белокаменя.',kind:'bandit',count:2,xp:160,gold:70,item:'ring'},
 herbs:{name:'Зелёная аптека',text:'Собери три пучка луговой травы и принеси алхимику.',gather:'herb',count:3,xp:80,gold:25,item:'potion'},
 delivery:{name:'Весть за реку',text:'Доставь письмо почтмейстеру Раде в Береговой, перейдя реку по мосту.',delivery:'recipient',count:1,xp:120,gold:45,item:'potion'},
 hydra:{name:'Угроза на берегу',text:'Одолей Трёхглавую гидру в Туманной топи.',target:'hydra',count:1,xp:250,gold:120,item:'crystal'}
};
const river=y=>20+Math.round(Math.sin(y*.29)*2),bridge=y=>y===12||y===22;
function terrain(x,y){
 if(x<0||y<0||x>=W||y>=H)return 'wall';
 if(Math.abs(x-river(y))<=1)return bridge(y)?'bridge':'water';
 if((y===12||y===22)||(x===11&&y>=7&&y<=22)||(x===30&&y>=12&&y<=22)||(x===7&&y>=20&&y<=22))return 'road';
 if((x<9&&y<10)||(x>34&&y>20)||(x>25&&y<4))return 'forest';
 if(x>26&&x<39&&y>11&&y<17)return 'marsh';
 if(x>30&&y<9)return 'stone';
 return 'grass';
}
function passable(x,y){return !['water','wall'].includes(terrain(x,y));}
function pathfind(from,to){
 if(!passable(to.x,to.y))return [];
 const key=(x,y)=>y*W+x,goal=key(to.x,to.y),start=key(from.x,from.y),queue=[start],prev=new Map([[start,-1]]);
 for(let i=0;i<queue.length;i++){const k=queue[i];if(k===goal){const path=[];for(let n=k;n!==start;n=prev.get(n))path.unshift({x:n%W,y:Math.floor(n/W)});return path;}
 const x=k%W,y=Math.floor(k/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,n=key(nx,ny);if(passable(nx,ny)&&!prev.has(n)){prev.set(n,k);queue.push(n);}}}
 return [];
}
return {W,H,heroes,items,places,npcs,nodes,enemies,quests,terrain,passable,pathfind};
})();
