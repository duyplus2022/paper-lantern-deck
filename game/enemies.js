// Paper Lantern Deck — market spirits and their readable intents.
// Every spirit shows what it will do next: ATTACK with a number, DEFEND,
// or BUFF — so the player plans the turn around the coming hit.
"use strict";
var ENEMY_LIBRARY = [
  { id: "dumpling-sprite", name: "Dumpling Sprite", hp: 28, tier: "normal", art: "dumpling",
    moves: [
      { kind: "attack", value: 6, label: "Steamy Slap" },
      { kind: "defend", value: 6, label: "Pleated Guard" },
      { kind: "attack", value: 8, label: "Hot Splash" }
    ] },
  { id: "umbrella-ghost", name: "Umbrella Ghost", hp: 36, tier: "normal", art: "umbrella",
    moves: [
      { kind: "attack", value: 7, label: "Rib Poke" },
      { kind: "attack", value: 5, label: "Drizzle Jab" },
      { kind: "buff", value: 2, label: "Open Wide" }
    ] },
  { id: "teapot-imp", name: "Teapot Imp", hp: 42, tier: "normal", art: "teapot",
    moves: [
      { kind: "attack", value: 9, label: "Boiling Spout" },
      { kind: "defend", value: 8, label: "Iron Lid" },
      { kind: "attack", value: 6, label: "Steam Jet" },
      { kind: "buff", value: 2, label: "Brew Stronger" }
    ] },
  { id: "kite-wraith", name: "Kite Wraith", hp: 52, tier: "elite", art: "kite",
    moves: [
      { kind: "attack", value: 11, label: "String Slash" },
      { kind: "buff", value: 3, label: "Catch the Wind" },
      { kind: "attack", value: 8, label: "Tail Whip" },
      { kind: "defend", value: 10, label: "Paper Dive" }
    ] },
  { id: "noodle-serpent", name: "Noodle Serpent", hp: 58, tier: "elite", art: "serpent",
    moves: [
      { kind: "attack", value: 10, label: "Broth Bite" },
      { kind: "attack", value: 13, label: "Coil Crush" },
      { kind: "defend", value: 9, label: "Slippery Skin" },
      { kind: "buff", value: 2, label: "Simmer" }
    ] },
  { id: "lantern-eater", name: "The Lantern Eater", hp: 118, tier: "boss", art: "eater",
    moves: [
      { kind: "attack", value: 12, label: "Devour Light" },
      { kind: "defend", value: 12, label: "Iron Maw" },
      { kind: "attack", value: 15, label: "Snuffing Bite" },
      { kind: "buff", value: 3, label: "Feast on Glow" },
      { kind: "attack", value: 10, label: "Ash Breath" }
    ] }
];

function findEnemyDef(enemyId) {
  for (var i = 0; i < ENEMY_LIBRARY.length; i++) {
    if (ENEMY_LIBRARY[i].id === enemyId) return ENEMY_LIBRARY[i];
  }
  return ENEMY_LIBRARY[0];
}

function spawnEnemy(enemyId, hpBonus) {
  var def = findEnemyDef(enemyId);
  var maxHp = def.hp + (hpBonus || 0);
  return {
    uid: enemyId + "-" + Math.floor(Math.random() * 1000000000),
    id: def.id, name: def.name, art: def.art, tier: def.tier,
    hp: maxHp, maxHp: maxHp, block: 0, ink: 0, strength: 0,
    moveIndex: 0, intent: def.moves[0]
  };
}

function pickEncounter(kind, floor, rng) {
  if (kind === "boss") return [spawnEnemy("lantern-eater", 0)];
  if (kind === "elite") {
    var eliteId = rng() < 0.5 ? "kite-wraith" : "noodle-serpent";
    return [spawnEnemy(eliteId, Math.floor(floor / 2))];
  }
  var roll = rng();
  if (floor >= 3 && roll < 0.35) {
    return [spawnEnemy("dumpling-sprite", floor), spawnEnemy("umbrella-ghost", floor)];
  }
  if (roll < 0.45) return [spawnEnemy("dumpling-sprite", floor)];
  if (roll < 0.75) return [spawnEnemy("umbrella-ghost", floor)];
  return [spawnEnemy("teapot-imp", floor)];
}

function advanceIntent(enemy) {
  var def = findEnemyDef(enemy.id);
  enemy.moveIndex = (enemy.moveIndex + 1) % def.moves.length;
  enemy.intent = def.moves[enemy.moveIndex];
  return enemy.intent;
}

function intentBadgeHtml(enemy) {
  var intent = enemy.intent;
  if (intent.kind === "attack") {
    var total = intent.value + enemy.strength;
    return '<span class="intent-badge intent-attack">' + intentIconSvg("attack") + " ATTACK " + total + "</span>";
  }
  if (intent.kind === "defend") {
    return '<span class="intent-badge intent-defend">' + intentIconSvg("defend") + " DEFEND +" + intent.value + "</span>";
  }
  if (intent.kind === "buff") {
    return '<span class="intent-badge intent-buff">' + intentIconSvg("buff") + " BUFF +" + intent.value + " STR</span>";
  }
  return '<span class="intent-badge intent-debuff">CURSE</span>';
}

