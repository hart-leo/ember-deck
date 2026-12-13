'use strict';
/* Ember Deck — a roguelike deckbuilder. Pure logic + browser UI in one file.
   Logic is exported for Node tests; UI only runs when document exists. */

// ---------- seeded RNG ----------
function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashSeed(s){let h=2166136261;for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}

// ---------- cards ----------
// fx keys: dmg, hits, aoe, block, draw, energy, vuln, weak, str, poison, heal, selfDmg, exhaust, gold
const CARDS={
 strike:{name:'Strike',cost:1,type:'Attack',rarity:'starter',fx:{dmg:6},up:{dmg:9},text:'Deal 6 damage.',icon:'⚔️'},
 defend:{name:'Defend',cost:1,type:'Skill',rarity:'starter',fx:{block:5},up:{block:8},text:'Gain 5 Block.',icon:'🛡️'},
 bash:{name:'Bash',cost:2,type:'Attack',rarity:'starter',fx:{dmg:8,vuln:2},up:{dmg:10,vuln:3},text:'Deal 8 damage. Apply 2 Vulnerable.',icon:'🔨'},
 cleave:{name:'Cleave',cost:1,type:'Attack',rarity:'common',fx:{aoe:5},up:{aoe:8},text:'Deal 5 damage to ALL enemies.',icon:'🪓'},
 twin:{name:'Twin Strike',cost:1,type:'Attack',rarity:'common',fx:{dmg:5,hits:2},up:{dmg:7,hits:2},text:'Deal 5 damage twice.',icon:'🗡️'},
 ironwave:{name:'Iron Wave',cost:1,type:'Attack',rarity:'common',fx:{dmg:5,block:5},up:{dmg:7,block:7},text:'Gain 5 Block. Deal 5 damage.',icon:'🌊'},
 shrug:{name:'Shrug It Off',cost:1,type:'Skill',rarity:'common',fx:{block:8,draw:1},up:{block:11,draw:1},text:'Gain 8 Block. Draw 1 card.',icon:'🤷'},
 pommel:{name:'Pommel Strike',cost:1,type:'Attack',rarity:'common',fx:{dmg:9,draw:1},up:{dmg:10,draw:2},text:'Deal 9 damage. Draw 1 card.',icon:'⚒️'},
 clothesline:{name:'Clothesline',cost:2,type:'Attack',rarity:'common',fx:{dmg:12,weak:2},up:{dmg:14,weak:3},text:'Deal 12 damage. Apply 2 Weak.',icon:'👕'},
 uppercut:{name:'Uppercut',cost:2,type:'Attack',rarity:'uncommon',fx:{dmg:13,vuln:1,weak:1},up:{dmg:13,vuln:2,weak:2},text:'Deal 13 damage. Apply 1 Weak and 1 Vulnerable.',icon:'🥊'},
 inflame:{name:'Inflame',cost:1,type:'Power',rarity:'uncommon',fx:{str:2,exhaust:1},up:{str:3,exhaust:1},text:'Gain 2 Strength. Exhaust.',icon:'🔥'},
 battletrance:{name:'Battle Trance',cost:0,type:'Skill',rarity:'uncommon',fx:{draw:3,exhaust:1},up:{draw:4,exhaust:1},text:'Draw 3 cards. Exhaust.',icon:'💨'},
 offering:{name:'Offering',cost:0,type:'Skill',rarity:'rare',fx:{selfDmg:6,energy:2,draw:3,exhaust:1},up:{selfDmg:6,energy:2,draw:5,exhaust:1},text:'Lose 6 HP. Gain 2 Energy. Draw 3 cards. Exhaust.',icon:'🩸'},
 bludgeon:{name:'Bludgeon',cost:3,type:'Attack',rarity:'rare',fx:{dmg:32},up:{dmg:42},text:'Deal 32 damage.',icon:'🏏'},
 immolate:{name:'Immolate',cost:2,type:'Attack',rarity:'rare',fx:{aoe:21,selfDmg:2},up:{aoe:28,selfDmg:2},text:'Deal 21 damage to ALL enemies. Lose 2 HP.',icon:'☄️'},
 entrench:{name:'Entrench',cost:2,type:'Skill',rarity:'uncommon',fx:{doubleBlock:1,exhaust:1},up:{doubleBlock:1,exhaust:1,cost:1},text:'Double your Block. Exhaust.',icon:'🧱'},
 venom:{name:'Venom Dart',cost:1,type:'Attack',rarity:'common',fx:{dmg:4,poison:4},up:{dmg:6,poison:6},text:'Deal 4 damage. Apply 4 Poison.',icon:'🐍'},
 catalyst:{name:'Catalyst',cost:1,type:'Skill',rarity:'uncommon',fx:{doublePoison:1,exhaust:1},up:{triplePoison:1,exhaust:1},text:'Double an enemy\'s Poison. Exhaust.',icon:'🧪'},
 footwork:{name:'Footwork',cost:1,type:'Power',rarity:'uncommon',fx:{dex:2,exhaust:1},up:{dex:3,exhaust:1},text:'Gain 2 Dexterity. Exhaust.',icon:'👣'},
 adrenaline:{name:'Adrenaline',cost:0,type:'Skill',rarity:'rare',fx:{energy:1,draw:2,exhaust:1},up:{energy:2,draw:2,exhaust:1},text:'Gain 1 Energy. Draw 2 cards. Exhaust.',icon:'⚡'},
 feed:{name:'Feed',cost:1,type:'Attack',rarity:'rare',fx:{dmg:10,feed:3,exhaust:1},up:{dmg:12,feed:4,exhaust:1},text:'Deal 10 damage. If fatal, gain 3 Max HP. Exhaust.',icon:'🍖'},
 ghostly:{name:'Ghostly Armor',cost:1,type:'Skill',rarity:'uncommon',fx:{block:10},up:{block:13},text:'Gain 10 Block.',icon:'👻'},
 whirlwind:{name:'Whirlwind',cost:2,type:'Attack',rarity:'uncommon',fx:{aoe:9},up:{aoe:12},text:'Deal 9 damage to ALL enemies.',icon:'🌪️'},
 bandage:{name:'Field Bandage',cost:1,type:'Skill',rarity:'common',fx:{heal:5,exhaust:1},up:{heal:8,exhaust:1},text:'Heal 5 HP. Exhaust.',icon:'🩹'},
 greed:{name:'Golden Greed',cost:1,type:'Attack',rarity:'uncommon',fx:{dmg:8,gold:15},up:{dmg:11,gold:25},text:'Deal 8 damage. Gain 15 Gold.',icon:'💰'},
};
const REWARD_POOL=Object.keys(CARDS).filter(k=>CARDS[k].rarity!=='starter');
const RELICS={
 ember:{name:'Ember Heart',icon:'❤️‍🔥',text:'+10 Max HP and heal 10.'},
 lantern:{name:'Lantern',icon:'🏮',text:'Gain 1 extra Energy on turn 1 of each combat.'},
 anchor:{name:'Anchor',icon:'⚓',text:'Start each combat with 10 Block.'},
 vajra:{name:'Vajra',icon:'🔱',text:'Start each combat with 1 Strength.'},
 bag:{name:'Bag of Preparation',icon:'🎒',text:'Draw 2 extra cards on turn 1.'},
 blood:{name:'Blood Vial',icon:'🧴',text:'Heal 2 HP at the start of each combat.'},
 coin:{name:'Old Coin',icon:'🪙',text:'Gain 25% more Gold from combats.'},
 whetstone:{name:'Whetstone',icon:'🪨',text:'Upgrade 2 random Attacks in your deck.'},
};

