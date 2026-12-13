window.CombatFloat=(function(){
const seen=new WeakMap();
function render(panel,p,E,left){
 const portrait=panel.querySelector('.portrait');if(!portrait)return;
 let layer=portrait.querySelector('.combat-float-layer');
 if(!layer){layer=document.createElement('div');layer.className='combat-float-layer '+(left?'inner-right':'inner-left');portrait.append(layer);}
 let old=seen.get(p);
 if(old===undefined){layer.replaceChildren();old=0;}
 for(const event of p.visualEvents||[]){if(event.id<=old)continue;
 const row=document.createElement('div');row.className='combat-float '+event.kind;
 const ico=document.createElement('span');ico.className='combat-float-icon';
 if(E.skills[event.k]&&window.SkillIcons)window.SkillIcons.set(ico,p,event.k,E.skillFor(p,event.k).icon);else ico.textContent='✚';
 const label=document.createElement('span');label.textContent=event.msg;row.append(ico,label);layer.append(row);
 row.style.setProperty('--offset',((event.id%3)*17)+'px');
 row.addEventListener('animationend',()=>row.remove(),{once:true});
 while(layer.children.length>24)layer.firstElementChild.remove();
 old=event.id;
 }
 seen.set(p,old);
}
return {render};
})();