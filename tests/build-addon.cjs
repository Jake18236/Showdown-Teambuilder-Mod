const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),p=path.join(root,'showdown-teambuilder.user.js');
let s=fs.readFileSync(p,'utf8');
s=s.replace(/\/\* QOL_CALC_EXTENSIONS_START \*\/[\s\S]*?\/\* QOL_CALC_EXTENSIONS_END \*\//,()=> '/* QOL_CALC_EXTENSIONS_START */\n'+['calc-simulator.js','calc-descriptions.js','calc-ui.js'].map(f=>fs.readFileSync(path.join(root,'src',f),'utf8')).join('\n')+'\n/* QOL_CALC_EXTENSIONS_END */');
const championsStart='/* QOL_CHAMPIONS_BUILDER_START */',championsEnd='/* QOL_CHAMPIONS_BUILDER_END */';
const champions=championsStart+'\n'+fs.readFileSync(path.join(root,'src/champions-builder.js'),'utf8')+'\n'+championsEnd+'\n';
if(s.includes(championsStart))s=s.replace(/\/\* QOL_CHAMPIONS_BUILDER_START \*\/[\s\S]*?\/\* QOL_CHAMPIONS_BUILDER_END \*\/\n/,()=>champions);
else s=s.replace('    function computeClauseRules(bans, format) {',()=>champions+'    function computeClauseRules(bans, format) {');
const worker=/const LOCAL_SIM_WORKER_EXTENSION = ("[^\n]+");/,match=s.match(worker);
if(!match)throw Error('Sandbox Worker extension marker not found');
let extension=JSON.parse(match[1]);
const start='/* QOL_SANDBOX_OM_EDITS_START */',end='/* QOL_SANDBOX_OM_EDITS_END */';
const addon=start+'\n'+fs.readFileSync(path.join(root,'src/sandbox-om-edits.js'),'utf8')+'\n'+end;
if(extension.includes(start))extension=extension.replace(/\/\* QOL_SANDBOX_OM_EDITS_START \*\/[\s\S]*?\/\* QOL_SANDBOX_OM_EDITS_END \*\//,()=>addon);
else extension+='\n'+addon+'\n';
s=s.replace(worker,()=> 'const LOCAL_SIM_WORKER_EXTENSION = '+JSON.stringify(extension)+';');
fs.writeFileSync(p,s);

const payload=path.join(root,'src/simulator-payload.js');
if(fs.existsSync(payload)){
 const start='/* QOL_SIMULATOR_PAYLOAD_START */',end='/* QOL_SIMULATOR_PAYLOAD_END */';
 const block=start+'\n'+fs.readFileSync(payload,'utf8')+end;
 if(!s.includes(start))throw Error('Simulator payload insertion marker not found');
 s=s.replace(/\/\* QOL_SIMULATOR_PAYLOAD_START \*\/[\s\S]*?\/\* QOL_SIMULATOR_PAYLOAD_END \*\//,()=>block);
 fs.writeFileSync(p,s);
}

const updaterStart='/* QOL_SIMULATOR_UPDATER_START */',updaterEnd='/* QOL_SIMULATOR_UPDATER_END */';
s=s.replace(/\/\* QOL_SIMULATOR_UPDATER_START \*\/[\s\S]*?\/\* QOL_SIMULATOR_UPDATER_END \*\//,()=>updaterStart+'\n'+fs.readFileSync(path.join(root,'src/simulator-updater.js'),'utf8')+updaterEnd);
fs.writeFileSync(p,s);
