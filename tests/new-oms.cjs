const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),script=fs.readFileSync(path.join(root,'showdown-teambuilder.user.js'),'utf8');
const ctx=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,crypto:require('crypto').webcrypto,self:{postMessage(){}}});
vm.runInContext(require('./load-engine.cjs').source()+';globalThis.engine={Dex,Battle:load("/ps/sim/battle").Battle};',ctx);
const api=require('../src/calc-simulator.js')(ctx.engine),Dex=ctx.engine.Dex,calc=require('@smogon/calc'),g=calc.Generations.get(9);
const P=(name,o={})=>new calc.Pokemon(g,name,{ability:'No Ability',...o}),M=(name,o={})=>new calc.Move(g,name,o);
function check(name,fn){if(process.argv.includes('--quick')&&/Everything pools|every confirmed/.test(name))return;fn();console.log('PASS '+name);}
const core=vm.createContext({console,MOD:{THE_CARD_GAME:'tcg',MIX_AND_MEGA:'mnm',CROSS_EVOLUTION:'ce'},window:{BattleTypeChart:Dex.data.TypeChart},getActiveMods:()=>[],toID:x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'')});
vm.runInContext(script.slice(script.indexOf('    const cardGameType'),script.indexOf("    // Start from the stone's typing")),core);
check('TCG chart and collapsed typing match all 100 native matchups, including airborne Normal',()=>{
 const chart=core.typeChartForMods(Dex,['tcg']),types=Object.keys(chart).map(t=>t[0].toUpperCase()+t.slice(1));assert.equal(types.length,10);assert.equal(vm.runInContext("cardGameType('Fairy')",core),'Psychic');
 const a=P('Mew');a.types=['Stellar'];const d=P('Mew');d.types=['Water'];
 const neutral=api.calculate(a,d,M('Tackle',{overrides:{type:'Dragon'}}),{},{modes:['thecardgame']}).rolls[15];
 for(const attack of types)for(const defense of types){d.types=[defense];const code=chart[defense.toLowerCase()].damageTaken[attack],factor=code===1?2:code===2?.5:code===3?0:1;
 const r=api.calculate(a,d,M('Tackle',{overrides:{type:attack}}),{},{modes:['thecardgame']});assert.equal(r.rolls[15],factor===0?0:Math.floor(neutral*factor),attack+' vs '+defense);}
});
check('TCG Normal is grounded by Gravity, inverse follows native chart, and Stealth Rock stays super-effective',()=>{
 const a=P('Mew'),d=P('Pidgeot'),m=M('Earth Power');
 assert.equal(api.calculate(a,d,m,{},{modes:['thecardgame']}).rolls[15],0);
 assert(api.calculate(a,d,m,{isGravity:true},{modes:['thecardgame']}).rolls[15]>0);
 assert(api.calculate(a,d,m,{},{modes:['thecardgame','inverse']}).rolls[15]>0);
 const r=api.calculate(a,d,M('Tackle'),{defenderSide:{isSR:true}},{modes:['thecardgame']});assert.equal(r.hazards,Math.floor(d.rawStats.hp/4));
});
check('Type Split uses the final type after abilities and retains offensive/defensive stat overrides',()=>{
 const a=P('Primarina',{ability:'Liquid Voice'}),d=P('Mew');let r=api.calculate(a,d,M('Hyper Voice'),{},{modes:['typesplit']});assert.equal(r.move.type,'Water');assert.equal(r.move.category,'Special');
 r=api.calculate(P('Mew'),d,M('Shadow Ball'),{},{modes:['typesplit']});assert.equal(r.move.category,'Physical');
 r=api.calculate(P('Mew'),d,M('Secret Sword'),{},{modes:['typesplit']});assert.equal(r.offenseStat,'atk');
 r=api.calculate(P('Mew'),d,M('Psyshock'),{},{modes:['typesplit']});assert.equal(r.move.overrideDefensiveStat,'def');
 r=api.calculate(P('Skarmory'),d,M('Body Press'),{},{modes:['typesplit']});assert.equal(r.offenseStat,'def');
 r=api.calculate(P('Mew'),d,M('Shadow Ball'),{},{modes:['typesplit','thecardgame']});assert.equal(r.move.type,'Psychic');assert.equal(r.move.category,'Special');
 r=api.calculate(P('Abomasnow',{moves:['Rock Slide','Splash']}),d,M('Rock Slide'),{},{modes:['thecardgame','typesplit','revelationmons','inverse'],slot:0});assert.equal(r.move.type,'Grass');assert.equal(r.move.category,'Special');
});
check('Cross Evolution and Frantic Fusions reject both selection orders',()=>{assert(api.conflict(['crossevolution'],'franticfusions'));assert(api.conflict(['franticfusions'],'crossevolution'));assert(api.conflict(['thecardgame'],'passiveaggressive'));assert.equal(api.conflict(['thecardgame'],'typesplit'),'');});
check('simulator weight input affects Low Kick and Grass Knot without overwriting natural species data',()=>{
 const a=P('Mew'),d=P('Mew');const light=api.calculate(a,d,M('Low Kick'),{},{modes:['inverse']});d.weightkg=250;
 for(const move of ['Low Kick','Grass Knot']){const heavy=api.calculate(a,d,M(move),{},{modes:['inverse']});assert.equal(heavy.defender.getWeight(),2500);assert(heavy.rolls[15]>light.rolls[15]);}
 assert.equal(Dex.species.get('Mew').weightkg,4);
});
const q=fs.readFileSync(path.join(root,'src/calc-ui.js'),'utf8'),koctx=vm.createContext({});vm.runInContext(q.slice(q.indexOf('    function qolCalcKO('),q.indexOf('    function qolCalcWrap(')),koctx);
const describer=require('../src/calc-descriptions.js')({getDex:()=>Dex,simulate:api.calculate});
function describe(a,d,move,modes,types={},fieldOptions={}){
 const field=new calc.Field(fieldOptions),details=api.calculate(a,d,move,field,{modes,types});const result=calc.calculate(g,a,d,move,field);result.damage=details.rolls.some(value=>value>0)?details.rolls:0;result.move.type=details.move.type;result.move.category=details.move.category;
 let ko;result.kochance=()=>ko||(ko=koctx.qolCalcKO(result,details));
 describer.decorate(result,details,{a,d,move,field,gen:9,modes,activeMods:modes,types});return {result,details,text:result.fullDesc()};
}
check('Fortemons descriptions include inherited Sharpness and an exact active-mod suffix',()=>{
 const r=describe(P('Gallade',{ability:'Sharpness',item:'Sacred Sword'}),P('Abomasnow'),M('Close Combat'),['fortemons']);assert(r.text.includes('Sharpness'));assert(r.result.qolCopyDesc().endsWith('[Forte]'));assert.equal(r.result.fullDesc(),r.text);
});
check('unnatural types and relevant Tera Override effects are described, with irrelevant effects omitted',()=>{
 const a=P('Abomasnow'),d=P('Garganacl');a.qolTeraType='Rock';let r=describe(a,d,M('Freeze-Dry'),['teraoverride']);assert(r.text.includes('Freeze-Dry (Tera Override: Rock)'));
 r=describe(a,P('Tangrowth'),M('Freeze-Dry'),['teraoverride']);assert(!r.text.includes('Tera Override: Rock'));assert(r.result.qolCopyDesc().endsWith('[TO]'));
 const fat=P('Tangrowth',{ability:'Thick Fat'});fat.qolTeraType='Rock';r=describe(a,fat,M('Freeze-Dry'),['teraoverride']);assert(!r.text.includes('Freeze-Dry (Tera Override: Rock)'));
 d.types=['Fire','Normal'];r=describe(a,d,M('Earth Power'),['inverse']);assert(r.text.includes('Fire/Normal Garganacl'));
});
check('clean formatting separates type/category and puts suffix only in copied text',()=>{
 const a=P('Mew'),d=P('Mew');const r=describe(a,d,M('Leech Life'),['thecardgame','typesplit']);
 assert(r.text.includes('Leech Life (Special)(Grass)'));assert(!r.text.endsWith('[TCG + TSplit]'));assert(r.result.qolCopyDesc().endsWith('[TCG + TSplit]'));
 const shared=P('Mew');shared.qolSharedAbilities=['Huge Power','Pure Power','Tough Claws'];const sp=describe(shared,d,M('Body Slam'),['sharedpower']);for(const name of shared.qolSharedAbilities)assert(sp.text.includes(name));assert(!sp.text.includes(' + '));
 const gallade=describe(P('Gallade',{ability:'Inner Focus'}),d,M('Aqua Cutter'),['pokebilities']);assert(gallade.text.includes('Sharpness'));assert(!gallade.text.includes('Inner Focus'));
 const cross=P('Pichu');cross.qolCross='Gyarados';cross.qolFormTrace=[{mod:'crossevolution',source:'Gyarados',before:{spa:35},after:{spa:80}}];
 const ce=describe(cross,d,M('Thunderbolt'),['inverse']);assert(ce.text.includes('Pichu (CE: Gyarados)'));assert(!ce.text.includes('35→80'));
});
check('KO text names Leftovers recovery and descriptions stay stable on repeated move visits',()=>{
 const r=describe(P('Abomasnow'),P('Abomasnow',{item:'Leftovers'}),M('Blizzard'),['fullpotential']);assert(r.text.includes('Leftovers recovery'));for(let i=0;i<25;i++)assert.equal(r.result.fullDesc(),r.text);
});

