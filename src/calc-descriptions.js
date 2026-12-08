/* Format native calculator descriptions with relevant OM explanations.
 * Descriptions reuse cached simulator attribution for immutable snapshots.
 */
function createQolCalcDescriber({getDex,simulate}) {
    const abbreviations={mnm:'MnM',tiershift:'TS',scalemons:'Scale',thecardgame:'TCG',typesplit:'TSplit',crossevolution:'CE',inverse:'Inverse',bonustype:'BT',fullpotential:'FP',noholdsbarred:'NHB',passiveaggressive:'PA',fortemons:'Forte',sharingiscaring:'SiC',teraoverride:'TO',pokebilities:'Poke',badnboosted:'BnB',camomons:'Camo',revelationmons:'Rev',categoryswap:'CS',flipped:'Flip',reevolution:'Reevo','350cup':'350',natureswap:'NS',franticfusions:'FF',godlygift:'GG',sharedpower:'SP'};
    const statNames={atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe',hp:'HP'};
    const unique=xs=>[...new Set(xs.filter(Boolean))];
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    function decorate(result,details,context) {
        if(result.__qolDescription)return result;
        result.__qolDescription=true;
        const original=result.fullDesc.bind(result),dex=getDex?.();
        const active=context.activeMods||context.modes||[];
        let base,overrideComparison;
        const descriptions=new Map();
        function teraDifference(){
            if(overrideComparison!==undefined)return overrideComparison;
            if(!details||!context.modes.includes('teraoverride'))return overrideComparison=false;
            const normal=simulate(context.a,context.d,context.move,context.field,{gen:context.gen,modes:context.modes.filter(m=>m!=='teraoverride'),types:context.types});
            return overrideComparison=!same(normal.rolls,details.rolls)||normal.hazards!==details.hazards||normal.residual!==details.residual;
        }
        const modifiedCallback=(actual,normal)=>Object.keys(actual).some(key=>key.startsWith('on')&&typeof actual[key]==='function'&&String(actual[key])!==String(normal[key]));
        result.fullDesc=result.desc=function(...args){
            const descriptionKey=JSON.stringify(args);
            if(descriptions.has(descriptionKey))return descriptions.get(descriptionKey);
            if(!base)base={...result.rawDesc};
            Object.assign(result.rawDesc,base);
            const ko=details?result.kochance():null;
            const raw=result.rawDesc,actual=details?.move||result.move,moveNotes=[],afterNotes=[];
            const nativeMove=dex?.moves.get(actual.qolCalledFrom?actual.name:context.move.name),moveId=String(actual.id||actual.name).toLowerCase().replace(/[^a-z0-9]/g,'');
            const damageEffects=details?.effects.filter(e=>{
                if(e.name==='Aura Break'&&!details.effects.some(other=>other.phase==='damage'&&['Dark Aura','Fairy Aura'].includes(other.name)))return false;
                if(e.phase==='damage'||e.phase==='hazard')return true;
                if(e.phase!=='entry'||!e.stat||!e.side)return false;
                const affected=e.affectedSide||e.side,input=affected==='attacker'?context.a:context.d,pokemon=affected==='attacker'?details.attacker:details.defender;
                const stats=context.modes.includes('noholdsbarred')?(affected==='attacker'?['atk','spa']:['def','spd']):affected==='attacker'?[details.offenseStat]:[actual.overrideDefensiveStat||(actual.category==='Physical'?'def':'spd')];
                return stats.includes(e.stat)&&(['prevented','restored','modified'].includes(e.action)||pokemon.boosts[e.stat]!== (input.boosts?.[e.stat]||0));
            }).filter(e=>!details.contributes||details.contributes(e))||[];
            if(damageEffects.some(e=>e.kind==='Weather'))raw.weather=({sunnyday:'Sun',raindance:'Rain',snow:'Snow',snowscape:'Snow',sandstorm:'Sand',hail:'Hail',desolateland:'Harsh Sunshine',primordialsea:'Heavy Rain',deltastream:'Strong Winds'})[details.battle.field.weather]||undefined;
            if(damageEffects.some(e=>e.kind==='Terrain'))raw.terrain=context.field.terrain||details.battle.field.terrain.replace(/terrain$/,'').replace(/^./,x=>x.toUpperCase());
            if(details)raw.isCritical=!!details.defender.getMoveHitData(actual).crit;
            if(details)raw.isBurned=damageEffects.some(e=>e.kind==='Status'&&e.side==='attacker'&&e.name==='brn');
            if(details){
                for(const [key,name]of [['isReflect','Reflect'],['isLightScreen','Light Screen'],['isAuroraVeil','Aurora Veil'],['isHelpingHand','Helping Hand'],['isCharge','Charge']])raw[key]=damageEffects.some(e=>e.kind==='Effect'&&e.name.toLowerCase().replace(/ /g,'')===name.toLowerCase().replace(/ /g,''));
                if(damageEffects.some(e=>['Air Lock','Cloud Nine'].includes(e.name)))delete raw.weather;
            }
            if(context.modes.includes('natureswap'))for(const key of ['attackEVs','defenseEVs'])if(raw[key])raw[key]=raw[key].replace(/-(?= [A-Z])/,'');
            const moveTypeChanged=nativeMove?.exists&&actual.type!==nativeMove.type;
            if(moveTypeChanged||context.modes.some(m=>['thecardgame','revelationmons'].includes(m))&&nativeMove?.exists&&actual.category!=='Status'){
                moveNotes.push(actual.type);
            }
            // Type/category rules remain explicit even when they match standard mechanics.
            if(nativeMove?.exists&&nativeMove.category!=='Status'&&context.modes.some(m=>['typesplit','categoryswap'].includes(m))&&actual.category!=='Status'){
                moveNotes.unshift(actual.category);
            }
            if(details&&context.modes.includes('teraoverride')&&teraDifference()){
                const overrideType=context.a.qolTeraType||context.a.teraType;
                // Freeze-Dry's own type interaction can stay unchanged even
                // while Tera Override changes a separate ability in this calc.
                const freezeDryChanged=moveId!=='freezedry'||details.defender.getTypes().reduce((sum,type)=>sum+(type==='Water'?1:details.battle.dex.getEffectiveness(actual.type,type)),0)!==details.defender.getTypes().reduce((sum,type)=>sum+(type===overrideType?1:details.battle.dex.getEffectiveness(actual.type,type)),0);
                if(nativeMove?.exists&&freezeDryChanged&&modifiedCallback(details.battle.dex.moves.get(actual.id),nativeMove))moveNotes.push('Tera Override: '+overrideType);
                for(const key of ['weather','terrain'])if(context.field[key]&&context.types?.[key]&&details.effects.some(e=>e.kind===(key==='weather'?'Weather':'Terrain')&&(e.phase==='damage'||ko.n!==1&&e.side==='defender')))afterNotes.push('Tera Override '+key+': '+context.types[key]);
            }
            for(const [side,p,input]of [['attacker',result.attacker,context.a],['defender',result.defender,context.d]]){
                const observed=damageEffects.filter(e=>e.side===side&&e.kind==='Ability').map(e=>{
                    if(context.modes.includes('teraoverride')&&teraDifference()&&modifiedCallback(details.battle.dex.abilities.get(e.name),dex.abilities.get(e.name)))return e.name+' (Tera Override: '+(input.qolTeraType||input.teraType)+')';
                    return e.name;
                });
                const key=side+'Ability',native=raw[key];
                if(details)raw[key]=unique(observed).sort((a,b)=>a.localeCompare(b)).join(' ')||undefined;
                else if(observed.length)raw[key]=unique([...(native||'').split(' + '),...observed]).join(' ');
                const natural=dex?.species.get(p.name);
                const typed=(details?(side==='attacker'?details.attacker:details.defender).getTypes():input.types).filter(t=>t&&t!=='???'&&t!=='(none)');
                const labels=[];
                if(natural?.exists&&typed.length&&(!same(typed,natural.types)||active.some(m=>['mnm','thecardgame','crossevolution','bonustype','camomons','franticfusions'].includes(m)))&&!p.teraType)labels.push(typed.join('/'));
                const relevant=side==='attacker'?(details?.offenseStat||(actual.category==='Physical'?'atk':'spa')):(actual.overrideDefensiveStat||(actual.category==='Physical'?'def':'spd'));
                const notes=[];
                if(input.qolCross)notes.push('CE: '+input.qolCross);
                const fusion=(input.qolFormTrace||[]).find(t=>t.mod==='franticfusions'&&t.source);
                if(fusion)notes.push('Fusion: '+fusion.source);
                const shared=unique(damageEffects.filter(e=>e.side===side&&e.kind==='Item').map(e=>e.name));
                if(details&&context.modes.includes('fortemons')&&dex?.moves.get(input.item).exists&&details.contributes({kind:'Item',name:input.item,side,phase:'damage'}))shared.push(input.item);
                if(details)raw[side+'Item']=unique(shared).sort((a,b)=>a.localeCompare(b)).join(' ')||undefined;
                if(['lowkick','grassknot','heavyslam','heatcrash','skydrop'].includes(moveId)){
                    if(side==='defender'||['heavyslam','heatcrash'].includes(moveId)){
                        const pokemon=details?(side==='attacker'?details.attacker:details.defender):null;
                        notes.push((pokemon?pokemon.getWeight()/10:input.weightkg)+' kg');
                    }
                }
                raw[side+'Name']=[...labels,base[side+'Name']||p.name].join(' ')+(notes.length?' ('+unique(notes).join('; ')+')':'');
            }
            if(details&&context.modes.includes('noholdsbarred')){
                raw.attackEVs=details.stats.offense+' Offense';raw.defenseEVs=details.stats.resilience+' Resilience';
            }
            // Place Godly Gift's actual base value beside the EV/stat it supplies.
            // Move overrides (Body Press, Psyshock, Foul Play) determine whose
            // stat is read; Full Potential uses the simulator-selected stat.
            if(context.modes.includes('godlygift')&&actual.category!=='Status'){
                const offense=details?.offenseStat||actual.overrideOffensiveStat||(actual.category==='Physical'?'atk':'spa');
                const defense=actual.overrideDefensiveStat||((actual.defensiveCategory||actual.category)==='Physical'?'def':'spd');
                const offensiveSide=actual.overrideOffensivePokemon==='target'?'defender':'attacker';
                const defensiveSide=actual.overrideDefensivePokemon==='source'?'attacker':'defender';
                const gift=(side,stats)=>{
                    const input=side==='attacker'?context.a:context.d;
                    const trace=(input.qolFormTrace||[]).find(t=>t.mod==='godlygift'&&t.source);
                    if(!trace)return '';
                    const supplied=trace.stat?[trace.stat]:Object.keys(trace.after).filter(stat=>trace.before[stat]!==trace.after[stat]);
                    return supplied.filter(stat=>stats.includes(stat)&&trace.before[stat]!==trace.after[stat]).map(stat=>{
                        const value=input.qolBaseStats?.[stat]??input.qolFormTrace.at(-1)?.after?.[stat]??trace.after[stat];
                        return ' ['+value+' Base '+statNames[stat]+']';
                    }).join('');
                };
                raw.attackEVs=(raw.attackEVs||'')+gift(offensiveSide,context.modes.includes('noholdsbarred')?['atk','spa']:[offense]);
                raw.defenseEVs=(raw.defenseEVs||'')+gift(defensiveSide,context.modes.includes('noholdsbarred')?['def','spd']:[defense]);
                raw.HPEVs=(raw.HPEVs||'0 HP')+gift('defender',['hp']);
            }
            if(actual.qolCalledFrom)raw.moveName=actual.qolCalledFrom+' ('+actual.name+')';
            if(moveNotes.length){raw.moveName=(actual.qolCalledFrom?raw.moveName:base.moveName||result.move.name)+' ('+moveNotes.join(')(')+')';delete raw.moveType;}
            else if(context.modes.includes('revelationmons'))delete raw.moveType;
            let text;
            if(result.range()[1]===0){
                // Native formatter's KO helper rejects zero-damage attacks.
                // Skip that helper while keeping its ordinary description builder.
                const category=result.move.category;try{result.move.category='Status';text=original(...args);}finally{result.move.category=category;}
            }else text=original(...args);
            if(ko){
                let cause=ko.text.replace(/ after hazards \/ end-of-turn effects$/,'');
                const sources=[];
                if(details.hazards){for(const [flag,name]of [['isSR','Stealth Rock'],['spikes','Spikes'],['steelsurge','Steelsurge']])if(context.field.defenderSide?.[flag])sources.push((context.modes.includes('passiveaggressive')&&context.types?.[context.d.qolSide+'-'+(flag==='isSR'?'stealthrock':flag)]?context.types[context.d.qolSide+'-'+(flag==='isSR'?'stealthrock':flag)]+' ':'')+name+' damage');}
                const residualEffects=ko.n===1?[]:details.effects.filter(e=>e.phase==='residual'&&e.side==='defender'&&(!details.contributes||details.contributes(e)));
                if(ko.n!==1)for(const e of residualEffects){
                    if(!e.action&&residualEffects.some(other=>other.kind===e.kind&&other.name===e.name&&other.action))continue;
                    if(e.action&&e.kind!=='Status')sources.push(e.name+' '+e.action);
                    else if(e.kind==='Item')sources.push(e.name+(e.name==='Leftovers'||e.name==='Black Sludge'&&details.defender.hasType('Poison')?' recovery':' damage'));
                    else if(e.kind==='Ability')sources.push(e.name);
                    else if(e.kind==='Status')sources.push((context.modes.includes('passiveaggressive')&&context.types?.[context.d.qolSide+'-status']?context.types[context.d.qolSide+'-status']+' ':'')+(({brn:'burn damage',psn:'poison damage',tox:'toxic damage'})[e.name]||e.name));
                    else if(e.kind==='Weather'||e.kind==='Effect'||e.kind==='Terrain')sources.push(e.name+' damage');
                }
                if(sources.length)cause+=' after '+unique(sources).join(' + ');
                text=text.split(' -- ')[0]+' -- '+cause;
            }
            // Conditions are first-class contributors too: screens, rooms,
            // Helping Hand, Charge and other native handlers must not disappear.
            const named=damageEffects.filter(e=>e.kind==='Effect').map(e=>e.name);
            for(const name of unique(named))if(name&&!text.toLowerCase().includes(name.toLowerCase()))afterNotes.push(name);
            if(active.length&&!text.includes(' -- '))text+=' -- '+(result.range()[1]===0?'does not deal damage':'not a 9HKO');
            if(afterNotes.length)text+=' ['+unique(afterNotes).join('; ')+']';

            descriptions.set(descriptionKey,text);
            return text;
        };
        const tags=unique(active.map(m=>abbreviations[m]));
        result.qolModSuffix=tags.length?' ['+tags.join(' + ')+']':'';
        result.qolCopyDesc=(...args)=>result.fullDesc(...args)+(typeof qolCalcCopyFormatList==='function'&&!qolCalcCopyFormatList()?'':result.qolModSuffix);
        return result;
    }
    return {decorate,abbreviations};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createQolCalcDescriber;
