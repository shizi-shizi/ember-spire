(function(E){
 'use strict';
 const $=s=>document.querySelector(s);
 (function installV5Hooks(){
  if(E._v5SystemHooks)return;E._v5SystemHooks=true;
  const loseHp=E.loseHp;E.loseHp=(r,n,cause)=>{const taken=loseHp(r,n,cause);if(taken>0&&r.phase==='battle'&&r.current&&r.current.type==='boss')r.bossDamageTaken=true;return taken;};
  const visit=E.visit;E.visit=(r,id)=>{const node=r.map.flat().find(n=>n.id===id),ok=visit(r,id);if(ok&&node&&node.type==='boss'){r.bossDamageTaken=false;r.bossClearRecorded=false;}return ok;};
  const checkBattle=E.checkBattle;E.checkBattle=r=>{const done=checkBattle(r);if(r.current&&r.current.type==='boss'&&r.phase==='reward'&&!r.bossClearRecorded){r.bossClearRecorded=true;if(!r.bossDamageTaken)r.noDamageBossClears=(r.noDamageBossClears||0)+1;}return done;};
  const endTurn=E.endTurn;E.endTurn=r=>{const candidates=r.battle?r.battle.enemies.filter(e=>e.hp>0&&(e.status.poison||0)>=e.hp).map(e=>e.uid):[],result=endTurn(r),kills=r.battle?candidates.filter(uid=>{const e=r.battle.enemies.find(x=>x.uid===uid);return e&&e.hp<=0;}).length:0;if(kills)r.stats.poisonKills=(r.stats.poisonKills||0)+kills;return result;};
  const burnCard=E.burnCard;E.burnCard=(r,uid)=>{const ok=burnCard(r,uid);if(ok&&r.char==='lamplighter'&&r.battle&&r.battle.burnsThisTurn===1&&r.battle.ember<12){r.battle.ember++;r.battle.fx.push({target:'hero',n:'+1 灯芯',type:'ember'});}return ok;};
  const ultimate=E.ultimate;E.ultimate=r=>{if(r.char!=='lamplighter')return ultimate(r);const b=r.battle;if(r.phase!=='battle'||!b||b.ember<6)return false;b.ember-=6;b.fx=[];b.effectTier='ultimate';b.fx.push({type:'ultimate',target:'hero',n:'长明引'});b.enemies.filter(e=>e.hp>0).forEach(e=>{E.applyStatus(r,e,'burn',4);E.applyStatus(r,e,'weak',1);});E.block(r,15);E.log(r,'长明引');E.trigger(r,'ultimate');E.checkBattle(r);return true;};
 })( );
 let run=E.loadRun(),meta=E.loadMeta(),selected=null,target=null,view='menu',characterId='warden',difficulty=meta.selectedAscension||0,seedDraft='',holdTimer=null,suppressClick=false,lastCommitAction='',lastCommitAt=0;
 if(run&&['won','lost'].includes(run.phase)&&!run.settled)E.settle(run,meta);
 const icons={fight:'⚔',elite:'✥',event:'?',rest:'♨',shop:'◈',chest:'▣',boss:'☷'};
 const names={fight:'战斗',elite:'精英',event:'奇遇',rest:'歇脚',shop:'烬市',chest:'遗珍',boss:'塔主'};
 const actName=r=>r.act===1?'灰烬渡口':'忘川天阙';
 const glossary={
  burn:{name:'灼烧',one:'敌人行动后爆发；你身上的灼烧在自己回合结束结算。每层2点，先削格挡并清空。',detail:'灼烧是焚忆流的短线爆发。敌人先执行头顶预告，再结算灼烧；玩家身上的灼烧在自己的回合结束结算。爆发伤害先移除格挡，余数扣生命。多次施加会叠层，烬化会加倍施加层数。'},
  poison:{name:'中毒',one:'目标行动开始前，按层数扣生命（无视格挡），随后减少1层。',detail:'中毒是幽毒流的持续伤害。层数会稳定衰减，因此尽早施加能多结算几次；它直接扣生命，不会被格挡抵消。'},
  weak:{name:'虚弱',one:'攻击造成的伤害降低25%；持续回合后减1层。',detail:'虚弱影响攻击伤害，不影响灼烧、中毒等状态伤害。对敌人施加可削弱其攻击，对玩家施加则会削弱你的攻击。'},
  vulnerable:{name:'易伤',one:'受到的攻击伤害提高50%；行动后减1层。',detail:'易伤只放大攻击伤害，不会放大状态伤害。多段攻击的每一击都会受到易伤影响。'},
  strength:{name:'力量',one:'每次攻击额外造成对应数值的伤害。',detail:'力量在攻击计算中加入固定伤害，再结算虚弱、易伤和格挡；它不增加中毒、灼烧或反伤。'},
  dex:{name:'敏捷',one:'每次获得格挡时，额外增加对应数值。',detail:'敏捷会加入每次格挡获得量，包括牌、遗物与被动效果。'},
  thorns:{name:'反伤',one:'每次被攻击时，对攻击者造成对应数值的伤害。',detail:'反伤按敌人攻击的每一击结算，也会在你用攻击牌命中带刺敌人时触发；反伤不受力量加成。'},
  regen:{name:'再生',one:'回合开始时回复对应生命，随后减少1层。',detail:'再生最多回复到生命上限。它会在回合开始时结算，之后衰减1层。'},
  block:{name:'格挡',one:'抵消来袭攻击伤害；通常在下回合开始时清零。',detail:'格挡按点数抵消敌人的攻击。灼烧会先削格挡再伤生命；中毒无视格挡。敏捷会增加每次获得的格挡。'},
  ember:{name:'余烬',one:'燃掉一张手牌获得1点；2点选择烬化分支，6点释放绝式。',detail:'余烬在整场战斗中保留，最多12点。燃牌能换来立即爆发，却减少之后的可用牌；回燃可用2余烬换回最近一张已燃牌，代价是放弃本次烈燃加倍或延后绝式。'},
  empower:{name:'烬化',one:'花费2余烬，让下一张牌选择烈燃爆发或回燃续牌。',detail:'先点「烬化」选择分支，再出牌时支付2余烬。烈燃加倍直接伤害、格挡、灼烧和中毒；抽牌、力量、治疗、虚弱不加倍。回燃保持牌面基础效果，把最近一张已燃牌送入弃牌堆并抽1张，每回合限一次。两种分支都延后6余烬绝式。'},
  flare:{name:'烈燃',one:'2余烬：下一张牌的伤害、格挡、灼烧与中毒加倍。',detail:'烈燃是原有烬化效果。适合在危险回合扩大格挡，或把高价值伤害牌变成爆发；它不会取回燃掉的牌。例：6点伤害变12点，抽1张牌仍只抽1张。'},
  rekindle:{name:'回燃',one:'2余烬：下一张牌正常结算，回收最近一张已燃牌至弃牌堆并抽1张；每回合限一次。',detail:'回燃保住本场后续的牌组循环；它不会加倍当前牌。只能回收确实燃掉且仍在移除区的牌，不能回收打出后移除的能力牌。回收按最近燃掉的顺序进行，升级与淬炼保留。沈烬每回合首次回收返还2余烬，但发动回燃前仍须先有2余烬。例：先燃关键攻击换余烬，再用回燃防御把攻击送回弃牌；若抽牌堆已空，它可能立刻洗回并被抽到。'},
  ultimate:{name:'绝式',one:'花费6余烬释放角色专属强力招式。',detail:'沈烬对全体敌人造成24攻击伤害并获得12格挡；苏蘅施加8中毒与2虚弱，并获得16格挡；灯匠·阿烛施加4灼烧与1虚弱，并获得15格挡。'},
  weekly:{name:'本周燃痕',one:'每个UTC周一更换固定种子；记录只保存在本机。',detail:'选择已解锁角色，以本周固定种子和普通难度开始。路线、敌人、事件与奖励由同一局部随机序列生成；同一周可重复挑战，记录尝试次数、胜场和最佳幕层。换周后新建记录，最近12周保留在这台设备上。'},
  fuel:{name:'燃牌',one:'把一张手牌移出本场循环，获得1余烬。',detail:'燃掉的牌通常本场不再抽到，战斗结束后回到牌组。回燃或回收效果可把实际燃掉的牌送入弃牌堆。先燃低价值牌保留核心循环，或先燃关键牌换爆发后再回收，两种路线的余烬与抽牌时机不同。燃牌仍触发角色与遗物效果。'},
  ritual:{name:'仪式',one:'每回合开始时获得对应力量。',detail:'仪式是持续能力。回合开始先把层数加入力量；仪式本身不会衰减。'},
  retain:{name:'保留格挡',one:'让对应点数的格挡留到下回合。',detail:'常规格挡会清零；保留格挡与遗物效果相加，并受当前格挡总量限制。'},
  chargedDamage:{name:'蓄力',one:'数值会加到敌人下一次攻击，攻击后清零。',detail:'蓄力会显示在敌人状态栏和攻击预告中。优先击败或削弱正在蓄力的敌人，可以避免强化攻击。'},
  damage:{name:'攻击伤害',one:'直接攻击先结算力量、虚弱、易伤，再由格挡抵消。',detail:'状态伤害不属于攻击伤害：中毒无视格挡，灼烧先削格挡；力量和易伤不会放大它们。'},
  draw:{name:'抽牌',one:'从抽牌堆加入手牌；手牌最多10张。',detail:'抽牌堆见底时会洗回弃牌堆。已燃牌需先由回燃或回收送回弃牌堆，才能再次抽到；正常打出后移除的能力牌不能回收。'},
  energy:{name:'能量',one:'打出牌时支付费用；每回合开始恢复3点。',detail:'本回合未用能量不会保留。费用不足的牌不能打出；少数牌与遗物可以增加当前能量。'},
  heal:{name:'回复生命',one:'恢复生命，但不会超过生命上限。',detail:'再生、牌和遗物都能回复生命；失去生命与敌方攻击通常不能被格挡之外的回复抵消。'},
  selfhurt:{name:'失去生命',one:'直接减少生命，跳过格挡。',detail:'带有代价的牌会失去显示数值的生命。致命伤仍会触发适用的保命遗物。'},
  cleanse:{name:'净化',one:'按牌面说明移除负面状态。',detail:'洗尘依次清除虚弱、易伤、中毒、灼烧；每种状态算一个类别。'},
  ability:{name:'能力牌',one:'打出后移出本场牌堆，持续效果留到战斗结束。',detail:'能力牌通常建立力量、抽牌、反伤或每回合触发的战斗引擎。正常打出后的移除不能回收；若是燃掉而未打出，则仍可用回燃或回收取回。'},
  temper:{name:'分支淬炼',one:'在歇脚点为一张牌选定一个永久分支，本次歇脚不再回复或升级。',detail:'每张牌只能淬炼一次，并可与普通升级叠加。焚忆在直接伤害与灼烧之间选择，幽毒在叠毒与再生之间选择，铁誓在即时格挡与持久反伤之间选择；先比较牌组协同与当前生命，再决定是否花掉这次歇脚机会。'},
  intent:{name:'敌人意图',one:'头顶预告显示敌人下一次行动，可点击查看类型说明。',detail:'攻击显示每段实际伤害与段数，并计入力量、虚弱、易伤和蓄力。格挡、强化、弱化、塞牌、召唤与蓄力也会提前预告。中毒先结算，敌人执行预告，最后灼烧爆发。'},
  phase:{name:'塔主二相',one:'塔主生命降至一半后，下回合预告会进入强化二相。',detail:'二相攻击基础伤害提高3，施加的灼烧增加1层；忘川织母的召唤改为蓄力8。已显示的本回合意图保持不变。根据预告准备格挡或净化，也可用行动前结算的中毒争取击杀。'},
  'intent-attack':{name:'攻击意图',one:'敌人将按显示数值与段数发动攻击。',detail:'攻击预告已计入力量、虚弱、易伤和蓄力。格挡可抵消攻击；反伤会逐击反击。'},
  'intent-guard':{name:'格挡意图',one:'敌人将获得显示数值的格挡。',detail:'敌人会在攻击前获得护甲。灼烧会在它行动后爆发，先削掉这层格挡。'},
  'intent-charge':{name:'蓄力意图',one:'敌人正在准备强化下一次攻击。',detail:'显示数值会加到下一次攻击上；击败它、施加虚弱或准备足够格挡来应对。'},
  'intent-buff':{name:'强化意图',one:'敌人将提升显示数值的力量。',detail:'力量会加入后续攻击伤害；尽快处理强化敌人，或保留格挡应对。'},
  'intent-debuff':{name:'弱化意图',one:'敌人将对你施加图示状态。',detail:'意图会标出状态名称与层数。点击玩家状态图标可查看持续时间和具体效果。'},
  'intent-junk':{name:'塞牌意图',one:'敌人将把残忆塞入你的弃牌堆。',detail:'残忆会占用抽牌位置并带来负面效果；燃掉它可以换取余烬。'},
  'intent-summon':{name:'召唤意图',one:'敌人将召来新的灯灵。',detail:'新敌人会加入战场并显示自己的下一步意图；击败召唤者可以阻止之后的召唤。'}
 };
 const archNames={ember:'焚忆',poison:'幽毒',guard:'铁誓'},archName=d=>d.neutral?'无色':archNames[d.arch];
 Object.assign(glossary,E.cardKeywords||{});
 for(const [id,modifier] of Object.entries(E.eliteModifiers||{}))glossary['variant:'+id]={name:modifier.name,one:modifier.summary,detail:modifier.detail};
 for(const link of E.relicSynergies||[])glossary['link-'+link.id]={name:'遗物联动 · '+link.name,one:link.desc,detail:'满足遗物家族条件后自动生效；各联动可同时触发。'};
 const keywordKeys=Object.keys(glossary).filter(k=>!k.startsWith('intent-')).sort((a,b)=>glossary[b].name.length-glossary[a].name.length).map(k=>[glossary[k].name,k]);
 keywordKeys.push(['燃牌','fuel'],['抽','draw'],['伤害','damage'],['回复','heal'],['失去','selfhurt']);
 const keywordPattern=new RegExp(keywordKeys.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|'),'g');
 function linkedText(value){return E.escape(value).replace(keywordPattern,word=>{const entry=keywordKeys.find(x=>x[0]===word);return '<button class="keyword keyword-link" data-keyword="'+entry[1]+'" data-glossary="'+entry[1]+'" >'+word+'</button>';});}
 // Art-only views of saved collection data. No discovery or unlock writes.
 const eventPlate=id=>['pulsechoir','loopledger','pulseforge','sealedember'].includes(id)?'scenes/v15/'+id+'-object':'scenes/event';
 const eventLeaf=id=>{
  if(['pulsechoir','loopledger','pulseforge','sealedember','ferry'].includes(id))return eventPlate(id);
  const signs={well:'regen',mural:'ritual',merchant:'shop',garden:'poison',mirror:'guard',bell:'charge',letter:'junk',sword:'attack',moths:'summon',coin:'chest',tea:'rest',nameweaver:'boss',kilnheart:'ember',debtcollector:'weak',wispbasket:'summon',paperwake:'junk',bridalveil:'ritual',wreckbell:'charge',snakemedicine:'poison',blankbell:'buff',mapfold:'event',emberarchive:'chest',fuelcontract:'burn',ashmarket:'shop',cinderchoir:'summon',kilnreply:'ember',afterfire:'burn',kilnVow:'boss',loomVow:'elite'};
  return 'icons/v7/'+(signs[id]||'junk');
 };
 const kilnTrail=()=>'<section class="kiln-trail"><b>回炼 · 脉环 · 脉回</b>'+E.depthProgress(meta).milestones.map(m=>'<span class="'+(m.done?'lit':'')+'"><em>'+m.name+'</em><progress aria-label="'+m.name+'" max="'+m.goal+'" value="'+m.current+'"></progress><small>'+(m.done?'已达成':m.current+' / '+m.goal)+'</small></span>').join('')+'</section>';
 function showGlossary(key,back){
  const source=$('.glossary-list');
  const footer='<div class="folio-back">'+button('← 返回图鉴','glossary'+(source?':'+source.scrollTop:''),'outline')+'</div>';
  if(key&&key.startsWith('card:')){
   const id=key.slice(5),card=E.cards[id];
   if(card){inspect({id},footer);return;}
  }
  if(key&&key.startsWith('event:')){
   const ev=E.events.find(e=>e.id===key.slice(6));
   if(ev){
    modal('奇遇 · '+E.escape(ev.name),'<article class="glossary-body glossary-entry event-record">'+img(eventLeaf(ev.id),eventLeaf(ev.id).startsWith('icons')?'event-sign':'')+'<p>'+E.escape(ev.text)+'</p>'+ev.choices.map(c=>'<p><b>'+E.escape(c.name)+'</b>　'+E.escape(c.desc)+'</p>').join('')+'</article>'+footer);
    return;
   }
  }
  if(key&&key.startsWith('link-')){const link=(E.relicSynergies||[]).find(x=>x.id===key.slice(5));if(link){modal('遗物联动 · '+link.name,'<article class="glossary-body glossary-entry"><p><b>效果</b>　'+E.escape(link.desc)+'</p><p style="margin-top:12px">满足对应遗物家族数量后自动生效，各联动可同时触发。</p></article>'+footer);return;}}
  if(key&&key.startsWith('relic:')){const r=E.relics[key.slice(6)];if(r){const triggers=[...new Set((r.hooks||[]).map(h=>({start:'战斗开始',turn:'回合开始',burn:'燃牌',play:'出牌',victory:'胜利',kill:'击败敌人',ultimate:'释放绝式',recover:'回收燃牌',empower:'烬化',rest:'歇脚',map:'地图'}[h.event]||h.event)))];modal('遗物 · '+r.icon+' '+r.name,'<article class="glossary-body glossary-entry relic-record" data-stock="'+E.escape(r.id)+'"><p><b>效果</b>　'+linkedText(r.desc)+'</p><p style="margin-top:12px"><b>触发</b>　'+(triggers.length?triggers.join('、')+'时自动生效，具体次数限制见上方说明。':'被动规则自动生效，具体条件与次数见上方说明。')+'</p></article>'+footer);}return;}
  if(key&&key.startsWith('enemy:')){const e=E.enemies[key.slice(6)];if(e){const names={attack:'攻击',guard:'格挡',charge:'蓄力',buff:'强化',debuff:'施加状态',junk:'塞入残忆',summon:'召唤'};const cycle=e.pattern.map(x=>names[x.kind]+(x.kind==='attack'?' '+x.n+(x.hits>1?'×'+x.hits:''):x.kind==='debuff'?' '+x.n+'层'+(E.statusNames[x.status]||x.status):x.kind==='summon'?' '+x.n+'名'+(E.enemies[x.id||'wisp']?.name||'灯灵'):' '+x.n)).join(' → ');modal('敌人图鉴 · '+e.name,'<article class="glossary-body glossary-entry enemy-record">'+img(portraitOf(e.id))+'<p><b>'+E.escape(e.family||'塔中游魂')+'</b>　'+E.escape(e.summary||'按头顶预告依次行动。')+'</p><p style="margin-top:12px"><b>行动轮转</b>　'+E.escape(cycle)+'</p><p style="margin-top:12px"><b>应对</b>　'+E.escape(e.detail||'按当前意图准备攻击、格挡与状态应对。')+'</p></article>'+footer);}return;}
  const e=glossary[key];if(e){modal(e.name,'<article class="glossary-body glossary-entry"><p><b>一句话</b>　'+e.one+'</p><p style="margin-top:12px"><b>详细说明</b>　'+e.detail+'</p></article>'+footer);return;}
  const progress=E.codexProgress(meta.codex),book=meta.codex;
  const group=(id,label,count)=>'<h3 class="folio" id="folio-'+id+'">'+label+' <small>'+count+'</small></h3>';
  const sightings=p=>'已见 '+p.found+' / '+p.total;
  const seen=(ids,id)=>ids.includes(id)?'<i class="sighted" aria-label="已见">◆</i>':'';
  const chapter=x=>(x.v14Card||x.v14Event)?0:(x.v13Card||x.v13Event)?1:(x.v12Card||x.v12Event)?2:3;
  const featured=items=>items.slice().sort((a,b)=>chapter(a)-chapter(b));
  const statuses=Object.keys(glossary).map(k=>'<button class="glossary-entry" data-glossary="'+k+'"><b>'+glossary[k].name+'</b><small>'+glossary[k].one+'</small></button>').join('');
  const enemies=Object.values(E.enemies).map(e=>'<button class="glossary-entry bestiary" data-glossary="enemy:'+e.id+'">'+img(portraitOf(e.id),'',true)+'<b>'+E.escape(e.name)+'</b><small>'+E.escape(e.family||(e.boss?'塔主':e.elite?'精英':'塔中游魂'))+' · '+(e.act?'第 '+e.act+' 幕':'行动轮转')+'</small>'+seen(book.enemies,e.id)+'</button>').join('');
  const relics=Object.values(E.relics).map(r=>'<button class="glossary-entry" data-glossary="relic:'+r.id+'"><b>'+r.icon+' '+r.name+'</b><small>'+E.escape(r.desc)+'</small>'+seen(book.relics,r.id)+'</button>').join('');
  const cards=featured(Object.values(E.cards)).map(d=>'<button class="glossary-entry leaf" data-glossary="card:'+d.id+'"><span class="card swatch '+rarityClass(d)+'" data-card-id="'+d.id+'" aria-hidden="true"></span><b>'+E.escape(d.name)+'</b><small>'+d.cost+' 费 · '+d.type+' / '+d.rarity+'</small>'+seen(book.cards,d.id)+'</button>').join('');
  const events=featured(E.events).map(e=>'<button class="glossary-entry leaf" data-glossary="event:'+e.id+'">'+img(eventLeaf(e.id),eventLeaf(e.id).startsWith('icons')?'event-sign':'',true)+'<b>'+E.escape(e.name)+'</b><small>'+(e.requiresFlag?'条件事件 · 不计入收藏':e.choices.length+' 种选择')+'</small>'+seen(book.events,e.id)+'</button>').join('');
  const sections=[
   ['status','状态','状态与规则',Object.keys(glossary).length+' 项',statuses],
   ['enemy','敌人','敌人图鉴',sightings(progress.enemies),enemies],
   ['relic','遗物','遗物手札',sightings(progress.relics),relics],
   ['card','卡牌','记忆牌谱',sightings(progress.cards),cards],
   ['event','奇遇','奇遇录',sightings(progress.events),events]
  ];
  modal('藏火图鉴','<div class="glossary-body glossary-list">'+sections.map(([id,,label,count,html])=>group(id,label,count)+html).join('')+'</div>');
  const nav=document.createElement('nav'),list=$('.glossary-list');
  nav.className='folio-nav';
  nav.innerHTML=sections.map(([id,label,,count])=>'<button data-glossary-tab="'+id+'">'+label+'<small>'+count.replace('已见 ','')+'</small></button>').join('');
  for(const tab of nav.children){
   const section=progress[{card:'cards',enemy:'enemies',relic:'relics',event:'events'}[tab.dataset.glossaryTab]];
   if(section)tab.style.setProperty('--collected',100*section.found/Math.max(1,section.total)+'%');
  }
  nav.addEventListener('click',event=>{
   const tab=event.target.closest('[data-glossary-tab]');
   if(tab)$('#folio-'+tab.dataset.glossaryTab).scrollIntoView({block:'start'});
  });
  $('.modal>header h2').after(nav);
  const heads=[...list.querySelectorAll('.folio')];
  let current;
  function markPage(){
   const line=list.getBoundingClientRect().top+8;
   const i=Math.max(0,heads.findLastIndex(h=>h.getBoundingClientRect().top<=line));
   if(current===i)return;
   if(current!=null)nav.children[current].removeAttribute('aria-current');
   nav.children[i].setAttribute('aria-current','true');current=i;
  }
  list.addEventListener('scroll',markPage,{passive:true});
  if(back)list.scrollTop=Number(back)||0;
  markPage();
 }
 const button=(text,action,cls,disabled)=>'<button class="'+(cls||'')+'" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
 const asset=path=>window.__ASSETS__&&window.__ASSETS__[path]||path;
 const img=(src,cls,lazy=false)=>{const path=src.startsWith('portraits/')?'assets/portraits-ai/'+src.split('/')[1]+'.webp':src==='scenes/title'?'assets/scenes/title-keyart.webp':'assets/'+src+(/\.(webp|svg)$/.test(src)?'':'.svg');return '<img '+(lazy?'loading="lazy" ':'')+'class="'+(cls||'')+'" src="'+asset(path)+'" alt="" draggable="false">';};
 const stat=(label,value,cls)=>'<span class="stat '+(cls||'')+'"><small>'+label+'</small><b>'+value+'</b></span>';
 const fullscreenButton=()=>'<button data-action="fullscreenToggle" aria-label="'+(document.fullscreenElement?'退出全屏':'进入全屏')+'" title="'+(document.fullscreenElement?'退出全屏':'进入全屏')+'" aria-pressed="'+!!document.fullscreenElement+'">⛶</button>';
 const top=()=>'<header class="topbar"><button class="brand-mini" data-action="menu" aria-label="主菜单">烬<span>塔</span></button><div class="run-stats">'+stat('生命',Math.ceil(run.hp)+' <i>/ '+run.maxHp+'</i>','health')+stat('金铢',run.gold)+stat('旅程','第'+run.act+'幕 · '+(run.floor+1)+'层'+(run.difficulty?' · A'+run.difficulty:''))+'<button class="stat text-button" data-action="share" aria-label="复制分享种子 '+run.seed+'"><small>种子</small><b>'+run.seed+'</b></button></div><nav>'+button('牌组 '+run.deck.length,'deck')+button('遗物 '+run.relics.length,'relics')+button('路线','route')+button(E.audio.muted?'♫ 关':'♫ 开','audio')+fullscreenButton()+button('设置','pause')+'</nav></header>';
 // Art aliases only. Keep the original card and encounter definitions for rules and saves.
 const portraitOf=id=>['pulsewisp','loopwarden'].includes(id)?'actors/v14/'+id+'.svg':['kilnlistener','ashlock'].includes(id)?'actors/v13/'+id+'.svg':id==='cinderwinder'?'actors/v12/cinderwinder.svg':'portraits/'+(E.enemies[id].portrait||id);
 const rarityClass=d=>d.rarity==='传说'?'legendary':d.rarity==='稀有'?'rare':'common';
 // The full rules remain available via inspection and aria-label.
 function faceCopy(d,full){
  if((!d.v12Card&&!d.v13Card&&!d.v14Card)||d.temper)return full;
  const [a,b,c]=d.effects;
  switch(d.id){
   case 'pulseledger':return a.n+'格挡，耗至多1烬+'+a.factor+'。转化返1能抽'+b.n+'；脉冲后回收燃牌';
   case 'ashreturn':return '回收燃牌。'+b.n+'伤害，耗至多1烬+'+b.factor+'；转化返1能抽'+c.n;
   case 'pulsebraid':return '脉冲回环。每回合首次燃牌抽'+b.n+'牌。打出移除';
   case 'loopflare':return a.n+'＋'+b.n+'伤害，耗至多1烬+'+b.factor+'。转化返1能抽'+c.n+'。灼烧'+d.effects[4].n+'，脉冲回环';
   case 'cinderorbit':return '回收燃牌。'+b.n+'格挡，耗至多1烬+'+b.factor+'。转化返1能抽'+c.n+'。脉冲回环';
   case 'ashloop':return '抽'+a.n+'牌，回收最近燃牌至弃牌堆。脉冲回环';
   case 'emberpulse':case 'cinderloom':
    return a.n+(a.kind==='emberStrike'?'伤害':'格挡')+'，耗至多'+a.cap+'余烬，每点+'+a.factor+'。转化时+1能量抽'+b.n+'牌';
   case 'ashweave':return '每回合首燃抽'+a.n+'牌，回合开始+'+b.n+'余烬。打出移除';
   case 'returnflame':return '回收最近燃牌至弃牌堆。本回合燃≥2张，+'+b.n+'余烬';
   case 'cinderkey':return a.n+'格挡，回收最近燃牌至弃牌堆，+'+c.n+'余烬';
   case 'emberrake':return '本回合燃牌数×'+a.n+'伤害，再打'+b.n+'。耗'+b.cap+'余烬再+'+b.factor;
   default:return full;
  }
 }
 function cardHTML(c,small){const d=E.getCard(c),rarity=rarityClass(d);return '<div class="card '+d.arch+(d.neutral?' colorless neutral':'')+' '+rarity+(c.up?' upgraded':'')+(selected===c.uid?' selected':'')+(small?' compact':'')+(d.temper?' tempered':'')+'" data-card="'+(c.uid||c.id)+'" data-card-id="'+E.escape(c.id)+'" tabindex="0" role="button" aria-label="'+E.escape(d.name+'，'+d.cost+'能量。'+E.cardText(c))+'"><div class="card-head"><b class="cost">'+d.cost+'</b><span>'+d.name+(c.up?'⁺':'')+(d.temperName?' · '+d.temperName:'')+'</span></div><div class="card-art">'+img('cards/'+(d.v13Card?'v14/'+c.id:d.v12Card?'v13/'+c.id:d.arch==='ember'&&d.type==='攻击'?'ember-attack-ai.webp':d.arch==='poison'&&d.effects.some(e=>['poison','poisonDouble','venom'].includes(e.kind))?'poison-ai.webp':d.art||d.arch),(d.v13Card||d.v12Card)&&!d.temper?'pulse-face':'')+'<i class="card-grade" aria-hidden="true"></i><small>'+d.type+' / '+d.rarity+'</small></div><p>'+linkedText(faceCopy(d,E.cardText(c).split('协同标签：')[0]))+'</p><div class="card-foot">'+archName(d)+' · 燃牌 +1余烬</div></div>';}
 function menu(){view='menu';close();E.audio.scene('menu');$('#app').innerHTML='<main class="menu scene"><div class="menu-landscape">'+img('scenes/title')+'</div><header class="menu-head"><span class="eyebrow">一款关于记忆与失去的卡牌冒险</span><div>'+button('成就','achievements')+button('战绩','history')+button('玩法手札','help')+fullscreenButton()+button(E.audio.muted?'♫ 声音关':'♫ 声音开','audio')+'</div></header><section class="menu-copy"><div class="seal">长夜<br>未央</div><p class="eyebrow">A DECKBUILDING ROGUELITE</p><h1>烬塔<span>EMBER SPIRE</span></h1><p class="tagline">把记忆付之一炬。<br>让最后一点火，带你回到黎明。</p><div class="menu-actions">'+(run&&!['lost','won'].includes(run.phase)?button('续行长夜 <span>继续旅程 →</span>','continue','primary'):button('点燃长夜 <span>开始旅程 →</span>','select','primary'))+button('本周燃痕挑战','weekly','outline')+(run&&!['lost','won'].includes(run.phase)?button('新的旅程','select','text-button'):'')+'</div><div class="menu-footer">'+button('藏火阁 · '+meta.shards+' 灰晶','unlocks','text-button')+'<span>两幕远行 / 每一张牌，都可以成为火</span></div></section><aside class="menu-verse"><span>灯熄之后</span><span>你仍记得自己吗</span></aside><footer class="edition">'+button('制作与致谢','credits','text-button')+'<span>原创绘景 · 离线可玩 / '+E.VERSION+'</span></footer></main>';E.fx&&E.fx.enter('menu');}
 function characterUnlocked(id){return id==='warden'||meta.unlocks.includes(id);}
 function character(){
  view='select';close();const c=E.characters[characterId],all=Object.values(E.characters),index=all.findIndex(x=>x.id===c.id),locked=!characterUnlocked(c.id),mods='A1生命+10% · A2攻击+10% · A3少歇脚 · A4多精英 · A5 Boss二相强化+残忆',startAction=locked?'unlocks':'start:'+c.id,startText=locked?'藏火阁解锁 · '+(c.id==='herbalist'?18:30)+'灰晶':'执灯入塔 →';
  const startButton='<button class="primary" style="padding:7px 12px;min-height:36px;min-width:180px" data-action="'+startAction+'">'+startText+'</button>';
  $('#app').innerHTML='<main class="selection scene"><header class="page-head">'+button('← 返回','menu')+fullscreenButton()+'<span class="eyebrow">选择你的守夜人 / THE LAST LIGHT</span><div class="character-tabs">'+all.map(x=>button(x.name+(!characterUnlocked(x.id)?' · 未解锁':''),'character:'+x.id,characterId===x.id?'active':'')).join('')+'</div></header><section class="character-select"><div class="character-art">'+img('portraits/'+c.id)+'</div><div style="height:100%;min-height:0;overflow-y:auto;align-self:stretch;padding-right:4px"><p class="eyebrow" style="font-size:9px">'+String(index+1).padStart(2,'0')+' / '+c.title+'</p><h1 style="font-size:30px;line-height:1.05;margin:2px 0 4px">'+c.name+'</h1><p class="tagline" style="font-size:12px;line-height:1.2;margin:2px 0">'+c.tag+'</p><div class="ability" style="padding:3px 0"><small>天赋</small><p style="font-size:9px;line-height:1.3;margin:1px 0">'+c.passive+'</p></div><div class="ability" style="padding:3px 0"><small>绝式 / '+c.ultimate+'</small><p style="font-size:9px;line-height:1.3;margin:1px 0">'+c.ultText+'</p></div><p class="muted" style="font-size:9px;line-height:1.2;margin:3px 0">'+c.hp+' 生命 · '+({warden:'焚忆 / 铁誓',herbalist:'幽毒 / 再生',lamplighter:'焚忆 / 幽毒 / 控场'}[c.id])+' · '+c.deck.length+' 张初始牌</p><div style="margin:2px 0"><button class="text-button" style="padding:3px 4px;font-size:10px;line-height:1.2" data-action="difficulty">难度 · '+(difficulty?'进阶 '+difficulty:'普通')+'（已开放 '+meta.unlockedAscension+'/5）</button><p class="muted" style="font-size:8px;line-height:1.2"><small>每级累积：'+mods+'</small></p></div><label class="volume-control" style="display:flex;align-items:center;gap:6px;margin:2px 0;font-size:9px;padding:1px 0">固定种子<input id="run-seed" type="text" inputmode="text" autocomplete="off" placeholder="留空随机，可输入任意种子" value="'+E.escape(seedDraft)+'" style="width:145px;min-width:0;padding:4px;font-size:10px"></label>'+startButton+'</div></section></main>';E.fx&&E.fx.enter('select');
 }
 function weekly(){
  view='weekly';close();const key=E.weekKey(),seed=E.weeklySeed(key),record=meta.weeklyRecords.find(x=>x.weekKey===key),all=Object.values(E.characters),past=meta.weeklyRecords.filter(x=>x.weekKey!==key).slice(0,4);
  const progress=record&&record.bestFloor?'第'+record.bestAct+'幕 · 第'+record.bestFloor+'层':'尚未起步';
  const rows=all.map(c=>{const open=characterUnlocked(c.id);return '<article class="relic-entry contender">'+img('portraits/'+c.id)+'<b>'+E.escape(c.name)+(open?'':'<small>未解锁</small>')+'</b><p style="font-size:10px;line-height:1.4">'+E.escape(c.tag)+'</p>'+button(open?'以此角色挑战 →':'藏火阁解锁','weeklyStart:'+c.id,'outline',!open)+'</article>';}).join('');
  const history=past.length?past.map(x=>'<p class="muted" style="font-size:10px">'+x.weekKey+' · '+x.wins+'/'+x.attempts+' 胜 · 最远 '+(x.bestFloor?'第'+x.bestAct+'幕 '+x.bestFloor+'层':'未起步')+' · 回炼 '+(x.fuelledTurns||0)+' 回合 · 脉环 '+(x.pulseLoops||0)+' 次 · 脉回 '+(x.pulseReturns||0)+' 次</p>').join(''):'<p class="muted" style="font-size:10px">完成挑战后，最近12周的本地记录会留在这里。</p>';
  $('#app').innerHTML='<main class="result scene weekly-trace" style="justify-content:flex-start;overflow:auto;padding:10px 14px;gap:7px"><header style="width:min(900px,96%);display:flex;align-items:center;gap:12px">'+button('← 主菜单','menu','text-button')+fullscreenButton()+'<div style="text-align:left"><p class="eyebrow">WEEKLY EMBER TRACE · LOCAL</p><h1 style="font-size:25px;letter-spacing:1px;margin:0">本周燃痕</h1></div></header><article class="relic-entry" style="width:min(900px,96%);padding:9px 12px"><div class="week-tally" aria-label="本周累计">'+stat('回炼回合',record?.fuelledTurns||0,'cycle-fuel')+stat('脉环次数',record?.pulseLoops||0,'cycle-pulse')+stat('脉回次数',record?.pulseReturns||0,'cycle-return')+'</div><b>固定种子 · '+seed+'</b><p style="font-size:11px;line-height:1.5;margin-top:3px">UTC 周起点 '+key+'。角色共享同一条种子路线，普通难度；同一周可反复挑战。</p><p style="font-size:11px;line-height:1.5">本周本机记录：'+(record?record.attempts+' 次尝试 · '+record.wins+' 场胜利 · 最远 '+progress+(record.latestCharacter?' · 最近 '+E.characters[record.latestCharacter].name+' '+(record.latestResult==='won'?'通关':'止步'):''):'尚无记录')+'</p></article><div class="unlock-grid" style="width:min(900px,96%);grid-template-columns:repeat(3,minmax(0,1fr));gap:7px">'+rows+'</div><article class="relic-entry" style="width:min(900px,96%);padding:8px 12px"><b>旧周足迹</b>'+history+'<p class="muted" style="font-size:10px">记录只写入此设备的本地存档，不会联网。</p></article></main>';
 }
 function statuses(s){return Object.keys(s).filter(k=>s[k]>0&&E.statusNames[k]).map(k=>'<span class="status-badge status-icon" role="button" tabindex="0" data-status="'+k+'" data-glossary="'+k+'" title="'+E.statusNames[k]+'：'+E.statusHelp[k]+'" style="flex-shrink:0;cursor:pointer">'+E.statusIcons[k]+' '+s[k]+' <small>'+E.statusNames[k]+'</small></span>').join('');}
 const tutorialSteps=[
  {title:'① 先读敌人意图',text:'敌人头像上方写着它下一步要做什么。点那条预告可看详细解释。',focus:'.intent',guide:'intent'},
  {title:'② 打出攻击牌',text:'选一张带伤害的牌，再点敌人；也可以先选牌，再按「出牌」。',guide:'attack'},
  {title:'③ 用格挡接招',text:'打出一张获得格挡的牌。格挡会抵消敌人的攻击，通常在下回合清零。',guide:'block'},
  {title:'④ 燃牌换余烬',text:'选一张暂时用不上的手牌，点「燃掉选中牌」。教程初战会补足余烬，让你试用烬化。',guide:'burn'},
  {title:'⑤ 选择烬化分支',text:'点「烬化 · 2♨」并选「烈燃」，再出牌，伤害与格挡等加倍。「回燃」则不加倍，取回最近已燃牌到弃牌并抽1张，每回合一次。',guide:'empower'},
  {title:'⑥ 结束回合',text:'确认行动预告后，点「结束回合」。敌人按预告行动，你会开始下一回合。',focus:'[data-action="end"]',guide:'end'}
 ];
 function tutorialCard(pred){return run&&run.battle&&run.battle.hand.find(c=>pred(E.getCard(c)));}
 function ensureTutorialHand(){
  if(!run||!run.battle)return;const b=run.battle,used=new Set(),roles=[];
  const needs=[d=>d.cost<=1&&d.effects.some(e=>['damage','damageEmber','damagePoison','damageBlock'].includes(e.kind)),d=>d.cost<=1&&d.effects.some(e=>e.kind==='block'),d=>d.cost<=1&&d.effects.some(e=>['damage','block','poison','burn'].includes(e.kind))];
  for(const test of needs){let c=b.hand.find(x=>!used.has(x.uid)&&test(E.getCard(x)));if(!c){let source=b.draw,cIndex=source.findIndex(x=>test(E.getCard(x)));if(cIndex<0){source=b.discard;cIndex=source.findIndex(x=>test(E.getCard(x)));}if(cIndex>=0){c=source.splice(cIndex,1)[0];if(b.hand.length>=5){const swap=b.hand.findIndex(x=>!used.has(x.uid));if(swap>=0)source.push(b.hand.splice(swap,1)[0]);}b.hand.push(c);}}if(c){used.add(c.uid);roles.push(c.uid);}}
  run.tutorial.attackUid=roles[0]||null;run.tutorial.blockUid=roles[1]||null;run.tutorial.empowerUid=roles[2]||null;const spare=b.hand.find(c=>!used.has(c.uid));run.tutorial.burnUid=spare&&spare.uid||null;
 }
 function ensureTutorial(){
  if(!run||run.phase!=='battle')return;
  if(!run.tutorial||meta.tutorialReplay){const shouldReplay=!!meta.tutorialReplay,first=!meta.tutorialSeen&&run.stats.battles===0;if(!shouldReplay&&!first)return;run.tutorial={active:true,step:0,fresh:first||shouldReplay,prepared:false,bonusGranted:false};if(shouldReplay){meta.tutorialReplay=false;E.store.set('meta',meta);}}
  if(run.tutorial.active&&run.tutorial.fresh&&!run.tutorial.prepared){ensureTutorialHand();run.tutorial.prepared=true;}
 }
 function recordTutorial(kind,card,empowered){const t=run&&run.tutorial;if(!t||!t.active)return;const effects=card?E.getCard(card).effects:[];
  if(t.step===0&&kind==='intent')t.step=1;
  else if(t.step===1&&kind==='play'&&effects.some(e=>['damage','damageEmber','damagePoison','damageBlock'].includes(e.kind)))t.step=2;
  else if(t.step===2&&kind==='play'&&effects.some(e=>e.kind==='block'))t.step=3;
  else if(t.step===3&&kind==='burn'){if(t.fresh&&run.battle.ember<2){run.battle.ember=2;run.battle.fx.push({target:'hero',n:'+1 教程余烬',type:'ember'});}t.bonusGranted=true;t.step=4;}
  else if(t.step===4&&kind==='play'&&empowered)t.step=5;
  else if(t.step===5&&kind==='end'){t.active=false;meta.tutorialSeen=true;E.store.set('meta',meta);}
  E.save(run);
 }
 function tutorialOverlay(){
  const t=run&&run.tutorial;if(!t||!t.active||run.phase!=='battle')return;const s=tutorialSteps[t.step]||tutorialSteps[0];
  document.querySelectorAll('[data-guide-focus]').forEach(el=>{el.removeAttribute('data-guide-focus');el.classList.remove('tutorial-highlight');el.style.outline='';el.style.boxShadow='';});
  let focus=s.focus?document.querySelector(s.focus):null;
  if(s.guide==='attack'){const c=run.battle.hand.find(x=>x.uid===t.attackUid)||tutorialCard(d=>d.cost<=run.battle.energy&&d.effects.some(e=>['damage','damageEmber','damagePoison','damageBlock'].includes(e.kind)));if(c){t.attackUid=c.uid;focus=document.querySelector('[data-card="'+c.uid+'"]');}}
  if(s.guide==='block'){const c=run.battle.hand.find(x=>x.uid===t.blockUid)||tutorialCard(d=>d.cost<=run.battle.energy&&d.effects.some(e=>e.kind==='block'));if(c){t.blockUid=c.uid;focus=document.querySelector('[data-card="'+c.uid+'"]');}}
  const extraFocus=[];
  if(s.guide==='burn'){let c=run.battle.hand.find(x=>x.uid===t.burnUid);if(!c){c=run.battle.hand.find(x=>![t.attackUid,t.blockUid,t.empowerUid].includes(x.uid))||run.battle.hand[0];if(c)t.burnUid=c.uid;}focus=c&&document.querySelector('[data-card="'+c.uid+'"]');extraFocus.push(document.querySelector('[data-action="burn"]'));}
  if(s.guide==='empower'){focus=document.querySelector('[data-action="empower"]');const c=run.battle.hand.find(x=>x.uid===t.empowerUid)||run.battle.hand.find(x=>E.getCard(x).cost<=run.battle.energy);if(c)t.empowerUid=c.uid;if(run.battle.empower&&c)extraFocus.push(document.querySelector('[data-card="'+c.uid+'"]'));}
  [focus,...extraFocus].filter(Boolean).forEach(el=>{el.dataset.guideFocus='true';el.classList.add('tutorial-highlight');});
  const skip=s.guide==='intent'?'我已读懂意图':'跳过本步';
  $('#overlay').innerHTML='<div class="tutorial-overlay" role="dialog" aria-live="polite" aria-label="新手引导"><section class="tutorial-card tutorial-bubble"><p>新手引导 · '+(t.step+1)+' / 6</p><b>'+s.title+'</b><p>'+s.text+'</p><div><button data-action="tutorialStep">'+skip+'</button><button data-action="tutorialSkip" class="text-button">跳过引导</button></div></section></div>';
 }
 function battleHint(b,card){
  if(b.empower)return '<strong>'+ (b.empower==='rekindle'?'回燃已选 · 2♨':'烈燃已选 · 2♨')+'</strong><span>'+(b.empower==='rekindle'?'下张牌正常结算，取回最近已燃牌至弃牌并抽1张。':'下张牌伤害、格挡、灼烧、中毒加倍；点击烬化可更换分支。')+'</span>';
  if(card)return '<strong>'+E.cards[card.id].name+'</strong><span>'+E.cardText(card)+'　·　再点此牌可看升级对比。</span>';
  const variant=b.enemies.find(e=>e.hp>0&&e.variant&&E.eliteModifiers&&E.eliteModifiers[e.variant]);
  if(variant)return '<strong>'+E.eliteModifiers[variant.variant].name+' · 精英变化</strong><span>'+E.escape(E.eliteModifierHint?E.eliteModifierHint(run,variant):E.eliteModifiers[variant.variant].summary)+'</span>';
  if(run.stats.battles===0){if(b.ember>=6)return '<strong>初战 · 绝式就绪</strong><span>余烬满6，点「绝式」释放角色专属招式。</span>';if(b.ember>=2)return '<strong>初战 · 烬化分支</strong><span>2余烬选烈燃加倍，或回燃取回已燃牌；6余烬可放绝式。</span>';if(b.burnsTotal===0)return '<strong>初战 · 燃牌</strong><span>选暂时不需要的牌，燃掉得1余烬；它会离开本场循环，回燃可取回。</span>';return '<strong>初战练习</strong><span>燃牌换余烬；2点选择爆发或回收，6点释放绝式。战后燃牌回归牌组。</span>';}
  return '<strong>选择行动</strong><span>先读意图，再决定出牌、燃牌与烬化分支；回燃每回合一次。</span>';
 }
 function empowerChoice(){
  const b=run.battle,canRekindle=!!(E.canRekindle&&E.canRekindle(run)),burned=(b.burnedUids||[]).slice().reverse().map(uid=>b.exhaust.find(c=>c.uid===uid)).find(Boolean);
  const name=burned?E.cards[burned.id].name:'暂无可回收的已燃牌';
  modal('烬化分支 · 2余烬','<p>下一张牌出手时支付2余烬。眼前的爆发，还是保留之后的牌？</p><div class="temper-branches"><article class="temper-card"><h3>烈燃 · 即时爆发</h3><p>伤害、格挡、灼烧和中毒加倍。</p>'+button('选择烈燃','empowerMode:flare','choice',b.ember<2)+'</article><article class="temper-card"><h3>回燃 · 留住薪火</h3><p>牌面正常结算；取回最近已燃牌至弃牌，再抽1张。每回合一次。</p><p class="muted">'+(b.rekindledThisTurn?'本回合已用回燃':('回收：'+E.escape(name)))+'</p>'+button('选择回燃','empowerMode:rekindle','choice',b.ember<2||!canRekindle)+'</article></div>'+(b.empower?button('取消当前烬化','empowerMode:cancel','outline'):'')+(run.char==='warden'?'<p class="muted">沈烬余温：每回合首次回收燃牌返还2余烬；选择回燃仍需先有2余烬。</p>':'')+'<p class="muted">6余烬绝式仍可使用；烬化每次消耗2点，请留意之后的回合。</p>');
 }

 // Compare source markup, since FX can add layers and classes to the live scene.
 // A fresh encounter, tutorial or layout change always starts with a clean scene.
 const battleFrames=new WeakMap();
 function paintBattle(b,shell,parts,compact){
  const app=$('#app'),scene=app.querySelector('main.combat');
  const previous=battleFrames.get(scene),guide=!!run.tutorial?.active;
  const selectors=Object.keys(parts);
  if(!previous||previous.b!==b||previous.shell!==shell||previous.compact!==compact||
     guide||previous.guide||selectors.some(key=>!app.querySelector(key))){
   app.innerHTML=parts['.topbar']+shell+selectors.slice(1).map(key=>parts[key]).join('')+'</main>';
  }else{
   for(const key of selectors){
    if(parts[key]!==previous.parts[key])app.querySelector(key).outerHTML=parts[key];
   }
  }
  battleFrames.set(app.querySelector('main.combat'),{b,shell,compact,guide,parts});
 }
 function battle(){
  const b=run.battle,hintCompact=window.innerWidth>window.innerHeight&&window.innerHeight<=420;E.audio.scene(run.current.type==='boss'?'boss':run.current.type==='elite'?'elite':'battle');
  if(!b.hand.some(c=>c.uid===selected))selected=null;
  if(!b.enemies.some(e=>e.uid===target&&e.hp>0))target=(b.enemies.find(e=>e.hp>0)||{}).uid;
  const selectedCard=b.hand.find(c=>c.uid===selected);
  let relics='<div class="battle-relics" aria-label="战斗遗物" style="position:absolute;z-index:18;right:12px;top:46px;display:flex;gap:4px;max-width:30vw;overflow:auto;padding:3px;background:#101814bb;border-radius:4px">'+run.relics.map(id=>'<button class="battle-relic" data-glossary="relic:'+id+'" aria-label="查看遗物 '+E.escape(E.relics[id].name)+'" style="padding:3px 5px;min-width:25px;font-size:12px;background:#1b2622">'+E.relics[id].icon+'</button>').join('')+'</div>';
  const activeLinks=E.activeSynergies?E.activeSynergies(run):[];b.links=activeLinks.map(link=>link.id);if(activeLinks.length)relics=relics.replace('</div>',activeLinks.map(link=>'<button class="battle-relic" data-glossary="link-'+link.id+'" aria-label="查看遗物联动 '+E.escape(link.name)+'" title="'+E.escape(link.desc)+'" style="padding:3px 5px;min-width:25px;font-size:12px;color:#f0c889">✧</button>').join('')+'</div>');
  const enemyHTML=b.enemies.map(e=>{const it=e.intent||{kind:'attack'},modifier=E.eliteModifiers&&E.eliteModifiers[e.variant];return '<section class="enemy combatant '+(e.hp<=0?'dead ':'')+(e.uid===target?'targeted':'')+'" data-enemy="'+e.uid+'" data-portrait="'+E.escape(e.id)+'" data-entity="'+e.uid+'" role="button" tabindex="0" aria-label="'+E.escape(e.name+' '+E.intentText(e,run))+'"><div class="intent '+(it.kind==='attack'?'hostile':'')+'" style="'+(window.innerHeight<650?'top:1px;':'')+'" role="button" tabindex="0" data-intent="'+it.kind+'" data-glossary="intent-'+it.kind+'" aria-label="查看意图：'+E.escape(E.intentText(e,run))+'">'+E.intentText(e,run)+'</div><div class="portrait">'+img(portraitOf(e.id))+'</div><div class="entity-name"><button class="keyword keyword-link" data-glossary="enemy:'+e.id+'">'+E.escape(e.name)+'</button>'+(e.phase===2?' · 二相':'')+(modifier?' <span class="status-badge" role="button" tabindex="0" data-glossary="variant:'+e.variant+'" title="'+E.escape(modifier.summary)+'">'+E.escape(modifier.name)+'</span>':'')+' <span class="block-count" role="button" tabindex="0" data-glossary="block" title="格挡：抵消攻击；灼烧会先削格挡">⬡ '+e.block+'</span></div><div class="hp-track hp-bar"><i style="width:'+Math.max(0,e.hp/e.maxHp*100)+'%"></i><span>'+Math.ceil(e.hp)+' / '+e.maxHp+'</span></div><div class="statuses status-row">'+statuses(e.status)+'</div></section>';}).join('');
  const shell='<main class="combat scene act'+run.act+(run.current.type==='boss'?' boss-battle':run.current.type==='elite'?' elite-battle':'')+(run.hp<run.maxHp*.25?' low-health':'')+'"><div class="combat-ambient"></div><div class="scene-layer far">'+img('scenes/battle'+run.act+'-far')+'</div><div class="scene-layer middle">'+img('scenes/battle'+run.act+'-middle')+'</div><div class="scene-layer near">'+img('scenes/battle'+run.act+'-near')+'</div>';
  const parts={
   '.topbar':top(),
   '.battle-caption':'<div class="battle-caption"><span class="eyebrow">ACT 0'+run.act+' / '+actName(run)+(run.current.type==='boss'?' · 塔主现身':run.current.type==='elite'?' · 精英试炼':'')+'</span>'+(run.current.type==='boss'&&b.enemies.some(e=>e.hp>0&&e.phase===2)?'<span class="boss-phase" role="button" tabindex="0" data-glossary="phase" title="查看塔主二相规则">'+E.enemies[b.enemies.find(e=>e.hp>0).id].phaseText+'</span>':'')+'<b>第 '+b.turn+' 回合</b>'+button('战报','log','text-button')+'</div>',
   '.battle-relics':relics,
   '.battlefield':'<div class="battlefield"><section class="hero combatant" data-entity="hero"><div class="portrait">'+img('portraits/'+run.char)+'</div><div class="entity-name">'+E.characters[run.char].name+' <span class="block-count" role="button" tabindex="0" data-glossary="block" title="格挡说明">⬡ '+b.block+'</span></div><div class="hp-track hp-bar"><i style="width:'+run.hp/run.maxHp*100+'%"></i><span>'+Math.ceil(run.hp)+' / '+run.maxHp+'</span></div><div class="statuses status-row">'+statuses(b.status)+'</div></section><div class="enemy-line">'+enemyHTML+'</div></div>',
   '.battle-hint':'<div class="battle-hint '+(run.stats.battles===0?'tutorial-hint':'')+'">'+battleHint(b,selectedCard)+'</div>',
   '.hand-zone':'<section class="hand-zone"><aside class="resources"><div class="energy-orb">'+b.energy+'<small>能量 / 3</small></div><div class="ember-count" role="button" tabindex="0" data-glossary="ember" title="点击查看余烬规则">♨ '+b.ember+'<small>余烬 / 12</small></div>'+button('抽 '+b.draw.length+' / 弃 '+b.discard.length,'piles','pile-btn')+'</aside><div class="hand" role="list" aria-label="手牌">'+b.hand.map(c=>cardHTML(c,false)).join('')+'</div><aside class="combat-actions">'+button('出牌 →','play','play-button',!selected)+button('燃掉选中牌 +1♨','burn','burn-button',!selected)+button(b.empower?(b.empower==='rekindle'?'✓ 回燃 · 更换':'✓ 烈燃 · 更换'):'烬化 · 2♨','empower',b.empower?'active':'',b.ember<2)+button('绝式 · 6♨','ultimate','ult',b.ember<6)+button('结束回合 ↵','end','end-button')+'</aside></section>'
  };
  paintBattle(b,shell,parts,hintCompact);
  if(run.tutorial&&run.tutorial.active)tutorialOverlay();
  if(hintCompact){
   const hint=$('.battle-hint');if(hint){hint.style.minHeight='20px';hint.style.padding='1px 6px';}
   document.querySelectorAll('.status-row').forEach(row=>{row.style.flexWrap='nowrap';row.style.overflowX='auto';row.style.overflowY='hidden';row.style.justifyContent='safe center';row.style.maxWidth='100%';row.style.scrollbarWidth='none';row.setAttribute('aria-label','战斗状态，可横向滑动查看');});
  }
 }
 function routeLine(node,prev){
  const x=node.type==='boss'?150:50+100*node.lane,y=50+100*prev.lane;
  const origin=prev.row===run.floor&&prev.lane===run.lane;
  const state=origin&&E.canVisit(run,node)?'next':prev.done&&node.done?'taken':'branch';
  const curve='M'+x+' 22 C'+x+' 66 '+y+' 58 '+y+' 102';
  const id='trail-'+node.row+'-'+x+'-'+y;
  const track='<path id="'+id+'" data-route="'+state+'" d="'+curve+'"/>';
  if(state==='branch')return track;
  // The bevel and the arrow are decorative siblings. Only the original path receives FX.
  const arrow=x===y?'':'<polygon points="0,-6 5,5 0,3 -5,5" transform="translate('+((x+y)/2)+' 62) rotate('+(x>y?68:-68)+')"/>';
  return '<g class="route-'+state+'"><use class="route-bed" href="#'+id+'"/>'+track+arrow+'</g>';
 }
 function map(){E.audio.scene('map');$('#app').innerHTML=top()+'<main class="map-screen scene act'+run.act+'"><aside class="map-copy"><p class="eyebrow">ACT 0'+run.act+' / '+(run.act===1?'THE ASHEN CROSSING':'THE FORGOTTEN COURT')+'</p><h1>'+actName(run)+'</h1><div class="elevation" aria-hidden="true">'+run.map.map((_,i)=>'<i class="'+(i<=run.floor?'passed':i===run.floor+1?'ahead':'')+'"></i>').join('')+'</div><p>塔以记忆为薪。<br>每走一步，长夜便短一寸。</p><div class="map-key">'+Object.keys(icons).map(k=>'<span>'+icons[k]+' '+names[k]+'</span>').join('')+'</div><small class="muted">亮起的节点可进入；<br>连线通向相邻路线。</small></aside><div class="map-scroll"><div class="route-map">'+run.map.slice().reverse().map(row=>'<div class="map-row" data-row="'+row[0].row+'">'+(row[0].row>0?'<svg class="map-connections" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">'+row.flatMap(n=>run.map[n.row-1].filter(p=>n.type==='boss'||Math.abs(n.lane-p.lane)<=1).map(p=>routeLine(n,p))).join('')+'</svg>':'')+row.map(n=>'<button class="map-node '+n.type+(n.done?' done':'')+(E.canVisit(run,n)?' reachable':'')+'" data-action="node:'+n.id+'" '+(E.canVisit(run,n)?'':'disabled')+' aria-label="第'+(n.row+1)+'层 '+names[n.type]+(n.variant&&E.eliteModifiers&&E.eliteModifiers[n.variant]?' · '+E.eliteModifiers[n.variant].name+'：'+E.escape(E.eliteModifiers[n.variant].summary):'')+'" title="'+(n.variant&&E.eliteModifiers&&E.eliteModifiers[n.variant]?E.escape(E.eliteModifiers[n.variant].summary):names[n.type])+'"><span>'+icons[n.type]+'</span><small>'+names[n.type]+(n.variant&&E.eliteModifiers&&E.eliteModifiers[n.variant]?'·'+E.eliteModifiers[n.variant].name:'')+'</small></button>').join('')+'<label>'+String(row[0].row+1).padStart(2,'0')+'</label></div>').join('')+'</div></div><aside class="map-note"><span class="seal">向上<br>向火</span><p>有些记忆<br>适合珍藏<br><br>有些<br>适合燃烧</p></aside></main>';const el=$('[data-row="'+Math.min(run.floor+1,E.ACT_ROWS-1)+'"]');if(el)el.scrollIntoView({block:'center'});}
 function synergyHint(id){
  const d=E.cards[id],deck=run.deck.filter(c=>d.neutral?E.cards[c.id].neutral:!E.cards[c.id].neutral&&E.cards[c.id].arch===d.arch),effects=E.getCard({id}).effects;
  const signature=d.neutral?'无色牌可加入任一构筑，为牌组补足通用手段。':{ember:'灼烧爆发、燃牌余烬与烬化互相增幅',poison:'中毒持续叠层，配合毒伤与易伤扩大收益',guard:'格挡、敏捷与反伤组成稳守反击'}[d.arch];
  const specials=effects.map(e=>e.kind);let note=signature;
  if(!d.neutral&&d.arch==='ember'&&specials.includes('burn'))note='灼烧会在敌人行动后爆发；余烬可烬化这次施加。';
  if(!d.neutral&&d.arch==='poison'&&specials.some(k=>['poison','poisonDouble','venom','toxicstrike'].includes(k)))note='中毒每次行动前结算并稳定衰减，尽早叠层可多次生效。';
  if(!d.neutral&&d.arch==='guard'&&specials.includes('block'))note='格挡可顶住预告攻击；余量还能配合反伤与格挡转伤。';
  const label=archName(d),tag=d.neutral?'无色牌':label+'流派';
  return '<div class="reward-synergy"><span class="archetype-tag" style="display:inline-block;border:1px solid #ba8057;padding:3px 7px;color:#e9b584;font-size:10px;letter-spacing:1px">'+tag+'</span><p style="font-size:11px;line-height:1.45;margin-top:5px">牌组已有 '+deck.length+' 张'+(d.neutral?'无色牌':label+'牌')+'。'+note+'</p></div>';
 }
 function reward(){const rw=run.reward;$('#app').innerHTML=top()+'<main class="reward-screen scene"><p class="eyebrow">A MEMORY REMAINS</p><h1>拾得一缕余温</h1><p class="muted">+'+rw.gold+' 金铢'+(rw.relic?' · <span class="spoils" data-stock="'+E.escape(rw.relic)+'">获得遗物「'+E.relics[rw.relic].name+'」</span>':'')+' · 选择一张记忆，或轻装上路。</p><div class="reward-cards">'+rw.cards.map(id=>'<div class="reward-choice">'+cardHTML({id,up:false},true)+synergyHint(id)+button('收下这段记忆','reward:'+id,'outline')+'</div>').join('')+'</div>'+button('跳过，继续前行 →','reward:skip','text-button')+'</main>';}

 function nodeScreen(){const type=run.phase;let title={rest:'火旁小憩',shop:'长夜烬市',event:'借来的记忆',chest:'无人认领的灯匣'}[type],copy='微弱的灯火下，时间暂且停住。',opts='';
  if(type==='rest')opts=button('歇息 · 回复 '+Math.min(run.maxHp-run.hp,Math.ceil(run.maxHp*.3))+' 生命','rest:heal','choice')+button('淬炼 · 升级一张牌','rest:upgrade','choice',run.deck.every(c=>c.up))+button('分支淬炼 · 选择一张牌','rest:temper','choice',run.deck.every(c=>!!c.temper));
  if(type==='event'){const ev=E.boonEvent&&E.boonEvent(run)||E.events.find(e=>e.id===run.event);if(ev){title=ev.name;copy=ev.text;opts=ev.choices.map((c,i)=>button('<b>'+c.name+'</b><small>'+c.desc+'</small>','event:'+i,'choice',c.cost&&run.gold<c.cost)).join('');}}
  if(type==='chest')opts=button('<span>开启灯匣 · '+(run.chest?'<span class="spoils" data-stock="'+E.escape(run.chest)+'">'+E.relics[run.chest].name+'</span> / ':'')+'+25金铢</span>','chest','choice')+(run.chest?'<article class="chest-find" data-stock="'+E.escape(run.chest)+'"><b>'+E.escape(E.relics[run.chest].name)+'</b><p>'+E.escape(E.relics[run.chest].desc)+'</p></article>':'');
  if(type==='shop'){const s=run.shop;opts='<div class="shop-items">'+s.cards.map((c,i)=>'<article>'+cardHTML({id:c.id},true)+button(c.sold?'已售出':'收下 · '+c.cost+' 金铢','buy:cards:'+i,'outline',c.sold||run.gold<c.cost)+'</article>').join('')+'</div><div class="shop-relics">'+s.relics.map((r,i)=>button('<b data-stock="'+E.escape(r.id)+'"><i aria-hidden="true">'+E.relics[r.id].icon+'</i> '+E.relics[r.id].name+'</b><small>'+E.relics[r.id].desc+'</small>'+ (r.sold?'已售出':r.cost+'金铢'),'buy:relics:'+i,'choice',r.sold||run.gold<r.cost)).join('')+'</div>'+button(s.removed?'本店已删牌':'忘却 · 移除一张牌 / '+E.removeCost(run)+'金铢','remove','outline',s.removed||run.gold<E.removeCost(run)||run.deck.length<=5);}
  $('#app').innerHTML=top()+'<main class="node-screen scene '+(type==='shop'?'shop-screen':'')+'" data-act="'+String(run.act)+'" data-plate="'+(type==='event'?E.escape(run.event||'event'):type)+'"><div class="node-illustration">'+img(type==='event'?eventPlate(run.event):'scenes/'+(type==='rest'?'rest':type==='shop'?'shop':'event'))+(type==='chest'&&run.chest?'<i class="chest-emblem" aria-hidden="true" data-stock="'+E.escape(run.chest)+'"></i>':'')+'</div><section><div class="node-scroll"><p class="eyebrow">'+names[type]+' / A QUIET MOMENT</p><h1>'+title+'</h1><p>'+copy+'</p><div class="node-options">'+opts+'</div></div><div class="node-footer">'+button('继续旅程 →','leave','outline')+'</div></section></main>';
 }
 function interlude(){E.audio.scene('menu');$('#app').innerHTML='<main class="result scene interlude"><div class="seal">旧忆<br>如潮</div><p class="eyebrow">ACT II / THE FORGOTTEN COURT</p><h1>灯火越过渡口，名字却留在岸边。</h1><p class="muted">第一幕塔主已败。回复12生命。<br>忘川天阙里，织母正替你缝补一场长梦。</p>'+button('向第二幕 · 忘川天阙 →','nextact','primary')+button('查看牌组','deck','text-button')+fullscreenButton()+'</main>';}
 function result(){
  const win=run.phase==='won',gain=E.settle(run,meta),recap=E.buildRecap(run),weekly=run.challenge&&run.challenge.type==='weekly'&&meta.weeklyRecords.find(x=>x.weekKey===run.challenge.weekKey);
  $('#app').innerHTML='<main class="result scene '+(win?'result-victory':'result-defeat')+'"><div class="seal">'+(win?'黎明<br>已至':'灯灭<br>火存')+'</div><p class="eyebrow">'+(win?'DAWN REMEMBERS YOU':'EVERY END IS AN EMBER')+'</p><h1>'+(win?'长夜，终于有了尽头。':'你留下的火，会被记住。')+'</h1><p class="muted">'+(win?'你走出了记忆筑成的塔。':'此行止于第 '+run.act+' 幕 · 第 '+(run.floor+1)+' 层。'+(run.deathCause?' / '+E.escape(run.deathCause):''))+' · 种子 '+run.seed+' · '+(run.difficulty?'进阶 '+run.difficulty:'普通')+'</p>'+(weekly?'<p class="muted">本周燃痕 · '+weekly.attempts+' 次尝试 · '+weekly.wins+' 场胜利 · 最远第 '+weekly.bestAct+' 幕 '+weekly.bestFloor+' 层</p>':'')+'<p class="journey-line">'+img('portraits/'+run.char,'journey-hero')+E.escape(E.characters[run.char].name)+'　·　'+run.stats.battles+' 场战斗　·　'+run.deck.length+' 张牌　·　'+run.relics.length+' 件遗物</p><div class="result-stats">'+stat('击破',run.stats.kills)+stat('燃牌',run.stats.burns)+stat('回燃',recap.rekindles)+stat('转化',recap.conversions)+stat('回炼回合',recap.fuelledTurns,'cycle-fuel')+stat('脉环',run.stats.pulseLoops||0,'cycle-pulse')+stat('脉回',run.stats.pulseReturns||0,'cycle-return')+stat('灰晶','+'+(gain||run.settlementGain||0))+'</div><p class="muted">'+recapLine(recap)+'</p><div class="settings-actions">'+button('构筑复盘','recap:run','outline')+button('同种子再挑战','replay:run','primary')+(weekly?button('本周燃痕','weekly','outline'):'')+button('新的旅程','select','outline')+button('复制种子','share','outline')+button('藏火阁','unlocks','outline')+button('主菜单','menu','text-button')+fullscreenButton()+'</div></main>';
 }
 function recapLine(recap){if(!recap||!recap.counts)return '旧版战绩未记录构筑复盘；仍可用原种子再挑战。';const lines=['ember','poison','guard','neutral'].map(id=>(id==='neutral'?'无色':archNames[id])+' '+(Number(recap.counts[id])||0));const vows=(recap.boons||[]).map(id=>E.boons&&E.boons[id]?E.boons[id].name:id);const links=(recap.links||[]).map(id=>{const x=(E.relicSynergies||[]).find(y=>y.id===id);return x?x.name:id;});if(vows.length)lines.push('立约 '+vows.join('、'));if(links.length)lines.push('联动 '+links.join('、'));if(recap.pulseReturns)lines.push('脉回 '+recap.pulseReturns+' 次');return lines.join(' · ');}
 function showRecap(index){
  const entry=index==='run'?{char:run.char,seed:run.seed,difficulty:run.difficulty,recap:E.buildRecap(run)}:meta.history[Number(index)];if(!entry)return;
  const recap=entry.recap,keyCards=recap&&Array.isArray(recap.keyCards)?recap.keyCards.filter(c=>E.cards[c.id]):[],relics=recap&&Array.isArray(recap.relics)?recap.relics.filter(id=>E.relics[id]):[],tags=recap&&Array.isArray(recap.tags)?recap.tags:[];
  const stats=recap?'<p>燃牌 '+(Number(recap.burns)||0)+' 次 · 烈燃 '+(Number(recap.empowers)||0)+' 次 · 回燃 '+(Number(recap.rekindles)||0)+' 次 · 回收 '+(Number(recap.recovered)||0)+' 张</p>':'';
  const note=!recap?'这份旧记录没有详细牌组数据。':recap.burns>0&&!recap.recovered?'下次尝试：在核心牌需要继续循环时，留2余烬回燃；在危险回合则用烈燃扩大格挡或争取击杀。':recap.rekindles>recap.empowers?'下次尝试：回收让牌组持续运转；若敌人即将强化，可把2余烬改投烈燃，提前结束战斗。':'下次尝试：比较烈燃的即时收益、回燃的后续抽牌与6余烬绝式，先读精英变化再选择燃牌时机。';
  modal('构筑复盘 · '+E.characters[entry.char].name,'<div class="glossary-body"><article class="glossary-entry"><b>留下的牌组</b><p>'+recapLine(recap)+'</p>'+stats+'<p>关键记忆：'+(keyCards.length?keyCards.map(c=>E.escape(E.cards[c.id].name)+' ×'+c.count+(c.upgraded?'（升级'+c.upgraded+'）':'')+(c.tempered?'（淬炼'+c.tempered+'）':'')).join('、'):'未记录')+'</p><p>遗物：'+(relics.length?relics.map(id=>E.escape(E.relics[id].name)).join('、'):'未记录')+'</p><p>协同线索：'+(tags.length?tags.map(t=>'<span class="archetype-tag">'+E.escape(t.name)+' ×'+(Number(t.count)||0)+'</span>').join(' '):'未记录')+'</p></article><article class="glossary-entry"><b>把这一局带入下一局</b><p>'+note+'</p><p class="muted">同种子会沿用角色与难度；先进入选人页，再决定何时开始。</p></article><div class="settings-actions">'+button('以此种子再挑战','replay:'+index,'primary')+button('复制种子','historyShare:'+entry.seed,'outline')+'</div></div>');
 }

 function modal(title,html){$('#overlay').innerHTML='<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="'+E.escape(title)+'"><header><h2>'+title+'</h2>'+fullscreenButton()+button('关闭 ×','close','text-button')+'</header>'+html+'</section></div>';}
 function close(){if($('#overlay'))$('#overlay').innerHTML='';}
 function inspect(c,footer=''){const d=E.getCard(c),options=E.temperOptions[d.arch]||[],branch=options.find(x=>x.id===c.temper);modal(d.name+(c.up?'⁺':'')+' · '+d.cost+'能量','<div class="card-inspection">'+cardHTML(c,true)+'<section><p>'+d.type+' · '+d.rarity+' · '+archName(d)+'</p><h3>当前</h3><p>'+linkedText(E.cardText(c))+'</p><h3>'+(c.up?'升级前':'升级后')+'</h3><p>'+linkedText(E.cardText({id:c.id,up:!c.up,temper:c.temper}))+'</p>'+(branch?'<p class="muted">分支淬炼：'+branch.name+' · '+branch.hint+'</p>':'')+'<p class="muted">燃掉：获得1余烬，本场移除；回燃可送回弃牌，战斗结束后回到牌组。</p></section></div>'+footer);}
 function showDeck(mode){
  const deck=run.deck.filter(c=>mode!=='temper'||!c.temper);
  const title=mode==='upgrade'?'淬炼记忆 · 选择一张升级':mode==='remove'?'忘却记忆 · 选择一张移除':mode==='temper'?'分支淬炼 · 选择记忆': '你的记忆 · '+run.deck.length+' 张';
  modal(title,'<div class="deck-grid">'+deck.map(c=>{let extra='';if(mode==='upgrade'&&!c.up)extra='<p class="upgrade-preview">升级后：'+linkedText(E.cardText({id:c.id,up:true,temper:c.temper}))+'</p>'+button('升级此牌','upgrade:'+c.uid,'outline');else if(mode==='remove')extra=button('忘却此牌 · '+E.removeCost(run)+'金铢','removecard:'+c.uid,'outline');else if(mode==='temper')extra='<div class="temper-branches">'+E.temperOptions[E.cards[c.id].arch].map(o=>button('<b>'+o.name+'</b><small>'+o.hint+'</small>','temper:'+c.uid+':'+o.id,'choice')).join('')+'</div>';return '<div class="temper-card">'+cardHTML(c,true)+extra+'</div>';}).join('')+'</div>');
 }
 function unlocks(){modal('藏火阁 · '+meta.shards+' 灰晶','<p>把每次远行留下的火，交给下一位守夜人。传承在新旅程生效。</p><div class="unlock-grid">'+E.unlocks.map(u=>'<article class="relic-entry"><b>'+u.name+'</b><p>'+u.desc+'</p>'+button(meta.unlocks.includes(u.id)?'已传承':u.cost+' 灰晶 · 解锁','unlock:'+u.id,'outline',meta.unlocks.includes(u.id)||meta.shards<u.cost)+'</article>').join('')+'</div>');}
 const ACHIEVEMENTS=[
  {id:'first_journey',name:'初入长夜',desc:'完成一场旅程。',test:m=>m.runs>=1},
  {id:'first_clear',name:'灯火越塔',desc:'首次通关两幕旅程。',test:m=>m.wins>=1},
  {id:'three_clears',name:'旧路重行',desc:'累计通关三次。',test:m=>m.wins>=3},
  {id:'burn_1',name:'舍忆为火',desc:'燃掉第一张牌。',test:(m,r)=>m.totalBurns+(r&&!r.settled?r.stats.burns:0)>=1},
  {id:'burn_10',name:'熟练添薪',desc:'累计燃掉10张牌。',test:(m,r)=>m.totalBurns+(r&&!r.settled?r.stats.burns:0)>=10},
  {id:'burn_50',name:'余烬不绝',desc:'累计燃掉50张牌。',test:(m,r)=>m.totalBurns+(r&&!r.settled?r.stats.burns:0)>=50},
  {id:'damage_500',name:'百战余火',desc:'累计造成500点伤害。',test:(m,r)=>m.totalDamage+(r&&!r.settled?r.stats.damage:0)>=500},
  {id:'damage_2000',name:'焚尽长夜',desc:'累计造成2000点伤害。',test:(m,r)=>m.totalDamage+(r&&!r.settled?r.stats.damage:0)>=2000},
  {id:'kills_10',name:'初试锋芒',desc:'累计击败10名敌人。',test:(m,r)=>m.totalKills+(r&&!r.settled?r.stats.kills:0)>=10},
  {id:'kills_50',name:'百敌灯下',desc:'累计击败50名敌人。',test:(m,r)=>m.totalKills+(r&&!r.settled?r.stats.kills:0)>=50},
  {id:'poison_kill',name:'青毒收灯',desc:'用中毒击败一名敌人。',test:(m,r)=>m.poisonKills+(r&&!r.settled?r.stats.poisonKills:0)>=1},
  {id:'no_damage_boss',name:'无伤破主',desc:'无伤击败一位塔主。',test:(m,r)=>m.noDamageBossClears+(r&&!r.settled?r.noDamageBossClears||0:0)>=1},
  {id:'temper_5',name:'满炉淬记',desc:'一副牌组中淬炼至少5张牌。',test:(m,r)=>Math.max(m.maxTempered,r&&!r.settled?r.deck.filter(c=>c.temper).length:0)>=5},
  {id:'relics_8',name:'灯匣满载',desc:'一场旅程中收集8件遗物。',test:(m,r)=>Math.max(m.maxRelics,r&&!r.settled?r.relics.length:0)>=8},
  {id:'act_two',name:'忘川来客',desc:'抵达第二幕。',test:(m,r)=>m.maxAct>=2||!!(r&&!r.settled&&r.act>=2)},
  {id:'warden_clear',name:'守烬之誓',desc:'使用沈烬通关。',test:m=>(m.characterClears.warden||0)>=1},
  {id:'herbalist_clear',name:'青枝渡夜',desc:'使用苏蘅通关。',test:m=>(m.characterClears.herbalist||0)>=1},
  {id:'lamplighter_clear',name:'长明灯匠',desc:'使用灯匠·阿烛通关。',test:m=>(m.characterClears.lamplighter||0)>=1},
  {id:'ascension_1',name:'进阶 I',desc:'以进阶难度1通关。',test:m=>m.ascensionClears.includes(1)},
  {id:'ascension_2',name:'进阶 II',desc:'以进阶难度2通关。',test:m=>m.ascensionClears.includes(2)},
  {id:'ascension_3',name:'进阶 III',desc:'以进阶难度3通关。',test:m=>m.ascensionClears.includes(3)},
  {id:'ascension_4',name:'进阶 IV',desc:'以进阶难度4通关。',test:m=>m.ascensionClears.includes(4)},
  {id:'ascension_5',name:'进阶 V',desc:'以进阶难度5通关。',test:m=>m.ascensionClears.includes(5)},
  {id:'long_journey',name:'漫漫守夜',desc:'在40回合以上的旅程中通关。',test:m=>m.longestWinningTurns>=40},
  {id:'seeded_journey',name:'同火相认',desc:'完成一场带有可分享种子的旅程。',test:m=>m.seededRuns>=1}
 ];
 function updateAchievements(r){
  let changed=false;for(const achievement of ACHIEVEMENTS){if(!meta.achievements.includes(achievement.id)&&achievement.test(meta,r)){meta.achievements.push(achievement.id);achievementToastQueue.push(achievement.name);changed=true;}}
  if(changed){E.store.set('meta',meta);showAchievementToast();}
 }
 function achievements(){view='achievements';close();updateAchievements(run);const unlocked=new Set(meta.achievements);
  $('#app').innerHTML='<main class="result scene honours" style="justify-content:flex-start;overflow:auto;padding:12px 18px 18px;gap:7px"><header style="width:min(900px,96%);display:flex;align-items:center;gap:14px">'+button('← 返回','menu','text-button')+fullscreenButton()+'<div style="text-align:left"><p class="eyebrow">MEMORIES KEPT</p><h1 style="font-size:26px;letter-spacing:2px">成就 · '+unlocked.size+' / '+ACHIEVEMENTS.length+'</h1></div><progress aria-label="成就进度" max="'+ACHIEVEMENTS.length+'" value="'+unlocked.size+'"></progress></header>'+kilnTrail()+'<div class="unlock-grid" style="width:min(900px,96%);max-height:67vh;overflow:auto;grid-template-columns:'+(innerWidth<700?'1fr 1fr':'repeat(3,minmax(0,1fr))')+';align-content:start">'+ACHIEVEMENTS.map((a,i)=>'<article data-medal="'+a.id+'" class="relic-entry'+(unlocked.has(a.id)?'':' is-locked')+'" data-locked="'+!unlocked.has(a.id)+'" style="padding:8px 10px;opacity:'+(unlocked.has(a.id)?'1':'.48')+'"><b>'+String(i+1).padStart(2,'0')+' · '+(unlocked.has(a.id)?'✦ ':'◇ ')+a.name+'</b><p style="font-size:10px;line-height:1.45;margin-top:3px">'+a.desc+'</p></article>').join('')+'</div></main>';
 }
 function durationText(seconds){const n=Math.max(0,Number(seconds)||0);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
 function history(){view='history';close();const rows=meta.history.map((h,index)=>{const char=E.characters[h.char],date=h.when?new Date(h.when).toLocaleDateString('zh-CN'):'旅程记录';return '<article class="relic-entry" style="padding:8px 12px"><b>'+(h.result==='won'?'✦ 通关':'◇ 止步')+' · '+(char?char.name:h.char)+' · '+E.escape(h.archetype||'旧版构筑')+' · '+(h.difficulty?'进阶 '+h.difficulty:'普通')+'</b><p style="font-size:10px;line-height:1.5;margin-top:3px">'+date+' · 第'+h.act+'幕 · 第'+h.floor+'层 · '+durationText(h.time)+' · 种子 '+h.seed+'</p><p class="muted">'+recapLine(h.recap)+'</p><div class="settings-actions">'+button('构筑复盘','recap:'+index,'outline')+button('同种子再挑战','replay:'+index,'outline')+button('复制种子 #'+h.seed,'historyShare:'+h.seed,'text-button')+'</div></article>';}).join('');
  $('#app').innerHTML='<main class="result scene" style="justify-content:flex-start;overflow:auto;padding:12px 18px 18px;gap:7px"><header style="width:min(900px,96%);display:flex;align-items:center;gap:14px">'+button('← 返回','menu','text-button')+fullscreenButton()+'<div style="text-align:left"><p class="eyebrow">THE LAST 20 JOURNEYS</p><h1 style="font-size:26px;letter-spacing:2px">战绩 · '+meta.history.length+' / 20</h1></div></header><div class="unlock-grid" style="width:min(900px,96%);max-height:70vh;overflow:auto;grid-template-columns:1fr;align-content:start">'+(rows||'<article class="relic-entry"><b>还没有旅程记录</b><p>完成旅程后，构筑、关键记忆、燃牌分支与种子会留在这里；查看复盘即可再次挑战。</p></article>')+'</div></main>';
 }

 function shareSeed(value){const seed=E.seedValue(value,Date.now()),text=String(seed),fallback=()=>modal('分享种子','<p>将这个数字输入新旅程，即可复现同一条路线：</p><input aria-label="旅程种子" readonly value="'+text+'" style="width:100%;padding:10px;font-size:18px">'+button('关闭','close','outline'));
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(()=>toast('种子已复制：'+text),fallback);return;}
  const field=document.createElement('textarea');field.value=text;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();let copied=false;try{copied=document.execCommand('copy');}catch(e){}field.remove();if(copied)toast('种子已复制：'+text);else fallback();
 }
 let toastTimer=null,achievementToastTimer=null,achievementToastQueue=[];function toast(t){const el=$('#toast');clearTimeout(toastTimer);el.textContent=t;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),2500);}
 function showAchievementToast(){if(achievementToastTimer||!achievementToastQueue.length)return;const show=()=>{const name=achievementToastQueue.shift();if(!name){achievementToastTimer=null;return;}toast('成就达成 · '+name);achievementToastTimer=setTimeout(show,2700);};show();}
 function render(){if(!run){menu();return;}view='run';close();if(run.phase==='battle'){ensureTutorial();battle();}else if(run.phase==='map')map();else if(run.phase==='reward')reward();else if(run.phase==='interlude')interlude();else if(['won','lost'].includes(run.phase))result();else nodeScreen();E.save(run);updateAchievements(run);if(E.fx)E.fx.afterRender(run);}
 function action(a){
  if(isPortrait())return;
  if(view==='select'&&$('#run-seed'))seedDraft=$('#run-seed').value;
  const parts=a.split(':'),key=parts[0],val=parts[1],commit=['start','weeklyStart','node','reward','nextact','leave','rest','upgrade','temper','event','buy','remove','removecard','chest','play','burn','empower','empowerMode','ultimate','end'].includes(key),now=Date.now();
  if(commit&&a===lastCommitAction&&now-lastCommitAt<220)return;if(commit){lastCommitAction=a;lastCommitAt=now;}E.audio.start();
  if(key==='close'){close();if(run&&run.phase==='battle'&&run.tutorial&&run.tutorial.active)render();else if(view==='select')character();return;}
  if(key==='menu'){menu();return;}if(key==='select'){character();return;}if(key==='character'){characterId=val;character();return;}
  if(key==='difficulty'){if(meta.unlockedAscension<1){difficulty=0;toast('以普通难度通关后解锁进阶 I');}else difficulty=difficulty>=meta.unlockedAscension?0:difficulty+1;meta.selectedAscension=difficulty;E.store.set('meta',meta);character();return;}
  if(key==='continue'){render();return;}if(key==='weekly'){weekly();return;}
  if(key==='start'){if(!characterUnlocked(val)){unlocks();return;}const seed=E.seedValue($('#run-seed')?$('#run-seed').value:seedDraft,Date.now());meta.selectedAscension=difficulty;E.store.set('meta',meta);run=E.newRun(val,seed,meta.unlocks,difficulty);selected=null;render();return;}
  if(key==='weeklyStart'){if(!characterUnlocked(val)){unlocks();return;}const weekKey=E.weekKey(),seed=E.weeklySeed(weekKey);difficulty=0;meta.selectedAscension=0;E.store.set('meta',meta);run=E.newRun(val,seed,meta.unlocks,0,{type:'weekly',weekKey});selected=null;render();return;}
  if(key==='achievements'){achievements();return;}if(key==='history'){history();return;}
  if(key==='recap'){showRecap(val);return;}
  if(key==='replay'){const entry=val==='run'?run:meta.history[Number(val)];if(entry&&E.characters[entry.char]){characterId=entry.char;difficulty=Math.max(0,Math.min(meta.unlockedAscension,Number(entry.difficulty)||0));seedDraft=String(entry.seed>>>0);character();}return;}
  if(key==='share'||key==='historyShare'){shareSeed(val===undefined?(run&&run.seed):val);return;}
  if(key==='audio'){E.audio.toggle();syncAudioControls();return;}
  if(key==='fullscreen'){const settings=E.store.get('settings',{})||{};settings.autoFullscreen=settings.autoFullscreen===false;E.store.set('settings',settings);if(settings.autoFullscreen)enterFullscreen();else exitFullscreen();showSettings();return;}
  if(key==='fullscreenToggle'){if(document.fullscreenElement)exitFullscreen();else enterFullscreen();return;}
  if(key==='help'){modal('玩法手札','<div class="help-copy"><p>每回合获得3能量并抽5张牌。点手牌后点敌人出攻击；技能牌可以直接点「出牌」。敌人意图会预告下一步行动，点击意图、状态图标或战斗遗物可查规则。</p><p>燃掉一张手牌，获得1余烬；它本场移出牌堆，战后回归。2余烬烬化可选「烈燃」加倍下一张牌的伤害、格挡、灼烧与中毒，或选「回燃」正常出牌、取回最近一张已燃牌到弃牌并抽1张（每回合一次）。6余烬释放角色绝式。燃关键牌换眼前爆发，还是留余烬回收它，会影响本场后续循环。</p><p>中毒：目标行动前按层数伤害并减1层，无视格挡。灼烧：敌人行动后爆发；你身上的灼烧在自己回合结束结算。每层2点，先削格挡并清空。敌人意图、牌面关键词都可点击查看说明。</p><p>歇脚点可回复、升级，或为一张未淬炼牌选择强化分支。奖励牌会标出流派标签与牌组协同。</p><p>本周燃痕使用UTC周一轮换的固定种子，选择已解锁角色即可重玩；尝试次数、胜场与最佳层数保存在本机。</p><p>两幕各12层。牌组、地图、遗物与旅程都会自动保存。电脑按空格结束回合，Esc关闭说明。</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'+button('打开状态图鉴','glossary','outline')+button('重看新手引导','tutorialReplay','outline')+button('本周燃痕','weekly','outline')+'</div></div>');return;}
  if(key==='glossary'){showGlossary(null,val);return;}
  if(key==='tutorialReplay'){if(run&&run.phase==='battle'&&run.battle.turn===1&&run.battle.played===0&&run.battle.burnsThisTurn===0){run.tutorial={active:true,step:0,fresh:true,prepared:false,bonusGranted:false};render();}else{meta.tutorialReplay=true;E.store.set('meta',meta);modal('引导已安排','<p>下一场战斗会从读意图开始播放新手引导。当前旅程和牌组保持不变。</p>'+button('打开状态图鉴','glossary','outline'));}return;}
  if(key==='tutorialStep'&&run&&run.tutorial&&run.tutorial.active){if(run.tutorial.step===0)recordTutorial('intent');else if(run.tutorial.step>=5){run.tutorial.active=false;meta.tutorialSeen=true;E.store.set('meta',meta);}else run.tutorial.step++;render();return;}
  if(key==='tutorialSkip'&&run&&run.tutorial){run.tutorial.active=false;meta.tutorialSeen=true;E.store.set('meta',meta);E.save(run);render();return;}
  if(key==='credits'){modal('制作与致谢','<p>《烬塔 EMBER SPIRE》原创卡牌构筑冒险。游戏文案、规则、SVG框架、AI辅助厚涂插画、合成乐曲均为本项目创作。</p><p>动画：GSAP 3.15.1 · Webflow Standard No Charge License。粒子：tsParticles 4.6.0 · MIT。音频：原生 Web Audio（本地保留 Tone.js 15.1.22 · MIT）。完整来源与许可见 vendor/LICENSES.md。</p><p>本地离线运行；未引用参考游戏代码、素材或文本。</p>');return;}
  if(key==='unlocks'){unlocks();return;}if(key==='unlock'){const u=E.unlocks.find(u=>u.id===val);if(u&&!meta.unlocks.includes(val)&&meta.shards>=u.cost){meta.shards-=u.cost;meta.unlocks.push(val);E.store.set('meta',meta);E.audio.sfx('upgrade');toast('传承已点亮：'+u.name);}unlocks();return;}
  if(!run)return;
  if(key==='deck'){showDeck();return;}
  if(key==='relics'){modal('随身遗物',run.relics.map(id=>'<button class="relic-entry" data-glossary="relic:'+id+'"><b>'+E.relics[id].icon+' '+E.relics[id].name+'</b><p>'+E.relics[id].desc+'</p></button>').join(''));return;}
  if(key==='pause'){showSettings();return;}
  if(key==='route'){modal('前方的路','<div class="mini-map">'+run.map.slice().reverse().map(row=>'<p><b>'+String(row[0].row+1).padStart(2,'0')+'</b> '+row.map(n=>icons[n.type]+' '+names[n.type]+(n.done?' ✓':'')).join('　')+'</p>').join('')+'</div>');return;}
  if(key==='node'){if(E.visit(run,val)){selected=null;render();E.fx&&E.fx.encounter(run);}return;}
  if(key==='reward'){E.takeReward(run,val==='skip'?null:val);render();return;}
  if(key==='nextact'&&run.phase==='interlude'){run.phase='map';render();return;}
  if(key==='leave'&&['rest','event','shop','chest'].includes(run.phase)){run.phase='map';render();return;}
  if(key==='rest'&&run.phase==='rest'){if(val==='heal'){run.hp=Math.min(run.maxHp,run.hp+Math.ceil(run.maxHp*.3));run.phase='map';E.audio.sfx('heal');render();}else showDeck(val==='temper'?'temper':'upgrade');return;}
  if(key==='upgrade'&&run.phase==='rest'){const c=run.deck.find(c=>c.uid===val);if(c&&!c.up){c.up=true;run.phase='map';E.audio.sfx('upgrade');render();toast('记忆已淬炼');}return;}
  if(key==='temper'&&run.phase==='rest'){const c=run.deck.find(c=>c.uid===val),branch=parts[2],options=c&&E.temperOptions[E.cards[c.id].arch]||[];if(c&&!c.temper&&options.some(x=>x.id===branch)){c.temper=branch;run.phase='map';E.audio.sfx('upgrade');render();toast('分支已铭入记忆');}return;}
  if(key==='event'&&run.phase==='event'){const boon=E.boonEvent&&E.boonEvent(run);if(boon){const choice=boon.choices[Number(val)];if(choice&&E.chooseBoon(run,choice.id)){render();E.audio.sfx('upgrade');if(run.phase==='battle')E.fx&&E.fx.encounter(run);}}else if(E.applyEvent(run,Number(val))){render();E.audio.sfx('upgrade');}return;}
  if(key==='buy'&&run.phase==='shop'){if(E.buy(run,val,Number(parts[2]))){render();E.audio.sfx('upgrade');toast('已收入行囊');}return;}
  if(key==='remove'&&run.phase==='shop'){showDeck('remove');return;}
  if(key==='removecard'&&run.phase==='shop'){const cost=E.removeCost(run),i=run.deck.findIndex(c=>c.uid===val);if(i>=0&&run.gold>=cost&&!run.shop.removed&&run.deck.length>5){run.gold-=cost;run.deck.splice(i,1);run.removals++;run.shop.removed=true;E.audio.sfx('burn');render();toast('一段记忆，归于灰烬');}return;}
  if(key==='chest'&&run.phase==='chest'){E.addRelic(run,run.chest);run.gold+=25;run.chest=null;run.phase='map';E.audio.sfx('upgrade');render();return;}
  if(key==='piles'&&run.battle){const b=run.battle;modal('战斗牌堆','<p>抽牌 '+b.draw.length+' · 弃牌 '+b.discard.length+' · 已燃 / 能力 '+b.exhaust.length+'</p>'+['draw','discard','exhaust'].map((p,i)=>'<h3>'+['抽牌堆（顺序隐藏）','弃牌堆','本场移除'][i]+'</h3><div class="deck-grid">'+(p==='draw'?b[p].slice().sort((a,b)=>a.id.localeCompare(b.id)):b[p]).map(c=>cardHTML(c,true)).join('')+'</div>').join(''));return;}
  if(key==='log'&&run.battle){modal('战斗记录',run.battle.log.map(x=>'<p>'+E.escape(x)+'</p>').join(''));return;}
  if(run.phase!=='battle')return;const b=run.battle;
  if(key==='play'){const card=b.hand.find(c=>c.uid===selected),empowered=!!(b.empower&&b.ember>=2);if(!selected||!E.playCard(run,selected,target))toast('能量不足，或需要选择存活的敌人');else{recordTutorial('play',card,empowered);E.fx&&E.fx.cardPlay(selected,target);selected=null;E.audio.sfx('card');}}
  else if(key==='burn'){const card=b.hand.find(c=>c.uid===selected);if(E.burnCard(run,selected)){recordTutorial('burn',card,false);E.fx&&E.fx.burn(selected);selected=null;E.audio.sfx('burn');}}
  else if(key==='empower'){if(b.ember>=2){empowerChoice();return;}}
  else if(key==='empowerMode'){if(val==='cancel')b.empower=false;else if(b.ember>=2&&(val==='flare'||val==='rekindle'&&E.canRekindle&&E.canRekindle(run)))b.empower=val;}
  else if(key==='ultimate'){if(E.ultimate(run))E.audio.sfx('ultimate');}
  else if(key==='end'){E.fx&&E.fx.discard(b.hand.map(c=>c.uid));E.endTurn(run);recordTutorial('end');selected=null;E.audio.sfx('turn');}
  render();
 }
 document.addEventListener('click',e=>{
  if(isPortrait())return;
  if(suppressClick){suppressClick=false;return;}
  const act=e.target.closest('[data-action]');if(act){if(!act.disabled)action(act.dataset.action);return;}
  if(e.target.classList.contains('modal-backdrop')){close();if(run&&run.phase==='battle'&&run.tutorial&&run.tutorial.active)render();return;}
  const glossaryTarget=e.target.closest('[data-glossary]');if(glossaryTarget){const key=glossaryTarget.dataset.glossary;if(key.startsWith('intent-'))recordTutorial('intent');showGlossary(key);return;}
  const el=e.target.closest('[data-card]');if(el){const c=run&&run.battle&&run.battle.hand.find(c=>c.uid===el.dataset.card)||run&&run.deck.find(c=>c.uid===el.dataset.card)||{id:el.dataset.card,up:false};if(e.target.closest('#overlay')||!run||run.phase!=='battle'||!run.battle.hand.some(c=>c.uid===el.dataset.card)){if(E.cards[c.id])inspect(c);return;}if(selected===el.dataset.card){inspect(c);return;}selected=el.dataset.card;battle();return;}
  const enemy=e.target.closest('[data-enemy]');if(enemy&&run&&run.phase==='battle'){target=enemy.dataset.enemy;if(selected){const b=run.battle,card=b.hand.find(c=>c.uid===selected),powered=!!(b.empower&&b.ember>=2),uid=selected;if(E.playCard(run,uid,target)){recordTutorial('play',card,powered);E.fx&&E.fx.cardPlay(uid,target);selected=null;E.audio.sfx('card');}else toast('能量不足');}render();}
 });
 document.addEventListener('contextmenu',e=>{const el=e.target.closest('[data-card]');if(el){e.preventDefault();const c=run&&run.battle&&run.battle.hand.find(c=>c.uid===el.dataset.card)||run&&run.deck.find(c=>c.uid===el.dataset.card)||{id:el.dataset.card};if(E.cards[c.id])inspect(c);}});
 let drag=null;
 document.addEventListener('pointerdown',e=>{if(isPortrait())return;const el=e.target.closest('.hand [data-card]');if(!el||!run||run.phase!=='battle')return;drag={id:el.dataset.card,x:e.clientX,y:e.clientY,moved:false};holdTimer=setTimeout(()=>{const c=run.battle.hand.find(c=>c.uid===el.dataset.card);if(c&&drag&&!drag.moved){inspect(c);suppressClick=true;}},550);});
 document.addEventListener('pointermove',e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>15){drag.moved=true;clearTimeout(holdTimer);}});
 document.addEventListener('pointerup',e=>{
  clearTimeout(holdTimer);if(isPortrait()){drag=null;return;}if(drag&&drag.moved&&run&&run.phase==='battle'){const el=document.elementFromPoint(e.clientX,e.clientY),enemy=el&&el.closest('[data-enemy]');if(enemy){const b=run.battle,card=b.hand.find(c=>c.uid===drag.id),powered=!!(b.empower&&b.ember>=2);if(E.playCard(run,drag.id,enemy.dataset.enemy)){recordTutorial('play',card,powered);E.fx&&E.fx.cardPlay(drag.id,enemy.dataset.enemy);selected=null;E.audio.sfx('card');render();suppressClick=true;}}}drag=null;
 });
 document.addEventListener('pointercancel',()=>{clearTimeout(holdTimer);drag=null;});
 document.addEventListener('keydown',e=>{if(isPortrait())return;if(e.key==='Escape'){close();if(run&&run.phase==='battle'&&run.tutorial&&run.tutorial.active)render();return;}if((e.key==='Enter'||e.key===' ')&&document.activeElement.matches('[data-glossary]')){e.preventDefault();document.activeElement.click();return;}if(e.key==='Enter'&&document.activeElement.matches('[data-card],[data-enemy]'))document.activeElement.click();if(e.key===' '&&run&&run.phase==='battle'&&!$('#overlay').innerHTML&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();action('end');}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)E.save(run);});window.addEventListener('pagehide',()=>{if(run)E.save(run);});

 function isPortrait(){return innerHeight>innerWidth;}
 function syncAudioControls(){
  document.querySelectorAll('[data-audio-volume]').forEach(el=>el.value=E.audio.volume);
  document.querySelectorAll('[data-audio-reduced-dynamics]').forEach(el=>el.checked=E.audio.reducedDynamics);
  document.querySelectorAll('[data-audio-value]').forEach(el=>el.textContent=Math.round(E.audio.volume*100)+'%'+(E.audio.muted?' · 已静音':''));
  document.querySelectorAll('[data-action="audio"]').forEach(el=>el.textContent=el.closest('.menu')?(E.audio.muted?'♫ 声音关':'♫ 声音开'):(E.audio.muted?'♫ 关':'♫ 开'));
 }
 function showSettings(){
  const settings=E.store.get('settings',{})||{};
  modal('设置 · 灯火暂歇','<p>旅程已自动保存。</p><label class="volume-control">主音量 <output data-audio-value></output><input aria-label="主音量" data-audio-volume type="range" min="0" max="1" step="0.01" value="'+E.audio.volume+'"></label><label class="dynamics-control"><input type="checkbox" data-audio-reduced-dynamics aria-label="减少动态范围"'+(E.audio.reducedDynamics?' checked':'')+'> 减少动态范围</label><div class="settings-actions">'+button(E.audio.muted?'♫ 关':'♫ 开','audio','outline')+button('自动全屏：'+(settings.autoFullscreen===false?'关':'开'),'fullscreen','outline')+button('继续旅程','close','primary')+button('玩法手札','help','outline')+button('状态图鉴','glossary','outline')+button('重看新手引导','tutorialReplay','outline')+button('回到主菜单','menu','text-button')+'</div>');syncAudioControls();
 }
 document.addEventListener('input',e=>{if(isPortrait())return;if(e.target.id==='run-seed')seedDraft=e.target.value;if(e.target.matches('[data-audio-volume]'))E.audio.setVolume(e.target.value);});
 document.addEventListener('change',e=>{if(e.target.matches('[data-audio-reduced-dynamics]'))E.audio.setReducedDynamics(e.target.checked);});
 window.addEventListener('ember-audio-change',syncAudioControls);
 function syncFullscreenControls(){
  const active=!!document.fullscreenElement;
  document.querySelectorAll('[data-action="fullscreenToggle"]').forEach(el=>{el.setAttribute('aria-pressed',String(active));el.setAttribute('aria-label',active?'退出全屏':'进入全屏');el.title=active?'退出全屏':'进入全屏';});
 }
 function enterFullscreen(){
  if(document.fullscreenElement)return;
  try{const enter=document.documentElement.requestFullscreen;if(enter)Promise.resolve(enter.call(document.documentElement)).catch(()=>{});}catch(e){}
 }
 function exitFullscreen(){
  if(!document.fullscreenElement)return;
  try{if(document.exitFullscreen)Promise.resolve(document.exitFullscreen()).catch(()=>{});}catch(e){}
 }
 function autoFullscreen(e){
  // Fullscreen controls handle their own gesture so an exit click cannot re-enter.
  if(!e.isTrusted||document.fullscreenElement||e.target.closest('[data-action="fullscreen"],[data-action="fullscreenToggle"]'))return;
  if((E.store.get('settings',{})||{}).autoFullscreen===false)return;
  enterFullscreen();
 }
 document.addEventListener('pointerdown',autoFullscreen,{passive:true});
 document.addEventListener('click',autoFullscreen,{capture:true,passive:true});
 document.addEventListener('fullscreenchange',()=>{
  syncFullscreenControls();
  if(document.fullscreenElement)try{if(screen.orientation&&screen.orientation.lock)Promise.resolve(screen.orientation.lock('landscape')).catch(()=>{});}catch(e){}
 });
 document.addEventListener('click',e=>{if(!isPortrait()&&e.target.closest('button,[role="button"]'))E.audio.sfx('uiClick');},{capture:true});
 function syncOrientation(){
  const portrait=isPortrait();document.body.classList.toggle('portrait-paused',portrait);
  const rotate=document.querySelector('.rotate-overlay');if(rotate)rotate.hidden=!portrait;
  for(const id of ['app','overlay']){const el=document.getElementById(id);if(el)el.inert=portrait;}
  if(portrait){clearTimeout(holdTimer);drag=null;}
 }
 window.addEventListener('resize',syncOrientation);window.addEventListener('orientationchange',syncOrientation);syncOrientation();
 E.UI={render,menu,action,achievements,history,get run(){return run;},set run(r){run=r;},get meta(){return meta;},cardHTML,toast,inspect};menu();
})(window.ES);
