// Paper Lantern Deck — the paper-charm card library and market relics.
// Cards combine into plans: Ink Stain ticks, Bright Flame feeds every cut,
// Paper Crane and Kindle keep the hand and the lanterns flowing.
"use strict";
var CARD_LIBRARY = [
  { id: "paper-cut", name: "Paper Cut", cost: 1, type: "attack", target: "enemy", damage: 6,
    text: "Deal 6 damage.", art: "cut" },
  { id: "wax-shield", name: "Wax Shield", cost: 1, type: "skill", target: "self", block: 5,
    text: "Gain 5 Block.", art: "shield" },
  { id: "lantern-jab", name: "Lantern Jab", cost: 0, type: "attack", target: "enemy", damage: 3,
    text: "Deal 3 damage. Free — swing it anytime.", art: "jab" },
  { id: "festival-flurry", name: "Festival Flurry", cost: 2, type: "attack", target: "enemy", damage: 9, draw: 1,
    text: "Deal 9 damage. Draw 1 card.", art: "flurry" },
  { id: "ink-stain", name: "Ink Stain", cost: 1, type: "skill", target: "enemy", ink: 3,
    text: "Apply 3 Ink. Ink deals damage each turn, then fades by 1.", art: "ink" },
  { id: "bright-flame", name: "Bright Flame", cost: 1, type: "power", target: "self", strength: 2,
    text: "Gain 2 Brightness. Attacks deal +2 damage.", art: "flame" },
  { id: "paper-crane", name: "Paper Crane", cost: 1, type: "skill", target: "self", draw: 2,
    text: "Draw 2 cards.", art: "crane" },
  { id: "kindle", name: "Kindle", cost: 0, type: "skill", target: "self", energy: 1,
    text: "Gain 1 Energy.", art: "kindle" },
  { id: "festival-guard", name: "Festival Guard", cost: 2, type: "skill", target: "self", block: 12,
    text: "Gain 12 Block.", art: "guard" },
  { id: "vermilion-slash", name: "Vermilion Slash", cost: 2, type: "attack", target: "enemy", damage: 14,
    text: "Deal 14 damage.", art: "slash" },
  { id: "market-trick", name: "Night Market Trick", cost: 1, type: "skill", target: "self", block: 4, draw: 1,
    text: "Gain 4 Block. Draw 1 card.", art: "trick" },
  { id: "ember-call", name: "Ember Call", cost: 2, type: "attack", target: "all", damage: 8,
    text: "Deal 8 damage to ALL spirits.", art: "ember" },
  { id: "wax-melt", name: "Wax Melt", cost: 1, type: "attack", target: "enemy", damage: 5, ink: 2,
    text: "Deal 5 damage. Apply 2 Ink.", art: "melt" },
  { id: "lantern-shield", name: "Lantern Shield", cost: 1, type: "skill", target: "self", block: 7,
    text: "Gain 7 Block.", art: "lshield" },
  { id: "grand-illumination", name: "Grand Illumination", cost: 3, type: "attack", target: "enemy", damage: 18,
    text: "Deal 18 damage. The whole street lights up.", art: "grand" },
  { id: "tea-break", name: "Tea Break", cost: 1, type: "skill", target: "self", block: 3, heal: 3,
    text: "Gain 3 Block. Heal 3 HP.", art: "tea" }
];

var STARTER_DECK_IDS = [
  "paper-cut", "paper-cut", "paper-cut", "paper-cut", "paper-cut",
  "wax-shield", "wax-shield", "wax-shield", "wax-shield",
  "lantern-jab", "paper-crane"
];

var RELIC_LIBRARY = [
  { id: "brass-wick", name: "Brass Wick", text: "Start each fight with +1 Brightness.", icon: "wick" },
  { id: "paper-umbrella", name: "Paper Umbrella", text: "Start each fight with 6 Block.", icon: "umbrella" },
  { id: "jade-coin", name: "Jade Coin", text: "Gain 10 extra gold after each fight.", icon: "coin" },
  { id: "red-string", name: "Red String", text: "Heal 3 HP after each fight.", icon: "string" },
  { id: "moon-cake-tin", name: "Moon Cake Tin", text: "+10 Max HP and heal 10 now.", icon: "tin" },
  { id: "golden-bell", name: "Golden Bell", text: "Draw 1 extra card on the first turn of each fight.", icon: "bell" }
];

function findCardDef(cardId) {
  for (var i = 0; i < CARD_LIBRARY.length; i++) {
    if (CARD_LIBRARY[i].id === cardId) return CARD_LIBRARY[i];
  }
  return CARD_LIBRARY[0];
}

function findRelicDef(relicId) {
  for (var i = 0; i < RELIC_LIBRARY.length; i++) {
    if (RELIC_LIBRARY[i].id === relicId) return RELIC_LIBRARY[i];
  }
  return RELIC_LIBRARY[0];
}

