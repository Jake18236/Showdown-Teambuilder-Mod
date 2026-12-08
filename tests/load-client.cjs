const vm=require('node:vm'),fs=require('node:fs'),{stripTypeScriptTypes}=require('node:module');
module.exports=function(data){
 const ctx=vm.createContext({console,setTimeout,clearTimeout,URL,require,process,Config:{routes:{client:"play.pokemonshowdown.com"}}});ctx.global=ctx;ctx.window=ctx;
 for(const file of ['battle-dex-data','battle-dex','battle-scene-stub','battle-text-parser','battle-log','battle']){
  const ts=fs.readFileSync(require('node:path').join(process.env.SHOWDOWN_CLIENT||require('node:path').join(__dirname,'vendor-client'),'play.pokemonshowdown.com/src/'+file+'.ts'),'utf8');
  const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?$/gm,'').replace(/^export (?!\{)/gm,'').replace(/^export\s*\{[^}]*\};?$/gm,'');
  const names=[...js.matchAll(/^(?:class|const|function)\s+(\w+)/gm)].map(m=>m[1]);
  vm.runInContext('(function(){'+js+'\nObject.assign(globalThis,{'+names.join(',')+'});})();',ctx,{filename:file+'.js'});
 }
 Object.assign(ctx,data);return ctx;
};
