    const qolEverythingExcludedAbilities=new Set(['neutralizinggas','noability','truant','slowstart','defeatist','stall','klutz','normalize','colorchange','wimpout','emergencyexit']);
    const qolEverythingExcludedItems=new Set(['flameorb','toxicorb','stickybarb','blacksludge','ironball','laggingtail','fullincense','ringtarget','machobrace','poweranklet','powerband','powerbelt','powerbracer','powerlens','powerweight']);
    function qolCalcEverything(kind){
        if(!qolCalcEngine)return [];
        const dex=qolCalcEngine.dex;
        return (kind==='abilities'?dex.abilities.all():dex.items.all()).filter(x=>x.exists&&x.gen<=calcOmGenNumber()&&x.isNonstandard!=='CAP'&&x.isNonstandard!=='Future'&&(kind==='abilities'?x.rating>=0&&!qolEverythingExcludedAbilities.has(x.id):!qolEverythingExcludedItems.has(x.id))).map(x=>x.name).sort((a,b)=>a.localeCompare(b));
    }
    // The simulator is evaluated in an explicit private global scope. Never replace
    // window.process/global, and never send calculator inputs to a server.
    let qolCalcEngine=null, qolCalcLoadError='', qolCalcCache=new Map();
    async function loadQolCalcEngine() {
        try {
            const bytes=Uint8Array.from(atob(await localSimulatorPayload()),c=>c.charCodeAt(0));
            let source=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
            source=source.replace("new Function('module','exports','require','__filename','__dirname',SIM_FILES[key])(module,module.exports,n=>load(n,key),key,dirname(key))", "new Function('module','exports','require','__filename','__dirname','globalThis','process','global','setImmediate','clearImmediate',SIM_FILES[key])(module,module.exports,n=>load(n,key),key,dirname(key),globalThis,globalThis.process,globalThis,globalThis.setImmediate,globalThis.clearImmediate)");
            const scope={crypto:window.crypto};
            const engine=new Function('globalThis','self',source+'\nreturn {Dex,Battle:load("/ps/sim/battle").Battle};')(scope,{postMessage(){}});
            qolCalcEngine=createQolCalcSimulator(engine);
            qolCalcEngine.dex=engine.Dex;
            document.dispatchEvent(new Event('qol-calc-engine-ready'));
        } catch(error){qolCalcLoadError=String(error.message || error);console.error(LOG,'Calculator simulator initialization failed',error);}
    }
    const qolCalcAdvanced=new Set(['thecardgame','typesplit','crossevolution','inverse','bonustype','fullpotential','noholdsbarred','passiveaggressive','fortemons','sharingiscaring','teraoverride','revelationmons']);
    const qolCalcTypes=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy','Stellar'];
    function qolCalcTypeInputs(){
        const types=Object.fromEntries([...document.querySelectorAll('.qol-effect-type:not([hidden]) [data-qol-effect-type]')].map(el=>[el.dataset.qolEffectType,el.value]).filter(([,value])=>value));
        if(calcOmHas('teraoverride')||calcOmHas('passiveaggressive')){
            for(const [effect,auto] of [['weather',window.lastAutoWeather],['terrain',window.lastAutoTerrain]])if(!types[effect]){
                const current=document.querySelector(`input[name="${effect}"]:checked`)?.value;
                if(!current)continue;
                const index=Math.max(0,(auto||[]).indexOf(current));
                types[effect]=document.querySelector(`#p${index+1} .${calcOmHas('teraoverride')?'teraType':'type1'}`)?.value;
            }
        }
        return types;
    }
    function qolCalcSharedItems(side){
        if(!calcOmHas('sharingiscaring'))return [];
        const group=document.querySelector('#qol-items-'+side);
        return [...new Set([...JSON.parse(group?.dataset.items || '[]'),...String(group?.querySelector('select')?.value || '').split(',').map(x=>x.trim()).filter(Boolean)])];
    }
    function qolCalcPreserveResultSelection(){
        let chosen=null;
        document.addEventListener('click',event=>{
            if(event.target.matches?.('.result-move'))chosen=event.target.id;
        },true);
        // A new input edit may choose a new best result. A queued calculation
        // from an earlier edit may not undo a more recent result-button click.
        window.$(document).on('change.qolCalcSelection','#p1 input,#p1 select,#p2 input,#p2 select,.field-info input,.field-info select,.gen',()=>{chosen=null;});
        const calculate=window.performCalculationsOM;
        window.performCalculationsOM=function(...args){
            const selected=chosen,result=calculate.apply(this,args);
            const input=selected&&selected===chosen?document.getElementById(selected):null;
            if(input&&!input.checked){
                input.checked=true;
                window.stickyMoves?.setSelectedMove(selected);
                window.$(input).trigger('change');
            }
            return result;
        };
    }
    function qolCalcRecalculate(){
        const selected=document.querySelector('.result-move:checked');
        const result=window.performCalculationsOM?.();
        // Native calculations pick the strongest move. A delayed OM refresh
        // must not undo a move the user just selected while data was loading.
        if(selected?.isConnected&&!selected.checked){
            selected.checked=true;
            window.stickyMoves?.setSelectedMove(selected.id);
            window.$(selected).trigger('change');
        }
        return result;
    }
    let qolCalcRefreshQueued=false;
    function qolCalcRefresh(){
        // The key already contains every input snapshot. Retain unchanged
        // moves and attribution, and coalesce duplicate change handlers.
        if(qolCalcRefreshQueued)return;
        qolCalcRefreshQueued=true;
        window.setTimeout(()=>{qolCalcRefreshQueued=false;qolCalcRecalculate();},0);
    }
    function qolCalcCompatibility() {
        for(const input of document.querySelectorAll('.qol-calc-om')){
            const fusionConflict=(input.value==='crossevolution'&&calcOmHas('franticfusions'))||(input.value==='franticfusions'&&calcOmHas('crossevolution'));
            const why=!input.checked && (fusionConflict?'Cross Evolution and Frantic Fusions cannot be combined.':(input.value==='sharingiscaring'&&document.querySelector('#doubles-format')?.checked)?'Showdown Sharing is Caring currently supports singles only.':(qolCalcAdvanced.has(input.value)&&calcOmGenNumber()!==9)?'This OM implementation uses the Gen 9 simulator.':qolCalcEngine?.conflict(calcOmOrdered(),input.value));
            input.disabled=!!why;
            const label=document.querySelector(`label[for="${input.id}"]`);
            if(label){label.title=why || input.title;label.classList.toggle('qol-om-disabled',!!why);}
        }
    }
    function qolCalcFitButtons(){
        const native=document.querySelector('label[for="ts"]');if(!native)return;
        const fitKey=[window.innerWidth,native.className,calcOmOrdered().join(',')].join('|');
        if(qolCalcFitButtons.key===fitKey)return;
        qolCalcFitButtons.key=fitKey;
        const style=getComputedStyle(native),base=parseFloat(style.fontSize),width=parseFloat(style.width);
        const nativeLabel=document.querySelector('#p1 .top label'),nativeSelect=document.querySelector('#p1 .ability');
        if(nativeLabel)document.documentElement.style.setProperty('--qol-label-width',getComputedStyle(nativeLabel).width);
        if(nativeSelect)document.documentElement.style.setProperty('--qol-select-width',getComputedStyle(nativeSelect).width);
        const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
        for(const row of document.querySelectorAll('.qol-calc-om-row'))for(const label of row.querySelectorAll('label.btn')){
            label.style.width=width+'px';label.style.fontSize=base+'px';label.style.height=style.height;label.style.lineHeight=style.height;
            context.font=getComputedStyle(label).fontWeight+' '+base+'px '+style.fontFamily;
            const measured=context.measureText(label.textContent).width;
            if(measured>width)label.style.fontSize=(base*width/measured-.1)+'px';
        }
    }
    function qolCalcCrossControls(side,form){
        const select=document.querySelector('#qol-om-cross-'+side);if(!select||!qolCalcEngine)return;
        const base=calcOmFormSpeciesName(form),active=calcOmHas('crossevolution');
        if(form.data('qolCrossOriginalSpecies')!==base){form.removeData('qolCrossOriginalAbility');form.data('qolCrossOriginalSpecies',base);}
        if(select.dataset.qolBase!==base){select.dataset.qolBase=base;for(const option of select.options){if(!option.value)continue;try{qolCalcEngine.crossEvolution(base,option.value);option.disabled=false;}catch(e){option.disabled=true;}}}
        if(select.selectedOptions[0]?.disabled){select.value='';form.removeData('qolOmFormKey');syncCalcOmForm(form,{force:true});}
        const ability=form.find('.ability');
        if(active&&select.value){const cross=qolCalcEngine.crossEvolution(base,select.value);
            if(form.data('qolCrossOriginalAbility')===undefined)form.data('qolCrossOriginalAbility',ability.val());
            if(!cross.abilities.includes(ability.val())){calcOmSetAbility(form,cross.abilities[0]);ability.trigger('change');}
        }else if(form.data('qolCrossOriginalAbility')!==undefined){calcOmSetAbility(form,form.data('qolCrossOriginalAbility'));form.removeData('qolCrossOriginalAbility');ability.trigger('change');}
    }
    const qolCalcEntryAbilities=['Intimidate','Download','Intrepid Sword','Dauntless Shield','Slow Start','Teraform Zero'];
    function qolCalcEntryControls(side,form){
        let row=document.querySelector('#qol-entry-'+side);
        if(!row){row=document.createElement('div');row.id='qol-entry-'+side;row.className='qol-entry-abilities';row.style.cssText='clear:both;margin:4px 0;display:flex;align-items:baseline;gap:4px';form.find('.ability').closest('.info-group')[0]?.after(row);}
        const pokemon=window.createPokemon(form),primary=pokemon.__qolOmReal??pokemon.ability;
        const pool=calcOmGenNumber()===9&&(calcOmHas('pokebilities')||calcOmHas('sharedpower'))?calcOmAbilityPool(pokemon):[];
        const names=qolCalcEntryAbilities.filter(name=>name!==primary&&pool.includes(name));
        const species=pokemon.name;
        if(row.dataset.species!==species){row.dataset.species=species;row.__states={};delete row.dataset.key;}
        const key=JSON.stringify(names);
        if(row.dataset.key!==key){row.dataset.key=key;row.replaceChildren();const title=document.createElement('span');title.textContent='Switch-in';title.style.cssText='flex:0 0 var(--qol-label-width,5em)';const choices=document.createElement('span');choices.style.cssText='display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center';row.append(title,choices);
            for(const name of names){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.qolEntryAbility=name;input.checked=row.__states?.[name]!==false;label.style.cssText='display:inline-flex;align-items:center;gap:4px;float:none;width:auto;max-width:none;margin:0;white-space:nowrap;font-size:inherit;font-weight:normal';input.style.margin='0';input.addEventListener('change',()=>{(row.__states||={})[name]=input.checked;});label.append(input,document.createTextNode(name));label.title='Apply '+name+' on switch-in for this calculation';choices.append(label);}
        }
        row.hidden=!names.length;row.style.display=names.length?'flex':'none';
    }
    function qolCalcDecorate() {
        qolCalcCompatibility();
        const typed=calcOmHas('passiveaggressive')||calcOmHas('teraoverride');
        const pa=calcOmHas('passiveaggressive'),tera=calcOmHas('teraoverride');
        for(const element of document.querySelectorAll('.qol-effect-type')){
            const key=element.querySelector('select').dataset.qolEffectType;
            let relevant=false;
            if(key==='weather'){const weather=document.querySelector('input[name="weather"]:checked')?.value;relevant=!!weather&&(tera||(pa&&weather==='Sand'));}
            else if(key==='terrain')relevant=tera&&!!document.querySelector('input[name="terrain"]:checked');
            else if(key.endsWith('-status')){const status=document.querySelector('#'+key.split('-')[0]+' .status')?.value;relevant=pa&&['Burned','Poisoned','Badly Poisoned'].includes(status);}
            else {const control=document.querySelector(element.dataset.control);relevant=(pa||tera)&&!!control&&(control.type==='radio'?Number(document.querySelector(`input[name="${control.name}"]:checked`)?.value)>0:control.checked);}
            if(key.includes('-')&&!key.endsWith('-status')){
                const [side,effect]=key.split('-');
                if(!pa&&tera&&!['stealthrock','saltcure'].includes(effect))relevant=false;
                if(effect==='nightmare'&&document.querySelector('#'+side+' .status')?.value!=='Asleep')relevant=false;
            }
            element.hidden=!relevant;
        }
        qolCalcFitButtons();
        for(const side of ['p1','p2']){
            const form=window.$('#'+side);
            qolCalcCrossControls(side,form);
            qolCalcEntryControls(side,form);
            const summary=document.querySelector('#qol-combined-'+side);
            if(summary){summary.hidden=!calcOmHas('noholdsbarred');const stats=window.createPokemon(form).rawStats;const stat=n=>{const boost=Number(form.find('.'+({atk:'at',def:'df',spa:'sa',spd:'sd'}[n])+' .boost').val())||0;return Math.floor(stats[n]*(boost>=0?(2+boost)/2:2/(2-boost)));};summary.textContent=`Offense: ${stat('atk')+stat('spa')}\nResilience: ${stat('def')+stat('spd')}`;}
            const shared=document.querySelector('#qol-items-'+side);if(shared)shared.hidden=!calcOmHas('sharingiscaring');
            const revTypes=[...new Set([form.find('.type1').val(),form.find('.type2').val()].filter(type=>type&&type!=='???'))];
            const bonus=form.find('.teraType').val();if(calcOmHas('bonustype')&&bonus&&!revTypes.includes(bonus))revTypes.push(bonus);
            for(let index=1;index<=4;index++){
                const row=form.find('.move'+index),type=row.find('.move-type'),name=row.find('select.move-selector').val(),raw=qolCalcEngine?.dex.moves.get(name);
                if(calcOmHas('thecardgame')){
                    if(type.data('qolTcgMove')!==name){type.data('qolTcgOriginal',type.val());type.data('qolTcgMove',name);}
                    type.val(cardGameType(type.val()));
                }else if(type.data('qolTcgMove')){if(type.data('qolTcgMove')===name)type.val(type.data('qolTcgOriginal'));type.removeData('qolTcgMove');type.removeData('qolTcgOriginal');}
                const category=row.find('.move-cat');
                if(calcOmHas('typesplit')&&raw?.category!=='Status'){
                    if(category.data('qolSplitMove')!==name){category.data('qolSplitOriginal',category.val());category.data('qolSplitMove',name);}
                    category.val(['Dark','Dragon','Electric','Fairy','Fire','Grass','Ice','Psychic','Water'].includes(type.val())?'Special':'Physical');
                }else if(category.data('qolSplitMove')){if(category.data('qolSplitMove')===name)category.val(category.data('qolSplitOriginal'));category.removeData('qolSplitMove');category.removeData('qolSplitOriginal');}
                if(calcOmHas('revelationmons')&&revTypes[index-1]&&raw?.exists&&!REVELATION_UNCHANGED_MOVES.has(raw.id)){
                    if(type.data('qolRevMove')!==name){type.data('qolRevOriginal',type.val());type.data('qolRevMove',name);}
                    type.val(revTypes[index-1]);
                }else if(type.data('qolRevMove')){if(type.data('qolRevMove')===name)type.val(type.data('qolRevOriginal'));type.removeData('qolRevMove');type.removeData('qolRevOriginal');}
            }
            const item=form.find('.item');
            if(calcOmHas('fortemons') && qolCalcEngine && !item.find('option[data-qol-forte]').length){
                const fragment=document.createDocumentFragment();
                for(const move of Object.values(qolCalcEngine.dex.moves.all()).filter(m=>m.exists&&m.category!=='Status')){
                    const option=document.createElement('option');option.value=move.name;option.textContent=move.name+' (Forte)';option.dataset.qolForte='true';fragment.append(option);
                }
                item.append(fragment);item.trigger('change.select2');
            } else if(!calcOmHas('fortemons')){
                const selected=item.find('option:selected')[0];if(selected?.dataset.qolForte)item.val('');
                item.find('option[data-qol-forte]').remove();
            }
        }
    }
    function qolCalcKO(result, details) {
        const hp=result.defender.curHP()-details.hazards, rolls=details.rolls;
        if(rolls.every(x=>!x))return {chance:0,n:0,text:'does not deal damage'};
        let alive=new Map([[hp,1]]), knocked=0;
        for(let turn=1;turn<=9;turn++){
            const next=new Map();
            for(const [remaining,probability] of alive)for(const damage of rolls){
                let after=remaining-damage;const weight=probability/rolls.length;
                if(after<=0){knocked+=weight;continue;}
                after=Math.min(result.defender.maxHP(),after+details.residualAt(after,turn));
                if(after<=0){knocked+=weight;continue;}
                next.set(after,(next.get(after)||0)+weight);
            }
            if(knocked>0.0000001){const chance=Math.min(1,knocked);return {chance,n:turn,text:(chance>0.999999?'guaranteed':`${Math.round(chance*1000)/10 || '<0.1'}% chance to`)+` ${turn===1?'OHKO':turn+'HKO'}`+(details.hazards||details.residual?' after hazards / end-of-turn effects':'')};}
            alive=next;
        }
        return {chance:0,n:0,text:'not a 9HKO'};
    }
    function qolCalcWrap(ns) {
        const describer=createQolCalcDescriber({getDex:()=>qolCalcEngine?.dex,simulate:(...args)=>qolCalcEngine.calculate(...args)});
        const original=ns.calculate;if(original.__qolSimulator)return;
        const wrapped=function(gen,attacker,defender,move,field,...rest){
            const active=calcOmOrdered().some(x=>qolCalcAdvanced.has(x))||(['sharedpower','pokebilities'].some(mode=>calcOmHas(mode))&&calcOmGenNumber()===9);
            const result=original.call(this,gen,attacker,defender,move,field,...rest);

            if(calcOmAbilityMode())calcOmSupport.calls++;
            if(active&&!qolCalcEngine){result.damage=0;result.fullDesc=result.desc=()=>qolCalcLoadError?'OM calculation unavailable: '+qolCalcLoadError:'Loading Showdown OM mechanics…';return result;}
            const snapshot=p=>({name:p.name,weightkg:p.weightkg,qolFormTrace:p.__qolFormTrace||[],qolBaseStats:p.__qolBaseStats,types:p.types,ability:p.__qolOmReal || p.ability,item:p.item,level:p.level,gender:p.gender,nature:p.nature,evs:p.evs,ivs:p.ivs,boosts:p.boosts,rawStats:p.rawStats,originalCurHP:p.originalCurHP,status:p.status,toxicCounter:p.toxicCounter,teraType:p.teraType,qolTeraType:p.__qolTeraType,qolSide:p.__qolSide,moves:p.moves,abilityOn:p.__qolOmRealOn??p.abilityOn,qolEntryAbilities:p.__qolEntryAbilities,alliesFainted:p.alliesFainted,boostedStat:p.boostedStat,qolSharedItems:p.__qolItems || [],qolSharedAbilities:p.__qolOmShared || [],qolCross:p.__qolCross || ''});
            const a=snapshot(attacker),d=snapshot(defender),types=qolCalcTypeInputs();
            const activeMods=[...(window.shouldUseMnM?['mnm']:[]),...(window.shouldUseTS?['tiershift']:[]),...(window.shouldUseScale?['scalemons']:[]),...calcOmOrdered()];
            const context={gen:typeof gen==='number'?gen:gen.num,modes:calcOmOrdered(),activeMods,a,d,move,field,types};
            if(!active)return describer.decorate(result,null,context);
            const key=JSON.stringify([gen.num,calcOmOrdered(),a,d,move,field,types]);
            let details=qolCalcCache.get(key);
            if(!details){try{details=qolCalcEngine.calculate(a,d,move,field,{gen:typeof gen==='number'?gen:gen.num,modes:calcOmOrdered(),types});}catch(error){
                console.error(LOG,'OM calculation failed',error);result.damage=0;result.fullDesc=result.desc=()=>`OM calculation unavailable: ${error.message}`;return result;
            }if(qolCalcCache.size>=64)qolCalcCache.delete(qolCalcCache.keys().next().value);qolCalcCache.set(key,details);}
            // Native auto-weather updates run independently for each side and
            // can leave Snow selected after a Primordial Sea user is loaded.
            // Reflect the simulator's resolved strong weather, without another
            // simulation or a synthetic change/recalculation event.
            const strongWeather={primordialsea:['Primordial Sea','Heavy Rain'],desolateland:['Desolate Land','Harsh Sunshine'],deltastream:['Delta Stream','Strong Winds']}[details.battle.field.weather];
            if(strongWeather&&document.querySelector('input[name="weather"]:checked')?.value!==strongWeather[1]){
                const owner=details.battle.field.weatherState.source?.side?.id;
                window.autosetWeather?.(strongWeather[0],owner==='p2'?1:0);
            }
            result.damage=details.rolls.some(value=>value>0)?details.rolls:0;
            result.move.type=details.move.type;result.move.category=details.move.category;
            for(const key of ['drain','recoil','flags','priority','ignoreDefensive','overrideOffensiveStat','overrideDefensiveStat','overrideOffensivePokemon','overrideDefensivePokemon'])result.move[key]=details.move[key];
            if(calcOmHas('fortemons')&&qolCalcEngine.dex.moves.get(a.item).exists)result.rawDesc.attackerItem=a.item;
            if(calcOmHas('revelationmons')&&details.move.type!==qolCalcEngine.dex.moves.get(move.name).type)result.rawDesc.moveType=details.move.type;
            if(details.move.category!=='Status'){
                const stat=details.offenseStat,label={atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe'}[stat];
                const nature=qolCalcEngine.dex.natures.get(attacker.nature);
                result.rawDesc.attackEVs=`${attacker.evs[stat] || 0}${nature?.plus!==nature?.minus&&nature?.plus===stat?'+':nature?.plus!==nature?.minus&&nature?.minus===stat?'-':''} ${label}`;
                result.rawDesc.attackBoost=details.attacker.boosts[stat] || 0;
                const defensive=details.move.overrideDefensiveStat||(details.move.defensiveCategory==='Physical'?'def':details.move.category==='Physical'?'def':'spd');
                const dn=qolCalcEngine.dex.natures.get(defender.nature);
                result.rawDesc.defenseEVs=`${defender.evs[defensive]||0}${dn?.plus!==dn?.minus&&dn?.plus===defensive?'+':dn?.plus!==dn?.minus&&dn?.minus===defensive?'-':''} ${{def:'Def',spd:'SpD'}[defensive]||defensive}`;
                result.rawDesc.defenseBoost=details.defender.boosts[defensive]||0;
            }
            let koChance;
            result.kochance=()=>koChance || (koChance=qolCalcKO(result,details));

            result.recoil=()=>({recoil:[details.recoil[0],details.recoil[15]],text:details.recoil[15]?` (${details.recoil[0]}-${details.recoil[15]} HP recoil)`:''});
            return describer.decorate(result,details,context);
        };
        wrapped.__qolSimulator=true;
        try{ns.calculate=wrapped;}catch(e){}
        if(ns.calculate!==wrapped){try{Object.defineProperty(ns,'calculate',{value:wrapped,configurable:true,writable:true});}catch(e){window.calc=new Proxy(ns,{get:(target,key)=>key==='calculate'?wrapped:target[key]});}}
    }
    function qolCalcCopyFormatList(){
        const checkbox=document.getElementById('qol-calc-format-list');if(checkbox)return checkbox.checked;
        try{return localStorage.getItem('qol-calc-format-list')!=='false';}catch{return true;}
    }
    function qolCalcKeepField(){
        const strong=new Set(['Heavy Rain','Harsh Sunshine','Strong Winds']);
        for(const [kind,method,table] of [['weather','autosetWeather',CALC_OM_WEATHER_ABILITIES],['terrain','autosetTerrain',CALC_OM_TERRAIN_ABILITIES]]){
            const native=window[method];if(typeof native!=='function'||native.__qolKeepsField)continue;
            const sourceKey=(ability,index)=>{const form=window.$('#p'+(index+1));return JSON.stringify([form.find('input.set-selector,select.set-selector').first().val(),form.find('.forme').val(),ability]);};
            const sources=[0,1].map(index=>sourceKey(window.$('#p'+(index+1)+' .ability').val(),index));
            const wrapped=function(ability,index,...args){
                const inputs=[...document.querySelectorAll('input[name="'+kind+'"]')],selected=inputs.filter(el=>el.checked);
                const key=sourceKey(ability,index),unchanged=sources[index]===key;
                const departingStrong=kind==='weather'&&strong.has(window.lastAutoWeather?.[index])&&!table[ability];
                const result=native.call(this,ability,index,...args);sources[index]=key;
                // A regular switch doesn't end existing field conditions. Also
                // don't replay the same setter after an item/stat refresh.
                if((!table[ability]&&!departingStrong)||(table[ability]&&unchanged&&!strong.has(table[ability]))){
                    for(const input of inputs)input.checked=selected.includes(input);
                }
                return result;
            };
            wrapped.__qolKeepsField=true;window[method]=wrapped;
        }
    }
    function installQolCalcExtensions() {
        window.__qolCalcDiagnostics=()=>({ready:!!qolCalcEngine,error:qolCalcLoadError,modes:calcOmOrdered()});
        loadQolCalcEngine();
        let attempts=0;
        const timer=setInterval(()=>{
            if(!document.querySelector('.qol-calc-om-controls')||!window.calc?.calculate){if(++attempts>120)clearInterval(timer);return;}
            clearInterval(timer);
            installSimulatorUpdateButton();
            qolCalcKeepField();
            const style=document.createElement('style');style.textContent=`
@media(max-width:800px){.credits{padding-top:4px;padding-bottom:8px;}}
/* Hidden instruction spans must not widen the document on mobile. */
span.visually-hidden{left:0;width:1px}
.qol-stats-layout{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.qol-stats-layout table{flex:0 0 auto}.qol-stats-layout .qol-combined{flex:1 1 90px;width:90px;white-space:pre-line}
.qol-calc-om-controls{display:block;max-width:100%;clear:both;text-align:center}.qol-calc-om-row{display:block!important;white-space:nowrap;text-align:center;margin:5px auto 0!important}.qol-calc-om-row label.btn{white-space:nowrap;vertical-align:middle;line-height:normal;box-sizing:content-box}.qol-om-disabled{opacity:.35;cursor:not-allowed!important}
.field-info table.field td{vertical-align:top}.qol-effect-type{display:block;width:auto!important;min-width:0!important;max-width:100%;margin:3px 0;text-align:inherit;clear:both}.qol-effect-type.qol-inline-type{display:inline-block;clear:none;margin:0 0 0 4px;vertical-align:middle}.qol-effect-type select{width:6.2em!important;max-width:6.2em!important;height:auto!important;font-size:11px!important;box-sizing:border-box}
.qol-effect-type[hidden],.qol-combined[hidden],.qol-shared-items[hidden],.qol-calc-om-fields [hidden]{display:none!important}.qol-combined{display:block;max-width:100%;font-size:12px;padding:4px 0}
.qol-shared-items{display:block!important;clear:both;width:100%!important;max-width:100%;margin:4px 0;box-sizing:border-box}.qol-shared-items>label,.qol-calc-om-fields .info-group>label{display:inline-block;float:none;width:var(--qol-label-width,5em)!important;max-width:var(--qol-label-width,5em);vertical-align:middle}.qol-shared-items>select,.qol-calc-om-fields select{width:var(--qol-select-width,154px)!important;max-width:calc(100% - var(--qol-label-width,5em) - 5px)!important;min-width:100px!important;box-sizing:border-box;font-size:11px;height:auto}.qol-shared-items .qol-om-chips{width:auto!important;max-width:calc(100% - var(--qol-label-width,5em) - 4px);display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 0 calc(var(--qol-label-width,5em) + 4px)}.qol-om-chips .btn{width:auto;margin:0;white-space:nowrap;font-size:11px}
.qol-calc-om-fields{max-width:100%;box-sizing:border-box}.qol-calc-om-fields .info-group{display:block;width:100%;margin:2px 0;text-align:left}.qol-calc-om-fields .qol-om-slot-label select{min-width:0!important;width:70px!important}.qol-om-shared-group{max-width:100%;box-sizing:border-box}
`;document.head.append(style);
            function typeControl(anchor,key,label,control=''){
                if(!anchor)return;const wrap=document.createElement('span');wrap.className='qol-effect-type'+(key.endsWith('-status')?' qol-inline-type':'');wrap.dataset.control=control;wrap.style.textAlign=anchor.classList.contains('right')?'right':anchor.classList.contains('left')?'left':'center';
                const select=document.createElement('select');select.dataset.qolEffectType=key;select.setAttribute('aria-label',label+' source type');select.title=label+' source type';select.append(new Option('Auto',''));for(const type of qolCalcTypes)select.append(new Option(type,type));wrap.append(select);anchor.after(wrap);
            }
            for(const side of ['p1','p2']){
                const form=document.querySelector('#'+side),suffix=side==='p1'?'L':'R';if(!form)continue;
                const stats=form.querySelector('table');const summary=document.createElement('output');summary.id='qol-combined-'+side;summary.className='qol-combined';summary.title='Sums of calculated stats and stages. Category-specific modifiers apply during damage calculation.';if(stats){const layout=document.createElement('div');layout.className='qol-stats-layout';stats.before(layout);layout.append(stats,summary);}
                typeControl(form.querySelector('.status'),side+'-status','Status');

                const items=document.createElement('div');items.id='qol-items-'+side;items.className='qol-shared-items';const caption=document.createElement('label');caption.textContent='Shared';caption.title='Shared team items';caption.htmlFor='qol-item-choice-'+side;items.append(caption,document.createTextNode(' '));const input=document.createElement('select');input.id='qol-item-choice-'+side;input.append(new Option('(add item)',''),new Option('Everything','Everything'),new Option('Clear All','Clear All'));input.setAttribute('aria-label',side+' shared items');items.append(input);
                const chips=document.createElement('span');chips.className='qol-om-chips';items.append(chips);items.dataset.items='[]';
                const renderItems=()=>{chips.replaceChildren();for(const name of JSON.parse(items.dataset.items)){const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=name+' ×';button.title='Remove '+name;button.addEventListener('click',()=>{items.dataset.items=JSON.stringify(JSON.parse(items.dataset.items).filter(x=>x!==name));renderItems();qolCalcRefresh();});chips.append(button);}};
                input.addEventListener('change',()=>{if(input.value==='Clear All'){items.dataset.items='[]';input.value='';renderItems();qolCalcRefresh();return;}const typed=input.value==='Everything'?qolCalcEverything('items'):input.value.split(',').map(x=>x.trim()).filter(Boolean);if(!qolCalcEngine || typed.some(x=>!qolCalcEngine.dex.items.get(x).exists)){input.setCustomValidity('Choose valid item names.');return;}input.setCustomValidity('');items.dataset.items=JSON.stringify([...new Set([...JSON.parse(items.dataset.items),...typed.map(x=>qolCalcEngine.dex.items.get(x).name)])]);input.value='';renderItems();});
                form.querySelector('.item')?.closest('.info-group')?.after(items);
                for(const [selector,key] of [['sr','stealthrock'],['spikes','spikes'],['leechSeed','leechseed'],['saltCure','saltcure'],['nightmare','nightmare'],['steelsurge','gmaxsteelsurge'],['vinelash','gmaxvinelash'],['wildfire','gmaxwildfire'],['cannonade','gmaxcannonade'],['volcalith','gmaxvolcalith']]){
                    const native=document.querySelector('#'+selector+suffix+(selector==='spikes'?'0':''));typeControl(native?.parentElement,side+'-'+key,({stealthrock:'Rocks',spikes:'Spikes',leechseed:'Seed',saltcure:'Salt Cure',nightmare:'Nightmare'})[key] || key,native?'#'+native.id:'');
                }
            }
            typeControl(document.querySelector('[aria-labelledby="selectWeatherInstruction"]'),'weather','Weather');
            typeControl(document.querySelector('[aria-labelledby="selectTerrainInstruction"]'),'terrain','Terrain');

            const create=window.createPokemon;window.createPokemon=function(info,...args){
                const p=create.call(this,info,...args);if(typeof info==='string')return p;
                const form=window.$(info),side=form.attr('id');p.__qolSide=side;p.__qolEntryAbilities=Object.fromEntries([...document.querySelectorAll('#qol-entry-'+side+' input[data-qol-entry-ability]')].map(el=>[el.dataset.qolEntryAbility,el.checked]));
                p.__qolTeraType=form.find('.tera-type').val()||form.find('.teraType').val()||form.find('.tera-type-selector').val();p.__qolItems=qolCalcSharedItems(side);p.__qolFormTrace=form.data('qolOmFormTrace')||[];p.__qolBaseStats=Object.fromEntries(Object.entries({hp:'hp',atk:'at',def:'df',spa:'sa',spd:'sd',spe:'sp'}).map(([stat,cls])=>[stat,Number(form.find('.'+cls+' .base').val())]));
                p.__qolCross=calcOmHas('crossevolution')?document.querySelector('#qol-om-cross-'+side)?.value:'';
                if(qolCalcEngine){
                    const dimensions=modifiedDimensions(window.shouldUseMnM?[MOD.MIX_AND_MEGA]:[],qolCalcEngine.dex,{species:p.name,item:p.item});
                    if(p.__qolCross){try{
                        const cross=qolCalcEngine.crossEvolution(p.name,p.__qolCross);
                        dimensions.weightkg=Math.max(.1,dimensions.weightkg+cross.weightkg-qolCalcEngine.dex.species.get(p.name).weightkg);dimensions.weighthg=Math.round(dimensions.weightkg*10);dimensions.weightkg=dimensions.weighthg/10;
                        p.species={...p.species,nfe:false,evos:[]};
                    }catch(e){p.__qolCross='';}}
                    p.species={...p.species,...dimensions};p.weightkg=dimensions.weightkg;
                }
                return p;
            };

            const status=document.querySelector('.qol-calc-om-status');
            const after=[];for(let e=status?.nextElementSibling;e;e=e.nextElementSibling){if(e.tagName==='HR')after.push(e);else if(e.querySelector('input[name="weather"]'))break;}
            for(const extra of after.slice(1))extra.remove();
            qolCalcWrap(window.calc);
            qolCalcPreserveResultSelection();
            let queued=false;
            const update=()=>{if(queued)return;queued=true;window.setTimeout(()=>{queued=false;qolCalcDecorate();qolCalcRefresh();},0);};
            // Result radios emit change after each calculation. Observe editable inputs
            // only, or our recalculation schedules itself forever through those radios.
            window.$(document).on('change.qolCalcLayout','#p1 input,#p1 select,#p2 input,#p2 select,.field-info input,.field-info select,.gen',update);
            window.addEventListener('resize',qolCalcFitButtons);
            document.addEventListener('change',event=>{if(event.target.matches('#doubles-format,#singles-format')){if(document.querySelector('#doubles-format')?.checked){calcOmModes.delete('sharingiscaring');const shared=document.querySelector('#qol-om-sharingiscaring');if(shared)shared.checked=false;}update();}if(event.target.matches('.gen')){for(const mode of [...calcOmModes])if(qolCalcAdvanced.has(mode))calcOmModes.delete(mode);for(const input of document.querySelectorAll('.qol-calc-om'))input.checked=calcOmModes.has(input.value);update();}if(event.target.closest('.qol-shared-items,.qol-effect-type,.qol-calc-om-controls')||event.target.closest('#p1,#p2'))window.setTimeout(update,0);});
            const formatList=document.createElement('label');
            formatList.className='qol-format-list';
            formatList.style.cssText='display:block;text-align:right;clear:both;margin:4px 0 8px;max-width:calc(100vw - 40px);box-sizing:border-box';
            const formatCheckbox=document.createElement('input');formatCheckbox.type='checkbox';formatCheckbox.id='qol-calc-format-list';formatCheckbox.checked=qolCalcCopyFormatList();
            formatCheckbox.addEventListener('change',()=>{try{localStorage.setItem('qol-calc-format-list',String(formatCheckbox.checked));}catch{}});
            formatList.append(formatCheckbox,document.createTextNode(' Show format'));
            const results=document.querySelector('.move-result-group');
            if(results)results.before(formatList);
            else document.querySelector('#mainResult')?.before(formatList);
            // Keep the on-page result uncluttered; add active mods only to exports.
            document.addEventListener('click',event=>{
                if(!event.target.closest('#mainResult'))return;
                const id=document.querySelector('.result-move:checked')?.id;
                if(!id)return;
                const result=window.damageResults?.[id.includes('L')?0:1]?.[Number(id.at(-1))-1];
                if(!result?.qolCopyDesc)return;
                event.preventDefault();event.stopImmediatePropagation();
                navigator.clipboard.writeText(result.qolCopyDesc()).then(()=>{
                    const tip=document.getElementById('tooltipText');if(tip){tip.style.visibility='visible';setTimeout(()=>tip.style.visibility='hidden',1500);}
                }).catch(()=>{});
            },true);
            const engineReady=()=>{
                for(const select of document.querySelectorAll('.qol-shared-items select'))for(const item of [...qolCalcEngine.dex.items.all()].sort((a,b)=>a.name.localeCompare(b.name)))select.append(new Option(item.name,item.name));
                const species=qolCalcEngine.dex.species.all().filter(sp=>sp.exists&&sp.gen<=9&&sp.isNonstandard!=='Future').sort((a,b)=>a.name.localeCompare(b.name));
                for(const select of document.querySelectorAll('.qol-calc-om-source')){const value=select.value;select.replaceChildren(new Option('(none)',''));for(const sp of species)if(!sp.battleOnly||select.id.startsWith('qol-om-god-'))select.append(new Option(sp.name,sp.name));select.value=value;delete select.dataset.qolBase;}

                // Refresh species lookups and restore freshly supported Re-Evolution forms.
                for(const side of ['#p1','#p2']){const f=window.$(side);f.removeData('qolOmFormKey');syncCalcOmForm(f,{force:true});}
                update();
            };
            document.addEventListener('qol-calc-engine-ready',engineReady);
            if(qolCalcEngine)engineReady();else update();
        },250);
    }