check('direct-return damage modifiers are named only when relevant',()=>{
 const a=P('Mew');a.qolSharedAbilities=['Adaptability'];
 const stab=describe(a,P('Mew'),M('Psychic'),['sharedpower']);assert(stab.text.includes('Adaptability'));
 const other=describe(a,P('Mew'),M('Surf'),['sharedpower']);assert(!other.text.includes('Adaptability'));
 const plain=describe(P('Mew'),P('Mew'),M('Psychic'),['sharedpower']);assert(stab.details.rolls[15]>plain.details.rolls[15]);
});
check('Everything pools exclude harmful effects and work with actual native mechanics',()=>{
 const src=fs.readFileSync(path.join(root,'src/calc-ui.js'),'utf8');const c=vm.createContext({qolCalcEngine:{dex:Dex},calcOmGenNumber:()=>9});vm.runInContext(src.slice(0,src.indexOf('    // The simulator')),c);
 const abilities=Array.from(c.qolCalcEverything('abilities')),items=Array.from(c.qolCalcEverything('items'));
 for(const name of ['Adaptability','Huge Power'])assert(abilities.includes(name));for(const name of ['Neutralizing Gas','Truant','Slow Start','Defeatist','Klutz'])assert(!abilities.includes(name));
 for(const name of ['Life Orb','Leftovers'])assert(items.includes(name));for(const name of ['Flame Orb','Toxic Orb','Sticky Barb','Iron Ball'])assert(!items.includes(name));
 for(const [mode,pool,key]of [['sharedpower',abilities,'qolSharedAbilities'],['sharingiscaring',items,'qolSharedItems']]){const a=P('Mew');a[key]=pool;const r=api.calculate(a,P('Mew'),M('Psychic'),{},{modes:[mode]});assert(r.rolls.every(Number.isFinite));r.residualAt(100,1);const d=P('Mew');d[key]=pool;const both=api.calculate(a,d,M('Psychic'),{},{modes:[mode]});assert(both.rolls.every(Number.isFinite));both.residualAt(100,1);console.log('Everything '+mode+': '+pool.length);}
});