// ---------- enemies ----------
const ENEMIES={
 slime:{name:'Acid Slime',icon:'🟢',hp:[28,34],moves:[{kind:'attack',dmg:7},{kind:'attack',dmg:7},{kind:'debuff',weak:1}]},
 cultist:{name:'Cultist',icon:'🕯️',hp:[48,54],moves:[{kind:'buff',str:3},{kind:'attack',dmg:6},{kind:'attack',dmg:6}]},
 jawworm:{name:'Jaw Worm',icon:'🪱',hp:[40,46],moves:[{kind:'attack',dmg:11},{kind:'block',block:6,str:2},{kind:'attack',dmg:7}]},
 louse:{name:'Red Louse',icon:'🪲',hp:[12,16],moves:[{kind:'attack',dmg:6},{kind:'attack',dmg:5}]},
 gremlin:{name:'Mad Gremlin',icon:'👺',hp:[20,24],moves:[{kind:'attack',dmg:9},{kind:'attack',dmg:9},{kind:'block',block:8}]},
 sentry:{name:'Sentry',icon:'🗿',hp:[38,42],moves:[{kind:'attack',dmg:9},{kind:'attack',dmg:9},{kind:'debuff',weak:1}]},
 nob:{name:'Gremlin Nob',icon:'👹',hp:[72,78],elite:true,moves:[{kind:'attack',dmg:14},{kind:'buff',str:2},{kind:'attack',dmg:16}]},
 lagavulin:{name:'Lagavulin',icon:'🦎',hp:[92,100],elite:true,moves:[{kind:'attack',dmg:18},{kind:'debuff',weak:1,vuln:1},{kind:'attack',dmg:18}]},
 guardian:{name:'The Guardian',icon:'🤖',hp:[175,175],boss:true,moves:[{kind:'attack',dmg:10,hits:2},{kind:'block',block:20},{kind:'attack',dmg:20},{kind:'buff',str:2}]},
};
const NORMAL_ENCOUNTERS=[['slime'],['cultist'],['jawworm'],['louse','louse'],['gremlin','louse'],['sentry'],['slime','gremlin'],['cultist','louse']];
const ELITE_ENCOUNTERS=[['nob'],['lagavulin']];

