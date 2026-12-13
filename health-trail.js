/* Animated health feedback; does not change combat state. */
window.HealthTrail=(function(){
 const states=new WeakMap();
 const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function update(fill,target,reset=false){
   const bar=fill.parentElement;
   let s=states.get(fill);
   if(!s){
     const trail=document.createElement('span'),edge=document.createElement('span');
     trail.className='hp-damage-trail';edge.className='hp-change-edge';
     bar.prepend(trail);bar.append(edge);
     s={trail,edge,target,green:target,red:target,frame:0};states.set(fill,s);reset=true;
   }
   function paint(){fill.style.width=s.green+'%';s.trail.style.width=Math.max(s.green,s.red)+'%';s.edge.style.left=s.green+'%';}
   if(reset||reduce()){
     cancelAnimationFrame(s.frame);s.frame=0;s.target=s.green=s.red=target;s.edge.style.opacity='0';paint();return;
   }
   if(target===s.target)return;
   cancelAnimationFrame(s.frame);
   const from=s.green,redFrom=Math.max(s.red,from),damage=target<s.target;
   s.target=target;
   if(damage)s.red=redFrom;
   const start=performance.now(),duration=180,delay=380,tailDuration=600;
   s.edge.style.opacity='1';
   function frame(now){
     const elapsed=now-start,u=Math.min(1,elapsed/duration),ease=1-Math.pow(1-u,3);
     s.green=from+(target-from)*ease;
     if(damage){const v=Math.max(0,Math.min(1,(elapsed-delay)/tailDuration));s.red=redFrom+(target-redFrom)*v;}
     else {const v=Math.min(1,elapsed/duration);s.red=Math.max(s.green,redFrom+(target-redFrom)*v);}
     paint();
     s.edge.style.opacity=String(Math.max(0,Math.min(1,(duration+90-elapsed)/90)));
     if(elapsed<(damage?delay+tailDuration:duration+90)&&fill.isConnected)s.frame=requestAnimationFrame(frame);
     else{s.frame=0;s.green=s.red=target;s.edge.style.opacity='0';paint();}
   }
   s.frame=requestAnimationFrame(frame);
 }
 return {update};
})();