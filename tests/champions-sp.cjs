const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('showdown-teambuilder.user.js','utf8');
const natures={serious:{},adamant:{plus:'atk',minus:'spa'},bold:{plus:'def',minus:'atk'},timid:{plus:'spe',minus:'atk'}};
const c=vm.createContext({window:{calc:{Generations:{get:()=>({natures:{get:id=>natures[id]}})}}},toID:x=>x.toLowerCase(),calcOmHas:()=>false});
vm.runInContext(source.slice(source.indexOf('    function natureStatValue('),source.indexOf('    function resolvedNativeStat('))+source.slice(source.indexOf('    function qolChampionsCalcStat('),source.indexOf('    function qolCalcSyncSp(')),c);
let count=0;
for(const stat of ['hp','atk','def','spa','spd','spe'])for(const base of [1,55,98,100,255])for(let points=0;points<=32;points++)for(const [nature,n]of Object.entries(natures)){
 const raw=base+points+20,m=n.plus===stat?110:n.minus===stat?90:100;
 const expected=stat==='hp'?(base===1?1:base+points+75):Math.floor(raw*m/100);
 assert.equal(c.qolChampionsCalcStat(stat,base,points,nature),expected,JSON.stringify({stat,base,points,nature}));count++;
}
console.log(`PASS ${count} Champions SP stat cases`);