// ---------- run / map ----------
function starterDeck(){return ['strike','strike','strike','strike','strike','defend','defend','defend','defend','bash'].map(id=>({id,up:false}));}
function genMap(rng){
  const rows=10,cols=3,nodes=[];
  for(let r=0;r<rows;r++){
    const row=[];
    for(let c=0;c<cols;c++){
      let type='battle';
      if(r===rows-1)type='boss';
      else if(r===rows-2)type='rest';
      else if(r===0)type='battle';
      else{const x=rng();type=x<0.52?'battle':x<0.64?'elite':x<0.76?'event':x<0.88?'shop':'rest';}
      row.push({r,c,type,visited:false});
    }
    if(r===rows-1)row.splice(0,cols,{r,c:1,type:'boss',visited:false});
    nodes.push(row);
  }
  return nodes;
}
function createRun(seed){
  const rng=mulberry32(hashSeed(seed==null?'ember':seed));
  return{seed:String(seed==null?'ember':seed),rng,hp:85,maxHp:85,gold:99,deck:starterDeck(),
    relics:[],map:genMap(rng),floor:0,pos:null,score:0,kills:0,combats:0,over:false,won:false,
    removeCost:50};
}
function reachable(run){
  if(run.floor>=run.map.length)return[];
  const row=run.map[run.floor];
  if(!run.pos||run.floor===0)return row.slice();
  return row.filter(n=>Math.abs(n.c-run.pos.c)<=1);
}
function pickRewardCards(run,n){
  const out=[],seen=new Set();
  while(out.length<(n||3)){
    const roll=run.rng();
    const rarity=roll<0.62?'common':roll<0.92?'uncommon':'rare';
    const pool=REWARD_POOL.filter(k=>CARDS[k].rarity===rarity&&!seen.has(k));
    if(!pool.length)continue;
    const id=pool[Math.floor(run.rng()*pool.length)];
    seen.add(id);out.push(id);
  }
  return out;
}
function gainRelic(run,id){
  if(run.relics.includes(id))return false;
  run.relics.push(id);
  if(id==='ember'){run.maxHp+=10;run.hp=Math.min(run.maxHp,run.hp+10);}
  if(id==='whetstone'){
    const atk=run.deck.filter(c=>CARDS[c.id].type==='Attack'&&!c.up);
    for(let i=0;i<Math.min(2,atk.length);i++)atk[Math.floor(run.rng()*atk.length)].up=true;
  }
  return true;
}
function randomRelic(run){
  const pool=Object.keys(RELICS).filter(k=>!run.relics.includes(k));
  return pool.length?pool[Math.floor(run.rng()*pool.length)]:null;
}

