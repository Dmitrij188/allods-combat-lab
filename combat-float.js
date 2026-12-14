window.CombatFloat=(function(){
const streams=new WeakMap();
const GAP=520;
function render(panel,p,E,left,key='hero'){
 const portrait=panel.querySelector('.portrait');if(!portrait)return;
 let slots=streams.get(portrait);if(!slots){slots=new Map();streams.set(portrait,slots);}
 let state=slots.get(key);
 if(!state||state.owner!==p){
  if(state){for(const lane of state.lanes)clearTimeout(lane.timer);state.layer.remove();}
  const layer=document.createElement('div');layer.className='combat-float-layer '+(left?'inner-right':'inner-left')+(key.startsWith('boss')?' boss-float':'');
  const lanes=['cast','result'].map(name=>{const el=document.createElement('div');el.className='combat-float-lane lane-'+name;layer.append(el);return {el,queue:[],timer:null,last:0};});
  portrait.append(layer);state={owner:p,layer,lanes,seen:0};slots.set(key,state);
 }
 function pump(lane){
  if(lane.timer!==null||!lane.queue.length||!state.layer.isConnected)return;
  const wait=Math.max(0,GAP-(performance.now()-lane.last));
  lane.timer=setTimeout(()=>{
   lane.timer=null;if(!state.layer.isConnected)return;
   const event=lane.queue.shift(),row=document.createElement('div');
   row.className='combat-float '+event.kind;
   const ico=document.createElement('span');ico.className='combat-float-icon';
   if(E.skills[event.k]&&event.archetype&&window.SkillIcons)window.SkillIcons.set(ico,{archetype:event.archetype,v:event.v},event.k,E.skills[event.k].icon);else ico.textContent=event.k==='blood'?'✚':'⚔';
   row.append(ico);
   if(event.msg){const label=document.createElement('span');label.textContent=event.msg;row.append(label);}
   lane.el.append(row);lane.last=performance.now();
   row.addEventListener('animationend',()=>row.remove(),{once:true});
   pump(lane);
  },wait);
 }
 for(const event of p.visualEvents||[]){if(event.id<=state.seen)continue;state.lanes[event.kind==='cast'?0:1].queue.push(event);state.seen=event.id;}
 for(const lane of state.lanes)pump(lane);
}
function clear(panel,key){const portrait=panel.querySelector('.portrait'),slots=portrait&&streams.get(portrait),state=slots&&slots.get(key);if(!state)return;for(const lane of state.lanes)clearTimeout(lane.timer);state.layer.remove();slots.delete(key);}
return {render,clear};
})();