check('descriptions include direct, single-event, field and held-item contributors',()=>{
 const cases=[
 [P('Mew'),P('Mew',{ability:'Levitate'}),M('Earthquake'),{},'Levitate'],
 [P('Mew'),P('Mew',{item:'Air Balloon'}),M('Earthquake'),{},'Air Balloon'],
 [P('Mew'),P('Mew'),M('Body Slam'),{defenderSide:{isReflect:true}},'Reflect'],
 [P('Mew'),P('Mew'),M('Flamethrower'),{weather:'Sun'},'Sun'],
 [P('Mew'),P('Mew'),M('Thunderbolt'),{terrain:'Electric'},'Electric'],
 [P('Mew',{status:'brn'}),P('Mew'),M('Body Slam'),{},'burned'],
 [P('Mew',{item:'Expert Belt'}),P('Abomasnow'),M('Flamethrower'),{},'Expert Belt'],
 [P('Mew'),P('Abomasnow',{item:'Occa Berry'}),M('Flamethrower'),{},'Occa Berry'],
 [P('Mew',{ability:'Mold Breaker'}),P('Mew',{ability:'Fur Coat'}),M('Body Slam'),{},'Mold Breaker'],
 [P('Mew',{ability:'Mold Breaker'}),P('Mew',{ability:'Fur Coat',item:'Ability Shield'}),M('Body Slam'),{},'Ability Shield']
 ];
 for(const [a,d,m,field,name]of cases){const r=describe(a,d,m,['sharedpower'],{},field);assert(r.text.includes(name),name+': '+r.text);}
});