// ---------- combat ----------
function cardFx(card){const base=CARDS[card.id];return card.up&&base.up?Object.assign({},base.fx,base.up):base.fx;}
function cardCost(card){const fx=cardFx(card);return fx.cost!=null?fx.cost:CARDS[card.id].cost;}
function cardText(card){
  const base=CARDS[card.id];if(!card.up)return base.text;
  const fx=cardFx(card);let t=base.text;
  const pairs=[['dmg',/Deal \d+ damage/],['aoe',/Deal \d+ damage to ALL/],['block',/Gain \d+ Block/],['draw',/Draw \d+ cards?/],['heal',/Heal \d+ HP/]];
  for(const[k,re]of pairs){if(fx[k]!=null&&base.fx[k]!=null&&fx[k]!==base.fx[k])t=t.replace(re,m=>m.replace(/\d+/,fx[k]));}
  return t;
}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function makeEnemy(run,id){
  const base=ENEMIES[id];
  const hp=base.hp[0]+Math.floor(run.rng()*(base.hp[1]-base.hp[0]+1));
  return{id,name:base.name,icon:base.icon,hp,maxHp:hp,block:0,str:0,vuln:0,weak:0,poison:0,moveIdx:0,intent:null};
}
function rollIntent(run,e){
  const moves=ENEMIES[e.id].moves;
  e.intent=moves[e.moveIdx%moves.length];e.moveIdx++;
  return e.intent;
}
function startCombat(run,kind){
  const table=kind==='boss'?[['guardian']]:kind==='elite'?ELITE_ENCOUNTERS:NORMAL_ENCOUNTERS;
  const enc=table[Math.floor(run.rng()*table.length)];
  const scale=1+run.floor*0.02;
  const enemies=enc.map(id=>{const e=makeEnemy(run,id);e.hp=e.maxHp=Math.round(e.hp*scale);rollIntent(run,e);return e;});
  const b={run,kind,enemies,turn:0,energy:3,block:0,str:0,dex:0,weak:0,vuln:0,
    drawPile:shuffle(run.deck.map(c=>({id:c.id,up:c.up})),run.rng),hand:[],discard:[],exhaust:[],log:[],done:false,won:false};
  if(run.relics.includes('anchor'))b.block+=10;
  if(run.relics.includes('vajra'))b.str+=1;
  if(run.relics.includes('blood'))run.hp=Math.min(run.maxHp,run.hp+2);
  run.combats++;
  startTurn(b);
  return b;
}
function drawCards(b,n){
  for(let i=0;i<n;i++){
    if(!b.drawPile.length){
      if(!b.discard.length)return;
      b.drawPile=shuffle(b.discard,b.run.rng);b.discard=[];
    }
    if(b.hand.length>=10){b.discard.push(b.drawPile.pop());}
    else b.hand.push(b.drawPile.pop());
  }
}
function startTurn(b){
  b.turn++;b.block=b.turn===1?b.block:0;
  b.energy=3+(b.turn===1&&b.run.relics.includes('lantern')?1:0);
  drawCards(b,5+(b.turn===1&&b.run.relics.includes('bag')?2:0));
  b.log.push('— Turn '+b.turn+' —');
}
function damageEnemy(b,e,amount){
  let dmg=amount;
  if(e.vuln>0)dmg=Math.floor(dmg*1.5);
  const blocked=Math.min(e.block,dmg);e.block-=blocked;dmg-=blocked;
  e.hp-=dmg;b.run.score+=dmg;
  if(e.hp<=0&&!e.dead){e.dead=true;b.run.kills++;}
  return dmg;
}
function damagePlayer(b,amount){
  let dmg=amount;
  if(b.vuln>0)dmg=Math.floor(dmg*1.5);
  const blocked=Math.min(b.block,dmg);b.block-=blocked;dmg-=blocked;
  b.run.hp-=dmg;
  if(b.run.hp<=0){b.run.hp=0;b.done=true;b.won=false;b.run.over=true;}
  return dmg;
}
function aliveEnemies(b){return b.enemies.filter(e=>!e.dead&&e.hp>0);}
function checkWin(b){
  if(aliveEnemies(b).length===0&&!b.done){
    b.done=true;b.won=true;
    const base=b.kind==='boss'?100:b.kind==='elite'?40:18;
    let gold=base+Math.floor(b.run.rng()*15);
    if(b.run.relics.includes('coin'))gold=Math.round(gold*1.25);
    b.goldReward=gold;b.run.gold+=gold;if(b.kind!=='boss')b.run.hp=Math.min(b.run.maxHp,b.run.hp+4);b.run.score+=b.kind==='boss'?500:b.kind==='elite'?150:50;
    if(b.kind==='boss'){b.run.won=true;b.run.over=true;}
  }
  return b.done;
}
function playCard(b,handIdx,targetIdx){
  if(b.done)return{ok:false,why:'combat over'};
  const card=b.hand[handIdx];if(!card)return{ok:false,why:'no card'};
  const cost=cardCost(card);
  if(cost>b.energy)return{ok:false,why:'not enough energy'};
  const fx=cardFx(card);
  const needsTarget=fx.dmg!=null||fx.vuln!=null&&fx.aoe==null||fx.doublePoison||fx.triplePoison;
  let target=null;
  if(needsTarget&&fx.aoe==null){
    target=b.enemies[targetIdx];
    if(!target||target.dead)return{ok:false,why:'choose a target'};
  }
  b.energy-=cost;b.hand.splice(handIdx,1);
  const run=b.run;
  if(fx.selfDmg)damagePlayer(b,fx.selfDmg);
  if(fx.block)b.block+=fx.block+b.dex;
  if(fx.doubleBlock)b.block*=2;
  if(fx.str)b.str+=fx.str;
  if(fx.dex)b.dex+=fx.dex;
  if(fx.energy)b.energy+=fx.energy;
  if(fx.heal)run.hp=Math.min(run.maxHp,run.hp+fx.heal);
  if(fx.gold)run.gold+=fx.gold;
  const hits=fx.hits||1;
  if(fx.aoe!=null){for(const e of aliveEnemies(b))damageEnemy(b,e,fx.aoe+b.str);}
  if(fx.dmg!=null&&target){
    for(let i=0;i<hits;i++){if(target.dead)break;damageEnemy(b,target,fx.dmg+b.str);}
    if(fx.feed&&target.dead){run.maxHp+=fx.feed;run.hp+=fx.feed;}
  }
  if(target&&!target.dead){
    if(fx.vuln)target.vuln+=fx.vuln;
    if(fx.weak)target.weak+=fx.weak;
    if(fx.poison)target.poison+=fx.poison;
    if(fx.doublePoison)target.poison*=2;
    if(fx.triplePoison)target.poison*=3;
  }
  if(fx.draw)drawCards(b,fx.draw);
  (fx.exhaust?b.exhaust:b.discard).push(card);
  b.log.push('Played '+CARDS[card.id].name+(card.up?'+':''));
  checkWin(b);
  return{ok:true};
}
function endTurn(b){
  if(b.done)return b;
  b.discard.push(...b.hand);b.hand=[];
  for(const e of aliveEnemies(b)){
    if(e.poison>0){e.hp-=e.poison;b.run.score+=e.poison;e.poison--;if(e.hp<=0){e.dead=true;b.run.kills++;continue;}}
    e.block=0;
    const mv=e.intent;
    if(mv.kind==='attack'){
      let dmg=mv.dmg+e.str;if(e.weak>0)dmg=Math.floor(dmg*0.75);
      for(let i=0;i<(mv.hits||1);i++){damagePlayer(b,dmg);if(b.done)return b;}
      b.log.push(e.name+' attacks for '+dmg+(mv.hits?' x'+mv.hits:''));
    }else if(mv.kind==='block'){e.block+=mv.block||0;if(mv.str)e.str+=mv.str;b.log.push(e.name+' defends.');}
    else if(mv.kind==='buff'){if(mv.str)e.str+=mv.str;b.log.push(e.name+' grows stronger.');}
    else if(mv.kind==='debuff'){if(mv.weak)b.weak+=mv.weak;if(mv.vuln)b.vuln+=mv.vuln;b.log.push(e.name+' curses you.');}
    if(e.vuln>0)e.vuln--;if(e.weak>0)e.weak--;
    rollIntent(b.run,e);
  }
  if(b.weak>0)b.weak--;if(b.vuln>0)b.vuln--;
  if(checkWin(b))return b;
  startTurn(b);
  return b;
}
function intentText(e){
  const mv=e.intent;if(!mv)return'';
  if(mv.kind==='attack'){let d=mv.dmg+e.str;if(e.weak>0)d=Math.floor(d*0.75);return'⚔️ '+(mv.hits?d+'×'+mv.hits:d);}
  if(mv.kind==='block')return'🛡️ Block';
  if(mv.kind==='buff')return'⬆️ Buff';
  return'🌀 Debuff';
}

