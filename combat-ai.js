/* Tactical AI: bounded rollouts through the actual combat engine.
   Search uses independent common random streams, never the live combat RNG. */
window.CombatAI=(function(){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const attacks=['weak','heavy','instant','dot','channel'];
const keys=['harmony','instant','heavy','channel','weak','icebolt','lightningbolt','dot','control','mobility','guard','shield','heal','cleanse','dispel','restore','buff','debuff'];
const isPvp=s=>!!s.players.a;
const enemy=(s,p)=>isPvp(s)?s.players[p.slot==='a'?'b':'a']:s.bosses[p.v];
const keyOf=p=>p.slot||p.v;
const rng=seed=>{let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};};
function clone(s,sample){
 const f={...s,forecast:true,visual:false,history:[],players:{}};
 for(const [k,p] of Object.entries(s.players)){
  const q={...p,cd:{...p.cd},cast:p.cast&&{...p.cast},dot:p.dot&&{...p.dot},weakUntil:p.weakUntil&&{...p.weakUntil},stacks:p.stacks&&Object.fromEntries(Object.entries(p.stacks).map(([k,v])=>[k,{...v}])),skillDamage:Object.fromEntries(Object.keys(p.skillDamage).map(k=>[k,{damage:0,attempts:0,hits:0,misses:0,crits:0,uses:0,absorbed:0,healed:0}])),log:[],hits:[],visualEvents:[],rng:rng((s.seed^Math.imul(Math.round(s.t*10)+1,2654435761)^Math.imul(sample+1,2246822519)^(k==='a'||k==='old'?11:7919))>>>0)};
  q.classResource=window.CombatResources.clone(p.classResource,(s.seed^Math.imul(Math.round(s.t*10)+1,1597334677)^Math.imul(sample+1,2246822519)^(k==='a'||k==='old'?11:7919))>>>0);f.players[k]=q;
 }
 if(s.bosses){const copies=new Map();f.bosses={};for(const [k,b] of Object.entries(s.bosses)){if(!copies.has(b))copies.set(b,{...b,cast:b.cast&&{...b.cast},weakUntil:{...b.weakUntil},dots:Object.fromEntries(Object.entries(b.dots).map(([k,v])=>[k,{...v}])),log:[],visualEvents:[]});f.bosses[k]=copies.get(b);}}
 return f;
}
function freecast(s,p,api){
 if(!api.available(s,p,'freecast'))return false;
 const b=enemy(s,p),t=s.t;
 if(!isPvp(s))return b.cast?.kind==='aoe'&&b.cast.end-t<4;
 return b.archetype==='physical'&&s.distance<30&&(b.stunned<=t||s.distance<10)||p.moving&&b.archetype==='magic'&&s.distance>api.SPACE.magic-3;
}
function motion(s,p,api){
 const b=enemy(s,p),t=s.t;
 if(p.stunned>t)return isPvp(s)?0:false;
 if(!isPvp(s))return b.cast?.kind==='aoe'&&b.cast.end-t<=.7;
 const d=s.distance,sp=api.SPACE;
 if(p.archetype==='physical')return d>sp.melee?-1:0;
 const mobile=p.v==='new'||p.freecastUntil>t;
 if(p.cast&&!mobile)return 0;
 if(d>sp.magic-2)return -1;
 if(b.archetype==='physical'){
  if(mobile&&d<sp.magic-5)return 1;
  if(b.stunned>t+.3&&d<sp.magic-7)return 1;
  if(d<sp.melee&&p.cast==null&&(p.cd.mobility||0)<=t&&p.ready>t)return 1;
 }
 return 0;
}
function expectedHeal(p,a,api,t){
 const q=p.p;
 const factor=p.v==='old'?.6+.004*(p.archetype==='physical'?q.str:q.mind):(1+.002725*q.master)*(1+.00362*q.vital)*(1+.0054*q.resolve*p.resolve);
 return a.base*factor*p.runes.outgoing*(api.talentFactor?api.talentFactor(p,'heal',t):1);
}
function rank(s,p,k,api){
 const b=enemy(s,p),t=s.t,a=api.skillFor(p,k),pvp=isPvp(s),hp=p.hp/p.maxHp,eh=b.hp/b.maxHp;
 const mark=b.weakUntil?.[p.archetype]||0,guard=pvp&&b.guard>t+a.cast,mirrors=pvp&&b.mirrors>0&&b.shieldUntil>t+a.cast;
 const threatened=pvp?(b.cast&&['heavy','channel','instant'].includes(b.cast.k)||b.buff>t||s.distance<=(b.archetype==='physical'?api.SPACE.melee:api.SPACE.magic)):(b.cast?.target===p.v||b.cast?.kind==='aoe'&&!p.moving);
 const imminent=pvp?b.cast&&['heavy','channel'].includes(b.cast.k)&&b.cast.end-t<2:threatened&&b.cast.end-t<2;
 const danger=(1-hp)*.75+(imminent?.45:0);
 const cost=api.resourceCost(p,a),res=p.mana/p.maxMana;
 switch(k){
 case'heal':return Math.min(1,(p.maxHp-p.hp)/Math.max(1,expectedHeal(p,a,api,t)))* (hp<.45?85:hp<.75?45:12)-(pvp&&(b.cd.control||0)<=t&&s.distance<=api.rangeFor(b,'control')&&b.stunned<=t?22:0);
 case'guard':return p.guard>t? -100:threatened?25+65*danger:hp<.25?25:0;
 case'shield':return p.shieldUntil>t&&(p.mirrors||p.shield>0)?-100:threatened?28+52*danger:hp<.35?25:0;
 case'cleanse':return p.stunned>t?120:(p.dot||p.burn>t)?25+40*(1-hp):-100;
 case'dispel':return 52+(imminent?15:0);
 case'harmony':return 110;
 case'restore':return res<.25?85:res<.55?40:res<.75?8:-100;
 case'control':return pvp?(b.cast?(['heal','restore','heavy','channel'].includes(b.cast.k)?95:60):p.archetype==='magic'&&b.archetype==='physical'&&s.distance<10?55:30)+(hp<.35?15:0):-100;
 case'mobility':return !pvp?-100:p.archetype==='physical'?(api.walkTime(s,p)>api.SPACE.walkThreshold?80:8):b.archetype==='physical'&&s.distance<12?85:b.archetype==='physical'&&s.distance<20&&(b.cd.mobility||0)<=t?50:0;
 case'buff':return p.buff>t? -100:guard?4:32+((p.cd.instant||0)<=t+2*p.gcd?15:0);
 case'debuff':return window.CombatResources.oldMage(p)&&p.classResource.elements.fire<2?-100:mark>t+p.gcd+a.cast?-100:(p.cd.heavy||0)<=t+2*p.gcd?40:18;
 case'dot':return (pvp?b.dot:s.bosses[p.v].dots[p.v])? -80:35+(mirrors?15:0);
 default:{
 let n=a.base*(k==='channel'?3:1)*(api.talentFactor?api.talentFactor(p,k,t):1)*p.runes.outgoing*(pvp?b.runes.incoming:1);
 if(k==='heavy'&&mark>t+a.cast)n*=1.25;
 if(p.buff>t+a.cast)n*=1.3;
 if(guard)n*=.4;
 if(mirrors)n*=k==='channel'?.3: k==='weak'?.8:.08;
 const gen=p.v==='new'?(a.gen||0):0;
 let score=n/Math.max(a.cast,p.gcd)*.004+gen*(res<.8?22:4)+(a.advGain||0)*.45;if(a.elementCost){const r=p.classResource,stock=r.elements[a.element];score+=6+(stock>=4?12:0)+(r.next-t<5?16:0);}
 if(n>=b.hp*.85)score+=50;
 if(p.v==='new'&&k!=='instant'&&cost>0&&(p.cd.instant||0)<=t+2*p.gcd&&p.mana-cost<4)score-=20;
 return score;
 }
 }
}
function value(s,f,p){
 const k=keyOf(p),q=f.players[k],b=enemy(s,p),r=enemy(f,q),pvp=isPvp(s),t=f.t;
 if(q.hp<=0)return -1200+(b.hp-r.hp)/b.maxHp*100;
 if(r.hp<=0)return 1200+q.hp/q.maxHp*100-(t-s.t)*3;
 const dh=(q.hp-p.hp)/p.maxHp,da=(b.hp-r.hp)/b.maxHp;
 let score=pvp?da*100+dh*112:(b.hp-r.hp)/p.maxHp*70+dh*120;
 if(q.hp/q.maxHp<.3)score-=Math.pow(.3-q.hp/q.maxHp,2)*160;
 score+=(q.mana-p.mana)/p.maxMana*(p.v==='old'?7:9);score+=window.CombatResources.utility(q)-window.CombatResources.utility(p);
 score+=Math.max(0,q.buff-t)*.65+Math.max(0,(r.weakUntil?.[q.archetype]||0)-t)*.35;
 score+=Math.max(0,q.guard-t)*.65+(q.shieldUntil>t?(q.mirrors||0)*1.5+(q.shield||0)/q.maxHp*12:0);
 if(pvp){
  score+=Math.max(0,r.stunned-t)*2-Math.max(0,q.stunned-t)*2;
  const dot=r.dot;if(dot)score+=Math.max(0,dot.end-t)*.55;
  if(q.dot)score-=Math.max(0,q.dot.end-t)*.55;
  if(q.archetype==='physical')score-=Math.max(0,f.distance-2.5)*.24;
  else if(r.archetype==='physical')score+=Math.min(f.distance,35)*.13;
  if(q.talents)for(const x of Object.values(q.stacks))if(x.until>t)score+=x.n*1.1;
 }else if(r.dots[k])score+=Math.max(0,r.dots[k].end-t)*.65;
 return score;
}
function decide(s,p,api){
 if(s.t+1e-7<(p.aiNext||0)||p.cast||p.ready>s.t+1e-7)return;
 const candidates=keys.filter(k=>api.skills[k]&&api.available(s,p,k)).map(k=>({k,r:rank(s,p,k,api)})).filter(x=>x.r>-70).sort((a,b)=>b.r-a.r).slice(0,4);
 if(!candidates.length){p.aiNext=s.t+.2;return;}
 if(p.stunned>s.t&&api.available(s,p,'cleanse')){api.use(s,p,'cleanse');return;}
 candidates.push({k:null,r:0});
 let best=null,high=-Infinity;
 for(const c of candidates){
  let score=0;
  // Two independent samples, identical seeds for all candidates at this decision.
  for(let i=0;i<2;i++){
   const f=clone(s,i),q=f.players[keyOf(p)];
   if(c.k){if(!api.use(f,q,c.k)){score-=1000;continue;}}
   else q.aiHoldUntil=f.t+.5;
   const until=f.t+3;
   while(!f.done&&f.t<until-1e-7)api.step(f);
   score+=value(s,f,p);
  }
  score=score/2+c.r*.035;
  if(score>high){high=score;best=c.k;}
 }
 p.aiLast={action:best||'wait',score:Math.round(high*10)/10,alternatives:candidates.length,time:s.t};
 p.aiDecisions=(p.aiDecisions||0)+1;
 if(best){api.use(s,p,best);p.aiNext=s.t+.1;}
 else p.aiNext=s.t+.5;
}
return {decide,motion,freecast,clone};
})();
