const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const engine=require('./load-engine.cjs').source({extended:true}),script=fs.readFileSync(require('node:path').join(__dirname,'../showdown-teambuilder.user.js'),'utf8');
const ctx=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,crypto:require('node:crypto').webcrypto,self:{postMessage(){}}});
vm.runInContext(engine+'\nglobalThis.api={methods,Teams,Dex,battle:()=>session.stream.battle};',ctx);
const {methods:m,Teams,Dex,battle}=ctx.api;
const data=JSON.parse(JSON.stringify({BattlePokedex:Dex.data.Pokedex,BattleItems:Dex.data.Items,BattleAbilities:Dex.data.Abilities,BattleMovedex:Dex.data.Moves,BattleTypeChart:Dex.data.TypeChart}));
const client=require('./load-client.cjs')(data);
const sync=script.slice(script.indexOf('function syncSandboxRoster('),script.indexOf('// Keep the native choice DOM'));
vm.runInContext(sync,client);
let renderer,config,result,passed=0;
const plain=x=>JSON.parse(JSON.stringify(x));
function display(r){renderer.addBatch(r.frames.p1.filter(l=>!l.startsWith('|request|')));client.syncSandboxRoster(renderer,r.sandbox);for(const side of ['p1','p2']){assert.equal(renderer[side].pokemon.length,battle()[side].pokemon.length);assert.equal(new Set(renderer[side].pokemon).size,battle()[side].pokemon.length);for(const active of renderer[side].active.filter(Boolean))assert(renderer[side].pokemon.includes(active));}result=r;return r;}
async function start(teamA,teamB=teamA,format='gen9customgame',order='123456'){
 await m.stop();config={format,packedA:Teams.pack(teamA),packedB:Teams.pack(teamB),seed:[1,2,3,4]};
 renderer=new client.Battle({debug:true});display(await m.start(config));
 if(result.turn===0){display(await m.act({type:'choose',side:'p1',choice:'team '+order.slice(0,teamA.length)}));display(await m.act({type:'choose',side:'p2',choice:'team '+order.slice(0,teamB.length)}));}
}
const edit=set=>m.act({type:'edit',kind:'pokemon',side:'p1',slot:0,set}).then(display);
const turn=async(a='move 1',b='move 2')=>{display(await m.act({type:'choose',side:'p1',choice:a}));return display(await m.act({type:'choose',side:'p2',choice:b}));};
const team=['Pikachu','Snorlax','Charizard','Blastoise','Venusaur','Gengar'].map((species,i)=>({species,gender:'M',ability:i===0?'Static':'Pressure',item:i===0?'Air Balloon':'',moves:['Tackle','Splash']}));
async function check(name,fn){await fn();passed++;console.log('PASS',name);}

