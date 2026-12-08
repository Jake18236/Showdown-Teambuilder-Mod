const vm=require('vm'),assert=require('assert/strict');const c=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,self:{postMessage(){}}});vm.runInContext(require('./load-engine.cjs').source()+';globalThis.engine={Dex,TeamValidator:load("/ps/sim/team-validator").TeamValidator,Battle:load("/ps/sim/battle").Battle};',c);
const {Dex,TeamValidator,Battle}=c.engine,code=require('./fixtures/champions-aaa.json').code.replace(/^\/challenge\s*/,''),format=Dex.formats.get(Dex.formats.validate(code)),rules=Dex.formats.getRuleTable(format);
assert.equal(format.mod,'champions');assert.equal(rules.adjustLevel,50);assert.equal(rules.evLimit,66);assert.equal(rules.minTeamSize,6);assert.equal(rules.valueRules.get('abilityclause'),'2');assert.equal(rules.valueRules.get('itemclause'),'1');
const validator=new TeamValidator(format),team=()=>['Corviknight','Skarmory','Toxapex','Sylveon','Tyranitar','Rotom-Wash'].map((species,i)=>({species,ability:['Regenerator','Regenerator','Water Absorb','Flash Fire','Levitate','Magic Guard'][i],moves:species==='Corviknight'?['Roost','Protect']:species==='Tyranitar'?['Flamethrower','Protect']:['Protect'],evs:{hp:32,def:32,spd:2}}));
const validate=t=>validator.validateTeam(t);
assert.equal(validate(team()),null);
let t=team();t[2].ability='Regenerator';assert(validate(t).some(e=>e.includes('2 Regenerator')));
t=team();t[0].ability='Fur Coat';assert(validate(t).some(e=>e.includes('Fur Coat')));
t=team();t[0].item=t[1].item='Leftovers';assert(validate(t).some(e=>e.includes('Item Clause')));
t=team();t[0].evs.hp=33;assert(validate(t).some(e=>/32|SP|stat point/i.test(e)));
t=team();t[0].evs.spe=1;assert(validate(t).some(e=>/66|SP|stat point/i.test(e)));
for(const item of ['Quick Claw','Focus Band','Damp Rock','Light Clay']){t=team();t[0].item=item;assert.equal(validate(t),null,item);}
t=team();t[0].species='Regigigas';assert(validate(t).length);
const prepared=team();assert.equal(validate(prepared),null);const b=new Battle({format,seed:[1,2,3,4]});b.setPlayer('p1',{name:'A',team:prepared});b.setPlayer('p2',{name:'B',team:team()});const p=b.p1.pokemon[0];assert.equal(p.level,50);assert.equal(p.maxhp,205);assert.equal(p.storedStats.def,157);assert.equal(p.storedStats.spd,107);assert.equal(p.moveSlots.find(m=>m.id==='protect').maxpp,8);assert.equal(p.moveSlots.find(m=>m.id==='roost').maxpp,8);assert.equal(b.p1.pokemon[4].moveSlots.find(m=>m.id==='flamethrower').maxpp,16);assert.equal(b.p1.pokemon.length,6);assert.equal(b.p1.active.length,1);
console.log('PASS native Champions AAA sample: 2AC, item clause, availability/bans/unbans, 32-per-stat/66-total SP limits, level 50 stats, 6v6 and Champions PP');