check('entry, immunity and residual effect names survive formatting',()=>{const a=P('Zacian',{ability:'Intrepid Sword',abilityOn:true}),r=describe(a,P('Mew'),M('Body Slam'),['sharedpower']);assert(r.text.includes('Intrepid Sword'),r.text);});

check('shared Unnerve is named when it prevents a resist berry',()=>{const a=P('Mew');a.qolSharedAbilities=['Unnerve'];const d=P('Abomasnow',{item:'Occa Berry'});const r=describe(a,d,M('Flamethrower'),['sharedpower']);const base=describe(P('Mew'),d,M('Flamethrower'),['sharedpower']);assert(r.text.includes('Unnerve'),r.text);assert(r.details.rolls[15]>base.details.rolls[15]);});

check('Ripen berry callbacks are calculated and named without consuming later trials',()=>{const d=P('Abomasnow',{ability:'Ripen',item:'Occa Berry'}),a=P('Mew'),r=describe(a,d,M('Flamethrower'),['sharedpower']);const base=describe(a,P('Abomasnow',{item:'Occa Berry'}),M('Flamethrower'),['sharedpower']);assert(r.text.includes('Ripen'));assert(r.text.includes('Occa Berry'));assert(r.details.rolls[15]<base.details.rolls[0]);assert(r.details.rolls.every((n,i)=>!i||n>=r.details.rolls[i-1]));});

check('suppression sources replace stale native ability labels',()=>{const gas=describe(P('Mew',{ability:'Neutralizing Gas'}),P('Mew',{ability:'Fur Coat'}),M('Body Slam'),['sharedpower']);assert(gas.text.includes('Neutralizing Gas'),gas.text);assert(!gas.text.includes('Fur Coat'));const a=P('Mew');a.qolSharedAbilities=['Mold Breaker'];const mold=describe(a,P('Mew',{ability:'Fur Coat'}),M('Body Slam'),['sharedpower']);assert(mold.text.includes('Mold Breaker'));assert(!mold.text.includes('Fur Coat'));});

check('KO descriptions retain condition and terrain recovery sources',()=>{const r=describe(P('Mew'),P('Mew'),M('Tackle'),['sharedpower'],{},{terrain:'Grassy',defenderSide:{isSeeded:true}});assert(r.text.includes('Leech Seed'),r.text);assert(r.text.includes('Grassy Terrain'),r.text);const boots=describe(P('Mew'),P('Mew',{item:'Heavy-Duty Boots'}),M('Tackle'),['sharedpower'],{},{defenderSide:{isSR:true}});assert(boots.text.includes('Heavy-Duty Boots'));});

