// Updates are checked only in response to the user's button click.
const QOL_SIMULATOR_MANIFEST_URL='https://raw.githubusercontent.com/Jake18236/Showdown-Teambuilder-Mod/simulator-channel/simulator-manifest.json';
const QOL_SIMULATOR_SELECTION='qol-simulator-selection-v1',QOL_SIMULATOR_CACHE='qol-simulator-builds-v1';
let selectedSimulatorPayload=null,selectedSimulatorMetadata=null,selectedSimulatorLoad=null,simulatorUpdatePending=null;
let simulatorDatabase=null;
function simulatorStorage(key,value){
 if(!simulatorDatabase)simulatorDatabase=new Promise((resolve,reject)=>{const open=indexedDB.open(QOL_SIMULATOR_CACHE,1);open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('builds'))open.result.createObjectStore('builds');};open.onsuccess=()=>{const db=open.result;db.onversionchange=()=>{db.close();simulatorDatabase=null;};resolve(db);};open.onerror=()=>reject(open.error||Error('Could not open simulator storage.'));open.onblocked=()=>reject(Error('Simulator storage is busy. Close other Showdown tabs and retry.'));}).catch(error=>{simulatorDatabase=null;throw error;});
 return simulatorDatabase.then(db=>new Promise((resolve,reject)=>{const tx=db.transaction('builds',value===undefined?'readonly':'readwrite'),store=tx.objectStore('builds'),request=value===undefined?store.get(key):store.put(value,key);tx.oncomplete=()=>resolve(request.result);tx.onerror=tx.onabort=()=>reject(tx.error||request.error||Error('Could not save the simulator.'));}));
}
async function pruneSimulatorStorage(keep){
 if(!simulatorDatabase)return;
 const db=await simulatorDatabase;await new Promise((resolve,reject)=>{const tx=db.transaction('builds','readwrite'),cursor=tx.objectStore('builds').openCursor();cursor.onsuccess=()=>{const item=cursor.result;if(item){if(item.key!==keep)item.delete();item.continue();}};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Could not clean simulator storage.'));});
}
async function simulatorSha256(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');}
function simulatorBase64(bytes){const chunks=[];for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));return btoa(chunks.join(''));}
function validateSimulatorManifest(meta){
 if(meta?.schema!==1||meta.hostApi!==1||meta.bridgeSha256!==QOL_SIMULATOR_BRIDGE_SHA256)throw Error('This build needs a newer userscript. Update the userscript first.');
 if(!/^[a-f0-9]{40}$/.test(meta.commit)||!['gzipSha256','sourceSha256','inputSha256'].every(key=>/^[a-f0-9]{64}$/.test(meta[key]))||!Number.isInteger(meta.gzipBytes)||meta.gzipBytes<1000||meta.gzipBytes>16000000)throw Error('Invalid simulator build information.');
 if(!/^https:\/\/raw\.githubusercontent\.com\/Jake18236\/Showdown-Teambuilder-Mod\/[a-f0-9]{40}\/simulator\/engine\.gz$/.test(meta.url))throw Error('Invalid simulator download address.');
 return meta;
}
async function verifiedSimulatorBytes(meta,response){
 if(!response?.ok)throw Error('Simulator download failed'+(response?' (HTTP '+response.status+')':''));
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes.length!==meta.gzipBytes||await simulatorSha256(bytes)!==meta.gzipSha256)throw Error('Simulator verification failed. The installed simulator was kept.');
 return bytes;
}
async function localSimulatorPayload(){
 if(selectedSimulatorPayload)return selectedSimulatorPayload;
 if(!selectedSimulatorLoad)selectedSimulatorLoad=(async()=>{
  try{
   const raw=localStorage.getItem(QOL_SIMULATOR_SELECTION);if(!raw)return LOCAL_SIM_GZIP;
   const meta=validateSimulatorManifest(JSON.parse(raw));
   if(meta.sourceSha256===QOL_SIMULATOR_SHA256)return LOCAL_SIM_GZIP;
   const saved=await simulatorStorage(meta.sourceSha256);
   selectedSimulatorPayload=simulatorBase64(await verifiedSimulatorBytes(meta,saved?new Response(saved):null));selectedSimulatorMetadata=meta;
   return selectedSimulatorPayload;
  }catch(error){console.warn(LOG,'Saved simulator unavailable; using the bundled build.',error.message);return LOCAL_SIM_GZIP;}
 })();
 return selectedSimulatorLoad;
}
async function simulatorFetch(url){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);try{const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});if(Number(response.headers.get('content-length'))>16000000)throw Error('Simulator download is too large.');return new Response(await response.arrayBuffer(),{status:response.status});}finally{clearTimeout(timer);}}
async function testSimulatorBuild(payload){
 const entry=await createLocalSimulatorWorker(payload);
 try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('The new simulator did not respond.')),15000);entry.worker.onmessage=e=>{if(e.data?.id!=='update-check')return;clearTimeout(timer);e.data.error?reject(Error(e.data.error)):resolve();};entry.worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message||'Simulator check failed.'));};entry.worker.postMessage({id:'update-check',method:'format',args:['gen9championsou']});});}finally{entry.dispose();}
}
async function refreshSimulatorConsumers(){
 localSimulatorSourceCache=null;await clearLocalSimulatorCache();
 if(IS_DAMAGE_CALC){qolCalcCache.clear();qolCalcLoadError='';await loadQolCalcEngine();window.performCalculationsOM?.();}
}
async function updateLocalSimulator(report=()=>{}){
 if(simulatorUpdatePending){report('A simulator update is already in progress…');return simulatorUpdatePending.then(result=>{report(result.updated?'Simulator updated. New local battles will use this build.':'Your simulator is up to date.');return result;});}
 simulatorUpdatePending=(async()=>{
  report('Checking for a simulator update…');await localSimulatorPayload();
  const response=await simulatorFetch(QOL_SIMULATOR_MANIFEST_URL);if(!response.ok)throw Error(response.status===404?'No downloadable simulator build is available yet. The bundled simulator is still in use.':'Could not check for updates (HTTP '+response.status+').');
  const meta=validateSimulatorManifest(await response.json()),current=selectedSimulatorMetadata?.sourceSha256||QOL_SIMULATOR_SHA256;
  if(meta.sourceSha256===current){report('Your simulator is up to date.');return {updated:false,commit:meta.commit};}
  report('Downloading simulator…');const bytes=await verifiedSimulatorBytes(meta,await simulatorFetch(meta.url)),payload=simulatorBase64(bytes);
  report('Checking the new simulator…');await testSimulatorBuild(payload);
  await simulatorStorage(meta.sourceSha256,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  // Persist the selection only after verification and the worker probe pass.
  localStorage.setItem(QOL_SIMULATOR_SELECTION,JSON.stringify(meta));
  selectedSimulatorMetadata=meta;selectedSimulatorPayload=payload;selectedSimulatorLoad=Promise.resolve(payload);
  await refreshSimulatorConsumers();await pruneSimulatorStorage(meta.sourceSha256).catch(()=>{});
  report('Simulator updated. New local battles and calculations will use this build. Existing battles are unchanged.');
  return {updated:true,commit:meta.commit};
 })().finally(()=>{simulatorUpdatePending=null;});return simulatorUpdatePending;
}
async function resetLocalSimulator(){localStorage.removeItem(QOL_SIMULATOR_SELECTION);selectedSimulatorMetadata=null;selectedSimulatorPayload=null;selectedSimulatorLoad=Promise.resolve(LOCAL_SIM_GZIP);await refreshSimulatorConsumers();await pruneSimulatorStorage(null).catch(()=>{});}
function openSimulatorUpdater(){
 let dialog=document.getElementById('qol-simulator-update-dialog');if(dialog){dialog.showModal?.();return;}
 dialog=document.createElement('dialog');dialog.id='qol-simulator-update-dialog';dialog.style.cssText='width:min(340px,80vw);box-sizing:border-box;padding:16px;border:1px solid #999;border-radius:6px;background:var(--background,#fff);color:var(--foreground,#222);font:14px Verdana,sans-serif';
 const title=document.createElement('strong'),note=document.createElement('p'),status=document.createElement('p'),bar=document.createElement('p'),close=document.createElement('button'),reset=document.createElement('button');
 title.textContent='Update simulator';note.textContent='Updates local sandbox and calculator data. Online validation uses Showdown’s server.';note.style.cssText='font-size:12px;line-height:1.5';status.setAttribute('role','status');status.style.cssText='line-height:1.5;overflow-wrap:anywhere';bar.className='buttonbar';close.type=reset.type='button';close.className=reset.className='button';close.textContent='Close';reset.textContent='Use bundled simulator';reset.style.marginLeft='6px';
 close.onclick=()=>{dialog.close?.();dialog.remove();};reset.onclick=async()=>{reset.disabled=true;try{await resetLocalSimulator();status.textContent='Using the bundled simulator. Existing battles are unchanged.';}catch(error){status.textContent=error.message;}finally{reset.disabled=false;}};
 bar.append(close,reset);dialog.append(title,note,status,bar);document.body.append(dialog);dialog.showModal();
 reset.disabled=true;updateLocalSimulator(message=>{status.textContent=message;}).catch(error=>{status.textContent='Could not update: '+error.message+' Your current simulator is still available.';}).finally(()=>{reset.disabled=false;});
}
function installSimulatorUpdateButton(){
 if(document.getElementById('qol-update-simulator'))return;
 const anchor=IS_DAMAGE_CALC?document.querySelector('.credits'):document.querySelector('#qol-self-challenge')?.closest('p');if(!anchor)return;
 const row=document.createElement('p'),button=document.createElement('button');button.id='qol-update-simulator';button.type='button';button.className=IS_DAMAGE_CALC?'button':'button mainmenu4';button.textContent='Update simulator';button.onclick=e=>{e.preventDefault();e.stopPropagation();openSimulatorUpdater();};row.append(button);anchor.after(row);
}
