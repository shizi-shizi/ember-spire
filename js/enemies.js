(function(E){'use strict';
 E.makeEnemy=(r,id)=>{const t=E.enemies[id];if(!t)throw new Error('Unknown enemy '+id);r.codexSeen=r.codexSeen||{enemies:[]};if(!Array.isArray(r.codexSeen.enemies))r.codexSeen.enemies=[];if(!r.codexSeen.enemies.includes(id))r.codexSeen.enemies.push(id);const hp=Math.round(t.hp*(E.balance.hp[r.act-1]||1)*(t.boss?E.balance.bossHp:1)*(r.difficulty?1.15:1));r.enemySerial=(r.enemySerial||0)+1;return {id,uid:'e'+r.enemySerial,name:t.name,hp,maxHp:hp,block:0,status:t.thorns?{thorns:t.thorns}:{},step:0,intent:null,phase:1};};
 E.intent=e=>{const t=E.enemies[e.id],x=E.clone(t.pattern[e.step%t.pattern.length]),bossPhase=!!t.boss&&e.hp<=e.maxHp/2,enraged=!!t.enrageAt&&e.hp/e.maxHp<=t.enrageAt;e.phase=bossPhase||enraged?2:1;if(x.kind==='attack'&&e.phase===2)x.n+=3;if(x.kind==='debuff'&&x.status==='burn'&&bossPhase)x.n+=1;if(e.id==='empress'&&e.phase===2&&x.kind==='summon')return {kind:'charge',n:8};return x;};
 E.enemyAttack=(r,e,n)=>n*(E.balance.attack[r.act-1]||1)*(E.enemies[e.id].boss?E.balance.bossAttack:1)*(r.difficulty?1.12:1);
 E.onDepthConversion=r=>{const b=r.battle;for(const e of b.enemies){if(e.hp<=0||e.id!=='kilnlistener'||e.depthVentedTurn===b.turn||!(e.status.chargedDamage>0))continue;const n=Math.min(6,e.status.chargedDamage);e.status.chargedDamage-=n;e.depthVentedTurn=b.turn;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'卸压 −'+n});E.log(r,e.name+' · 余烬转化卸去'+n+'蓄力。');}};
 E.onDepthRecover=r=>{const b=r.battle;for(const e of b.enemies){if(e.hp<=0)continue;if(e.id==='ashlock'&&e.recoveryCrackTurn!==b.turn&&e.block>0){const n=Math.min(8,e.block);e.block-=n;e.recoveryCrackTurn=b.turn;b.fx.push({type:'status',target:e.uid,n:'拆盾 −'+n});E.log(r,e.name+' · 回收燃牌拆去'+n+'格挡。');}else if(e.id==='loopauditor'&&e.pulseDebtTurn===b.turn&&b.fuelledPulseTurn===b.turn&&(e.pulseDebt||0)>0){const n=Math.min(e.pulseDebt,e.status.chargedDamage||0);e.status.chargedDamage-=n;e.pulseDebt=0;if(n){b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'卸回 −'+n});E.log(r,e.name+' · 回收燃牌卸去本回合脉冲蓄力'+n+'。');}}else if(e.id==='cinderregistrar'&&e.recoverySealTurn!==b.turn&&b.pulseReadyTurn===b.turn&&b.fuelledPulseTurn===b.turn&&e.block>0){const n=Math.min(7,e.block);e.block-=n;e.recoverySealTurn=b.turn;e.pulseDebt=0;b.fx.push({type:'status',target:e.uid,n:'回账拆盾 −'+n});E.log(r,e.name+' · 脉冲后回收拆去'+n+'格挡。');}else if(e.id==='returnscribe'&&e.returnSealTurn!==b.turn&&b.pulseReadyTurn===b.turn&&b.fuelledPulseTurn===b.turn){const n=Math.min(8,e.block),charged=Math.min(3,e.status.chargedDamage||0);e.block-=n;e.status.chargedDamage-=charged;e.returnSealTurn=b.turn;b.fx.push({type:'status',target:e.uid,n:'归页拆盾 −'+n+' / 蓄力 −'+charged});E.log(r,e.name+' · 脉冲后回收拆去'+n+'格挡并卸去'+charged+'蓄力。');}}};
 E.onDepthPulse=(r,context)=>{const b=r.battle;for(const e of b.enemies){if(e.hp<=0)continue;if(e.id==='pulsewisp'&&e.pulseTurn!==b.turn){e.pulseTurn=b.turn;const n=b.burnsThisTurn>0?2:4;e.status.chargedDamage=(e.status.chargedDamage||0)+n;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'脉听 +'+n});E.log(r,e.name+' · 脉冲蓄力'+n+'。');}else if(e.id==='loopwarden'&&e.pulseTurn!==b.turn){e.pulseTurn=b.turn;if(b.burnsThisTurn>0){const n=Math.min(6,e.block);e.block-=n;b.fx.push({type:'status',target:e.uid,n:'脉冲拆盾 −'+n});E.log(r,e.name+' · 先燃后的脉冲拆去'+n+'格挡。');}else{e.block+=4;b.fx.push({type:'block',target:e.uid,n:4});E.log(r,e.name+' · 未燃牌的脉冲反添4格挡。');}}else if(e.id==='loopauditor'){const prior=e.pulseDebtTurn===b.turn?e.pulseDebt||0:0;e.pulseDebt=prior+4;e.pulseDebtTurn=b.turn;e.status.chargedDamage=(e.status.chargedDamage||0)+4;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'脉账 +4'});E.log(r,e.name+' · 余烬脉冲蓄力4；先燃后脉冲再回收可卸去。');}else if(e.id==='pulseherald'&&e.pulseTurn!==b.turn){e.pulseTurn=b.turn;if(b.burnsThisTurn>0){const n=Math.min(5,e.block);e.block-=n;b.fx.push({type:'status',target:e.uid,n:'鸣脉拆盾 −'+n});E.log(r,e.name+' · 先燃后的脉冲拆去'+n+'格挡。');}else{e.status.chargedDamage=(e.status.chargedDamage||0)+3;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'鸣脉蓄力 +3'});E.log(r,e.name+' · 未燃牌的脉冲追加3点蓄力。');}}else if(e.id==='cinderregistrar'&&e.pulseTurn!==b.turn){e.pulseTurn=b.turn;e.pulseDebtTurn=b.turn;e.pulseDebt=3;e.status.chargedDamage=(e.status.chargedDamage||0)+3;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'回账记账 +3'});E.log(r,e.name+' · 脉冲记账3点；随后回收可拆盾。');}else if(e.id==='cinderarchivist'&&e.pulseTurn!==b.turn){e.pulseTurn=b.turn;if(b.burnsThisTurn>0){const n=Math.min(4,e.block);e.block-=n;b.fx.push({type:'status',target:e.uid,n:'档案拆盾 −'+n});E.log(r,e.name+' · 先燃后的脉冲拆去'+n+'格挡。');}else{e.status.chargedDamage=(e.status.chargedDamage||0)+3;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'档案蓄力 +3'});E.log(r,e.name+' · 未燃牌的脉冲追加3点蓄力。');}}}};
 const priorDepthPulse=E.onDepthPulse,priorDepthRecover=E.onDepthRecover;
 E.onDepthPulse=(r,context)=>{
  priorDepthPulse(r,context);
  const b=r.battle;
  for(const e of b.enemies){
   if(e.hp<=0)continue;
   if(e.id==='ashroamer'&&e.pulseTurn!==b.turn){
    e.pulseTurn=b.turn;
    if(b.fuelledRecoveryTurn===b.turn){e.block+=4;b.fx.push({type:'block',target:e.uid,n:4});E.log(r,e.name+' · 脉冲前已回收，重新架起4格挡。');}
    else if(b.burnsThisTurn>0){const n=Math.min(5,e.block);e.block-=n;b.fx.push({type:'status',target:e.uid,n:'灰线拆盾 −'+n});E.log(r,e.name+' · 先燃后的脉冲拆去'+n+'格挡。');}
    else{e.status.chargedDamage=(e.status.chargedDamage||0)+3;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'灰线蓄力 +3'});E.log(r,e.name+' · 未燃牌的脉冲追加3点蓄力。');}
   }else if(e.id==='returnwarden'&&e.pulseTurn!==b.turn){
    e.pulseTurn=b.turn;
    if(b.burnsThisTurn>0){e.pulseDebt=4;e.pulseDebtTurn=b.turn;e.status.chargedDamage=(e.status.chargedDamage||0)+4;b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'征收 +4'});E.log(r,e.name+' · 脉冲记下4点蓄力；随后回收可卸压。');}
    else{e.block+=5;b.fx.push({type:'block',target:e.uid,n:5});E.log(r,e.name+' · 未燃牌的脉冲加固5格挡。');}
   }
   if(e.id==='emberleecher'&&e.pulseTurn!==b.turn){
    e.pulseTurn=b.turn;
    if(b.fuelledRecoveryTurn===b.turn){e.block+=5;b.fx.push({type:'block',target:e.uid,n:5});E.log(r,e.name+' · 先回收的牌挡住窃火，但它获得5格挡。');}
    else{const stolen=Math.min(1,b.ember);b.ember-=stolen;e.block+=3;b.fx.push({type:'block',target:e.uid,n:3});if(stolen)b.fx.push({type:'ember',target:'hero',n:'−'+stolen+' 被窃'});E.log(r,e.name+' · 脉冲后窃取'+stolen+'余烬并获得3格挡。');}
   }
   if((e.id==='returnhusk'||e.id==='pulsechancellor')&&e.v19PulseTurn!==b.turn){
    e.v19PulseTurn=b.turn;e.v19PulseWard=0;e.v19PulseDebt=0;
    if(b.recoveryTurn===b.turn){
     if(e.id==='returnhusk'){const n=Math.min(4,e.block);e.block-=n;b.fx.push({type:'status',target:e.uid,n:'返灰拆盾 −'+n});E.log(r,e.name+' · 先回后脉拆去'+n+'格挡。');}
     else{e.block+=2;b.fx.push({type:'block',target:e.uid,n:2});E.log(r,e.name+' · 先回后脉仅加固2格挡。');}
    }else{
     const ward=e.id==='returnhusk'?4:5;e.block+=ward;e.v19PulseWard=ward;
     if(e.id==='pulsechancellor'){e.v19PulseDebt=3;e.status.chargedDamage=(e.status.chargedDamage||0)+3;}
     b.fx.push({type:'status',target:e.uid,n:e.id==='returnhusk'?'返灰架盾 +4':'监印记脉 +3 / 格挡 +5'});E.log(r,e.name+' · 脉冲后回收可'+(e.id==='returnhusk'?'拆盾并使其虚弱。':'卸去本次3蓄力并使其虚弱。'));
    }
   }
   if(e.id==='embermarshal'&&e.pulseWardTurn!==b.turn){
    e.pulseWardTurn=b.turn;e.pulseWard=Math.min(6,Math.max(1,Number(context?.spentEmber)||1));e.block+=e.pulseWard;
    b.fx.push({type:'block',target:e.uid,n:e.pulseWard});E.log(r,e.name+' · 脉冲加固'+e.pulseWard+'格挡；本回合脉回可拆除。');
   }
  }
 };
 E.onDepthRecover=r=>{
  priorDepthRecover(r);
  const b=r.battle;
  for(const e of b.enemies){
   if(e.hp<=0||e.id!=='returnwarden'||e.pulseDebtTurn!==b.turn||b.fuelledPulseTurn!==b.turn||!(e.pulseDebt>0))continue;
   const n=Math.min(e.pulseDebt,e.status.chargedDamage||0);e.status.chargedDamage=Math.max(0,(e.status.chargedDamage||0)-n);e.pulseDebt=0;e.block+=4;
   b.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'卸税 −'+n+' / 格挡 +4'});E.log(r,e.name+' · 回收卸去'+n+'蓄力，但它获得4格挡。');
  }
  for(const e of b.enemies){
   if(e.hp<=0||e.id!=='embermarshal'||e.pulseWardTurn!==b.turn||b.fuelledPulseTurn!==b.turn||!(e.pulseWard>0))continue;
   const n=Math.min(e.pulseWard,e.block);e.block-=n;e.pulseWard=0;
   b.fx.push({type:'status',target:e.uid,n:'脉回拆盾 −'+n});E.log(r,e.name+' · 完整脉回拆去本次加固'+n+'格挡。');
  }
 };
 const v19PriorRecover=E.onDepthRecover;
 E.onDepthRecover=r=>{
  v19PriorRecover(r);const b=r.battle;
  if(b.fuelledPulseTurn!==b.turn)return;
  for(const e of b.enemies){
   if(e.hp<=0||!['returnhusk','pulsechancellor'].includes(e.id)||e.v19PulseTurn!==b.turn||e.v19ReturnTurn===b.turn)continue;
   e.v19ReturnTurn=b.turn;
   const shield=e.id==='returnhusk'?Math.min(e.v19PulseWard||0,e.block):0,debt=e.id==='pulsechancellor'?Math.min(e.v19PulseDebt||0,e.status.chargedDamage||0):0;
   e.block-=shield;e.status.chargedDamage=Math.max(0,(e.status.chargedDamage||0)-debt);e.v19PulseWard=0;e.v19PulseDebt=0;
   E.applyStatus(r,e,'weak',1);b.fx.push({type:'status',target:e.uid,n:(e.id==='returnhusk'?'返灰脉回':'监印卸脉')+' −'+(shield+debt)});E.log(r,e.name+' · 完整脉回卸去'+shield+'格挡、'+debt+'蓄力，并获得1虚弱。');
  }
 };
 E.intentText=(e,r)=>{const x=e.intent;if(!x)return '';const charge=e.status.chargedDamage||0,n=x.kind==='attack'?E.damageNumber(E.enemyAttack(r,e,x.n+charge),e.status,r.battle.status):x.n,text=({attack:'⚔ '+n+(x.hits>1?' × '+x.hits:'')+' · 攻击',guard:'⬡ '+n+' · 格挡',charge:'⌛ +'+n+' · 下次攻击蓄力',buff:'✦ +'+n+' · 获得力量',debuff:'◒ '+n+' · 施加'+(E.statusNames[x.status]||x.status),junk:'▧ '+n+' · 塞入残忆',summon:'✧ '+n+' · 召唤'+(E.enemies[x.id||'wisp']?.name||'灯灵')})[x.kind]||'';return (e.id==='captain'&&e.phase===2&&x.kind==='attack'?text+' · 暴怒':text)+(E.eliteModifiers[e.variant]?' · '+E.eliteModifiers[e.variant].name:'');};

 const variants=r=>(r.battle&&r.battle.enemies||[]).filter(e=>e.hp>0&&E.eliteModifiers[e.variant]);
 const ward=(r,e,n)=>{e.block+=n;r.battle.fx.push({type:'block',target:e.uid,n});};
 const empowered=context=>!!(context&&(context.empowered||context.mode));
 E.onVariantTurn=r=>{
  for(const e of variants(r)){
   // Attacks consume chargedDamage in combat.js. Keep only charge still pending.
   e.variantHeat=Math.min(e.variantHeat||0,e.status.chargedDamage||0);
   e.variantBurns=0;e.variantAttacks=0;e.variantMirrorUsed=false;
  }
 };
 E.onVariantBurn=(r,card)=>{
  const b=r.battle;
  for(const e of variants(r)){
   const limit=(e.ascension||0)>=5?2:1;
   e.variantBurns=(e.variantBurns||0)+1;if(e.variantBurns>limit)continue;
   if(e.variant==='cinderseal'){
    const heat=Math.min(4*limit,(e.variantHeat||0)+4),gain=heat-(e.variantHeat||0);e.variantHeat=heat;
    if(gain)E.applyStatus(r,e,'chargedDamage',gain);
    E.log(r,e.name+' · 封薪蓄炉，烬化可熄灭。');
   }else if(e.variant==='tithe'){
    const index=b.exhaust.findIndex(c=>c.uid===card.uid);
    if(index>=0){b.discard.push(b.exhaust.splice(index,1)[0]);if(Array.isArray(b.burnedUids))b.burnedUids=b.burnedUids.filter(uid=>uid!==card.uid);ward(r,e,5);E.log(r,e.name+' · 索忆：'+E.cards[card.id].name+'退回弃牌，精英获得5格挡。');}
   }
  }
 };
 E.onVariantPlay=(r,card,context)=>{
  const isEmpowered=empowered(context);
  for(const e of variants(r)){
   if(e.variant==='cinderseal'&&isEmpowered&&e.variantHeat>0){
    const heat=Math.min(e.variantHeat,e.status.chargedDamage||0);e.status.chargedDamage=Math.max(0,(e.status.chargedDamage||0)-heat);e.variantHeat=0;
    r.battle.fx.push({type:'status',target:e.uid,status:'chargedDamage',n:'封薪熄灭'});E.log(r,e.name+' · 封薪被烬化熄灭。');
   }else if(e.variant==='mirror'){
    const needed=(e.ascension||0)>=5?2:1;
    if(!isEmpowered&&card.type==='攻击')e.variantAttacks=(e.variantAttacks||0)+1;
    if(isEmpowered&&!e.variantMirrorUsed){e.variantMirrorUsed=true;if((e.variantAttacks||0)<needed){ward(r,e,6);E.log(r,e.name+' · 照影获得6格挡；先普通攻击可破镜。');}}
   }
  }
 };
 E.eliteModifierHint=(r,e)=>{
  if(!e||!E.eliteModifiers[e.variant])return '';
  const advanced=(e.ascension||r.difficulty||0)>=5;
  if(e.variant==='cinderseal')return (e.variantHeat>0?'封薪蓄力'+e.variantHeat+'：烬化可熄灭':'封薪：前'+(advanced?'2次':'1次')+'燃牌将蓄力');
  if(e.variant==='mirror')return e.variantMirrorUsed?'照影本回合已结算':(e.variantAttacks||0)>=(advanced?2:1)?'照影已破，可安心烬化':'照影：先打'+Math.max(0,(advanced?2:1)-(e.variantAttacks||0))+'张普通攻击';
  return '索忆：前'+(advanced?'2张':'1张')+'燃牌退回弃牌，敌方+5格挡';
 };
})(window.ES);