check('dependent abilities and boosted entry sources are named',()=>{const a=P('Mew',{ability:'Aura Break'});a.qolSharedAbilities=['Dark Aura'];const aura=describe(a,P('Mew'),M('Dark Pulse'),['sharedpower']);assert(aura.text.includes('Aura Break'),aura.text);assert(aura.text.includes('Dark Aura'));const sword=P('Mew',{ability:'Simple'});sword.qolSharedAbilities=['Intrepid Sword'];const entry=describe(sword,P('Mew'),M('Body Slam'),['sharedpower']);assert(entry.text.includes('Intrepid Sword'));assert(entry.text.includes('Simple'),entry.text);});

check('every confirmed ability/item contributor is emitted across native modifier abilities',()=>{let calculations=0,contributors=0;for(const ability of Dex.abilities.all().filter(a=>a.exists&&a.gen<=9&&Object.keys(a).some(k=>/on.*(BasePower|ModifySTAB|ModifyDamage|ModifyAtk|ModifyDef|ModifySpA|ModifySpD)$/.test(k))))for(const name of ['Body Slam','Flamethrower','Dark Pulse']){const a=P('Mew',{ability:ability.name}),d=P('Mew',{item:'Leftovers'});const r=describe(a,d,M(name),['sharedpower','noholdsbarred'],{},{weather:'Sun'});for(const effect of r.details.effects.filter(e=>e.phase==='damage'&&['Ability','Item'].includes(e.kind)&&e.side&&r.details.contributes(e))){if(effect.name==='Aura Break'&&!r.details.effects.some(e=>['Dark Aura','Fairy Aura'].includes(e.name)))continue;assert(r.text.includes(effect.name),effect.name+': '+r.text);contributors++;}calculations++;}console.log('AUDIT description coverage: '+calculations+' calculations, '+contributors+' observed contributors');});

check('every confirmed item contributor is emitted across native modifier items',()=>{let calculations=0,contributors=0;for(const item of Dex.items.all().filter(a=>a.exists&&a.gen<=9&&Object.keys(a).some(k=>/on.*(BasePower|ModifyDamage|ModifyAtk|ModifyDef|ModifySpA|ModifySpD)$/.test(k))))for(const name of ['Body Slam','Flamethrower','Surf','Dark Pulse','Earthquake']){const a=P('Mew',{item:item.name}),d=P('Mew',{item:item.name});const r=describe(a,d,M(name),['sharingiscaring']);for(const effect of r.details.effects.filter(e=>e.phase==='damage'&&e.kind==='Item'&&e.side&&r.details.contributes(e))){assert(r.text.includes(effect.name),effect.name+': '+r.text);contributors++;}calculations++;}console.log('AUDIT item description coverage: '+calculations+' calculations, '+contributors+' observed contributors');});

check('explicit weather and terrain do not credit redundant setters',()=>{const sun=describe(P('Mew',{ability:'Drought'}),P('Mew'),M('Flamethrower'),['sharedpower'],{},{weather:'Sun'});assert(!sun.text.includes('Drought'),sun.text);assert(sun.text.includes('Sun'));const terrain=describe(P('Mew',{ability:'Electric Surge'}),P('Mew'),M('Thunderbolt'),['sharedpower'],{},{terrain:'Electric'});assert(!terrain.text.includes('Electric Surge'),terrain.text);assert(terrain.text.includes('Electric Terrain'));});

