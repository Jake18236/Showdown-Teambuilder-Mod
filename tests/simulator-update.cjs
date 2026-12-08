const vm=require('vm'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const root=path.join(__dirname,'..'),metadata=require('../simulator-version.json');
const c=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,self:{postMessage(){}}});
vm.runInContext(require('./load-engine.cjs').source()+';globalThis.engine={Dex,TeamValidator:load("/ps/sim/team-validator").TeamValidator,Battle:load("/ps/sim/battle").Battle};',c);
const {Dex,TeamValidator,Battle}=c.engine,d=Dex.mod('champions');
assert.equal(require('./load-engine.cjs').hash,metadata.sourceSha256);
assert.equal(d.species.get('Porygon-Z').baseSpecies,'Porygon-Z');assert.equal(d.species.get('Porygon-Z').isNonstandard,null);
for(const id of ['Porygon','Porygon2'])assert.equal(d.species.get(id).isNonstandard,'Past');
// No species unban: current roster data must suffice. Future Special Order
// intentionally uses its specific whitelist entry, rather than +Future.
const code=require('./fixtures/champions-bh-current.json').code.replace(/^\/challenge\s*/,'').replace(/,\s*\+Porygon-Z/i,'');
const format=Dex.formats.get(Dex.formats.validate(code)),rules=Dex.formats.getRuleTable(format),v=new TeamValidator(format);
const make=()=>['Porygon-Z','Gengar-Mega','Charizard-Mega-X','Charizard-Mega-Y','Regidrago','Registeel'].map(species=>({species,item:'Leftovers',ability:'Regenerator',moves:['Flamethrower'],evs:{hp:32,atk:32,def:32,spa:32,spd:32,spe:32}}));
assert.equal(v.validateTeam(make()),null);
for(const species of ['Porygon','Porygon2','Mew','Eternatus-Eternamax']){const t=make();t[0].species=species;assert(v.validateTeam(t)?.length,species);}
for(const value of [33,252]){const t=make();t[0].evs.spe=value;assert(v.validateTeam(t)?.some(e=>e.includes('32 Stat Points')),String(value));}
let t=make();delete t[0].evs;assert.equal(v.validateTeam(t),null);assert.equal(t[0].evs.spe,0);
t=make();t[0].ability='Special Order';assert.equal(v.validateTeam(t),null);assert(rules.has('+ability:specialorder'));assert(!rules.has('+tag:future'));
const b=new Battle({format,seed:[1,2,3,4]});b.setPlayer('p1',{name:'A',team:t});b.setPlayer('p2',{name:'B',team:make()});if(b.requestState==='teampreview'){b.makeChoices('team 123456','team 123456');}assert.equal(b.p1.active[0].species.name,'Porygon-Z');assert.equal(b.p1.active[0].boosts.spa,1);assert.equal(b.p1.active[0].level,50);assert.equal(b.p1.active[0].moveSlots[0].maxpp,16);b.destroy();
console.log('PASS embedded '+metadata.commit+': current Champions roster without Porygon-Z unban, illegal predecessors/dexited/boss rejection, 32-SP caps, omitted SPs, Special Order, battle start, level and PP');
