const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),calc=require('@smogon/calc'),gen=calc.Generations.get(9),ctx=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,self:{postMessage(){}}});vm.runInContext(require('./load-engine.cjs').source()+';globalThis.engine={Dex,Battle:load("/ps/sim/battle").Battle};',ctx);const api=require('../src/calc-simulator.js')(ctx.engine),P=(n='Mew',o={})=>new calc.Pokemon(gen,n,{ability:'No Ability',...o});
const total=d=>typeof d==='number'?Array(16).fill(d):Array.isArray(d[0])?d.reduce((a,b)=>a.map((v,i)=>v+b[i]),Array(16).fill(0)):d;
let count=0;
for(const name of ['Meteor Beam','Electro Shot'])for(const ability of ['No Ability','Simple','Contrary','Sheer Force'])for(const weather of [undefined,'Rain','Heavy Rain','Sun'])for(const boost of [0,5,6,-6]){
 const a=P('Mew',{ability,boosts:{spa:boost}}),d=P(),m=new calc.Move(gen,name),f=new calc.Field({weather}),actual=api.calculate(a,d,m,f,{modes:['sharedpower']});
 const expected=total(calc.calculate(gen,a,d,m,f).damage);assert.deepEqual(Array.from(actual.rolls),expected,JSON.stringify({name,ability,weather,boost}));assert.equal(actual.attacker.boosts.spa,Math.max(-6,Math.min(6,boost+(ability==='Simple'?2:ability==='Contrary'?-1:1))));count++;
}
for(const name of ['Meteor Beam','Electro Shot','Skull Bash'])for(const ability of ['No Ability','Simple','Contrary']){
 const a=P('Mew',{ability}),d=P(),m=new calc.Move(gen,name),r=api.calculate(a,d,m,{}, {modes:['fullpotential']});assert.equal(r.attacker.boosts[name==='Skull Bash'?'def':'spa'],ability==='Simple'?2:ability==='Contrary'?-1:1);
 if(ability!=='Contrary')assert.equal(r.offenseStat,name==='Skull Bash'?'def':'spa');
}
for(const mode of ['pokebilities','sharedpower']){
 const a=P('Numel',{ability:'Oblivious'});if(mode==='sharedpower')a.qolSharedAbilities=['Simple'];
 const r=api.calculate(a,P(),new calc.Move(gen,'Meteor Beam'),{}, {modes:[mode]});assert.equal(r.attacker.boosts.spa,2,mode);
}
for(const rain of [false,true]){
 const a=P('Mew',{item:'Power Herb',ability:'Unburden'}),r=api.calculate(a,P(),new calc.Move(gen,'Electro Shot'),{weather:rain?'Rain':undefined},{modes:['sharedpower']});assert.equal(r.attacker.item,rain?'powerherb':'');assert.equal(!!r.attacker.volatiles.unburden,!rain);assert.equal(r.attacker.boosts.spa,1);
}
const moves=['Skull Bash','Solar Beam','Solar Blade','Sky Attack','Freeze Shock','Ice Burn','Phantom Force','Dig','Dive','Bounce','Fly','Razor Wind','Shadow Force','Weather Ball','Terrain Pulse','Stored Power','Power Trip','Body Press','Psyshock','Secret Sword','Foul Play','Photon Geyser','Shell Side Arm','Tera Blast','Gyro Ball','Electro Ball','Heavy Slam','Grass Knot','Low Kick','Heat Crash','Facade','Hex','Acrobatics','Knock Off','Payback','Avalanche','Brine','Venoshock','Eruption','Water Spout','Dragon Energy','Flail','Reversal','Crush Grip','Wring Out','Hard Press','Punishment','Last Respects','Rage Fist','Surging Strikes','Flower Trick','Population Bomb'];
for(const name of moves){const a=P(),d=P(),m=new calc.Move(gen,name),f=new calc.Field(),r=api.calculate(a,d,m,f,{modes:['sharedpower']});assert.deepEqual(Array.from(r.rolls),total(calc.calculate(gen,a,d,m,f).damage),name);}
// Beat Up consumes its per-move allies list: each RNG trial needs a fresh list.
for(let i=0;i<3;i++){const r=api.calculate(P(),P(),new calc.Move(gen,'Beat Up'),{}, {modes:['sharedpower']});assert.equal(r.rolls.length,16);assert(r.rolls.every(n=>n>0));assert(r.rolls[0]<=r.rolls[15]);}
console.log('PASS '+count+' charge-boost parity cases, stage caps, Simple/Contrary/Sheer Force, rain/strong rain, Skull Bash + Full Potential, innate/shared Simple, Power Herb/Unburden and '+moves.length+' related move comparisons; repeated Beat Up no longer crashes');