check('weather/item/screen suppression is visible without stale applied-effect labels',()=>{const air=describe(P('Mew',{ability:'Air Lock'}),P('Mew'),M('Flamethrower'),['sharedpower'],{},{weather:'Sun'});assert(air.text.includes('Air Lock'),air.text);assert(!air.text.includes('in Sun'));const room=describe(P('Mew',{item:'Choice Band'}),P('Mew'),M('Body Slam'),['sharedpower'],{},{isMagicRoom:true});assert(room.text.includes('Magic Room'),room.text);const a=P('Mew');a.qolSharedAbilities=['Infiltrator'];const screen=describe(a,P('Mew'),M('Body Slam'),['sharedpower'],{},{defenderSide:{isReflect:true}});assert(screen.text.includes('Infiltrator'));assert(!screen.text.includes('through Reflect'),screen.text);});

check('entry ability provenance identifies the owner as well as the affected side',()=>{const r=describe(P('Mew'),P('Salamence',{ability:'Intimidate',abilityOn:true}),M('Body Slam'),['sharedpower']);assert(r.text.includes('Intimidate Salamence'),r.text);assert(!r.text.includes('Intimidate Mew'));assert(r.details.effects.some(e=>e.name==='Intimidate'&&e.side==='defender'&&e.affectedSide==='attacker'));});

check('boost prevention and restoration contributors are retained',()=>{const d=P('Salamence',{ability:'Intimidate',abilityOn:true});const focus=describe(P('Mew',{ability:'Inner Focus'}),d,M('Body Slam'),['sharedpower']);assert(focus.text.includes('Inner Focus'),focus.text);const herb=describe(P('Mew',{item:'White Herb'}),d,M('Body Slam'),['sharedpower']);assert(herb.text.includes('White Herb'),herb.text);});

check('multihit overkill trials stay independent and Parental Bond retains its second hit',()=>{const a=P('Mew'),d=P('Magikarp'),move=M('Tail Slap',{hits:5});d.originalCurHP=1;const plain=api.calculate(a,d,move,{},{}),forte=api.calculate(a,d,move,{},{modes:['fortemons']});assert.deepEqual(forte.rolls,plain.rolls);assert(forte.rolls[0]>.7*forte.rolls[15]);const parent=P('Mew',{ability:'Parental Bond'}),target=P('Mew');const native=calc.calculate(g,parent,target,M('Body Slam')).range();const r=api.calculate(parent,target,M('Body Slam'),{},{modes:['sharedpower']});assert.deepEqual([r.rolls[0],r.rolls[15]],native);});

check('post-move type changes do not affect current multihit damage',()=>{const a=P('Mew',{ability:'Parental Bond'}),r=describe(a,P('Tangrowth',{ability:'Color Change'}),M('Flamethrower'),['sharedpower']);const plain=describe(a,P('Tangrowth'),M('Flamethrower'),['sharedpower']);assert(!r.text.includes('Color Change'),r.text);assert.deepEqual(r.details.rolls,plain.details.rolls);});

check('irrelevant shared abilities are absent and removing Illuminate does not change attribution',()=>{
 const active=['Adaptability','Transistor','Hadron Engine','Neuroforce','Analytic','Rivalry','Parental Bond','Illuminate','Infiltrator','Propeller Tail',"Mind's Eye",'Gulp Missile','Levitate','Unaware'];
 const a=P('Abra');a.types=['Electric'];a.qolSharedAbilities=active;
 const d=P('Abomasnow');const move=M('Surf');move.type='Electric';
 const r=describe(a,d,move,['sharedpower','noholdsbarred','inverse']);
 for(const name of ['Illuminate','Infiltrator','Propeller Tail',"Mind's Eye",'Gulp Missile','Unaware'])assert(!r.text.includes(name),name+': '+r.text);
 const b=P('Abra');b.types=['Electric'];b.qolSharedAbilities=active.filter(n=>n!=='Illuminate');
 const without=describe(b,d,move,['sharedpower','noholdsbarred','inverse']);
 assert.deepEqual(r.details.rolls,without.details.rolls);assert.equal(r.text,without.text);
 b.qolSharedAbilities.reverse();assert.equal(describe(b,d,move,['sharedpower','noholdsbarred','inverse']).text,r.text);
});
check('held items and Forte names are listed only when they change the selected attack',()=>{
 const a=P('Mew',{item:'Expert Belt'});const r=describe(a,P('Mew'),M('Surf'),['sharedpower']);assert(!r.text.includes('Expert Belt'));
 const forte=describe(P('Gallade',{ability:'Sharpness',item:'Sacred Sword'}),P('Mew'),M('Close Combat'),['fortemons']);assert(forte.text.includes('Sacred Sword'));assert(forte.text.includes('Sharpness'));
});

