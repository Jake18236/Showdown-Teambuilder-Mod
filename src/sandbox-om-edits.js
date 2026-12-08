// Refresh per-Pokemon OM state after manual edits without rerunning onBegin
// globally (which would replay unrelated boosts and transformations).
function qolSandboxNativeInnates(b,p){
 const abilities=p.species.abilities;
 if(p.ability===toID(abilities.S))return [];
 return Object.keys(abilities).filter(key=>key!=='S'&&(key!=='H'||!p.species.unreleasedHidden))
  .map(key=>toID(abilities[key])).filter(ability=>ability!==p.ability);
}
function qolSandboxReplaceInnates(b,p,next,key){
 const previous=p.m[key]||[],names=key==='innates'?next.map(id=>'ability:'+id):next;
 const oldNames=key==='innates'?previous.map(id=>'ability:'+id):previous;
 if(JSON.stringify(previous)===JSON.stringify(next))return false;
 p.m[key]=next.slice();
 for(const effect of oldNames)if(!names.includes(effect)&&p.volatiles[effect])p.removeVolatile(effect);
 if(p.isActive&&p.hp&&!p.fainted)for(const effect of names)if(!p.volatiles[effect])p.addVolatile(effect,p,b.dex.abilities.get(effect.slice(8)));
 return true;
}
const qolOmOriginalChangeSet=changeSet;
changeSet=function(s,p,set){
 const b=s.stream.battle,oldSpecies=p.baseSpecies.id,oldSetSpecies=toID(p.set.species),oldAbility=p.baseAbility,poke=b.dex.currentMod==='pokebilities';
 const previousStarts=s.editStarts;
 // End obsolete innates and install the new pool before primary ability/item
 // Start callbacks run; existing multi-team edit transactions keep their queue.
 if(poke&&!previousStarts)s.editStarts=[];
 try{
  qolOmOriginalChangeSet(s,p,set);
  if(oldSpecies!==p.baseSpecies.id||oldAbility!==p.baseAbility){
   if(poke)qolSandboxReplaceInnates(b,p,qolSandboxNativeInnates(b,p),'innates');
   if(oldSetSpecies!==toID(p.set.species)&&Object.hasOwn(p.m,'originalSpecies'))p.m.originalSpecies=b.dex.species.get(p.set.species).name;
  }
  if(poke&&!previousStarts){const starts=s.editStarts;s.editStarts=null;for(const start of starts)start();}
 }finally{if(poke)s.editStarts=previousStarts;}
};
const qolOmOriginalSandboxEdit=sandboxEdit;
sandboxEdit=async function(s,entry){
 const before=new Set(s.stream.battle.sides.flatMap(side=>side.pokemon));
 await qolOmOriginalSandboxEdit(s,entry);
 if(!['pokemon','team','teams'].includes(entry.kind))return;
 const b=s.stream.battle;let changed=false;
 if(b.dex.currentMod==='pokebilities')for(const side of b.sides)for(const p of side.pokemon)if(!before.has(p)){
  // Includes newly added bench slots, which never ran the format's onBegin.
  changed=qolSandboxReplaceInnates(b,p,qolSandboxNativeInnates(b,p),'innates')||changed;
 }
 if(b.dex.currentMod==='sharedpower'){
  const format=b.format.getSharedPower?b.format:b.dex.formats.get('gen9sharedpower');
  for(const side of b.sides)for(const p of side.pokemon){
   const next=[...format.getSharedPower(p)].map(id=>'ability:'+toID(id));
   changed=qolSandboxReplaceInnates(b,p,next,'abils')||changed;
  }
 }
 if(changed){refreshEditedRequests(s);b.sendUpdates();}
};