(async()=>{
 const cer={species:'Ceruledge',ability:'Regenerator',moves:['Splash']},support={species:'Mew',ability:'Synchronize',moves:['Splash']},opponent={species:'Mew',ability:'Synchronize',moves:['Earthquake','Flamethrower','Splash','Tackle']};
 await check('Pokebilities AAA species edit replaces both native abilities while preserving selected extra ability',async()=>{
  await start([cer,support],[opponent],'gen9pokebilitiesaaa');const p=battle().p1.active[0];assert(p.hasAbility('Weak Armor'));assert(p.hasAbility('Flash Fire'));
  await turn('move 1','move 2');assert(p.volatiles.flashfire,'old Flash Fire boost should activate before edit');
  await edit({species:'Orthworm'});assert.equal(p.ability,'regenerator');assert.deepEqual(Array.from(p.m.innates),['eartheater','sandveil']);assert(!p.hasAbility('Weak Armor'));assert(!p.hasAbility('Flash Fire'));assert(p.hasAbility('Earth Eater'));assert(p.hasAbility('Sand Veil'));assert(!p.volatiles.flashfire);assert(!p.volatiles['ability:flashfire']);assert.equal(renderer.p1.active[0].speciesForme,'Orthworm');
  display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:0,hp:Math.floor(p.maxhp/2)}));const half=p.hp;await turn('move 1','move 1');assert(p.hp>half,'new native Earth Eater must heal Ground damage');
  display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:0,hp:p.maxhp}));const full=p.hp;await turn('move 1','move 2');assert(p.hp<full,'old Flash Fire must not prevent Fire damage');
  display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:0,hp:p.maxhp}));await turn('move 1','move 4');assert.equal(p.boosts.def,0,'old Weak Armor must not lower Defense');assert.equal(p.boosts.spe,0);
 });
 await check('native pools survive switching and saved-history reload',async()=>{
  await turn('switch 2','move 3');await turn('switch 2','move 3');assert(battle().p1.active[0].hasAbility('Earth Eater'));const before=plain(result.sandbox),history=plain(result.history);await m.stop();renderer=new client.Battle({debug:true});display(await m.start({...config,history}));assert.deepEqual(plain(result.sandbox),before);assert(battle().p1.active[0].hasAbility('Earth Eater'));assert(!battle().p1.active[0].hasAbility('Flash Fire'));
 });
 await check('primary native ability edits do not duplicate native abilities',async()=>{
  await start([{...cer,ability:'Weak Armor'},support],[opponent],'gen9pokebilities');await edit({species:'Orthworm',ability:'Earth Eater'});const p=battle().p1.active[0];assert.deepEqual(Array.from(p.m.innates),['sandveil']);await edit({ability:'Sand Veil'});assert.deepEqual(Array.from(p.m.innates),['eartheater']);assert(p.hasAbility('Earth Eater'));assert(p.hasAbility('Sand Veil'));assert(!p.volatiles['ability:sandveil']);
 });
 await check('new native entry abilities run once and EV edits do not rerun them',async()=>{
  await start([cer,support],[opponent],'gen9pokebilitiesaaa');await edit({species:'Salamence'});assert.equal(battle().p2.active[0].boosts.atk,-1);await edit({evs:{hp:252,atk:252}});assert.equal(battle().p2.active[0].boosts.atk,-1);await edit({ability:'Moxie'});assert.equal(battle().p2.active[0].boosts.atk,-1);assert(battle().p1.active[0].hasAbility('Intimidate'));
 });
 await check('bench species edits initialize the new pool before switching in',async()=>{
  await start([support,cer],[opponent],'gen9pokebilitiesaaa');display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:1,set:{species:'Orthworm'}}));const p=battle().p1.pokemon.find(p=>p.set.species==='Orthworm');assert.deepEqual(Array.from(p.m.innates),['eartheater','sandveil']);assert(!p.volatiles['ability:eartheater']);await turn('switch 2','move 1');assert.equal(battle().p1.active[0],p);assert(p.hasAbility('Earth Eater'));assert(!p.hasAbility('Flash Fire'));
 });
 await check('whole-team edits and added bench slots refresh Pokebilities pools',async()=>{
  await start([cer,support],[opponent],'gen9pokebilitiesaaa');const sets=Teams.import(result.sandbox.sides[0].paste);sets[0].species='Orthworm';sets.push({...cer,species:'Orthworm',name:'New bench'});display(await m.act({type:'edit',kind:'teams',pastes:{p1:Teams.export(sets),p2:result.sandbox.sides[1].paste}}));for(const p of battle().p1.pokemon.filter(p=>p.species.name==='Orthworm'))assert.deepEqual(Array.from(p.m.innates),['eartheater','sandveil']);assert(battle().p1.active[0].hasAbility('Earth Eater'));
 });
 await check('Shared Power removes an edited donor ability and shares its replacement',async()=>{
  await start([{...cer,ability:'Flash Fire'},support],[opponent],'gen9sharedpower');await turn('switch 2','move 3');const active=battle().p1.active[0];assert(active.hasAbility('Flash Fire'));display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:battle().p1.pokemon.findIndex(p=>p.species.name==='Ceruledge'),set:{species:'Orthworm',ability:'Earth Eater'}}));assert(active.hasAbility('Earth Eater'));assert(!active.hasAbility('Flash Fire'),JSON.stringify({m:active.m,vols:Object.keys(active.volatiles),primary:active.ability}));assert(active.m.abils.includes('ability:eartheater'));assert(!active.m.abils.includes('ability:flashfire'));
 });
 await check('Shared Power does not share an edited unvisited bench ability early',async()=>{
  await start([support,{...cer,ability:'Flash Fire'}],[opponent],'gen9sharedpower');display(await m.act({type:'edit',kind:'pokemon',side:'p1',slot:1,set:{species:'Orthworm',ability:'Earth Eater'}}));assert(!battle().p1.active[0].hasAbility('Earth Eater'));await turn('switch 2','move 3');await turn('switch 2','move 3');assert(battle().p1.active[0].hasAbility('Earth Eater'));
 });
 await check('Mix and Mega original-species metadata follows edited species',async()=>{
  await start([{...cer,ability:'Flash Fire',item:'Aggronite'},support],[opponent],'gen9mixandmega');await edit({species:'Orthworm',ability:'Earth Eater'});assert.equal(battle().p1.active[0].m.originalSpecies,'Orthworm');await turn('move 1 mega','move 3');await edit({ability:'Regenerator'});assert.equal(battle().p1.active[0].m.originalSpecies,'Orthworm');
 });
 await m.stop();console.log(passed+' OM edit scenarios passed with the native simulator and upstream client renderer.');
})().catch(e=>{console.error(e);process.exitCode=1});