check('format and rule hooks never become printable field effects',()=>{
 const source=fs.readFileSync(path.join(root,'src/calc-simulator.js'),'utf8').replace('const result={rolls,',"tracePhase='damage';recordEffect({...format,effectType:'Condition'},ap);recordEffect({...Dex.formats.get('Inverse Mod'),effectType:'Condition'},ap);recordEffect(b.dex.conditions.get('reflect'),dp);tracePhase='';const result={rolls,");
 const injected=new Function(source+';return createQolCalcSimulator;')()(ctx.engine);
 const r=injected.calculate(P('Mew'),P('Mew'),M('Body Slam'),{},{modes:['sharedpower','inverse']});
 assert(!r.effects.some(e=>/Gen 9|Shared Power|Inverse Mod/.test(e.name)),JSON.stringify(r.effects));assert(r.effects.some(e=>e.name==='Reflect'));
 const formatted=describe(P('Mew'),P('Mew'),M('Body Slam'),['sharedpower','inverse']);
 assert(!formatted.text.includes('[Gen 9]'));assert(!formatted.text.endsWith('[SP + Inverse]'));assert(formatted.result.qolCopyDesc().endsWith('[SP + Inverse]'));
});

check('activated ability provenance is retained and inactive fast Analytic is omitted',()=>{
 const active=describe(P('Mew',{ability:'Electromorphosis',abilityOn:true}),P('Arcanine'),M('Thunderbolt'),['inverse']);assert(active.text.includes('Electromorphosis'),active.text);
 const fast=P('Mew',{ability:'Analytic'}),plain=describe(P('Mew'),P('Arcanine'),M('Psychic'),['inverse']),analytic=describe(fast,P('Arcanine'),M('Psychic'),['inverse']);assert.deepEqual(analytic.details.rolls,plain.details.rolls);assert(!analytic.text.includes('Analytic'),analytic.text);
 const nature=describe(P('Mew'),P('Arcanine'),M('Nature Power'),['sharedpower']);assert(nature.text.includes('Nature Power (Tri Attack)'),nature.text);assert(nature.details.rolls[15]>0);
});
check('Nature Power resolves each terrain through native callbacks and respects Prankster immunity',()=>{
 for(const terrain of [undefined,'Electric','Grassy','Misty','Psychic']){
  const a=P('Mew'),d=P('Arcanine'),m=M('Nature Power'),f=new calc.Field({terrain});
  assert.deepEqual(Array.from(api.calculate(a,d,m,f,{modes:['sharedpower']}).rolls),calc.calculate(g,a,d,m,f).damage,terrain);
 }
 const a=P('Mew',{ability:'Prankster'}),d=P('Umbreon'),m=M('Nature Power');assert(api.calculate(a,d,m,{},{modes:['sharedpower']}).rolls.every(n=>n===0));
});

check('primal-weather descriptions use resolved weather instead of stale Snow input',()=>{
 const a=P('Inteleon',{ability:'Primordial Sea',item:'Choice Specs'}),d=P('Abomasnow',{ability:'Snow Warning'}),r=describe(a,d,M('Weather Ball'),['pokebilities'],{},{weather:'Snow'});
 assert.equal(r.details.move.type,'Water');assert.equal(r.details.move.basePower,100);assert(!/in Snow|in Hail|unavailable/.test(r.text),r.text);assert.equal(r.result.rawDesc.weather,'Heavy Rain');
});
