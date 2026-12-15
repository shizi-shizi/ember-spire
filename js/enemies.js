(function(E){
 'use strict';
 E.makeEnemy=(r,id)=>{const t=E.enemies[id];if(!t)throw new Error('Unknown enemy '+id);const hp=Math.round(t.hp*(E.balance.hp[r.act-1]||1)*(t.boss?E.balance.bossHp:1)*(r.difficulty?1.15:1));r.enemySerial=(r.enemySerial||0)+1;return {id,uid:'e'+r.enemySerial,name:t.name,hp,maxHp:hp,block:0,status:t.thorns?{thorns:t.thorns}:{},step:0,intent:null,phase:1};};
 E.intent=e=>{const t=E.enemies[e.id],x=E.clone(t.pattern[e.step%t.pattern.length]);e.phase=t.boss&&e.hp<=e.maxHp/2?2:1;if(x.kind==='attack'&&e.phase===2)x.n+=3;if(x.kind==='debuff'&&x.status==='burn'&&e.phase===2)x.n+=1;if(e.id==='empress'&&e.phase===2&&x.kind==='summon')return {kind:'charge',n:8};return x;};
 E.enemyAttack=(r,e,n)=>n*(E.balance.attack[r.act-1]||1)*(E.enemies[e.id].boss?E.balance.bossAttack:1)*(r.difficulty?1.12:1);
 E.intentText=(e,r)=>{const x=e.intent;if(!x)return '';const charge=e.status.chargedDamage||0;const n=x.kind==='attack'?E.damageNumber(E.enemyAttack(r,e,x.n+charge),e.status,r.battle.status):x.n;return ({attack:'⚔ '+n+(x.hits>1?' × '+x.hits:'')+' · 攻击',guard:'⬡ '+n+' · 格挡',charge:'⌛ +'+n+' · 下次攻击蓄力',buff:'✦ +'+n+' · 获得力量',debuff:'◒ +'+n+' · 施加'+(E.statusNames[x.status]||x.status),junk:'▧ '+n+' · 塞入残忆',summon:'✧ '+n+' · 召唤灯灵'})[x.kind]||'';};
})(window.ES);
