(function () {
  'use strict';
  const E = window.ES = { VERSION: '18.0.0', SAVE_VERSION: 3, ACT_ROWS: 12 };
  E.ASCENSION_MODIFIERS = [
    '普通难度。精英与塔主各有一个词缀，路线提前揭示。击败塔主后须立约。',
    '敌人生命提高10%。',
    '敌人生命提高10%，攻击伤害提高10%。',
    '敌人生命与攻击伤害提高10%，每幕少一个歇脚点，荆衣、催漏、纸税和隔火强化。',
    '敌人生命与攻击伤害提高10%，每幕少一个歇脚点并增加一个精英节点，荆衣、催漏、纸税和隔火强化。',
    '敌人生命与攻击伤害提高10%，每幕少一个歇脚点并增加一个精英节点。塔主二相攻击额外+2、灼烧意图+1，全部词缀强化，起始牌组加入「残忆」。'
  ];
  E.balance={hp:[1.04,1.56],attack:[1,1.3],bossHp:1.5,bossAttack:1.28};
  E.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  E.rand = r => { r.rng = (Math.imul(r.rng, 1664525) + 1013904223) >>> 0; return r.rng / 4294967296; };
  E.weekKey = (date=new Date()) => { const d=new Date(date);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10); };
  E.weeklySeed = key => { const text='ember-spire-weekly:'+String(key);let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0; };
  E.pick = (r, a) => a[Math.floor(E.rand(r) * a.length)];
  E.shuffle = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(E.rand(r) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  E.uid = r => 'c' + (++r.serial);
  E.card = (r, id, up) => ({uid: E.uid(r), id: id, up: !!up});
  E.escape = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  E.clone = o => JSON.parse(JSON.stringify(o));
  E.has = (r, id) => r.relics.includes(id);
  E.statusIcons = {strength:'✦',weak:'◒',vulnerable:'◇',poison:'❧',burn:'♨',thorns:'✹',regen:'✧',dex:'⬡',ritual:'☷'};
  E.statusNames = {strength:'力量',weak:'虚弱',vulnerable:'易伤',poison:'中毒',burn:'灼烧',thorns:'反伤',regen:'再生',dex:'坚韧',ritual:'仪式'};
  E.statusHelp = {strength:'攻击伤害增加对应数值。',weak:'造成的攻击伤害降低25%；每次行动后减少1层。',vulnerable:'受到的攻击伤害增加50%；每次行动后减少1层。',poison:'行动开始时失去对应生命，无视格挡，随后减少1层。',burn:'行动开始时失去对应生命，无视格挡，随后减少1层。',thorns:'受到攻击时，对攻击者造成对应伤害。',regen:'回合开始时回复对应生命，随后减少1层。',dex:'每次获得格挡时增加对应数值。',ritual:'每回合开始时获得对应力量。'};
  E.log = (r, s) => { if (!r.battle) return; r.battle.log.push(s); r.battle.log = r.battle.log.slice(-12); };
  E.damageNumber = (n, source, target) => Math.max(0, Math.floor((n + (source.strength || 0)) * (source.weak > 0 ? .75 : 1) * (target.vulnerable > 0 ? 1.5 : 1)));
})();
