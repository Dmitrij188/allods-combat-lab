'use strict';
// Visual aliases for the abstract simulator abilities; not historical spell identities.
// Keep the original generic names, descriptions, coefficients and action IDs.
window.SkillIcons=(function(){
 const map={
  "magic": {
    "freecast": "MageFlash",
    "weak": "FireBolt",
    "heavy": "MageFireball",
    "dot": "MageConflagrate",
    "channel": "MageLightningArrow",
    "buff": "Armageddon",
    "debuff": "MageFireArrow",
    "guard": "MageStoneskin",
    "shield": "MirrorImage",
    "control": "MageIceArrow",
    "instant": "MageIceComet",
    "mobility": "MageLevitate",
    "cleanse": "ResistElements"
  },
  "physical": {
    "weak": "WarriorCleave",
    "heavy": "WarriorPowerAttack",
    "dot": "WarriorRend",
    "channel": "WarriorFlurryOfBlows",
    "buff": "TitanRage",
    "debuff": "WarriorMincer",
    "guard": "WarriorShieldBlock",
    "shield": "WarriorDefenseCombo",
    "control": "WarriorsForce",
    "instant": "MotivatedAggression",
    "mobility": "WarriorCharge",
    "restore": "WarriorInnerRage"
  }
};
 const oldMagic={weak:'MageFireArrow',heavy:'FireBolt',icebolt:'MageIceArrow',lightningbolt:'MageLightningArrow',channel:'MageLightningArrow'};
 const path=(p,k)=>{const stem=(p.v==='old'&&p.archetype==='magic'?oldMagic[k]:null)||map[p.archetype]?.[k];return stem?'./'+stem+'.(UITexture).png':null;};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function markup(p,k,fallback){const src=path(p,k);return src?'<img class="skill-texture" src="'+esc(src)+'" alt="" width="32" height="32" decoding="async" draggable="false"><span class="skill-icon-fallback" aria-hidden="true">'+esc(fallback)+'</span>':esc(fallback);}
 function set(el,p,k,fallback){const sig=(path(p,k)||'')+'|'+fallback;if(el.dataset.iconSignature===sig)return;el.dataset.iconSignature=sig;el.innerHTML=markup(p,k,fallback);}
 // Preserve a legible symbol if a texture is unavailable.
 document.addEventListener('error',e=>{const img=e.target;if(img?.classList?.contains('skill-texture')){img.hidden=true;img.classList.add('texture-failed');}},true);
 function meter(p,k,fallback){return '<span class="meter-skill-icon" aria-hidden="true">'+markup(p,k,fallback)+'</span>';}
 return {set,meter,path};
})();