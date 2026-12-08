// Champions-specific editor defaults. Mechanics and legality still come from
// the selected base format plus its explicit challenge rules, not OM presets.
const CHAMPIONS_EDITOR_RULES={
 standardag:['Obtainable','Team Preview','Cancel Mod','Endless Battle Clause','Adjust Level = 50','Species Clause','Item Clause = 1','Min Team Size = 6'],
 standard:['Standard AG','Sleep Moves Clause','Nickname Clause','OHKO Clause','Evasion Clause'],
 standarddoubles:['Standard AG','Nickname Clause','OHKO Clause','Evasion Moves Clause','Gravity Sleep Clause'],
 standardnatdex:['Obtainable','NatDex Mod','Team Preview','Cancel Mod','Endless Battle Clause','Species Clause','Level Clause Mod','Sleep Moves Clause','Nickname Clause','OHKO Clause','Evasion Clause','Z-Move Clause','Terastal Clause'],
 standarddraft:['Standard AG','Nickname Clause','Sleep Clause Mod','OHKO Clause','Evasion Clause','!Item Clause'],
 flatrules:['Obtainable','Team Preview','Species Clause','Nickname Clause','Item Clause = 1','Adjust Level = 50','Picked Team Size = Auto','Min Team Size = 6','Cancel Mod'],
};
const CHAMPIONS_BASE_EDITOR_RULES={"gen9championsou":["Standard"],"gen9championsuu":["[Gen 9 Champions] OU"],"gen9championsdoubles":["Standard Doubles"],"gen9championsbssregmc":["Flat Rules","VGC Timer"],"gen9championsvgc2026regmc":["Flat Rules","VGC Timer","Open Team Sheets"],"gen9championsvgc2026regmcbo3":["Flat Rules","VGC Timer","Force Open Team Sheets","Best of = 3"],"gen9championscustomgame":["Team Preview","Cancel Mod","Max Team Size = 24","Max Move Count = 24","Max Level = 9999","Default Level = 50"],"gen9championsdoublescustomgame":["Team Preview","Cancel Mod","Max Team Size = 24","Max Move Count = 24","Max Level = 9999","Default Level = 50"],"gen9championsmegaevolutionbattle":["Flat Rules","VGC Timer"],"gen9championsdraft":["Standard Draft"],"gen9champions4v4doublesdraft":["Flat Rules","VGC Timer"],"gen9championsnatdexdraft":["Standard Draft","NatDex Mod"],"gen9championsnationaldex":["Standard NatDex"],"gen9championsdoublesou":["Standard Doubles","Evasion Abilities Clause"],"gen9championsvgc2026regmd":["Flat Rules","VGC Timer","Open Team Sheets"],"gen9championsvgc2026regmdbo3":["Flat Rules","VGC Timer","Force Open Team Sheets","Best of = 3"],"gen9championsbssregmd":["Flat Rules","VGC Timer"]};
const INHERITED_EDITOR_FORMAT_RULES={"gen9ou":["Standard","Evasion Abilities Clause","Sleep Moves Clause","!Sleep Clause Mod"],"gen9anythinggoes":["Standard AG"],"gen9customgame":["Team Preview","Cancel Mod","Max Team Size = 24","Max Move Count = 24","Max Level = 9999","Default Level = 100"],"gen9balancedhackmons":["OHKO Clause","Evasion Clause","Species Clause","Team Preview","HP Percentage Mod","Cancel Mod","Sleep Moves Clause","Endless Battle Clause","Hackmons Forme Legality","Species Reveal Clause","Terastal Clause"],"gen9purehackmons":["Team Preview","HP Percentage Mod","Cancel Mod","Hackmons Forme Legality","Species Reveal Clause","Endless Battle Clause"],"gen9almostanyability":["Standard OMs","!Obtainable Abilities","Ability Clause = 1","Sleep Moves Clause","Terastal Clause"],"gen9stabmons":["Standard OMs","STABmons Move Legality","Sleep Moves Clause","Terastal Clause"],"gen9godlygift":["Standard OMs","Evasion Abilities Clause","Evasion Items Clause","Sleep Moves Clause","Godly Gift Mod"]};
function isChampionsBuilderFormat(format){return /^gen\d+champions/.test(String(format||'').split('@@@')[0]);}
function editorRuleChildren(id,format){return isChampionsBuilderFormat(format)&&Object.hasOwn(CHAMPIONS_EDITOR_RULES,id)?CHAMPIONS_EDITOR_RULES[id]:isChampionsBuilderFormat(format)&&CHAMPIONS_BASE_EDITOR_RULES[id]||INHERITED_EDITOR_FORMAT_RULES[id]||SHOWDOWN_RULE_INHERITANCE[id];}
function championsBaseEditorRules(format){return CHAMPIONS_BASE_EDITOR_RULES[String(format||'').split('@@@')[0]]||[];}
const codedFormatLegalityCache=new Map();
function codedFormatLegality(format){
 if(!String(format||'').includes('@@@'))return null;
 const base=String(format).split('@@@')[0],rules=CHAMPIONS_BASE_EDITOR_RULES[base]||INHERITED_EDITOR_FORMAT_RULES[base];
 if(!rules)return null;
 if(codedFormatLegalityCache.has(format))return codedFormatLegalityCache.get(format);
 const clauses=computeClauseRules({ruleset:rules},format);
 if(codedFormatLegalityCache.size>=64)codedFormatLegalityCache.delete(codedFormatLegalityCache.keys().next().value);
 codedFormatLegalityCache.set(format,clauses);return clauses;
}
function codedFormeFreedom(format){const rules=codedFormatLegality(format);return !!rules&&!rules.has('obtainableformes');}
function patchCodedFormeSelection(){
 return patchMethod(window.TeambuilderRoom?.prototype,'setPokemon','__qolCodeFormeFreedom',original=>function(val,...args){
  const dex=this.curTeam?.dex,species=dex?.species?.get(val),prior=this.curSet?.species;
  const rules=codedFormatLegality(this.curTeam?.format);
  const result=species?.exists&&rules&&!rules.has('obtainableformes')?withSpeciesOverrides(dex,species,{requiredItems:[],requiredItem:''},()=>original.call(this,val,...args)):original.call(this,val,...args);
  // Native code also uses a case-sensitive "hackmons" substring here; an
  // explicit re-addition of Obtainable Formes must take priority over that.
  if(rules?.has('obtainableformes')&&species?.exists&&prior!==species.name&&species.requiredItems?.length===1&&this.curSet?.item!==species.requiredItems[0]){
   this.curSet.item=species.requiredItems[0];this.$?.('input[name=item]').val(this.curSet.item);refreshItemIcon(this);this.save?.();
  }
  return result;
 });
}
function paintCodedGenderChoices(room){
 const rules=codedFormatLegality(room?.curTeam?.format);if(!rules||rules.has('obtainablemisc'))return;
 for(const row of room.el.querySelectorAll('.detailsform .formrow')){
  if(row.querySelector('.formlabel')?.textContent.trim()!=='Gender:'||row.dataset.qolFreeGender)continue;
  const content=[...row.children].find(el=>el.tagName==='DIV');if(!content)continue;
  content.replaceChildren();row.dataset.qolFreeGender='true';
  for(const [value,text]of [['M','Male'],['F','Female'],['N','Genderless']]){
   const label=document.createElement('label'),input=document.createElement('input');label.className='checkbox inline';input.type='radio';input.name='gender';input.value=value;input.checked=room.curSet?.gender===value;label.append(input,document.createTextNode(' '+text));content.append(label,document.createTextNode(' '));
  }
 }
}
function challengeEditorValues(format,ops){
 const values=new Map();
 const apply=(raw,path=new Set(),removing=false)=>{
  const op=parseChallengeRule(raw);if(!op||path.has(op.id))return;
  const remove=removing||op.kind==='remove';
  if(remove)values.delete(op.id);else if(['value','replace'].includes(op.kind))values.set(op.id,op.value);
  if(['rule','remove'].includes(op.kind))for(const child of editorRuleChildren(op.id,format)||[])apply(child,new Set([...path,op.id]),remove);
 };
 for(const raw of ops)apply(raw);return values;
}
function championsBuilderStat(dex,format,stat,set,evOverride,natureOverride){
 const species=dex.species.get(set.species),base=species.baseStats[stat];
 if(stat==='hp'&&base===1)return 1;
 const sp=evOverride===undefined?(set.evs?.[stat]||0):evOverride;
 const level=set.level||window.Dex.formats.get(format).defaultLevel;
 const profile=editorRuleProfile(format);
 let raw=profile.clauses.has('levelclausemod')?Math.floor((2*base+31+Math.max(2*sp-1,0))*level/100)+(stat==='hp'?level+10:5):base+sp+(stat==='hp'?75:20);
 if(stat==='hp')return raw;
 const nature=window.BattleNatures?.[set.nature];
 const multiplier=natureOverride||(nature?.plus===nature?.minus?1:nature?.plus===stat?1.1:nature?.minus===stat?0.9:1);
 return natureStatValue(raw,multiplier,hasOverflowStatMod(format));
}
function patchChampionsBuilderDefaults(){
 if(!window.Dex?.formats?.get)return false;
 return patchMethod(window.Dex.formats,'get','__qolChampionsCodeDefaults',original=>{
 const levels=new Map();
 return function(format,...args){
  const result=original.call(this,format,...args);
  if(typeof format!=='string'||!format.includes('@@@')||!isChampionsBuilderFormat(format))return result;
  const base=original.call(this,format.split('@@@')[0],...args);
  const key=format+'|'+base.defaultLevel;
  if(levels.has(key))return {...result,defaultLevel:levels.get(key)};
  const values=challengeEditorValues(format,[...championsBaseEditorRules(format),...formatRuleTokens(format).map(op=>op.raw)]);
  const value=values.get('adjustlevel')||values.get('defaultlevel');
  const inherited=challengeEditorValues(format,championsBaseEditorRules(format));
  const level=/^\d+$/.test(value||'')?Number(value):inherited.has('adjustlevel')&&!values.has('adjustlevel')?100:base.defaultLevel||50;
  if(levels.size>=64)levels.delete(levels.keys().next().value);levels.set(key,level);
  return {...result,defaultLevel:level};
 };});
}