function makeCardInstance(cardId, upgraded) {
  var def = findCardDef(cardId);
  var card = {
    uid: cardId + "-" + Math.floor(Math.random() * 1000000000),
    id: def.id, name: def.name, cost: def.cost, type: def.type, target: def.target,
    damage: def.damage || 0, block: def.block || 0, draw: def.draw || 0,
    energy: def.energy || 0, ink: def.ink || 0, strength: def.strength || 0,
    heal: def.heal || 0, art: def.art, upgraded: !!upgraded
  };
  if (card.upgraded) applyUpgrade(card);
  card.text = describeCard(card);
  return card;
}

function applyUpgrade(card) {
  card.name = card.name + "+";
  if (card.damage > 0) card.damage += 3;
  if (card.block > 0) card.block += 3;
  if (card.ink > 0) card.ink += 1;
  if (card.strength > 0) card.strength += 1;
  if (card.heal > 0) card.heal += 2;
  if (card.damage === 0 && card.block === 0 && card.ink === 0 && card.strength === 0) card.draw += 1;
}

function describeCard(card) {
  var parts = [];
  if (card.damage > 0) parts.push("Deal " + card.damage + " damage" + (card.target === "all" ? " to ALL spirits" : "") + ".");
  if (card.block > 0) parts.push("Gain " + card.block + " Block.");
  if (card.ink > 0) parts.push("Apply " + card.ink + " Ink.");
  if (card.strength > 0) parts.push("Gain " + card.strength + " Brightness.");
  if (card.draw > 0) parts.push("Draw " + card.draw + (card.draw === 1 ? " card." : " cards."));
  if (card.energy > 0) parts.push("Gain " + card.energy + " Energy.");
  if (card.heal > 0) parts.push("Heal " + card.heal + " HP.");
  return parts.join(" ");
}

function cardArtSvg(artKey) {
  var art = {
    cut: '<svg viewBox="0 0 64 64"><path d="M10 52 L46 14 L54 10 L50 18 L16 56 Z" fill="#e63a2e"/><rect x="8" y="50" width="14" height="6" rx="2" fill="#8a5a2b" transform="rotate(-38 15 53)"/></svg>',
    shield: '<svg viewBox="0 0 64 64"><path d="M32 6 L52 14 V30 C52 44 43 53 32 58 C21 53 12 44 12 30 V14 Z" fill="#5ec8e6" stroke="#1c5d7a" stroke-width="3"/><ellipse cx="32" cy="30" rx="8" ry="11" fill="#ffb43a"/></svg>',
    jab: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="34" rx="13" ry="16" fill="#ffb43a"/><rect x="25" y="14" width="14" height="5" rx="2" fill="#8a5a2b"/><path d="M44 24 L56 14 M46 32 L58 30" stroke="#e63a2e" stroke-width="4" stroke-linecap="round"/></svg>',
    flurry: '<svg viewBox="0 0 64 64"><path d="M8 44 Q24 20 38 34 T58 18" fill="none" stroke="#e63a2e" stroke-width="5" stroke-linecap="round"/><path d="M8 54 Q24 32 40 44" fill="none" stroke="#ffb43a" stroke-width="5" stroke-linecap="round"/></svg>',
    ink: '<svg viewBox="0 0 64 64"><path d="M32 6 C42 22 50 30 50 40 a18 14 0 1 1 -36 0 C14 30 22 22 32 6Z" fill="#2b2b6b"/><circle cx="26" cy="38" r="4" fill="#8d84c9"/></svg>',
    flame: '<svg viewBox="0 0 64 64"><path d="M32 4 C40 18 50 24 50 38 a18 16 0 1 1 -36 0 C14 26 24 18 32 4Z" fill="#ff7a3c"/><path d="M32 24 C37 32 40 35 40 41 a8 7 0 1 1 -16 0 C24 35 28 31 32 24Z" fill="#ffd27a"/></svg>',
    crane: '<svg viewBox="0 0 64 64"><path d="M8 40 L30 24 L26 40 L44 30 L56 18 L48 36 L58 44 L34 46 L26 56 L22 44 Z" fill="#fff" stroke="#c9b48a" stroke-width="2"/></svg>',
    kindle: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="14" ry="17" fill="#ffb43a"/><ellipse cx="32" cy="36" rx="7" ry="17" fill="#ffe9b8"/><rect x="24" y="15" width="16" height="5" rx="2" fill="#8a5a2b"/><rect x="24" y="52" width="16" height="5" rx="2" fill="#8a5a2b"/></svg>',
    guard: '<svg viewBox="0 0 64 64"><path d="M32 4 L54 12 V30 C54 46 44 55 32 60 C20 55 10 46 10 30 V12 Z" fill="#37c978" stroke="#14663c" stroke-width="3"/><path d="M20 30 L28 40 L46 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
    slash: '<svg viewBox="0 0 64 64"><path d="M12 52 L52 12" stroke="#e63a2e" stroke-width="7" stroke-linecap="round"/><path d="M20 56 L56 24" stroke="#ffb43a" stroke-width="4" stroke-linecap="round"/></svg>',
    trick: '<svg viewBox="0 0 64 64"><circle cx="24" cy="26" r="11" fill="#ffd27a" stroke="#a86f12" stroke-width="3"/><circle cx="42" cy="40" r="11" fill="#fff3d6" stroke="#a86f12" stroke-width="3"/><path d="M24 26 L42 40" stroke="#e63a2e" stroke-width="3"/></svg>',
    ember: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="10" fill="#ff7a3c"/><g stroke="#ffb43a" stroke-width="4" stroke-linecap="round"><path d="M32 8 V18 M32 46 V56 M8 32 H18 M46 32 H56 M15 15 L22 22 M42 42 L49 49 M49 15 L42 22 M22 42 L15 49"/></g></svg>',
    melt: '<svg viewBox="0 0 64 64"><rect x="18" y="18" width="28" height="32" rx="4" fill="#fff3d6" stroke="#c9b48a" stroke-width="2"/><path d="M18 26 Q26 34 30 26 Q36 36 46 26 V18 H18Z" fill="#ffb43a"/><path d="M32 6 C36 12 38 14 38 18 a6 5 0 1 1 -12 0 C26 14 28 12 32 6Z" fill="#ff7a3c"/></svg>',
    lshield: '<svg viewBox="0 0 64 64"><path d="M32 6 L52 14 V30 C52 44 43 53 32 58 C21 53 12 44 12 30 V14 Z" fill="#ffb43a" stroke="#a86f12" stroke-width="3"/><ellipse cx="32" cy="31" rx="7" ry="10" fill="#fff3d6"/></svg>',
    grand: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="34" rx="16" ry="19" fill="#ffb43a"/><ellipse cx="32" cy="34" rx="8" ry="19" fill="#fff3d6"/><g stroke="#e63a2e" stroke-width="3" stroke-linecap="round"><path d="M6 14 L14 20 M58 14 L50 20 M6 50 L14 44 M58 50 L50 44"/></g></svg>',
    tea: '<svg viewBox="0 0 64 64"><path d="M12 26 H46 V36 a12 10 0 0 1 -12 10 H24 a12 10 0 0 1 -12 -10Z" fill="#37c978"/><path d="M46 29 q10 2 6 10 q-3 6 -8 4" fill="none" stroke="#37c978" stroke-width="4"/><path d="M22 18 q3 -5 0 -9 M32 18 q3 -5 0 -9" stroke="#5ec8e6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
  };
  return art[artKey] || art.kindle;
}

