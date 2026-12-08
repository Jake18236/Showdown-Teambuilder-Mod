const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.join(__dirname,'..');
const c=vm.createContext({console,setTimeout,clearTimeout,queueMicrotask,self:{postMessage(){}}});vm.runInContext(require('./load-engine.cjs').source()+';globalThis.dex=Dex.mod("champions");',c);
const Dex=c.dex,natures=Object.fromEntries(Dex.natures.all().map(n=>[n.name,n]));
const test=vm.createContext({window:{BattleNatures:natures,Dex},editorRuleProfile:f=>({clauses:new Set(f.includes('Level Clause Mod')?['levelclausemod']:[])}),hasOverflowStatMod:f=>f.includes('Overflow Stat Mod')});
const main=fs.readFileSync(path.join(root,'showdown-teambuilder.user.js'),'utf8');vm.runInContext(main.slice(main.indexOf('    function natureStatValue('),main.indexOf('    function resolvedNativeStat('))+'\n'+fs.readFileSync(path.join(root,'src/champions-builder.js'),'utf8'),test);
let count=0;for(const species of ['Corviknight','Eternatus-Eternamax'])for(const nature of ['Serious','Bold','Timid'])for(const level of [5,50,70])for(const levelMode of [false,true]){
 const format='gen9championsou@@@'+(levelMode?'Level Clause Mod':'')+',Overflow Stat Mod',set={species,nature,level,evs:{hp:32,atk:0,def:31,spa:1,spd:2,spe:32}},base=Dex.species.get(species).baseStats;
 const native={trunc:(n,bits)=>bits?Math.trunc(n)%(2**bits):Math.trunc(n),dex:Dex,ruleTable:new Set(['overflowstatmod',...(levelMode?['levelclausemod']:[])])};
 for(const stat of ['hp','atk','def','spa','spd','spe']){const expected=Dex.data.Scripts.statModify.call(native,base,set,stat);assert.equal(test.championsBuilderStat(Dex,format,stat,set),expected,JSON.stringify({species,nature,level,levelMode,stat}));count++;}
}
console.log('PASS '+count+' Champions SP stat values match native statModify, including Level Clause, nature, overflow and first-point conversion');