function intentIconSvg(kind) {
  if (kind === "attack") return '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M4 20 L16 8 L20 4 L17 11 L8 20Z" fill="#fff"/><rect x="3" y="17" width="7" height="3" rx="1" fill="#ffd27a" transform="rotate(-40 6 18)"/></svg>';
  if (kind === "defend") return '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M12 2 L20 5 V11 C20 17 16 20 12 22 C8 20 4 17 4 11 V5Z" fill="#dff4ff"/></svg>';
  return '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M12 21 V8 M6 13 L12 6 L18 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function describeIntent(enemy) {
  var intent = enemy.intent;
  if (intent.kind === "attack") return enemy.name + " will use " + intent.label + " for " + (intent.value + enemy.strength) + " damage.";
  if (intent.kind === "defend") return enemy.name + " will use " + intent.label + " and gain " + intent.value + " Block.";
  if (intent.kind === "buff") return enemy.name + " will use " + intent.label + " and gain +" + intent.value + " Strength.";
  return enemy.name + " is gathering itself.";
}

function enemyArtSvg(artKey) {
  var art = {
    dumpling: '<svg viewBox="0 0 128 128"><path d="M24 84 a40 30 0 0 1 80 0 q-10 8 -20 2 q-10 8 -20 0 q-10 8 -20 0 q-10 6 -20 -2Z" fill="#fff3d6" stroke="#c9b48a" stroke-width="3"/><circle cx="50" cy="66" r="4" fill="#2b2118"/><circle cx="78" cy="66" r="4" fill="#2b2118"/><path d="M56 78 q8 6 16 0" fill="none" stroke="#e63a2e" stroke-width="3" stroke-linecap="round"/><path d="M40 40 q4 -8 0 -14 M64 38 q4 -8 0 -14 M88 40 q4 -8 0 -14" stroke="#5ec8e6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    umbrella: '<svg viewBox="0 0 128 128"><path d="M14 58 a50 38 0 0 1 100 0 q-12 -8 -25 0 q-12 -8 -25 0 q-12 -8 -25 0 q-13 -8 -25 0Z" fill="#e63a2e" stroke="#b9271c" stroke-width="3"/><path d="M64 58 V102 q0 10 -12 8" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="42" r="4" fill="#fff"/><circle cx="80" cy="42" r="4" fill="#fff"/><circle cx="48" cy="42" r="2" fill="#2b2118"/><circle cx="80" cy="42" r="2" fill="#2b2118"/></svg>',
    teapot: '<svg viewBox="0 0 128 128"><path d="M34 58 q-16 -4 -18 10 q-1 12 14 14Z" fill="#2e9d86"/><path d="M92 60 q16 -10 20 4 q2 12 -12 16Z" fill="#2e9d86"/><path d="M32 52 h64 v18 a30 24 0 0 1 -64 0Z" fill="#37c978" stroke="#14663c" stroke-width="3"/><rect x="52" y="40" width="24" height="10" rx="4" fill="#14663c"/><circle cx="52" cy="70" r="4" fill="#123"/><circle cx="76" cy="70" r="4" fill="#123"/><path d="M56 84 q8 5 16 0" stroke="#123" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M50 30 q4 -8 0 -13 M70 30 q4 -8 0 -13" stroke="#5ec8e6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    kite: '<svg viewBox="0 0 128 128"><path d="M64 8 L98 48 L64 92 L30 48Z" fill="#9a6ee8" stroke="#5b2d8e" stroke-width="3"/><path d="M64 8 V92 M30 48 H98" stroke="#5b2d8e" stroke-width="2"/><circle cx="52" cy="42" r="4" fill="#fff"/><circle cx="76" cy="42" r="4" fill="#fff"/><path d="M64 92 q-8 14 4 18 q10 4 4 12" fill="none" stroke="#ffd27a" stroke-width="3"/></svg>',
    serpent: '<svg viewBox="0 0 128 128"><path d="M18 96 q26 -34 52 -12 q22 18 40 -8" fill="none" stroke="#ffb43a" stroke-width="16" stroke-linecap="round"/><path d="M18 96 q26 -34 52 -12 q22 18 40 -8" fill="none" stroke="#ffe9b8" stroke-width="5" stroke-linecap="round"/><circle cx="104" cy="66" r="14" fill="#ffb43a" stroke="#a86f12" stroke-width="3"/><circle cx="100" cy="62" r="3" fill="#2b2118"/><path d="M114 70 l12 3 l-12 4" fill="#e63a2e"/></svg>',
    eater: '<svg viewBox="0 0 128 128"><ellipse cx="64" cy="62" rx="42" ry="48" fill="#3a2f7d" stroke="#141233" stroke-width="4"/><ellipse cx="64" cy="62" rx="24" ry="48" fill="#4a3f9e"/><path d="M30 66 q34 20 68 0 q-6 22 -34 22 q-28 0 -34 -22Z" fill="#141233"/><path d="M40 70 l6 10 l6 -9 M60 74 l6 9 l6 -9 M80 70 l6 10 l6 -9" fill="#fff3d6"/><circle cx="48" cy="42" r="6" fill="#ffb43a"/><circle cx="80" cy="42" r="6" fill="#ffb43a"/><circle cx="48" cy="42" r="2.5" fill="#141233"/><circle cx="80" cy="42" r="2.5" fill="#141233"/><rect x="52" y="8" width="24" height="8" rx="3" fill="#8a5a2b"/><path d="M64 110 v10" stroke="#e63a2e" stroke-width="4" stroke-linecap="round"/></svg>'
  };
  return art[artKey] || art.dumpling;
}

function livingEnemies(enemies) {
  return enemies.filter(function (e) { return e.hp > 0; });
}