const EmberDeck={CARDS,ENEMIES,RELICS,createRun,reachable,pickRewardCards,gainRelic,randomRelic,
  startCombat,playCard,endTurn,cardCost,cardFx,cardText,aliveEnemies,intentText,starterDeck,hashSeed};
if(typeof module!=='undefined'&&module.exports)module.exports=EmberDeck;

// ---------- browser UI ----------
if(typeof document!=='undefined'){
  const $=s=>document.querySelector(s);
  const params=new URLSearchParams(location.search);
  let run=null,battle=null,screen='title',selected=-1,reward=null,shop=null,eventState=null,message='';
  const best=()=>+(localStorage.getItem('ember-deck-best')||0);

  function el(html){const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild;}
  function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
  function cardHTML(card,extra){
    const base=CARDS[card.id];
    return '<div class="card rarity-'+base.rarity+' '+(extra||'')+'" data-card>'+
      '<div class="cost">'+cardCost(card)+'</div><div class="card-icon">'+base.icon+'</div>'+
      '<div class="card-name">'+base.name+(card.up?'+':'')+'</div>'+
      '<div class="card-type">'+base.type+' · '+base.rarity+'</div>'+
      '<div class="card-text">'+esc(cardText(card))+'</div></div>';
  }
  function hud(){
    return '<div class="hud"><span>❤️ '+run.hp+'/'+run.maxHp+'</span><span>💰 '+run.gold+'</span>'+
      '<span>🃏 Deck '+run.deck.length+'</span><span>🏔️ Floor '+(run.floor+1)+'/10</span>'+
      '<span>⭐ '+run.score+'</span><span class="relics">'+run.relics.map(r=>'<span title="'+esc(RELICS[r].name+': '+RELICS[r].text)+'">'+RELICS[r].icon+'</span>').join(' ')+'</span></div>';
  }
  function render(){
    const app=$('#app');
    if(screen==='title')return renderTitle(app);
    if(screen==='map')return renderMap(app);
    if(screen==='battle')return renderBattle(app);
    if(screen==='reward')return renderReward(app);
    if(screen==='rest')return renderRest(app);
    if(screen==='shop')return renderShop(app);
    if(screen==='event')return renderEvent(app);
    if(screen==='upgrade')return renderUpgrade(app);
    if(screen==='remove')return renderRemove(app);
    if(screen==='end')return renderEnd(app);
  }
  function renderTitle(app){
    app.innerHTML='<div class="title-screen"><div class="flame">🔥</div><h1>EMBER DECK</h1>'+
      '<p class="tag">A roguelike deckbuilder. Climb 10 floors, draft a deck, slay the Guardian.</p>'+
      '<div class="how"><div>🗺️ Choose your path — fights, elites, shops, rests, events</div>'+
      '<div>🃏 3 Energy per turn · enemies show their intent · Block resets each turn</div>'+
      '<div>🎁 Win cards &amp; relics, upgrade at rests, thin your deck at shops</div></div>'+
      '<button class="big" id="start">▶ Start Run</button>'+
      '<p class="seed">Seed <input id="seed" value="'+esc(params.get('seed')||Math.floor(Math.random()*99999))+'"> · Best score '+best()+'</p></div>';
    $('#start').onclick=()=>{newRun($('#seed').value);};
  }
  function newRun(seed){
    run=createRun(seed);battle=null;message='';
    screen='map';render();
  }
  const NODE_ICON={battle:'⚔️',elite:'💀',rest:'🔥',shop:'🛒',event:'❓',boss:'🤖'};
  function renderMap(app){
    const reach=reachable(run);
    let rows='';
    for(let r=run.map.length-1;r>=0;r--){
      rows+='<div class="map-row">';
      for(const n of run.map[r]){
        const can=reach.includes(n);
        rows+='<button class="node '+(n.visited?'visited ':'')+(can?'can ':'')+(n.type==='boss'?'boss':'')+'" '+(can?'data-r="'+n.r+'" data-c="'+n.c+'"':'disabled')+
          ' title="'+n.type+'">'+NODE_ICON[n.type]+'<small>'+n.type+'</small></button>';
      }
      rows+='</div>';
    }
    app.innerHTML=hud()+'<h2>Choose your path</h2>'+(message?'<p class="msg">'+esc(message)+'</p>':'')+
      '<div class="map">'+rows+'</div><p class="hint">Floor '+(run.floor+1)+' of 10 · the Guardian waits at the top.</p>';
    app.querySelectorAll('.node.can').forEach(btn=>btn.onclick=()=>{
      const n=run.map[+btn.dataset.r][+btn.dataset.c];enterNode(n);
    });
  }
  function enterNode(n){
    n.visited=true;run.pos=n;message='';
    if(n.type==='battle'||n.type==='elite'||n.type==='boss'){
      battle=startCombat(run,n.type);selected=-1;screen='battle';
    }else if(n.type==='rest'){screen='rest';}
    else if(n.type==='shop'){openShop();}
    else if(n.type==='event'){openEvent();}
    render();
  }
  function advance(){
    run.floor++;
    if(run.over){screen='end';}
    else screen='map';
    render();
  }
  function renderBattle(app){
    const b=battle;
    const enemies=b.enemies.map((e,i)=>{
      if(e.dead)return '<div class="enemy dead"><div class="e-icon">💀</div><div class="e-name">'+e.name+'</div></div>';
      const statuses=[e.block?'🛡️'+e.block:'',e.str?'💪'+e.str:'',e.vuln?'💔'+e.vuln:'',e.weak?'😖'+e.weak:'',e.poison?'☠️'+e.poison:''].filter(Boolean).join(' ');
      return '<div class="enemy '+(selected>=0?'targetable':'')+'" data-enemy="'+i+'">'+
        '<div class="intent" title="Next move">'+intentText(e)+'</div><div class="e-icon">'+e.icon+'</div>'+
        '<div class="e-name">'+e.name+'</div>'+
        '<div class="hpbar"><div style="width:'+Math.max(0,e.hp/e.maxHp*100)+'%"></div><span>'+e.hp+'/'+e.maxHp+'</span></div>'+
        '<div class="status">'+statuses+'</div></div>';
    }).join('');
    const hand=b.hand.map((c,i)=>{
      const afford=cardCost(c)<=b.energy;
      return '<div class="hand-card '+(afford?'':'unafford')+' '+(i===selected?'selected':'')+'" data-hand="'+i+'">'+cardHTML(c)+'</div>';
    }).join('');
    const pstatus=[b.block?'🛡️'+b.block:'',b.str?'💪'+b.str:'',b.dex?'🦶'+b.dex:'',b.weak?'😖'+b.weak:'',b.vuln?'💔'+b.vuln:''].filter(Boolean).join(' ');
    app.innerHTML=hud()+
      '<div class="battle-top"><div class="player"><div class="e-icon">🧙</div><div class="e-name">You</div>'+
      '<div class="hpbar player-hp"><div style="width:'+Math.max(0,run.hp/run.maxHp*100)+'%"></div><span>'+run.hp+'/'+run.maxHp+'</span></div>'+
      '<div class="status">'+pstatus+'</div><div class="energy">'+'●'.repeat(b.energy)+'○'.repeat(Math.max(0,3-b.energy))+' '+b.energy+' Energy</div></div>'+
      '<div class="enemies">'+enemies+'</div></div>'+
      '<div class="battle-mid"><span>Draw '+b.drawPile.length+'</span><span>Turn '+b.turn+'</span>'+
      '<span>Discard '+b.discard.length+'</span><span>Exhaust '+b.exhaust.length+'</span>'+
      '<button class="endturn" id="endturn">End Turn ⏭️</button></div>'+
      '<div class="hand">'+hand+'</div>'+
      '<div class="log">'+b.log.slice(-3).map(esc).join('<br>')+'</div>'+
      '<p class="hint">'+(selected>=0?'Click an enemy to strike — or click the card again to cancel.':'Click a card to play it. Attacks need a target.')+'</p>';
    app.querySelectorAll('[data-hand]').forEach(elm=>elm.onclick=()=>clickCard(+elm.dataset.hand));
    app.querySelectorAll('[data-enemy]').forEach(elm=>elm.onclick=()=>clickEnemy(+elm.dataset.enemy));
    $('#endturn').onclick=()=>{selected=-1;endTurn(b);afterBattleAction();};
  }
  function needsTarget(card){const fx=cardFx(card);return fx.aoe==null&&(fx.dmg!=null||fx.doublePoison||fx.triplePoison||(fx.vuln!=null&&fx.dmg==null));}
  function clickCard(i){
    const card=battle.hand[i];if(!card)return;
    if(cardCost(card)>battle.energy){message='Not enough Energy';return;}
    if(needsTarget(card)&&aliveEnemies(battle).length>1){
      selected=selected===i?-1:i;render();return;
    }
    const t=battle.enemies.findIndex(e=>!e.dead);
    playCard(battle,i,t);selected=-1;afterBattleAction();
  }
  function clickEnemy(i){
    if(selected<0)return;
    playCard(battle,selected,i);selected=-1;afterBattleAction();
  }
  function afterBattleAction(){
    if(battle.done){
      if(battle.won){
        if(run.won){screen='end';}
        else{
          reward={cards:pickRewardCards(run,3),gold:battle.goldReward,
            relic:battle.kind==='elite'?randomRelic(run):null};
          if(reward.relic)gainRelic(run,reward.relic);
          screen='reward';
        }
      }else screen='end';
    }
    render();
  }
  function renderReward(app){
    app.innerHTML=hud()+'<h2>🏆 Victory! +'+reward.gold+' Gold</h2>'+
      (reward.relic?'<p class="msg">Relic gained: '+RELICS[reward.relic].icon+' <b>'+RELICS[reward.relic].name+'</b> — '+esc(RELICS[reward.relic].text)+'</p>':'')+
      '<p>Choose a card to add to your deck:</p><div class="choices">'+
      reward.cards.map((id,i)=>'<div class="choice" data-reward="'+i+'">'+cardHTML({id,up:false})+'</div>').join('')+
      '</div><button class="big ghost" id="skip">Skip card</button>';
    app.querySelectorAll('[data-reward]').forEach(elm=>elm.onclick=()=>{
      run.deck.push({id:reward.cards[+elm.dataset.reward],up:false});message='Added '+CARDS[reward.cards[+elm.dataset.reward]].name+' to your deck.';advance();
    });
    $('#skip').onclick=()=>{message='Skipped the card reward.';advance();};
  }
  function renderRest(app){
    const healAmt=Math.floor(run.maxHp*0.3);
    app.innerHTML=hud()+'<h2>🔥 Rest Site</h2><div class="choices">'+
      '<button class="option" id="heal">😴 Rest<br><small>Heal '+healAmt+' HP</small></button>'+
      '<button class="option" id="smith">⚒️ Smith<br><small>Upgrade a card</small></button></div>';
    $('#heal').onclick=()=>{run.hp=Math.min(run.maxHp,run.hp+healAmt);message='Rested. Healed '+healAmt+' HP.';advance();};
    $('#smith').onclick=()=>{screen='upgrade';render();};
  }
  function renderUpgrade(app){
    const upgradable=run.deck.map((c,i)=>({c,i})).filter(x=>!x.c.up);
    app.innerHTML=hud()+'<h2>⚒️ Choose a card to upgrade</h2><div class="deck-grid">'+
      upgradable.map(x=>'<div class="choice" data-up="'+x.i+'">'+cardHTML(x.c)+'</div>').join('')+'</div>'+
      '<button class="big ghost" id="back">Back</button>';
    app.querySelectorAll('[data-up]').forEach(elm=>elm.onclick=()=>{
      const c=run.deck[+elm.dataset.up];c.up=true;message='Upgraded '+CARDS[c.id].name+'.';advance();
    });
    $('#back').onclick=()=>{screen='rest';render();};
  }
  function openShop(){
    shop={cards:pickRewardCards(run,3).map(id=>({id,price:CARDS[id].rarity==='rare'?150:CARDS[id].rarity==='uncommon'?75:50,sold:false})),
      relic:randomRelic(run),relicPrice:150,relicSold:false};
    screen='shop';
  }
  function renderShop(app){
    app.innerHTML=hud()+'<h2>🛒 Merchant</h2>'+(message?'<p class="msg">'+esc(message)+'</p>':'')+
      '<div class="choices">'+shop.cards.map((s,i)=>'<div class="shop-item">'+cardHTML({id:s.id,up:false})+
      '<button data-buy="'+i+'" '+(s.sold||run.gold<s.price?'disabled':'')+'>'+(s.sold?'Sold':'💰 '+s.price)+'</button></div>').join('')+'</div>'+
      '<div class="shop-row">'+
      (shop.relic?'<button class="option" id="buyrelic" '+(shop.relicSold||run.gold<shop.relicPrice?'disabled':'')+'>'+RELICS[shop.relic].icon+' '+RELICS[shop.relic].name+'<br><small>'+esc(RELICS[shop.relic].text)+'</small><br>'+(shop.relicSold?'Sold':'💰 '+shop.relicPrice)+'</button>':'')+
      '<button class="option" id="remove" '+(run.gold<run.removeCost?'disabled':'')+'>✂️ Remove a card<br><small>💰 '+run.removeCost+'</small></button>'+
      '<button class="option" id="leave">🚪 Leave</button></div>';
    app.querySelectorAll('[data-buy]').forEach(btn=>btn.onclick=()=>{
      const s=shop.cards[+btn.dataset.buy];run.gold-=s.price;s.sold=true;
      run.deck.push({id:s.id,up:false});message='Bought '+CARDS[s.id].name+'.';render();
    });
    const br=$('#buyrelic');if(br)br.onclick=()=>{run.gold-=shop.relicPrice;shop.relicSold=true;gainRelic(run,shop.relic);message='Bought '+RELICS[shop.relic].name+'.';render();};
    $('#remove').onclick=()=>{screen='remove';render();};
    $('#leave').onclick=()=>advance();
  }
  function renderRemove(app){
    app.innerHTML=hud()+'<h2>✂️ Remove a card (💰 '+run.removeCost+')</h2><div class="deck-grid">'+
      run.deck.map((c,i)=>'<div class="choice" data-rm="'+i+'">'+cardHTML(c)+'</div>').join('')+'</div>'+
      '<button class="big ghost" id="back">Back</button>';
    app.querySelectorAll('[data-rm]').forEach(elm=>elm.onclick=()=>{
      const c=run.deck.splice(+elm.dataset.rm,1)[0];run.gold-=run.removeCost;run.removeCost+=25;
      message='Removed '+CARDS[c.id].name+'.';screen='shop';render();
    });
    $('#back').onclick=()=>{screen='shop';render();};
  }
  const EVENTS=[
    {title:'🗿 Forgotten Shrine',text:'An ember idol hums. Offer blood, or take its gold?',
     choices:[{label:'🩸 Offer 8 HP — gain a relic',fn(){run.hp=Math.max(1,run.hp-8);const r=randomRelic(run);if(r){gainRelic(run,r);return 'The idol grants '+RELICS[r].icon+' '+RELICS[r].name+'.';}return 'The idol is silent.';}},
              {label:'💰 Take 60 Gold',fn(){run.gold+=60;return 'You pocket 60 Gold.';}}]},
    {title:'📚 Dusty Library',text:'Forbidden pages flutter. Study, or rest among the stacks?',
     choices:[{label:'📖 Study — upgrade a random card',fn(){const pool=run.deck.filter(c=>!c.up);if(pool.length){const c=pool[Math.floor(run.rng()*pool.length)];c.up=true;return 'Upgraded '+CARDS[c.id].name+'.';}return 'Nothing left to learn.';}},
              {label:'😴 Rest — heal 15 HP',fn(){run.hp=Math.min(run.maxHp,run.hp+15);return 'You wake refreshed.';}}]},
    {title:'🎲 Gambler\'s Den',text:'A gremlin grins over three cups. Wager 30 Gold?',
     choices:[{label:'🎲 Wager 30 Gold',fn(){if(run.gold<30)return 'Not enough Gold.';run.gold-=30;if(run.rng()<0.5){run.gold+=90;return 'You win 90 Gold!';}return 'The cup was empty.';}},
              {label:'🚶 Walk away',fn(){return 'You keep your Gold.';}}]},
  ];
  function openEvent(){eventState=EVENTS[Math.floor(run.rng()*EVENTS.length)];screen='event';}
  function renderEvent(app){
    app.innerHTML=hud()+'<h2>'+eventState.title+'</h2><p class="event-text">'+esc(eventState.text)+'</p>'+
      '<div class="choices">'+eventState.choices.map((c,i)=>'<button class="option" data-ev="'+i+'">'+esc(c.label)+'</button>').join('')+'</div>';
    app.querySelectorAll('[data-ev]').forEach(btn=>btn.onclick=()=>{
      message=eventState.choices[+btn.dataset.ev].fn();advance();
    });
  }
  function renderEnd(app){
    const score=run.score+(run.won?1000:0)+run.floor*25;
    if(score>best())localStorage.setItem('ember-deck-best',score);
    app.innerHTML='<div class="title-screen"><div class="flame">'+(run.won?'👑':'💀')+'</div>'+
      '<h1>'+(run.won?'THE GUARDIAN FALLS':'YOU DIED')+'</h1>'+
      '<p class="tag">'+(run.won?'The ember climbs on. Victory!':'The tower keeps its ember… this time.')+'</p>'+
      '<div class="how"><div>🏔️ Reached floor '+(run.floor+1)+' / 10</div><div>⚔️ Combats '+run.combats+' · Kills '+run.kills+'</div>'+
      '<div>🃏 Final deck '+run.deck.length+' cards · Relics '+run.relics.length+'</div>'+
      '<div>⭐ Score <b>'+score+'</b> · Best '+best()+'</div></div>'+
      '<button class="big" id="again">▶ New Run</button></div>';
    $('#again').onclick=()=>{screen='title';render();};
  }

  // screenshot / demo states: ?shot=title|map|battle|reward
  const shot=params.get('shot');
  if(shot==='map'||shot==='battle'||shot==='reward'){
    run=createRun(params.get('seed')||'ember-demo');
    run.relics=['lantern','vajra'];run.gold=164;run.floor=3;
    if(shot==='map'){run.map[0][1].visited=true;run.map[1][1].visited=true;run.map[2][2].visited=true;run.pos=run.map[2][2];screen='map';}
    if(shot==='battle'){
      run.deck.push({id:'inflame',up:false},{id:'cleave',up:true},{id:'venom',up:false},{id:'shrug',up:false});
      battle=startCombat(run,'elite');screen='battle';
    }
    if(shot==='reward'){
      reward={cards:['bludgeon','adrenaline','catalyst'],gold:47,relic:'anchor'};
      gainRelic(run,'anchor');screen='reward';
    }
  }
  render();
}
