/* One tooltip per page; no combat tick listeners or polling. */
window.CombatTooltip=(function(){
 function mount(getData){
  const tip=document.createElement('div');tip.id='combat-skill-tooltip';tip.role='tooltip';tip.hidden=true;
  tip.style.cssText='position:fixed;z-index:10000;max-width:min(330px,calc(100vw - 20px));width:max-content;padding:12px;background:rgba(21,27,37,.78);border:1px solid #8e7956;border-radius:8px;box-shadow:0 6px 22px #0009;color:#eee;font:13px/1.45 system-ui,sans-serif;pointer-events:none;overflow-wrap:anywhere';
  document.body.append(tip);
  let active=null,hold=null,pending=null,suppress=null,suppressUntil=0,mode='',hoverTimer=null,hoverTarget=null;
  const el=(tag,str)=>{const n=document.createElement(tag);n.textContent=str;return n};
  const button=e=>e.target instanceof Element?e.target.closest('.skill'):null;
  function hide(){if(active)active.removeAttribute('aria-describedby');active=null;mode='';tip.hidden=true;}
  function clearHover(){clearTimeout(hoverTimer);hoverTimer=null;hoverTarget=null;}
  function clear(){clearHover();clearTimeout(hold);hold=null;pending=null;}
  function place(b){
   const r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
   const vw=document.documentElement.clientWidth,vh=window.innerHeight;
   tip.style.left=Math.max(8,Math.min(vw-w-8,r.left+(r.width-w)/2))+'px';
   tip.style.top=Math.max(8,Math.min(vh-h-8,r.bottom+h+10<=vh?r.bottom+8:r.top-h-8))+'px';
  }
  function show(b,kind){
   if(!b||b.hidden||!b.isConnected)return;
   const d=getData(b);if(!d)return;
   hide();active=b;mode=kind;tip.replaceChildren();
   const heading=el('div','');heading.style.cssText='display:flex;align-items:center;gap:9px;margin-bottom:8px';
   const ico=b.querySelector('.ico');if(ico){const copy=ico.cloneNode(true);copy.removeAttribute('id');copy.style.cssText='display:grid;place-items:center;flex:0 0 34px;font-size:23px';heading.append(copy);}
   const name=el('strong',d.name);name.style.cssText='color:#efd49c;font-size:15px';heading.append(name);tip.append(heading);
   const meta=el('div','');meta.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;color:#c3d5e5;font-size:12px;border-bottom:1px solid #46515d;padding-bottom:8px;margin-bottom:8px';
   for(const [k,v] of d.rows){const n=el('div',k+': '+v);meta.append(n);}tip.append(meta);const description=el('div',d.desc||'');description.style.cssText='color:#e4e6eb;line-height:1.55';tip.append(description);
   b.setAttribute('aria-describedby',tip.id);tip.hidden=false;place(b);
  }
  // Delegated hover works for both mouse and hover-capable pens.
  document.addEventListener('pointerover',e=>{const b=button(e);if(!b||b.contains(e.relatedTarget)||e.pointerType==='touch'||e.buttons)return;clear();hide();hoverTarget=b;hoverTimer=setTimeout(()=>{if(hoverTarget===b){hoverTimer=null;hoverTarget=null;show(b,'hover');}},3000);},true);
  document.addEventListener('pointerout',e=>{const b=button(e);if(b&&!b.contains(e.relatedTarget)){if(b===hoverTarget)clearHover();if(b===active&&mode==='hover')hide();}},true);
  document.addEventListener('pointerdown',e=>{
   clear();suppress=null;
   const b=button(e);if(active&&active!==b)hide();
   if(!b||!['touch','pen'].includes(e.pointerType)||e.button!==0)return;
   pending={b,id:e.pointerId,x:e.clientX,y:e.clientY};
   hold=setTimeout(()=>{if(!pending)return;suppress=b;suppressUntil=performance.now()+1500;show(b,'hold');hold=null;},500);
  },true);
  document.addEventListener('pointermove',e=>{if(pending&&e.pointerId===pending.id&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>12)clear();},true);
  document.addEventListener('pointerup',e=>{if(pending&&e.pointerId===pending.id){if(suppress===pending.b)suppressUntil=performance.now()+1000;clear();}},true);
  document.addEventListener('pointercancel',()=>{clear();hide();},true);
  document.addEventListener('click',e=>{const b=button(e);if(b&&b===suppress&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();suppress=null;}else if(mode==='hold')hide();},true);
  document.addEventListener('contextmenu',e=>{if(button(e)&&(pending||mode==='hold'))e.preventDefault();},true);
  document.addEventListener('focusin',e=>{const b=button(e);if(b&&b.matches(':focus-visible'))show(b,'focus');},true);
  document.addEventListener('focusout',e=>{if(button(e)===active&&mode==='focus')hide();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){clear();hide();}},true);
  window.addEventListener('scroll',()=>{clear();hide();},true);
  window.addEventListener('resize',()=>{if(active)place(active);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();hide();}});
  document.querySelectorAll('.skill').forEach(b=>{b.removeAttribute('title');b.style.webkitTouchCallout='none';b.style.userSelect='none';});
 }
 return {mount};
})();