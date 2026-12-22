(function(E){
 'use strict';
 // Public coverage registry mirrors the switch below plus hero status effects.
 E.combatEffectKinds=Object.freeze(['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike','emberBlock','emberPulse','pulseEcho','block','blockPerBurn','blockPerPoison','poisonDouble','poison','burn','weak','vulnerable','draw','energy','ember','heal','selfhurt','venom','emberturn','drawturn','burnstrike','afterglow','ritual','toxicstrike','comboshield','retaliate','retain','cleanse','thorns','strength','dex','regen','recoverBurn','recoverAfterPulse','chainEmber','empowerDraw']);
 E.statusNames.dex='敏捷';E.statusNames.chargedDamage='蓄力';E.statusNames.retain='保留格挡';
 E.statusIcons.chargedDamage='⌛';E.statusIcons.retain='⬡';
 Object.assign(E.statusHelp,{
  poison:'目标行动开始前，按层数失去生命，无视格挡；随后减少1层。',
  burn:'敌人完成预告行动后爆发；玩家身上的灼烧在自己回合结束结算。每层造成2点，先摧毁格挡再扣生命，随后清空。',
  dex:'每次获得格挡时额外增加对应数值。',
  chargedDamage:'数值会加到敌人下一次攻击上，攻击后清零。',
  retain:'下回合开始时保留对应格挡。'
 });
 E.draw=(r,n)=>{const b=r.battle;for(let i=0;i<n;i++){if(b.hand.length>=10)break;if(!b.draw.length){b.draw=E.shuffle(r,b.discard);b.discard=[];}if(!b.draw.length)break;const card=b.draw.pop();b.hand.push(card);b.fx.push({type:'draw',target:'hero',card:card.uid,n:1});}};
 E.block=(r,n)=>{const amount=Math.max(0,Math.floor(n+(r.battle.status.dex||0)));r.battle.block+=amount;if(amount)r.battle.fx.push({type:'block',target:'hero',n:amount});};
 E.checkBattle=r=>{if(r.hp<=0){r.phase='lost';return true;}if(r.battle.enemies.every(e=>e.hp<=0)){r.stats.battles++;E.rewards(r);return true;}return false;};
 const live=b=>b.enemies.filter(e=>e.hp>0);
 const pickTarget=(r)=>{const a=live(r.battle);return a.length?E.pick(r,a):null;};
 const countKill=(r,e)=>{if(!e._countedDead&&e.hp<=0){e._countedDead=true;r.battle.fx.push({type:'death',target:e.uid,n:0});r.stats.kills++;E.trigger(r,'kill',{enemy:e});}};
 E.loseHp=(r,n,cause)=>{let taken=Math.min(r.hp,Math.max(0,n));if(taken>=r.hp&&E.has(r,'lastpage')&&!r.lastpageUsed){r.lastpageUsed=true;taken=Math.max(0,r.hp-1);if(r.battle)r.battle.block+=12;}r.hp=Math.max(0,r.hp-taken);if(r.hp<=0)r.deathCause=cause||'余火耗尽';return taken;};
 E.applyStatus=(r,entity,key,n)=>{
  const b=r.battle;if(!entity||n<=0)return 0;let amount=n;
  if(entity===b.enemies.find(e=>e.uid===entity.uid)){
   if(key==='poison'&&E.has(r,'jadejar')&&!b.jadejarUsed){amount++;b.jadejarUsed=true;}
   if(key==='poison'&&!b.poisonAppliedThisTurn){b.poisonAppliedThisTurn=true;if(r.char==='herbalist'){E.draw(r,1);E.block(r,2);}}
   if(key==='burn'&&E.has(r,'obsidian')&&!b.burnAppliedThisTurn){b.burnAppliedThisTurn=true;entity.status.weak=(entity.status.weak||0)+1;}
  }
  entity.status[key]=(entity.status[key]||0)+amount;b.fx.push({type:key==='poison'?'poison':key==='burn'?'burn':'status',target:entity.uid||'hero',status:key,n:amount,apply:true});return amount;
 };
 E.hitEnemy=(r,e,n,attack)=>{
  if(!e||e.hp<=0)return 0;const b=r.battle;let dmg=attack?Math.max(0,n+(b.status.strength||0)):Math.max(0,n);
  if(attack&&E.has(r,'glassmask')&&e.hp>=e.maxHp)dmg+=5;
  if(attack){if(b.status.weak>0)dmg=Math.floor(dmg*.75);if(e.status.vulnerable>0)dmg=Math.floor(dmg*1.5);}
  const taken=Math.min(e.hp,Math.max(0,dmg-e.block));e.block=Math.max(0,e.block-dmg);e.hp-=taken;r.stats.damage+=taken;b.fx.push({target:e.uid,n:taken,type:'damage',attack:!!attack,source:'hero',tier:b.effectTier||'small'});
  if(attack&&e.status.thorns>0)E.hurt(r,e.status.thorns,false,{name:e.name+' · 反伤'});countKill(r,e);return taken;
 };
 E.hurt=(r,n,attack,source)=>{
  const b=r.battle;if(!b)return 0;let dmg=attack?E.damageNumber(n,source||{},b.status):Math.max(0,n);
  if(attack&&E.has(r,'mirrorplate')&&!b.mirrorplateUsed){dmg=Math.max(0,dmg-2);b.mirrorplateUsed=true;}
  let taken=Math.max(0,dmg-b.block);b.block=Math.max(0,b.block-dmg);
  taken=E.loseHp(r,taken,source&&source.name||'敌人攻击');
  b.fx.push({target:'hero',n:taken,type:'damage',attack:!!attack,source:source&&source.uid});return taken;
 };
 E.startBattle=(r,ids)=>{
  r.phase='battle';r.battle={enemies:ids.map((id,i)=>E.makeEnemy(r,id,i)),hand:[],draw:E.shuffle(r,r.deck.map(E.clone)),discard:[],exhaust:[],energy:3,ember:0,block:0,status:{},turn:0,powers:{},burnsThisTurn:0,burnsTotal:0,played:0,empower:false,log:[],fx:[],poisonAppliedThisTurn:false,jadejarUsed:false,burnAppliedThisTurn:false,mirrorplateUsed:false,firstSkill:false,previousBurns:0,burnedUids:[],rekindledThisTurn:false,pulseReadyTurn:0,pulseEchoArmedTurn:0,pulseEchoBurnTurn:0,pulsebellTurn:0,loopcinderTurn:0,ashdialTurn:0,fuelledPulseTurn:0,fuelledRecoveryTurn:0,recoveredFuelPulseTurn:0,pulseReturnTurn:0,cinderstampTurn:0,recoveryCounterTurn:0,pulsefuseTurn:0,returnCounterTurn:0,wickRelayTurn:0,v17PulsewardTurn:0,v19RatchetTurn:0};
  E.trigger(r,'start');E.playerTurn(r);
 };
 E.playerTurn=r=>{
  r.battle.carriedEmber=r.battle.ember;
  const b=r.battle;b.turn++;r.stats.turns++;const keep=(b.status.retain||0)+(E.has(r,'wardknot')?4:0);b.block=Math.min(b.block,keep);b.energy=3;b.burnsThisTurn=0;b.played=0;b.attacksThisTurn=0;b.empower=false;b.rekindledThisTurn=false;b.firstSkill=false;b.poisonAppliedThisTurn=false;b.burnAppliedThisTurn=false;b.mirrorplateUsed=false;b.pulseReadyTurn=0;b.pulseEchoArmedTurn=0;b.pulseEchoBurnTurn=0;b.pulsebellTurn=0;b.loopcinderTurn=0;b.ashdialTurn=0;b.fuelledPulseTurn=0;b.fuelledRecoveryTurn=0;b.recoveredFuelPulseTurn=0;b.pulseReturnTurn=0;b.cinderstampTurn=0;b.v17PulsewardTurn=0;b.v19RatchetTurn=0;
  if(b.status.poison>0){const n=E.loseHp(r,b.status.poison,'中毒');b.fx.push({type:'poison',target:'hero',n});b.status.poison--;}
  if(b.status.regen>0){const before=r.hp;r.hp=Math.min(r.maxHp,r.hp+b.status.regen);b.fx.push({type:'heal',target:'hero',n:r.hp-before});b.status.regen--;}
  if(b.status.ritual)b.status.strength=(b.status.strength||0)+b.status.ritual;
  b.ember=Math.min(12,b.ember+(b.powers.emberturn||0));
  if(b.powers.venom)live(b).forEach(e=>E.applyStatus(r,e,'poison',b.powers.venom));
  if(r.hp<=0){r.phase='lost';return;}
  if(E.onVariantTurn)E.onVariantTurn(r);E.trigger(r,'turn');

  E.draw(r,5+(b.powers.drawturn||0));b.previousBurns=0;if(!b.hand.length&&!b.draw.length&&!b.discard.length){b.ember=Math.min(12,b.ember+1);E.log(r,'牌尽续燃：获得1余烬。');}
  live(b).forEach(e=>e.intent=E.intent(e));E.checkBattle(r);
 };
 // Only cards deliberately burned are recoverable; played powers remain exhausted.
 E.canRekindle=r=>{const b=r.battle;return !!(b&&r.phase==='battle'&&b.ember>=2&&!b.rekindledThisTurn&&(b.burnedUids||[]).some(uid=>b.exhaust.some(c=>c.uid===uid)));};
 E.recoverBurn=(r,n)=>{const b=r.battle;if(!b)return [];const recovered=[];b.burnedUids=b.burnedUids||[];
  while(recovered.length<Math.max(0,Math.floor(n))&&b.burnedUids.length){const uid=b.burnedUids.pop(),i=b.exhaust.findIndex(c=>c.uid===uid);if(i<0)continue;const card=b.exhaust.splice(i,1)[0];b.discard.push(card);recovered.push(card);}
  if(recovered.length){if(r.char==='warden'&&b.wardenRecoverTurn!==b.turn){b.wardenRecoverTurn=b.turn;b.ember=Math.min(12,b.ember+2);b.fx.push({type:'ember',target:'hero',n:'+2 余温'});}r.stats.recovered=(r.stats.recovered||0)+recovered.length;if(b.fuelledPulseTurn!==b.turn)b.fuelledRecoveryTurn=b.turn;if(E.onDepthRecover)E.onDepthRecover(r);if(b.fuelledPulseTurn===b.turn&&b.pulseReturnTurn!==b.turn){b.pulseReturnTurn=b.turn;r.stats.pulseReturns=(r.stats.pulseReturns||0)+1;E.block(r,2);b.fx.push({type:'status',target:'hero',n:'脉回收束'});E.log(r,'脉回收束 · 回收燃牌获得2格挡');}E.trigger(r,'recover',{cards:recovered,pulseReturn:b.pulseReturnTurn===b.turn});b.fx.push({type:'status',target:'hero',n:'回收 '+recovered.length});E.log(r,'回收 '+recovered.map(c=>E.cards[c.id].name).join('、')+'至弃牌堆');}return recovered;
 };
 E.burnCard=(r,uid)=>{if(r.phase!=='battle')return false;const b=r.battle,i=b.hand.findIndex(c=>c.uid===uid);if(i<0)return false;const c=b.hand.splice(i,1)[0];b.exhaust.push(c);(b.burnedUids||(b.burnedUids=[])).push(c.uid);b.ember=Math.min(12,b.ember+1);r.stats.burns++;b.burnsTotal++;b.burnsThisTurn++;
  if(E.onVariantBurn)E.onVariantBurn(r,c);if(r.char==='warden'&&b.burnsThisTurn===1)E.block(r,6);if(b.powers.burnstrike){const e=pickTarget(r);if(e)E.hitEnemy(r,e,b.powers.burnstrike,false);}if(b.powers.afterglow&&b.burnsThisTurn===1)E.draw(r,b.powers.afterglow);
  let pulseEchoBurn=false;if(b.pulseEchoArmedTurn===b.turn&&b.pulseEchoBurnTurn!==b.turn){b.pulseEchoBurnTurn=b.turn;pulseEchoBurn=true;b.ember=Math.min(12,b.ember+1);E.draw(r,1);r.stats.pulseLoops=(r.stats.pulseLoops||0)+1;b.fx.push({type:'status',target:'hero',n:'脉冲回环'});E.log(r,'脉冲回环 · 再燃回响');}
  b.fx.push({target:'hero',n:'+1 余烬',type:'ember'});E.trigger(r,'burn',{card:c,pulseEchoBurn});E.log(r,'燃掉 '+E.cards[c.id].name+'，获得1余烬');E.checkBattle(r);return true;};
 E.playCard=(r,uid,target)=>{
  if(r.phase!=='battle')return false;const b=r.battle,i=b.hand.findIndex(c=>c.uid===uid);if(i<0)return false;const card=b.hand[i],c=E.getCard(card),enemy=b.enemies.find(e=>e.uid===target&&e.hp>0);if(c.cost>b.energy||E.needsTarget(card)&&!enemy)return false;
  const mode=b.empower==='rekindle'?(E.canRekindle(r)?'rekindle':null):(b.empower&&b.ember>=2?'flare':null),amp=mode==='flare'?2:1;
  if(mode){b.ember-=2;r.stats.empowers=(r.stats.empowers||0)+1;}if(mode==='rekindle'){b.rekindledThisTurn=true;r.stats.rekindles=(r.stats.rekindles||0)+1;}
  b.empower=false;b.energy-=c.cost;b.hand.splice(i,1);b.fx=[];b.effectTier=mode?'ember':'small';b.played++;
  if(E.onVariantPlay)E.onVariantPlay(r,c,{mode,empowered:!!mode});if(mode==='rekindle')E.recoverBurn(r,1);
  const targets=eff=>eff.all?live(b):(enemy?[enemy]:[]);let spentEmber=0,pulseDraw=0,recoverAfterPulse=0;
  for(const eff of c.effects){const n=eff.n,ts=targets(eff);switch(eff.kind){
   case'damage':for(const e of ts){for(let hit=0;hit<(eff.hits||1);hit++){E.hitEnemy(r,e,n*amp,true);if(b.powers.toxicstrike)E.applyStatus(r,e,'poison',b.powers.toxicstrike);if(e.hp<=0)break;}}break;
   case'damagePerBurn':ts.forEach(e=>E.hitEnemy(r,e,b.burnsThisTurn*n*amp,true));break;
   case'damageEmber':ts.forEach(e=>E.hitEnemy(r,e,(n+b.ember*(eff.factor||1))*amp,true));break;
   case'damagePoison':ts.forEach(e=>E.hitEnemy(r,e,(n+(e.status.poison||0))*amp,true));break;
   case'damageBlock':ts.forEach(e=>E.hitEnemy(r,e,b.block*n*amp,true));break;
   case'emberStrike':{const spent=Math.min(Math.max(0,Math.floor(eff.cap||0)),b.ember);b.ember-=spent;spentEmber+=spent;if(spent)b.fx.push({type:'ember',target:'hero',n:'−'+spent+' 余烬'});ts.forEach(e=>E.hitEnemy(r,e,(n+spent*(eff.factor||0))*amp,true));break;}
   case'block':E.block(r,n*amp);break;
   case'emberBlock':{const spent=Math.min(Math.max(0,Math.floor(eff.cap||0)),b.ember);b.ember-=spent;spentEmber+=spent;if(spent)b.fx.push({type:'ember',target:'hero',n:'−'+spent+' 余烬'});E.block(r,(n+spent*(eff.factor||0))*amp);break;}
   case'emberPulse':pulseDraw=Math.max(pulseDraw,n);break;case'pulseEcho':b.powers.pulseEcho=(b.powers.pulseEcho||0)+n;break;
   case'blockPerBurn':E.block(r,b.burnsTotal*n*amp);break;
   case'blockPerPoison':E.block(r,live(b).reduce((sum,e)=>sum+(e.status.poison||0),0)*n*amp);break;
   case'poisonDouble':ts.forEach(e=>{e.status.poison=(e.status.poison||0)*n;});break;
   case'poison':case'burn':case'weak':case'vulnerable':ts.forEach(e=>E.applyStatus(r,e,eff.kind,n*((eff.kind==='poison'||eff.kind==='burn')?amp:1)));break;
   case'recoverBurn':E.recoverBurn(r,n);break;case'recoverAfterPulse':recoverAfterPulse=Math.max(recoverAfterPulse,n);break;case'chainEmber':if(b.burnsThisTurn>=2)b.ember=Math.min(12,b.ember+n);break;case'empowerDraw':if(mode)E.draw(r,n);break;
   case'draw':E.draw(r,n);break;case'energy':b.energy+=n;break;case'ember':b.ember=Math.min(12,b.ember+n);break;case'heal':{const before=r.hp;r.hp=Math.min(r.maxHp,r.hp+n);b.fx.push({type:'heal',target:'hero',n:r.hp-before});break;}case'selfhurt':E.loseHp(r,n,'记忆代价');break;
   case'venom':b.powers.venom=(b.powers.venom||0)+n;break;case'emberturn':b.powers.emberturn=(b.powers.emberturn||0)+n;break;case'drawturn':b.powers.drawturn=(b.powers.drawturn||0)+n;break;case'burnstrike':b.powers.burnstrike=(b.powers.burnstrike||0)+n;break;case'afterglow':b.powers.afterglow=(b.powers.afterglow||0)+n;break;case'ritual':b.status.ritual=(b.status.ritual||0)+n;break;case'toxicstrike':b.powers.toxicstrike=(b.powers.toxicstrike||0)+n;break;case'comboshield':b.powers.comboshield=(b.powers.comboshield||0)+n;break;case'retaliate':b.powers.retaliate=(b.powers.retaliate||0)+n;break;case'retain':b.status.retain=Math.max(b.status.retain||0,n);break;case'cleanse':{let left=n;for(const s of ['weak','vulnerable','poison','burn'])if(left>0&&(b.status[s]||0)>0){b.status[s]=0;left--;}break;}
   default:b.status[eff.kind]=(b.status[eff.kind]||0)+n;
  }}
  if(spentEmber>0&&E.onDepthConversion)E.onDepthConversion(r);
  let pulseTriggered=false;if(pulseDraw>0&&spentEmber>0&&mode!=='rekindle'){pulseTriggered=true;b.energy++;E.draw(r,pulseDraw);b.pulseReadyTurn=b.turn;if(b.burnsThisTurn>0){b.fuelledPulseTurn=b.turn;if(b.fuelledRecoveryTurn===b.turn)b.recoveredFuelPulseTurn=b.turn;}if(b.powers.pulseEcho&&b.burnsThisTurn>0)b.pulseEchoArmedTurn=b.turn;r.stats.pulseTriggers=(r.stats.pulseTriggers||0)+1;b.fx.push({type:'status',target:'hero',n:'余烬脉冲'});if(E.onDepthPulse)E.onDepthPulse(r,{spentEmber,pulseDraw,mode});}if(recoverAfterPulse>0)E.recoverBurn(r,recoverAfterPulse);
  (c.type==='能力'?b.exhaust:b.discard).push(card);if(c.type==='攻击')b.attacksThisTurn++;if(c.type==='攻击'&&b.powers.comboshield&&b.attacksThisTurn%3===0)E.block(r,b.powers.comboshield);if(mode==='rekindle')E.draw(r,1);E.trigger(r,'play',{card:c,mode,spentEmber,pulseTriggered});E.log(r,'打出 '+c.name+(mode==='flare'?' · 烈燃':mode==='rekindle'?' · 回燃':''));E.checkBattle(r);return true;
 };
 E.ultimate=r=>{const b=r.battle;if(r.phase!=='battle'||b.ember<6)return false;b.ember-=6;b.fx=[];b.effectTier='ultimate';b.fx.push({type:'ultimate',target:'hero',n:'绝式'});if(r.char==='herbalist'){live(b).forEach(e=>{E.applyStatus(r,e,'poison',8);E.applyStatus(r,e,'weak',2);});E.block(r,16);E.log(r,'百草归墟');}else{live(b).forEach(e=>E.hitEnemy(r,e,24,true));E.block(r,12);E.log(r,'万灯归烬');}E.trigger(r,'ultimate');E.checkBattle(r);return true;};
 E.endTurn=r=>{
  if(r.phase!=='battle')return;const b=r.battle,handWasEmpty=b.hand.length===0;if(!handWasEmpty){b.fx.push({type:'discard',target:'hero',cards:b.hand.map(c=>c.uid),n:b.hand.length});b.discard.push(...b.hand);}b.hand=[];if(handWasEmpty&&E.has(r,'hollowflute'))E.block(r,6);
  if(b.status.burn>0){const amount=b.status.burn*2,blocked=Math.min(b.block,amount);b.block-=blocked;E.loseHp(r,amount-blocked,'灼烧爆发');b.fx.push({target:'hero',n:amount,type:'burn'});b.status.burn=0;if(r.hp<=0){E.checkBattle(r);return;}}
  const oldWeak=b.status.weak||0,oldVuln=b.status.vulnerable||0;b.status.weak=Math.max(0,oldWeak-1);
  for(const e of b.enemies.slice()){if(e.hp<=0)continue;e.block=0;if(e.status.poison>0){const before=e.hp;e.hp=Math.max(0,e.hp-e.status.poison);r.stats.damage+=before-e.hp;b.fx.push({type:'poison',target:e.uid,n:before-e.hp});e.status.poison--;if(e.hp<=0)countKill(r,e);}
   if(e.hp<=0)continue;const x=e.intent||{kind:'guard',n:0};E.log(r,e.name+'：'+E.intentText(e,r));
   if(x.kind==='attack'){const charged=e.status.chargedDamage||0;for(let i=0;i<(x.hits||1);i++){E.hurt(r,E.enemyAttack(r,e,x.n+charged),true,Object.assign({name:e.name,uid:e.uid},e.status));if(b.status.thorns)E.hitEnemy(r,e,b.status.thorns,false);if(e.hp<=0||r.hp<=0)break;}e.status.chargedDamage=0;}
   else if(x.kind==='guard')e.block+=x.n;
   else if(x.kind==='charge')e.status.chargedDamage=(e.status.chargedDamage||0)+x.n;
   else if(x.kind==='buff')e.status.strength=(e.status.strength||0)+x.n;
   else if(x.kind==='debuff')b.status[x.status]=(b.status[x.status]||0)+x.n;
   else if(x.kind==='junk'){for(let i=0;i<x.n;i++)b.discard.push(E.card(r,'debris'));}
   else if(x.kind==='summon'){for(let i=0;i<x.n&&b.enemies.length<5;i++){const child=E.makeEnemy(r,x.id||'wisp',b.enemies.length);child.intent=E.intent(child);b.enemies.push(child);}}
   if(e.hp>0&&e.status.burn>0){const amount=e.status.burn*2,blocked=Math.min(e.block,amount);e.block-=blocked;const before=e.hp;e.hp=Math.max(0,e.hp-(amount-blocked));const dealt=before-e.hp;r.stats.damage+=dealt;b.fx.push({target:e.uid,n:amount,type:'burn'});e.status.burn=0;if(e.hp<=0)countKill(r,e);}
   for(const s of ['weak','vulnerable'])e.status[s]=Math.max(0,(e.status[s]||0)-1);e.step++;if(r.hp<=0)break;
  }
  b.status.vulnerable=Math.max(0,(b.status.vulnerable||0)-(oldVuln>0?1:0));if(b.powers.retaliate&&b.block>0)live(b).forEach(e=>E.hitEnemy(r,e,b.powers.retaliate,false));
  E.checkBattle(r);if(r.phase==='battle'){b.previousBurns=b.burnsThisTurn;E.playerTurn(r);}
 };
})(window.ES);
