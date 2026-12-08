const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),calc=require('@smogon/calc'),gen=calc.Generations.get(9),ctx=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,self:{postMessage(){}}});vm.runInContext(require('./load-engine.cjs').source()+';globalThis.engine={Dex,Battle:load("/ps/sim/battle").Battle};',ctx);const api=require('../src/calc-simulator.js')(ctx.engine);
const weather={sunnyday:'Sun',raindance:'Rain',snow:'Snow',snowscape:'Snow',hail:'Hail',sandstorm:'Sand',desolateland:'Harsh Sunshine',primordialsea:'Heavy Rain',deltastream:'Strong Winds'};
let count=0;
for(const ability of ['Primordial Sea','Desolate Land','Delta Stream','Drizzle','Drought','Snow Warning','Sand Stream','No Ability'])for(const defending of ['Snow Warning','No Ability','Cloud Nine','Neutralizing Gas'])for(const requested of [undefined,'Snow','Rain'])for(const move of ['Weather Ball','Hydro Pump','Flamethrower','U-turn','Thunder','Solar Beam']){
 const a=new calc.Pokemon(gen,'Inteleon',{ability,item:'Choice Specs',nature:'Timid',evs:{spa:252,spd:4,spe:252}}),d=new calc.Pokemon(gen,'Abomasnow',{ability:defending,nature:'Timid',evs:{def:4,spa:252,spe:252}}),m=new calc.Move(gen,move),f=new calc.Field({weather:requested});
 const r=api.calculate(a,d,m,f,{modes:['pokebilities']});
 const actual=weather[r.battle.field.effectiveWeather()]||undefined;
 if(defending!=='Neutralizing Gas'&&defending!=='Cloud Nine'&&['Primordial Sea','Desolate Land','Delta Stream'].includes(ability))assert.equal(r.battle.field.weather,{'Primordial Sea':'primordialsea','Desolate Land':'desolateland','Delta Stream':'deltastream'}[ability]);
 const expected=calc.calculate(gen,a.clone(),d.clone(),m.clone(),new calc.Field({weather:actual})).damage;
 const rolls=Array.isArray(expected)?expected:Array(16).fill(expected);
 assert.deepEqual(Array.from(r.rolls),rolls,JSON.stringify({ability,defending,requested,move,actual}));count++;
}
// Shared setters also carry ability provenance, while Cloud Nine suppresses their effect.
for(const mode of ['sharedpower','inverse','fortemons'])for(const ability of ['Primordial Sea','Desolate Land','Delta Stream']){
 const a=new calc.Pokemon(gen,'Inteleon',{ability:'No Ability'}),d=new calc.Pokemon(gen,'Abomasnow',{ability:'Snow Warning'});
 if(mode==='sharedpower')a.qolSharedAbilities=[ability];else a.ability=ability;
 const r=api.calculate(a,d,new calc.Move(gen,'Weather Ball'),new calc.Field({weather:'Snow'}),{modes:[mode]});
 assert(r.rolls.some(n=>n>0));assert.equal(r.battle.field.weather,{'Primordial Sea':'primordialsea','Desolate Land':'desolateland','Delta Stream':'deltastream'}[ability]);
 if(ability!=='Delta Stream')assert(r.effects.some(e=>e.kind==='Ability'&&e.name===ability),JSON.stringify({mode,ability,effects:r.effects}));
}
for(const name of ['Weather Ball','Terrain Pulse'])for(const basePower of [50,90])for(const terrain of ['Electric','Grassy','Psychic','Misty']){
 const a=new calc.Pokemon(gen,'Mew',{ability:'No Ability'}),d=new calc.Pokemon(gen,'Arcanine',{ability:'No Ability'}),m=new calc.Move(gen,name,{overrides:{basePower}}),field=new calc.Field({weather:'Rain',terrain});
 const r=api.calculate(a,d,m,field,{modes:['sharedpower']});const expected=calc.calculate(gen,a,d,m,field).damage;
 assert.deepEqual(Array.from(r.rolls),expected,JSON.stringify({name,basePower,terrain}));
}
for(const mode of ['pokebilities','sharedpower','fortemons']){
 const a=new calc.Pokemon(gen,'Mew',{ability:mode==='sharedpower'?'No Ability':'Delta Stream'}),d=new calc.Pokemon(gen,'Corviknight',{ability:'No Ability'}),m=new calc.Move(gen,'Thunderbolt');
 if(mode==='sharedpower')a.qolSharedAbilities=['Delta Stream'];
 const r=api.calculate(a,d,m,new calc.Field(),{modes:[mode]});
 assert.deepEqual(Array.from(r.rolls),calc.calculate(gen,a,d,m,new calc.Field({weather:'Strong Winds'})).damage,mode);
 assert(r.effects.some(e=>e.kind==='Ability'&&e.name==='Delta Stream'),mode);
}
console.log('PASS Delta Stream prevents a Flying weakness without recursive weather/ability attribution');
console.log('PASS Weather Ball and Terrain Pulse apply native power changes after default/edited base-power inputs');
console.log('PASS '+count+' complete weather damage arrays match native calculator after resolving actual weather; primary/shared strong weather, normal weather, suppression, Weather Ball and blocked attacks');
