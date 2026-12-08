// Tests execute the exact embedded simulator used by the installed userscript.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),zlib=require('node:zlib');
const script=fs.readFileSync(path.join(__dirname,'../showdown-teambuilder.user.js'),'utf8');
function archive(){return script;}
function source({extended=false}={}){
 const payload=script.match(/const LOCAL_SIM_GZIP = "([^"]+)"/);if(!payload)throw Error('Embedded simulator payload missing');
 const raw=zlib.gunzipSync(Buffer.from(payload[1],'base64')).toString();
 const hash=script.match(/const QOL_SIMULATOR_SHA256="([a-f0-9]+)"/);if(!hash||crypto.createHash('sha256').update(raw).digest('hex')!==hash[1])throw Error('Embedded simulator integrity check failed');
 const extension=extended?vm.runInNewContext(script.match(/const LOCAL_SIM_WORKER_EXTENSION = ("[^\n]+);/)[1]):'';
 return raw+'\n'+extension;
}
module.exports={source,archive,hash:script.match(/const QOL_SIMULATOR_SHA256="([a-f0-9]+)"/)?.[1]};