function randomRewardCards(count, rng) {
  var pool = CARD_LIBRARY.filter(function (c) { return STARTER_DECK_IDS.indexOf(c.id) === -1 || c.id === "paper-crane"; });
  var picks = [];
  var guard = 0;
  while (picks.length < count && guard < 60) {
    guard++;
    var def = pool[Math.floor(rng() * pool.length)];
    var seen = picks.some(function (p) { return p.id === def.id; });
    if (!seen) picks.push(makeCardInstance(def.id, false));
  }
  return picks;
}

function relicIconSvg(iconKey) {
  var icons = {
    wick: '<svg viewBox="0 0 32 32" width="18" height="18"><rect x="14" y="6" width="4" height="16" fill="#8a5a2b"/><path d="M16 2 C19 6 20 8 20 11 a4 3 0 1 1 -8 0 C12 8 13 6 16 2Z" fill="#ff7a3c"/></svg>',
    umbrella: '<svg viewBox="0 0 32 32" width="18" height="18"><path d="M4 16 a12 10 0 0 1 24 0Z" fill="#e63a2e"/><path d="M16 16 V26 q0 4 -5 3" fill="none" stroke="#8a5a2b" stroke-width="3"/></svg>',
    coin: '<svg viewBox="0 0 32 32" width="18" height="18"><circle cx="16" cy="16" r="11" fill="#37c978" stroke="#14663c" stroke-width="3"/><rect x="12" y="12" width="8" height="8" fill="#fff3d6"/></svg>',
    string: '<svg viewBox="0 0 32 32" width="18" height="18"><path d="M4 22 Q12 8 20 16 T30 10" fill="none" stroke="#e63a2e" stroke-width="3"/><circle cx="20" cy="16" r="3" fill="#e63a2e"/></svg>',
    tin: '<svg viewBox="0 0 32 32" width="18" height="18"><rect x="5" y="10" width="22" height="16" rx="3" fill="#ffb43a" stroke="#a86f12" stroke-width="2"/><circle cx="16" cy="18" r="5" fill="#e63a2e"/></svg>',
    bell: '<svg viewBox="0 0 32 32" width="18" height="18"><path d="M16 4 a9 9 0 0 1 9 9 c0 6 2 8 3 9 H4 c1 -1 3 -3 3 -9 a9 9 0 0 1 9 -9Z" fill="#ffd27a" stroke="#a86f12" stroke-width="2"/><circle cx="16" cy="26" r="3" fill="#a86f12"/></svg>'
  };
  return icons[iconKey] || icons.coin;
}

function randomUnownedRelic(ownedIds, rng) {
  var pool = RELIC_LIBRARY.filter(function (r) { return ownedIds.indexOf(r.id) === -1; });
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)];
}
