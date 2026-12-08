/* Calculator adapter for the bundled, unmodified Showdown simulator.
 * Inputs are snapshots; battles and Dex objects never receive saved teams.
 */
function createQolCalcSimulator({Dex, Battle}) {
    const id = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cardType=type=>({Bug:'Grass',Ice:'Water',Ghost:'Psychic',Fairy:'Psychic',Poison:'Dark',Ground:'Fighting',Rock:'Fighting',Flying:'Normal'})[type]||type;
    let tcgReady=false;
    const formats = {thecardgame:'gen9thecardgame',pokebilities:'gen9pokebilities',sharedpower:'gen9sharedpower',fullpotential:'gen9fullpotential',sharingiscaring:'gen9sharingiscaring',passiveaggressive:'gen9passiveaggressive',teraoverride:'gen9teraoverride'};
    const rules = {crossevolution:'gen9crossevolution',inverse:'Inverse Mod',bonustype:'Bonus Type Mod',revelationmons:'Revelationmons Mod',fortemons:'gen9fortemons',categoryswap:'Category Swap Mod'};
    function conflict(selected, candidate) {
        const all = new Set([...selected, candidate]);
        const mods = [...all].filter(x => formats[x]);
        if (mods.length > 1) return `${mods.map(mode=>Dex.formats.get(formats[mode]).name.replace(/^\[Gen 9\] /,'')).join(' and ')} use different Showdown base mods; challenge rules cannot combine their scripts.`;
        if(all.has('crossevolution')&&all.has('franticfusions'))return 'Cross Evolution and Frantic Fusions use incompatible donor transformations.';
        if (all.has('noholdsbarred') && all.has('fullpotential')) return 'No Holds Barred and Full Potential replace the same damage formula.';
        return '';
    }
    function formatFor(selected, gen=9, doubles=false) {
        if(doubles&&selected.includes('sharingiscaring'))throw Error('Showdown Sharing is Caring currently supports singles only.');
        const special = selected.find(x => formats[x]);
        const base = Dex.formats.get(special ? formats[special] : 'gen'+gen+'customgame');
        const ruleList = selected.filter(x=>rules[x]).map(x=>rules[x]);
        const extra = selected.includes('noholdsbarred') ? Dex.formats.get('gen9noholdsbarred').actions : base.actions;
        const hooks=Object.fromEntries(Object.entries(base).filter(([key])=>(key.startsWith('on')&&!key.startsWith('onValidate'))||key.startsWith('getShared')));
        // Only mechanics, not a format's bans or obtainability policy, apply to calcs.
        if(selected.includes('typesplit')){
            const split=Dex.formats.get('gen9typesplit'),previous=hooks.onModifyMove;
            hooks.onModifyMovePriority=split.onModifyMovePriority;
            hooks.onModifyMove=function(...args){previous?.apply(this,args);return split.onModifyMove.apply(this,args);};
        }
        if(selected.includes('thecardgame')&&!tcgReady){const tcg=Dex.mod('thecardgame');void tcg.data;tcg.species.speciesCache.clear();tcg.species.allCache=null;tcgReady=true;}
        const format = new Dex.Format({...hooks,name:base.name,mod:base.mod,gameType:doubles?'doubles':'singles',ruleset:ruleList,actions:extra});
        Dex.forFormat(format).formats.getRuleTable(format);
        return format;
    }
    function crossEvolution(baseName,donorName,fromStats,fromTypes){
        if(!donorName)return null;
        const base=Dex.species.get(baseName),donor=Dex.species.get(donorName),prevo=Dex.species.get(donor.prevo);
        if(!base.exists||!base.nfe||base.battleOnly)throw Error(baseName+' cannot cross evolve.');
        if(!donor.exists||donor.battleOnly||!donor.prevo||!prevo.exists||(!prevo.prevo!==!base.prevo))throw Error('Choose an evolution target of the next evolution stage.');
        const stats={};for(const stat of ['hp','atk','def','spa','spd','spe'])stats[stat]=Math.max(1,Math.min(255,(fromStats||base.baseStats)[stat]+donor.baseStats[stat]-prevo.baseStats[stat]));
        const types=(fromTypes||base.types).slice();
        if(donor.types[0]!==prevo.types[0])types[0]=donor.types[0];
        if(donor.types[1]!==prevo.types[1])types[1]=donor.types[1]||donor.types[0];
        return {stats,types:[...new Set(types.filter(Boolean))],abilities:Object.values(donor.abilities),weightkg:Math.max(.1,Math.round((base.weightkg+donor.weightkg-prevo.weightkg)*10)/10)};
    }
    function setOf(p, moves) {
        return {species:p.name,name:p.qolCross || p.name,ability:(!p.abilityOn&&['Intimidate','Download','Intrepid Sword','Dauntless Shield','Slow Start'].includes(p.ability))?'No Ability':p.ability || 'No Ability',item:p.item || '',level:p.level || 100,nature:p.nature || 'Serious',evs:{hp:0,atk:0,def:0,spa:0,spd:0,spe:0,...p.evs},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31,...p.ivs},gender:p.gender,teraType:p.teraType || p.qolTeraType || p.types?.[0] || 'Normal',moves:moves.map(m=>typeof m==='string'?m:m.name)};
    }
    function calculate(a,d,move,field={},options={}) {
        const selected=options.modes || [], gen=options.gen || 9;
        const omitted=options.omitEffect;
        if(omitted?.kind==='Item'){
            const strip=input=>({...input,item:id(input.item)===id(omitted.name)?'':input.item,qolSharedItems:(input.qolSharedItems||[]).filter(name=>id(name)!==id(omitted.name))});
            if(omitted.side==='p1')a=strip(a);else d=strip(d);
        }
        const isOmitted=(effect,owner)=>!!(omitted&&owner?.side?.id===omitted.side&&id(effect?.id?.replace(/^(ability|item):/,''))===id(omitted.name)&&
            (effect?.effectType===omitted.kind||effect?.id?.startsWith(omitted.kind.toLowerCase()+':')));
        for(const mode of selected){const why=conflict(selected.filter(x=>x!==mode),mode);if(why)throw Error(why);}
        const format=formatFor(selected,gen,field.gameType==='Doubles');
        const aMoves=a.moves?.length?a.moves.map(m=>typeof m==='string'?m:m.name):[move.name], dMoves=d.moves?.length?d.moves.map(m=>typeof m==='string'?m:m.name):['Splash'];
        const aTeam=[setOf(a,aMoves)],dTeam=[setOf(d,dMoves)];
        if(selected.includes('sharingiscaring'))for(const [team,p] of [[aTeam,a],[dTeam,d]])for(const item of p.qolSharedItems || []){if(!Dex.items.get(item).exists)throw Error('Unknown shared item: '+item);team.push({species:'Mew',ability:'Synchronize',item,moves:['Splash']});}
        if(field.gameType==='Doubles')for(const team of [aTeam,dTeam])if(team.length<2)team.push({species:'Mew',ability:'No Ability',moves:['Splash']});
        const b=new Battle({format,seed:[1,2,3,4]});
        let ap,dp;
        const effects=[],seenEffects=new Set(),recordingEffects=new Set();let tracePhase='',queriedEffects=null;
        const fieldSources={};
        const mechanicIds=new Set([format.id,...selected.map(mode=>id(formats[mode]||rules[mode]||('gen'+gen+mode)))]);
        function recordEffect(effect,target,stat,action,affectedTarget=target){
            if(omitted||!tracePhase||!effect)return;
            // Format/rule hooks implement mechanics; they are not field
            // conditions or printable effects, regardless of wrapper type.
            if(mechanicIds.has(effect.id)||['Format','Rule','ValidatorRule'].includes(effect.effectType))return;
            let kind=effect.effectType;
            if(effect.id?.startsWith('ability:')){effect=b.dex.abilities.get(effect.id.slice(8));kind='Ability';}
            else if(effect.id?.startsWith('item:')){effect=b.dex.items.get(effect.id.slice(5));kind='Item';}
            else if(!['Ability','Item'].includes(kind)&&effect.id&&effect.id===b.field.weather)kind='Weather';
            else if(!['Ability','Item'].includes(kind)&&effect.id&&effect.id===b.field.terrain)kind='Terrain';
            else if(['brn','psn','tox','slp','frz','par'].includes(effect.id))kind='Status';
            if(['Condition','VolatileStatus','SideCondition'].includes(kind)){const ability=b.dex.abilities.get(effect.id);if(ability.exists&&target?.hasAbility?.(ability.name)){effect=ability;kind='Ability';}else kind='Effect';}
            if(!['Ability','Item','Weather','Terrain','Status','Effect'].includes(kind))return;
            const side=(target?.side?.id||target?.id)==='p1'?'attacker':(target?.side?.id||target?.id)==='p2'?'defender':null;
            const affectedSide=(affectedTarget?.side?.id||affectedTarget?.id)==='p1'?'attacker':(affectedTarget?.side?.id||affectedTarget?.id)==='p2'?'defender':side;
            const name=kind==='Status'?effect.id:String(effect.name||effect.id||'').replace(/^ability:/,'');const key=[tracePhase,side,kind,name,stat,action,affectedSide].join('|');
            if(!seenEffects.has(key)){seenEffects.add(key);effects.push({phase:tracePhase,side,kind,name,stat,action,affectedSide});}
            if(recordingEffects.has(key))return;
            recordingEffects.add(key);
            try {
                const activation=kind==='Effect'&&target?.volatiles?.[effect.id]?.sourceEffect;
                if(activation?.effectType==='Ability')recordEffect(activation,target);
                const fieldKey=kind==='Weather'?'weather':kind==='Terrain'?'terrain':null,origin=fieldKey&&fieldSources[fieldKey];
                if(origin&&origin.id===b.field[fieldKey]&&(origin.effect?.effectType==='Ability'||origin.effect?.effectType==='Item'||/^(ability|item):/.test(origin.effect?.id||'')))recordEffect(origin.effect,origin.owner);
            } finally {recordingEffects.delete(key);}
        }
        const chain=b.chainModify;
        b.chainModify=function(n,d=1){const fraction=Array.isArray(n)?n[0]/n[1]:n/d;if(fraction!==1&&tracePhase==='damage')recordEffect(this.effect,this.effectState?.target);return chain.call(this,n,d);};
        // Observe actual handler returns as well as chainModify: STAB and
        // several other effects replace a relay value directly (Adaptability).
        const findHandlers=b.findEventHandlers;
        const tracedEvents=new Set(['PrepareHit','DamagingHit','SetAbility','TryAddVolatile','ChangeBoost','TryBoost','TryEatItem','Immunity','NegateImmunity','WeatherModifyDamage','Damage','CriticalHit','ModifySTAB','ModifyBoost','ModifyWeight','BasePower','ModifyAtk','ModifySpA','ModifyDef','ModifySpD','ModifyDamage','Effectiveness','TryHit','TryPrimaryHit','ModifyType','ModifyMove','ModifyPriority']);
        const moveView=x=>{
            if(!x||typeof x!=='object'||x.side)return null;
            return JSON.stringify(Object.fromEntries(Object.entries(x).filter(([key,value])=>value===null||['number','string','boolean'].includes(typeof value)||key==='flags'||Array.isArray(value)&&value.every(v=>['number','string','boolean'].includes(typeof v))).sort(([a],[b])=>a.localeCompare(b))));
        };
        const argumentsView=args=>JSON.stringify(args.map(moveView));
        const mutatingEvents=new Set(['PrepareHit','ModifyMove','ModifyType','TryHit','TryPrimaryHit','TryBoost','ChangeBoost','ModifyBoost']);
        b.findEventHandlers=function(target,event,...rest){
            const handlers=findHandlers.call(this,target,event,...rest).filter(handler=>!isOmitted(handler.effect,handler.state?.target||handler.effectHolder));
            if(omitted||!tracedEvents.has(event))return handlers;
            return handlers.map(handler=>{
                if(typeof handler.callback!=='function')return handler;
                const holder=handler.state?.target||handler.effectHolder;
                if(tracePhase==='damage'&&(handler.effect.effectType==='Item'||handler.effect.id?.startsWith('item:'))&&holder?.ignoringItem?.()){
                    if(b.field.pseudoWeather.magicroom)recordEffect(b.dex.conditions.get('magicroom'),holder);
                    else if(holder.hasAbility('Klutz'))recordEffect(b.dex.abilities.get('Klutz'),holder);
                    else if(holder.volatiles.embargo)recordEffect(b.dex.conditions.get('embargo'),holder);
                }

                if(tracePhase==='damage'&&(handler.effect.effectType==='Ability'||handler.effect.id?.startsWith('ability:'))&&holder?.ignoringAbility?.()){
                    for(const pokemon of b.getAllActive())if((pokemon.ability==='neutralizinggas'||pokemon.volatiles['ability:neutralizinggas'])&&!pokemon.volatiles.gastroacid)recordEffect(b.dex.abilities.get('Neutralizing Gas'),pokemon);
                }

                const callback=handler.callback;
                return {...handler,callback:function(...args){
                    const previousQueries=queriedEffects,queries=new Map();queriedEffects=queries;
                    const before=mutatingEvents.has(event)?argumentsView(args):null,beforeBoosts=tracePhase==='entry'&&['ChangeBoost','TryBoost'].includes(event)?{...args[0]}:null;let value;try{value=callback.apply(this,args);}finally{queriedEffects=previousQueries;}
                    if(tracePhase==='damage')for(const {effect,owner} of queries.values())recordEffect(effect,owner);
                    if(tracePhase&&((typeof value==='number'&&value!==args[0])||value===false||(before!==null&&argumentsView(args)!==before))){
                        if(tracePhase==='entry'&&['ChangeBoost','TryBoost'].includes(event)){for(const stat of ['atk','def','spa','spd','spe'])if(beforeBoosts?.[stat]!==args[0]?.[stat])recordEffect(handler.effect,handler.state?.target||handler.effectHolder,stat,!args[0]?.[stat]?'prevented':'modified');}
                        else if(tracePhase!=='entry')recordEffect(handler.effect,handler.state?.target||handler.effectHolder);
                    }
                    return value;
                }};
            });
        };
        const single=b.singleEvent;
        b.singleEvent=function(event,effect,state,target,source,sourceEffect,relay,...rest){
            // A switch-in trigger is optional in a calculator snapshot. Skip its
            // native Start callback, retaining the ability and its other handlers.
            if(event==='Start'||event==='SwitchIn'){
                const owner=state?.target||target,abilityId=id(effect?.id).replace(/^ability/,'');
                const input=owner?.side?.id==='p1'?a:owner?.side?.id==='p2'?d:null;
                if(input&&['intimidate','download','intrepidsword','dauntlessshield','slowstart','teraformzero'].includes(abilityId)){
                    const explicit=Object.entries(input.qolEntryAbilities||{}).find(([name])=>id(name)===abilityId)?.[1];
                    if(explicit===false||explicit===undefined&&id(input.ability)===abilityId&&input.abilityOn===false)return relay===undefined?true:relay;
                }
            }
            if(isOmitted(effect,state?.target||target))return relay===undefined?true:relay;
            if(omitted)return single.call(this,event,effect,state,target,source,sourceEffect,relay,...rest);
            const before=moveView(relay),entryBoosts=tracePhase==='entry'&&target?.boosts?{...target.boosts}:null,value=single.call(this,event,effect,state,target,source,sourceEffect,relay,...rest);
            if(entryBoosts)for(const stat of ['atk','def','spa','spd','spe'])if(entryBoosts[stat]!==target.boosts[stat])recordEffect(effect,state?.target||target,stat,target.boosts[stat]===0?'restored':undefined,target);
            if(tracedEvents.has(event)&&tracePhase&&((typeof relay==='number'&&value!==relay)||value===false||moveView(relay)!==before))recordEffect(effect,state?.target||target);
            return value;
        };
        const add=b.add;
        b.add=function(...args){
            if((args[0]!=='-start'||args[2]==='typechange')&&(tracePhase!=='entry'||['-boost','-unboost'].includes(args[0]))&&(tracePhase==='residual'?['-immune','-heal','-damage']:['-start','-immune','-heal','-damage','-boost','-unboost','-activate','-enditem']).includes(args[0])){
                const boost=['-boost','-unboost'].includes(args[0]),owner=boost&&this.effectState?.target?.side?this.effectState.target:args[1];
                recordEffect(this.effect,owner,['-boost','-unboost'].includes(args[0])?args[2]:undefined,args[0]==='-heal'?'recovery':args[0]==='-damage'?'damage':undefined,args[1]);
                for(const arg of args)if(typeof arg==='string'){
                    const match=/\[from\] (ability|item): (.+)/i.exec(arg);
                    if(match)recordEffect(match[1].toLowerCase()==='ability'?this.dex.abilities.get(match[2]):this.dex.items.get(match[2]),owner,undefined,args[0]==='-heal'?'recovery':args[0]==='-damage'?'damage':undefined,args[1]);
                }
            }
            return add.apply(this,args);
        };
        const suppress=b.suppressingAbility;
        b.suppressingAbility=function(target){
            const yes=suppress.call(this,target);
            if(yes&&tracePhase==='damage'&&this.activeMove?.ignoreAbility){
                for(const name of ['Mold Breaker','Teravolt','Turboblaze'])if(ap.hasAbility(name))recordEffect(this.dex.abilities.get(name),ap);
            }
            if(!yes&&tracePhase==='damage'&&this.activeMove?.ignoreAbility&&target?.hasItem('Ability Shield'))recordEffect(this.dex.items.get('Ability Shield'),target);
            return yes;
        };
        tracePhase='entry';
        const suppressWeather=b.field.suppressingWeather;
        b.field.suppressingWeather=function(...args){
            const yes=suppressWeather.apply(this,args);
            if(yes&&tracePhase==='damage'&&(b.event?.id==='WeatherModifyDamage'||queriedEffects))for(const pokemon of b.getAllActive())if(!pokemon.ignoringAbility()){
                for(const id of [pokemon.ability,...Object.keys(pokemon.volatiles).filter(x=>x.startsWith('ability:')).map(x=>x.slice(8))]){const effect=b.dex.abilities.get(id);if(effect.suppressWeather)recordEffect(effect,pokemon);}
            }
            return yes;
        };
        for(const [method,key]of [['setWeather','weather'],['setTerrain','terrain']]){
            const setter=b.field[method];
            b.field[method]=function(status,source,sourceEffect,...args){
                const origin=sourceEffect||b.effect,value=setter.call(this,status,source,sourceEffect,...args);
                if(value)fieldSources[key]={id:this[key],effect:origin,owner:this[key+'State']?.source||source||b.event?.target};
                return value;
            };
        }
        const sourceFor = (type, original=ap) => {const source=Object.create(original);source.teraType=type || original.teraType;source.getTypes=()=>[type || original.getTypes()[0]];return source;};
        function setup(p,input) {
            for(const stat of ['hp','atk','def','spa','spd','spe'])if(input.rawStats?.[stat]>0){
                if(stat==='hp')p.maxhp=p.baseMaxhp=input.rawStats.hp;
                else p.storedStats[stat]=p.baseStoredStats[stat]=input.rawStats[stat];
            }
            p.hp=Math.min(p.maxhp,input.originalCurHP ?? input.curHP ?? p.maxhp);
            for(const [stat,value] of Object.entries(input.boosts||{}))p.boosts[stat]=Math.max(-6,Math.min(6,value+(p.boosts[stat]||0)));
            if(selected.includes('crossevolution')&&input.qolCross){const cross=crossEvolution(input.name,input.qolCross);p.species={...p.species,nfe:false,evos:[],weightkg:cross.weightkg,weighthg:Math.round(cross.weightkg*10)};p.baseSpecies=p.species;p.weighthg=p.species.weighthg;}
            if(input.ability){p.ability=id(input.ability);p.abilityState.id=p.ability;}
            if(input.weightkg>0){p.weighthg=Math.max(1,Math.round(input.weightkg*10));p.species={...p.species,weighthg:p.weighthg,weightkg:p.weighthg/10};}
            p.types=selected.includes('thecardgame')?[...new Set((input.types||p.types).map(cardType))]:(input.types || p.types).slice();
            if(selected.includes('thecardgame')){p.teraType=cardType(p.teraType);if(input.teraType)p.terastallized=cardType(input.teraType);}
            if(selected.includes('bonustype')&&!p.types.includes(p.teraType))p.types.push(p.teraType);
            p.status=input.status || '';p.statusState={id:p.status,target:p,source:sourceFor(options.types?.[input.qolSide+'-status']),sourceSlot:ap.getSlot(),stage:input.status==='tox'?Math.max(0,(input.toxicCounter||1)-1):0};
            p.statusState.type=options.types?.[input.qolSide+'-status'] || ap.types[0];
            if(input.teraType)p.terastallized=input.teraType;
            if(input.isDynamaxed){p.addVolatile('dynamax');p.hp=Math.min(p.maxhp,(input.originalCurHP??input.rawStats.hp)*2);}
            const activated=input.abilityOn&&p.hasAbility(input.ability);
            if(activated && input.ability==='Flash Fire')p.addVolatile('flashfire');
            if(activated && input.ability==='Unburden')p.addVolatile('unburden');
            if(activated && input.ability==='Electromorphosis'){p.addVolatile('charge',p);if(p.volatiles.charge)p.volatiles.charge.sourceEffect=b.dex.abilities.get(input.ability);}
            if(activated && input.ability==='Slow Start')p.addVolatile('slowstart');
            if(input.alliesFainted)p.side.totalFainted=input.alliesFainted;
            if(selected.includes('sharedpower')) for(const ability of input.qolSharedAbilities || [])p.addVolatile('ability:'+id(ability),p);
        }
        // Counterfactual runs disable one source without deleting/reordering the
        // shared pool. This preserves event tie order and the other sources.
        if(omitted){
            const start=b.start;
            b.start=function(...args){
                for(const side of this.sides)for(const pokemon of side?.pokemon||[]){
                    if(pokemon.side.id!==omitted.side||pokemon.__attributionWrapped)continue;
                    pokemon.__attributionWrapped=true;
                    if(omitted.kind==='Item'&&id(pokemon.item)===id(omitted.name))pokemon.item='';
                    if(omitted.kind==='Ability'&&id(pokemon.ability)===id(omitted.name))pokemon.ability='noability';
                    const kind=omitted.kind==='Ability'?'Ability':'Item';
                    const has=pokemon['has'+kind],get=pokemon['get'+kind];
                    pokemon['has'+kind]=function(names,...rest){
                        const allowed=(Array.isArray(names)?names:[names]).filter(name=>id(name)!==id(omitted.name));
                        return allowed.length?has.call(this,Array.isArray(names)?allowed:allowed[0],...rest):false;
                    };
                    pokemon['get'+kind]=function(...rest){const effect=get.apply(this,rest);return isOmitted(effect,this)?b.dex[kind==='Ability'?'abilities':'items'].get(''):effect;};
                }
                return start.apply(this,args);
            };
        }
        b.setPlayer('p1',{name:'Attacker',team:aTeam});
        b.setPlayer('p2',{name:'Defender',team:dTeam});
        if(!b.started)b.start();
        if(b.requestState==='teampreview'){b.choose('p1','team 1');b.choose('p2','team 1');}
        ap=b.p1.pokemon[0];dp=b.p2.pokemon[0];
        if(!ap.isActive){b.p1.active[0]=ap;ap.isActive=true;}
        if(!dp.isActive){b.p2.active[0]=dp;dp.isActive=true;}
        setup(ap,a);setup(dp,d);
        if(omitted)for(const pokemon of [ap,dp])if(pokemon.side.id===omitted.side){
            if(omitted.kind==='Item'&&id(pokemon.item)===id(omitted.name))pokemon.item='';
            if(omitted.kind==='Ability'&&id(pokemon.ability)===id(omitted.name))pokemon.ability='noability';
            delete pokemon.volatiles[omitted.kind.toLowerCase()+':'+id(omitted.name)];
        }
        for(const pokemon of [ap,dp]){
            for(const [method,kind]of [['hasAbility','abilities'],['hasItem','items']]){
                const original=pokemon[method];
                pokemon[method]=function(names,...args){
                    const value=original.call(this,names,...args);
                    if(!omitted&&value&&queriedEffects&&tracePhase==='damage')for(const name of Array.isArray(names)?names:[names])if(original.call(this,name,...args)){
                        const effect=b.dex[kind].get(String(name).replace(/^(ability|item):/,''));
                        if(effect.exists)queriedEffects.set(this.side.id+'|'+kind+'|'+effect.id,{effect,owner:this});
                    }
                    return value;
                };
            }
            const immunity=pokemon.runImmunity;
            pokemon.runImmunity=function(source,...args){
                const yes=immunity.call(this,source,...args),type=typeof source==='string'?source:source?.type;
                if(tracePhase==='damage'&&type==='Ground'){
                    const grounded=this.isGrounded();
                    if(!yes&&grounded===null){for(const name of ['Levitate','Eelevate'])if(this.hasAbility(name))recordEffect(b.dex.abilities.get(name),this);}
                    else if(!yes&&!this.hasType('Flying')){
                        if(this.volatiles.magnetrise)recordEffect(b.dex.conditions.get('magnetrise'),this);
                        else if(this.volatiles.telekinesis)recordEffect(b.dex.conditions.get('telekinesis'),this);
                        else if(this.hasItem('Air Balloon'))recordEffect(b.dex.items.get('Air Balloon'),this);
                    }
                    if(yes&&b.field.pseudoWeather.gravity&&(this.hasType('Flying')||this.hasAbility('Levitate')||this.hasItem('Air Balloon')))recordEffect(b.dex.conditions.get('gravity'),this);
                    else if(yes&&this.hasItem('Iron Ball')&&(this.hasType('Flying')||this.hasAbility('Levitate')))recordEffect(b.dex.items.get('Iron Ball'),this);
                }
                return yes;
            };
        }

        const weather={Sun:'sunnyday',Rain:'raindance',Sand:'sandstorm',Snow:'snowscape',Hail:'hail','Harsh Sunshine':'desolateland','Heavy Rain':'primordialsea','Strong Winds':'deltastream'};
        const terrain={Electric:'electricterrain',Grassy:'grassyterrain',Misty:'mistyterrain',Psychic:'psychicterrain'};
        if(field.weather){
            const requested=weather[field.weather];
            if(b.field.setWeather(requested,ap)||b.field.weather===requested)b.field.weatherState.source=sourceFor(options.types?.weather || (selected.includes('passiveaggressive')?ap.types[0]:ap.teraType));
        } else if(!['desolateland','primordialsea','deltastream'].includes(b.field.weather)){b.field.weather='';b.field.weatherState={id:''};}
        if(field.terrain){b.field.setTerrain(terrain[field.terrain],ap);b.field.terrainState.source=sourceFor(options.types?.terrain || ap.teraType);}
        for(const [flag,condition] of [['isGravity','gravity'],['isWonderRoom','wonderroom'],['isMagicRoom','magicroom']])if(field[flag])b.field.addPseudoWeather(condition,ap);
        function side(p,input) {
            for(const [flag,effect] of [['isReflect','reflect'],['isLightScreen','lightscreen'],['isAuroraVeil','auroraveil'],['isTailwind','tailwind'],['isSR','stealthrock'],['isSeeded','leechseed'],['isSaltCured','saltcure'],['isNightmared','nightmare'],['steelsurge','gmaxsteelsurge'],['vinelash','gmaxvinelash'],['wildfire','gmaxwildfire'],['cannonade','gmaxcannonade'],['volcalith','gmaxvolcalith']])if(input?.[flag]){
                if(['leechseed','saltcure','nightmare'].includes(effect)){p.addVolatile(effect,p===ap?dp:ap);if(p.volatiles[effect])p.volatiles[effect].source=sourceFor(options.types?.[(p===ap?a.qolSide:d.qolSide)+'-'+effect]);}
                else {p.side.addSideCondition(effect,p===ap?dp:ap);p.side.sideConditions[effect].source=sourceFor(options.types?.[(p===ap?a.qolSide:d.qolSide)+'-'+effect]);}
            }
            if(input?.spikes){p.side.addSideCondition('spikes',p===ap?dp:ap);p.side.sideConditions.spikes.layers=input.spikes;p.side.sideConditions.spikes.source=sourceFor(options.types?.[(p===ap?a.qolSide:d.qolSide)+'-spikes']);}
            for(const [flag,effect] of [['isHelpingHand','helpinghand'],['isCharge','charge'],['isProtected','protect']])if(input?.[flag])p.addVolatile(effect,p);
        }
        side(ap,field.attackerSide);side(dp,field.defenderSide);
        function ally(side,ability){
            const p=new ap.constructor({species:ability==='Flower Gift'?'Cherrim':'Mew',ability,moves:['Splash']},side);
            p.position=side.pokemon.length;p.isActive=true;p.isStarted=true;side.pokemon.push(p);side.active.push(p);
        }
        for(const [side,input] of [[ap.side,field.attackerSide],[dp.side,field.defenderSide]])for(const [flag,ability] of [['isFriendGuard','Friend Guard'],['isBattery','Battery'],['isPowerSpot','Power Spot'],['isSteelySpirit','Steely Spirit'],['isFlowerGift','Flower Gift']])if(input?.[flag])ally(side,ability);
        for(const [flag,ability] of [['isBeadsOfRuin','Beads of Ruin'],['isSwordOfRuin','Sword of Ruin'],['isTabletsOfRuin','Tablets of Ruin'],['isVesselOfRuin','Vessel of Ruin'],['isFairyAura','Fairy Aura'],['isDarkAura','Dark Aura'],['isAuraBreak','Aura Break']])if(field[flag])ally(ap.side,ability);
        for(const [p,input] of [[ap,a],[dp,d]])if(input.abilityOn&&['Plus','Minus'].includes(input.ability))ally(p.side,input.ability==='Plus'?'Minus':'Plus');
        for(const [p,input,opponent,side]of [[ap,a,d,field.attackerSide],[dp,d,a,field.defenderSide]]){
            p.newlySwitched=side?.isSwitching==='out';
            p.beingCalledBack=p.newlySwitched;
            p.activeTurns=p.newlySwitched||opponent.ability==='Stakeout'&&opponent.abilityOn?0:1;
        }
        for(const [p,input] of [[ap,a],[dp,d]])if(input.boostedStat&&['protosynthesis','quarkdrive'].includes(p.ability)){p.addVolatile(p.ability,p);if(p.volatiles[p.ability])p.volatiles[p.ability].bestStat=input.boostedStat;}
        let m=b.dex.getActiveMove(move.name);
        m.spreadHit=field.gameType==='Doubles'&&['allAdjacent','allAdjacentFoes'].includes(m.target);
        // The actual calc constructs moves outside createPokemon; use the selected slot.
        const slot=options.slot ?? aMoves.findIndex(x=>id(x)===m.id);
        m.qolSlot=slot;
        b.activeMove=m;b.activePokemon=ap;b.activeTarget=dp;
        tracePhase='damage';
        if(m.id==='naturepower'){
            const caller=m,priority=b.runEvent('ModifyPriority',ap,dp,caller,caller.priority);
            let called;const useMove=b.actions.useMove;
            b.actions.useMove=function(name){called=b.dex.getActiveMove(name);};
            try{b.singleEvent('TryHit',caller,{},dp,ap,caller);}finally{b.actions.useMove=useMove;}
            if(called){m=called;m.qolCalledFrom=caller.name;m.priority=priority;m.pranksterBoosted=caller.pranksterBoosted;b.activeMove=m;}
        }
        // Start with the editable base power, then let native move/ability
        // callbacks modify it. Applying the UI value afterwards erased
        // Weather Ball/Terrain Pulse doubling and other ModifyMove effects.
        if(!m.qolCalledFrom&&Number.isFinite(move.overrides?.basePower)){m.basePower=move.overrides.basePower;if(m.id==='ragefist')m.basePowerCallback=()=>move.overrides.basePower;}
        if(move.bp && !m.basePowerCallback && !selected.includes('fortemons'))m.basePower=move.bp;
        const originalType=m.type;
        b.singleEvent('ModifyType',m,null,ap,dp,m,m);b.runEvent('ModifyType',ap,dp,m,m);
        if(m.type!==originalType&&ap.getAbility().onModifyType)recordEffect(ap.getAbility(),ap);
        b.singleEvent('ModifyMove',m,null,ap,dp,m,m);b.runEvent('ModifyMove',ap,dp,m,m);
        if(selected.includes('revelationmons') && !m.qolCalledFrom && slot>=0 && ap.types[slot] && !['judgment','multiattack','naturalgift','revelationdance','technoblast','terrainpulse','weatherball'].includes(m.id))m.type=ap.types[slot];

        m.willCrit=!!move.isCrit;m.critRatio=0;
        if(!selected.includes('revelationmons') && !selected.includes('fortemons') && move.type && m.type===b.dex.moves.get(move.name).type)m.type=selected.includes('thecardgame')?cardType(move.type):move.type;
        const dynamicCategory=['photongeyser','lightthatburnsthesky','shellsidearm','terablast'];
        if(!m.qolCalledFrom&&!selected.includes('typesplit')&&m.category!=='Status'&&move.overrides?.category&&(!dynamicCategory.includes(m.id)||move.category!==b.dex.moves.get(move.name).category))m.category=move.category;
        // Calculate the eventual strike of a charging move, including its
        // native charging effects (Meteor Beam/Electro Shot SpA, Skull Bash Def,
        // Contrary/Simple and Power Herb). Do not simulate an intervening turn.
        if(m.category!=='Status'&&m.flags.charge&&m.onTryMove){
            b.singleEvent('TryMove',m,{},ap,dp,m);
            ap.removeVolatile('twoturnmove');ap.removeVolatile(m.id);
        }
        if(move.usedTimes)ap.volatiles.metronome={id:'metronome',numConsecutive:move.usedTimes-1};
        if(move.timesUsed)ap.volatiles.rollout={id:'rollout',hitCount:move.timesUsed-1};
        if(move.isZ)m.isZ=true;
        tracePhase='damage';
        // A damage calculation has no real turn queue. Preserve the native
        // calculator's speed-order convention (ties count as moving last),
        // rather than making every target look as if it has already moved.
        // The surrogate is queried by Analytic and order-dependent moves.
        const attackerFirst=ap.getActionSpeed()>dp.getActionSpeed();
        const willMove=b.queue.willMove;
        b.queue.willMove=function(pokemon){
            if(pokemon===dp){
                const forceAnalytic=/^(ability:)?analytic$/.test(b.effect?.id||'')&&a.ability==='Analytic'&&a.abilityOn;
                return attackerFirst&&!dp.newlySwitched&&!forceAnalytic?{choice:'move',pokemon:dp}:null;
            }
            return willMove.call(this,pokemon);
        };
        const priority=m.priority;m.priority=b.runEvent('ModifyPriority',ap,dp,m,m.priority);
        if(m.priority!==priority&&ap.getAbility().onModifyPriority)recordEffect(ap.getAbility(),ap);
        const prepared=b.singleEvent('PrepareHit',m,{},dp,ap,m)&&b.runEvent('PrepareHit',ap,dp,m);
        let weatherAllowsMove=true;
        if(b.field.effectiveWeather()){
            const effect=b.field.getWeather();
            weatherAllowsMove=b.singleEvent('TryMove',effect,b.field.weatherState,ap,dp,m);
            if(!weatherAllowsMove)recordEffect(effect,b.field.weatherState.source);
        }
        const canHit=prepared&&weatherAllowsMove&&!(gen>=7&&m.pranksterBoosted&&!b.dex.getImmunity('prankster',dp))&&b.runEvent('TryHit',dp,ap,m) && b.runEvent('TryPrimaryHit',dp,ap,m);
        const originalEatItem=dp.eatItem;
        // Native item use is evaluated in a fresh state for each random roll.
        // This retains Unnerve, Ripen and berry callbacks rather than faking a successful eat.
        const hits=m.multihitType==='parentalbond'?2:m.multihit?(move.hits || (Array.isArray(m.multihit)?m.multihit[1]:m.multihit)):1;
        const rolls=[];
        // A Forte can add guaranteed self boosts, defense drops, or item removal
        // between hits. Evaluate those native hit handlers, restoring both sides
        // before every roll so boosts and consumed items cannot leak across rolls.
        const stateful=hits>1;
        const copyEffects=states=>Object.fromEntries(Object.entries(states).map(([key,value])=>[key,{...value}]));
        const initial=[ap,dp].map(p=>({values:{...p},storedStats:{...p.storedStats},baseStoredStats:{...p.baseStoredStats},hp:p.hp,item:p.item,ability:p.ability,boosts:{...p.boosts},types:p.types.slice(),status:p.status,statusState:{...p.statusState},itemState:{...p.itemState},abilityState:{...p.abilityState},volatiles:copyEffects(p.volatiles),m:{...p.m,sharedItemsUsed:[...(p.m.sharedItemsUsed||[])]},faintQueued:p.faintQueued}));
        const restore=()=>{for(const [index,p] of [ap,dp].entries()){const saved=initial[index];for(const key of Object.keys(p))if(!(key in saved.values))delete p[key];Object.assign(p,saved.values,{storedStats:{...saved.storedStats},baseStoredStats:{...saved.baseStoredStats},boosts:{...saved.boosts},types:saved.types.slice(),statusState:{...saved.statusState},itemState:{...saved.itemState},abilityState:{...saved.abilityState},volatiles:copyEffects(saved.volatiles),m:{...saved.m,sharedItemsUsed:[...(saved.m.sharedItemsUsed||[])]},faintQueued:saved.faintQueued,fainted:false});}b.faintQueue=[];m.selfDropped=false;m.totalDamage=0;};
        const chance=b.randomChance;
        if(stateful){b.randomChance=(n,d)=>n>=d;dp.eatItem=originalEatItem;}
        const moveAllies=Array.isArray(m.allies)?m.allies.slice():null;
        const rollLogLength=b.log.length,rollSentLogPos=b.sentLogPos;
        for(let roll=85;roll<=100;roll++){
            restore();if(moveAllies)m.allies=moveAllies.slice();b.log.length=rollLogLength;b.sentLogPos=rollSentLogPos;
            let total=0;
            b.randomizer=n=>Math.floor(n*roll/100);
            for(let hit=1;hit<=hits;hit++){
                m.hit=hit;const damage=canHit?(Number(b.actions.getDamage(ap,dp,m,true))||0):0;total+=damage;m.totalDamage=total;
                if(stateful&&hit<hits&&damage>0){
                    // A damage calc reports the chosen full hit count, including overkill.
                    // Keep a hypothetical target alive for between-hit modifiers.
                    b.damage(Math.min(damage,Math.max(0,dp.hp-1)),dp,ap,m);
                    b.runEvent('Hit',dp,ap,m);
                    b.runEvent('DamagingHit',dp,ap,m,damage);
                    if(m.self)b.actions.selfDrops([dp],ap,m,m);
                    const guaranteed=(m.secondaries||[]).filter(secondary=>secondary.chance===100);
                    if(guaranteed.length)b.actions.secondaries([dp],ap,m,{...m,secondaries:guaranteed});
                    b.singleEvent('AfterHit',m,{},dp,ap,m);
                }
            }
            rolls.push(total);
        }
        restore();b.log.length=rollLogLength;b.sentLogPos=rollSentLogPos;
        if(stateful)b.randomChance=chance;
        // Overflow can wrap later RNG rolls below earlier ones. Preserve all
        // sixteen outcomes, ordered for the calculator's endpoint-based range.
        rolls.sort((a,b)=>a-b);
        dp.eatItem=originalEatItem;
        if(rolls.some(x=>x>0)&&m.category==='Physical'&&ap.status==='brn'&&!ap.hasAbility('Guts')&&(gen<6||m.id!=='facade'))recordEffect(b.dex.conditions.get('brn'),ap);
        tracePhase='';
        // NHB combines boosted stats before move-specific ability modifiers.
        // getStat's modified path sends null as the move, which Ruin abilities cannot use.
        const stats={offense:ap.getStat('atk',false,true)+ap.getStat('spa',false,true),resilience:dp.getStat('def',false,true)+dp.getStat('spd',false,true)};
        const contextualStat=stat=>b.runEvent('Modify'+({atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe'})[stat],ap,dp,m,ap.calculateStat(stat,ap.boosts[stat],1,ap));
        const offenseStat=selected.includes('fullpotential')?['atk','def','spa','spd','spe'].sort((x,y)=>contextualStat(y)-contextualStat(x))[0]:m.overrideOffensiveStat || (m.category==='Physical'?'atk':'spa');
        b.activeMove=null;b.activePokemon=null;b.activeTarget=null;
        // Ask the format's own conditions/items for entry and end-of-turn HP changes.
        const savedHP=dp.hp;
        tracePhase='hazard';
        if((field.defenderSide?.isSR||field.defenderSide?.spikes||field.defenderSide?.steelsurge)&&dp.hasItem('Heavy-Duty Boots'))recordEffect(b.dex.items.get('Heavy-Duty Boots'),dp);
        for(const effect of ['stealthrock','spikes','gmaxsteelsurge'])if(dp.side.sideConditions[effect])b.singleEvent('SwitchIn',b.dex.conditions.get(effect),dp.side.sideConditions[effect],dp);
        const hazards=Math.max(0,savedHP-dp.hp);dp.hp=savedHP;tracePhase='';
        const recoilAmounts=()=>m.recoil?rolls.map(n=>{ap.hp=ap.maxhp;const before=ap.hp;b.actions.applyRecoilDamage(Math.min(n,savedHP),m,ap);return before-ap.hp;}):rolls.map(()=>0);
        // Damage-only attribution needs no hypothetical residual branches,
        // snapshots of every effect, or another round of contributor tracing.
        if(options.attributionPhase==='damage')return {rolls,attacker:ap,defender:dp,hazards,recoil:recoilAmounts()};
        const copyStates=states=>Object.fromEntries(Object.entries(states).map(([k,v])=>[k,{...v}]));
        const saved=[ap,dp].map(p=>({values:{...p},storedStats:{...p.storedStats},baseStoredStats:{...p.baseStoredStats},types:p.types.slice(),moveSlots:p.moveSlots.map(slot=>({...slot})),hp:p.hp,item:p.item,lastItem:p.lastItem,usedItemThisTurn:p.usedItemThisTurn,status:p.status,statusState:{...p.statusState},itemState:{...p.itemState},abilityState:{...p.abilityState},boosts:{...p.boosts},volatiles:copyStates(p.volatiles),m:{...p.m,sharedItemsUsed:[...(p.m.sharedItemsUsed||[])]},fainted:p.fainted,faintQueued:p.faintQueued,isActive:p.isActive}));
        const sideStates=[ap,dp].map(p=>({sideConditions:copyStates(p.side.sideConditions),pokemonLeft:p.side.pokemonLeft,totalFainted:p.side.totalFainted,faintedThisTurn:p.side.faintedThisTurn,faintedLastTurn:p.side.faintedLastTurn}));
        const weatherState={...b.field.weatherState},terrainState={...b.field.terrainState},pseudoWeather=copyStates(b.field.pseudoWeather),weatherId=b.field.weather,terrainId=b.field.terrain;
        // These are independent hypothetical end-of-turn branches, not a live
        // battle. Discard each branch's protocol output and event bookkeeping.
        // Keeping its log eventually trips Showdown's 1000-unsent-line guard.
        const bookkeeping={ended:b.ended,winner:b.winner,eventDepth:b.eventDepth,event:b.event,effect:b.effect,effectState:b.effectState,sentLogPos:b.sentLogPos};
        const logLength=b.log.length,inputLogLength=b.inputLog.length,seed=b.prng.getSeed();
        const residualCache=new Map();
        function restoreResidual(){
            for(const [index,p] of [ap,dp].entries()){
                const state=saved[index];Object.assign(p,state.values,{hp:state.hp,item:state.item,lastItem:state.lastItem,usedItemThisTurn:state.usedItemThisTurn,status:state.status,storedStats:{...state.storedStats},baseStoredStats:{...state.baseStoredStats},types:state.types.slice(),moveSlots:state.moveSlots.map(slot=>({...slot})),statusState:{...state.statusState},itemState:{...state.itemState},abilityState:{...state.abilityState},boosts:{...state.boosts},volatiles:copyStates(state.volatiles),m:{...state.m,sharedItemsUsed:[...state.m.sharedItemsUsed]}});
                Object.assign(p.side,{...sideStates[index],sideConditions:copyStates(sideStates[index].sideConditions)});
            }
            b.field.weather=weatherId;b.field.terrain=terrainId;b.field.weatherState={...weatherState};b.field.terrainState={...terrainState};b.field.pseudoWeather=copyStates(pseudoWeather);
            Object.assign(b,bookkeeping);b.faintQueue=[];b.log.length=logLength;b.inputLog.length=inputLogLength;b.prng.setSeed(seed);
        }
        function residualAt(hp,turn=1){
            const key=hp+'|'+turn;
            if(residualCache.has(key))return residualCache.get(key);
            restoreResidual();
            dp.hp=hp;if(dp.status==='tox')dp.statusState.stage=Math.min(14,(saved[1].statusState.stage||0)+turn-1);
            try {
                tracePhase='residual';b.fieldEvent('Residual');
                const delta=dp.hp-hp;
                if(residualCache.size<4096)residualCache.set(key,delta);
                return delta;
            } finally { tracePhase='';restoreResidual(); }
        }
        const residual=residualAt(savedHP);
        const recoil=recoilAmounts();

        const result={rolls,move:m,battle:b,attacker:ap,defender:dp,stats,offenseStat,hazards,residual,residualAt,recoil,effects};
        // Handler execution and successful hasAbility/hasItem queries are only
        // candidates. Confirm attribution lazily for the selected description,
        // never for every move in the background or for a probe's own trace.
        const attribution=new Map();
        result.contributes=function(effect){
            if(!['Ability','Item'].includes(effect.kind)||!effect.side)return true;
            const key=effect.side+'|'+effect.kind+'|'+effect.name;
            const phase=effect.phase==='residual'?'residual':'damage';
            const entry=attribution.get(key)||{};
            if(entry[phase]===undefined){
                const without=calculate(a,d,move,field,{...options,attributionPhase:phase,omitEffect:{side:effect.side==='attacker'?'p1':'p2',kind:effect.kind,name:effect.name}});
                const signature=r=>JSON.stringify([r.rolls,r.hazards,r.recoil,r.attacker.maxhp,r.defender.maxhp]);
                entry.damage=signature(result)!==signature(without);
                if(phase==='residual'){
                    const hp=Math.max(1,Math.floor(dp.maxhp/2));
                    entry.residual=result.residualAt(hp,1)!==without.residualAt(hp,1)||result.residualAt(hp,2)!==without.residualAt(hp,2);
                }
                attribution.set(key,entry);
            }
            return entry[phase];
        };
        return result;
    }
    return {calculate,conflict,formatFor,crossEvolution};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createQolCalcSimulator;
