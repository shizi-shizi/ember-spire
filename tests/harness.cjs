const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
module.exports=function(){
 const store=new Map(),context={console,Date,Math,JSON,Number,String,Array,Object,Set,Map,URLSearchParams,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},location:{search:''},setTimeout,clearTimeout};
 context.window=context;vm.createContext(context);
 for(const file of ['core','data/cards','data/characters','data/enemies','data/relics','data/events','cards','enemies','map','relics','events','combat','storage','autotest'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8'),context,{filename:file+'.js'});
 const E=context.ES;
 // Mirror the gameplay-affecting wrappers installed by js/ui.js; the DOM is intentionally absent here.
 E._v5SystemHooks=true;
 const burnCard=E.burnCard;E.burnCard=(r,uid)=>{const ok=burnCard(r,uid);if(ok&&r.char==='lamplighter'&&r.battle&&r.battle.burnsThisTurn===1&&r.battle.ember<12)r.battle.ember++;return ok;};
 const ultimate=E.ultimate;E.ultimate=r=>{if(r.char!=='lamplighter')return ultimate(r);const b=r.battle;if(r.phase!=='battle'||!b||b.ember<6)return false;b.ember-=6;b.fx=[];b.effectTier='ultimate';b.fx.push({type:'ultimate',target:'hero',n:'长明引'});b.enemies.filter(e=>e.hp>0).forEach(e=>{E.applyStatus(r,e,'burn',4);E.applyStatus(r,e,'weak',1);});E.block(r,15);E.log(r,'长明引');E.trigger(r,'ultimate');E.checkBattle(r);return true;};
 const selftest=E.selftest;E.selftest=()=>{const result=selftest(),checks=result.checks.slice(),ok=(name,pass)=>checks.push({name,pass:!!pass});
  const r=E.newRun('lamplighter',73006,[]);r.current={type:'fight'};E.startBattle(r,['sentry']);r.battle.hand=[E.card(r,'guard')];const uid=r.battle.hand[0].uid,before=r.battle.ember;E.burnCard(r,uid);ok('阿烛每回合首次燃牌获得额外余烬',r.battle.ember===before+2);
  r.battle.ember=6;r.battle.block=0;const used=E.ultimate(r),enemy=r.battle.enemies[0];ok('阿烛绝式灼烧虚弱与格挡结算',used&&r.battle.ember===0&&enemy.status.burn===4&&enemy.status.weak===1&&r.battle.block===15);
  return Object.assign({},result,{pass:result.pass&&checks.every(c=>c.pass),checks});};
 return E;
};
