'use strict';
/* Logic tests + greedy-bot balance simulation. Run: node test.js */
const assert = require('node:assert');
const G = require('./game/game.js');

let passed = 0;
function ok(cond, msg) { assert.ok(cond, msg); passed++; }

// --- card / enemy data sanity ---
for (const [id, c] of Object.entries(G.CARDS)) {
  ok(c.name && c.icon && c.text, id + ' has name/icon/text');
  ok(c.cost >= 0 && c.cost <= 3, id + ' cost in range');
}
ok(Object.keys(G.CARDS).length >= 24, 'at least 24 cards');
ok(G.starterDeck().length === 10, 'starter deck is 10 cards');

// --- determinism: same seed, same map ---
const a = G.createRun('seed-1'), b = G.createRun('seed-1');
assert.deepStrictEqual(
  a.map.map(r => r.map(n => n.type)),
  b.map.map(r => r.map(n => n.type)));
passed++;
ok(a.map.length === 10, 'map has 10 floors');
ok(a.map[9][0].type === 'boss', 'top floor is the boss');
ok(a.map[8].every(n => n.type === 'rest'), 'floor before boss is rest');
ok(G.reachable(a).length === 3, 'three starting nodes');

// --- combat basics ---
{
  const run = G.createRun('combat');
  const battle = G.startCombat(run, 'battle');
  ok(battle.hand.length === 5, 'opening hand is 5');
  ok(battle.energy === 3, 'starts with 3 energy');
  ok(battle.enemies.every(e => e.intent), 'enemies show intent');
  const total = battle.drawPile.length + battle.hand.length;
  ok(total === 10, 'deck conserved at combat start');

  // play every affordable card, targeting first living enemy
  let guard = 0;
  while (!battle.done && guard++ < 200) {
    const i = battle.hand.findIndex(c => G.cardCost(c) <= battle.energy);
    if (i === -1) { G.endTurn(battle); continue; }
    const t = battle.enemies.findIndex(e => !e.dead);
    const before = battle.energy;
    const res = G.playCard(battle, i, t);
    ok(res.ok, 'card play succeeds');
    ok(battle.energy <= before, 'energy never increases from a normal card cost check');
    if (battle.hand.length === 0 && !battle.done) G.endTurn(battle);
  }
  ok(battle.done, 'combat terminates');
  ok(run.hp >= 0 && run.hp <= run.maxHp, 'hp within bounds');
}

// --- block absorbs, vulnerable amplifies ---
{
  const run = G.createRun('block');
  run.deck = [{ id: 'defend', up: false }, { id: 'bash', up: false },
    ...Array(8).fill({ id: 'strike', up: false })];
  const battle = G.startCombat(run, 'battle');
  battle.hand = [{ id: 'defend', up: false }]; battle.energy = 3;
  G.playCard(battle, 0, 0);
  ok(battle.block === 5, 'Defend gives 5 block');
  battle.hand = [{ id: 'bash', up: false }]; battle.energy = 3;
  const e = battle.enemies[0]; e.block = 0;
  const hpBefore = e.hp;
  G.playCard(battle, 0, 0);
  ok(e.hp === hpBefore - 8, 'Bash deals 8');
  ok(e.vuln === 2, 'Bash applies 2 vulnerable');
  battle.hand = [{ id: 'strike', up: false }]; battle.energy = 3;
  const hp2 = e.hp;
  G.playCard(battle, 0, 0);
  ok(e.hp === hp2 - 9, 'Strike vs vulnerable deals floor(6*1.5)=9');
}

// --- rewards & relics ---
{
  const run = G.createRun('rewards');
  const picks = G.pickRewardCards(run, 3);
  ok(picks.length === 3 && new Set(picks).size === 3, 'three distinct reward cards');
  ok(picks.every(id => G.CARDS[id].rarity !== 'starter'), 'rewards are not starter cards');
  ok(G.gainRelic(run, 'ember') && run.maxHp === 95, 'Ember Heart +10 max hp');
  ok(!G.gainRelic(run, 'ember'), 'relic cannot be gained twice');
}

// --- greedy bot full-run simulation (balance check) ---
function botRun(seed) {
  const run = G.createRun(seed);
  let steps = 0;
  while (!run.over && steps++ < 500) {
    const options = G.reachable(run);
    if (!options.length) break;
    // prefer: rest when hurt, elite when healthy, else first
    let node = options[0];
    if (run.hp < run.maxHp * 0.45) node = options.find(n => n.type === 'rest') || node;
    else if (run.hp > run.maxHp * 0.8) node = options.find(n => n.type === 'elite') || node;
    else node = options.find(n => n.type === 'battle') || node;
    node.visited = true; run.pos = node;

    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const battle = G.startCombat(run, node.type);
      let guard = 0;
      while (!battle.done && guard++ < 300) {
        // play highest-damage affordable card; block if enemy hits hard
        const incoming = battle.enemies.filter(e => !e.dead && e.intent.kind === 'attack')
          .reduce((s, e) => s + e.intent.dmg * (e.intent.hits || 1), 0);
        let best = -1, bestScore = -1;
        battle.hand.forEach((c, i) => {
          if (G.cardCost(c) > battle.energy) return;
          const fx = G.cardFx(c);
          let score = (fx.dmg || 0) * (fx.hits || 1) + (fx.aoe || 0) * 2 +
            (fx.block || 0) * (incoming > battle.block ? 1.2 : 0.4) +
            (fx.draw || 0) * 3 + (fx.str || 0) * 6 + (fx.poison || 0) + (fx.heal || 0);
          if (score > bestScore) { bestScore = score; best = i; }
        });
        if (best === -1) { G.endTurn(battle); continue; }
        const t = battle.enemies.findIndex(e => !e.dead);
        if (!G.playCard(battle, best, t).ok) G.endTurn(battle);
      }
      if (battle.won && !run.over) {
        const picks = G.pickRewardCards(run, 3);
        // take the priciest-rarity card; skip if deck already fat
        if (run.deck.length < 22) run.deck.push({ id: picks[0], up: false });
        if (node.type === 'elite') { const r = G.randomRelic(run); if (r) G.gainRelic(run, r); }
      }
    } else if (node.type === 'rest') {
      if (run.hp < run.maxHp * 0.6) run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      else { const c = run.deck.find(c => !c.up); if (c) c.up = true; }
    } else if (node.type === 'shop') {
      const picks = G.pickRewardCards(run, 3);
      if (run.gold >= 75) { run.gold -= 75; run.deck.push({ id: picks[0], up: false }); }
    } else if (node.type === 'event') {
      run.gold += 30;
    }
    run.floor++;
  }
  return run;
}
{
  let wins = 0, floors = 0; const N = 300;
  for (let i = 0; i < N; i++) {
    const run = botRun('bot-' + i);
    if (run.won) wins++;
    floors += run.floor;
    ok(run.hp >= 0, 'bot run hp sane');
    ok(run.deck.length >= 10, 'deck never shrinks below starter in sim');
  }
  const winRate = wins / N, avgFloor = floors / N;
  console.log(`bot sim: ${N} runs, win rate ${(winRate * 100).toFixed(1)}%, avg floor reached ${avgFloor.toFixed(2)}/10`);
  ok(avgFloor > 4, 'bot usually gets past the early floors');
  ok(winRate < 0.95, 'game is not trivially auto-won');
}

console.log(`all ${passed} assertions passed`);
