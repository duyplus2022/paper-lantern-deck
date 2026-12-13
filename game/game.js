// Paper Lantern Deck — run loop, combat engine and screen flow.
// One keeper, one deck of paper charms, eight floors of market spirits:
// map -> combat -> rewards -> rest/shop/events -> the Lantern Eater -> dawn.
"use strict";

var RunState = null;
var CombatState = null;
var SelectedCardIndex = -1;
var RunRng = null;

function el(id) { return document.getElementById(id); }
function clampHp(v) { return Math.max(0, Math.min(RunState.maxHp, v)); }
function shuffleInPlace(list, rng) {
  for (var i = list.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = list[i]; list[i] = list[j]; list[j] = t;
  }
  return list;
}
function showScreen(screenId) {
  ["screen-title", "screen-map", "screen-combat", "screen-reward", "screen-rest", "screen-shop", "screen-event", "screen-end"].forEach(function (id) {
    el(id).classList.toggle("hidden", id !== screenId);
  });
  window.scrollTo(0, 0);
}
function setLog(text) { el("combat-log").textContent = text; }
function deckSummaryText() {
  if (!RunState) return "";
  var counts = {};
  RunState.deck.forEach(function (c) { counts[c.name] = (counts[c.name] || 0) + 1; });
  return Object.keys(counts).map(function (k) { return counts[k] + "× " + k; }).join(", ");
}
function floatNumber(text, anchorEl, color) {
  if (!anchorEl) return;
  var rect = anchorEl.getBoundingClientRect();
  var span = document.createElement("span");
  span.className = "float-num";
  span.textContent = text;
  span.style.color = color || "#fff";
  span.style.left = (rect.left + rect.width / 2 - 16 + window.scrollX) + "px";
  span.style.top = (rect.top + 6 + window.scrollY) + "px";
  span.style.position = "absolute";
  document.body.appendChild(span);
  setTimeout(function () { span.remove(); }, 1000);
}

// ---------- Run setup ----------
function startRun(seed) {
  var useSeed = seed || (Date.now() % 100000000);
  RunRng = mulberry32(useSeed);
  RunState = {
    seed: useSeed,
    hp: 70, maxHp: 70, gold: 50,
    deck: STARTER_DECK_IDS.map(function (id) { return makeCardInstance(id, false); }),
    relics: [],
    road: buildLanternRoad(useSeed),
    currentNodeId: null,
    floor: 0, fightsWon: 0, cardsPlayed: 0, goldEarned: 50, turnsTaken: 0
  };
  CombatState = null;
  SelectedCardIndex = -1;
  LanternAudio.unlock();
  updateTopBar();
  openMap("Choose your first stall. Every road ends at the Lantern Eater.");
}

function hasRelic(relicId) { return RunState.relics.indexOf(relicId) !== -1; }

function gainRelic(relicId) {
  if (hasRelic(relicId)) return;
  RunState.relics.push(relicId);
  if (relicId === "moon-cake-tin") { RunState.maxHp += 10; RunState.hp = clampHp(RunState.hp + 10); }
  LanternAudio.relic();
  updateTopBar();
}

function updateTopBar() {
  if (!RunState) return;
  el("hp-value").textContent = RunState.hp + " / " + RunState.maxHp;
  el("hp-bar").style.width = Math.round((RunState.hp / RunState.maxHp) * 100) + "%";
  el("gold-value").textContent = RunState.gold;
  el("floor-value").textContent = RunState.floor > 0 ? RunState.floor + " / 8" : "—";
  el("deck-value").textContent = RunState.deck.length + " cards";
  var row = el("relic-row");
  row.innerHTML = "";
  RunState.relics.forEach(function (rid) {
    var def = findRelicDef(rid);
    var chip = document.createElement("span");
    chip.className = "relic-chip";
    chip.title = def.text;
    chip.innerHTML = relicIconSvg(def.icon) + " " + def.name;
    row.appendChild(chip);
  });
}

// ---------- Map flow ----------
function openMap(caption) {
  showScreen("screen-map");
  el("map-heading").textContent = "The Lantern Road — Floor " + Math.min(8, RunState.floor + 1) + " ahead";
  el("map-caption").textContent = caption || "Choose a glowing room. The road always ends at the Lantern Eater — survive to dawn.";
  renderLanternRoad(RunState.road, RunState.currentNodeId, enterRoom);
  updateTopBar();
}

function enterRoom(node) {
  LanternAudio.mapPick();
  RunState.currentNodeId = node.id;
  RunState.floor = node.floor + 1;
  updateTopBar();
  if (node.kind === "combat" || node.kind === "elite" || node.kind === "boss") {
    startCombat(node);
  } else if (node.kind === "rest") {
    showScreen("screen-rest");
    el("rest-caption").textContent = "You have " + RunState.hp + " / " + RunState.maxHp + " HP. The stall keeper waves you in — choose one comfort.";
  } else if (node.kind === "shop") {
    openShop();
  } else {
    openEvent();
  }
}

function completeCurrentRoom() {
  var node = findNode(RunState.road, RunState.currentNodeId);
  if (node) node.done = true;
  if (node && node.kind === "boss") { endRun(true); return; }
  openMap("Room cleared. Choose the next glowing stall on the Lantern Road.");
}

// ---------- Combat ----------
function startCombat(node) {
  var enemies = pickEncounter(node.kind, node.floor, RunRng);
  CombatState = {
    node: node,
    enemies: enemies,
    drawPile: shuffleInPlace(RunState.deck.map(function (c) { return makeCardInstance(c.id, c.upgraded); }), RunRng),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: 0, strength: 0,
    turn: 0, busy: false, over: false
  };
  if (hasRelic("brass-wick")) CombatState.strength += 1;
  if (hasRelic("paper-umbrella")) CombatState.block += 6;
  SelectedCardIndex = -1;
  showScreen("screen-combat");
  el("combat-heading").textContent =
    node.kind === "boss" ? "Final Floor — The Lantern Eater" :
    node.kind === "elite" ? "Elite Spirit — Floor " + (node.floor + 1) :
    "Spirit Fight — Floor " + (node.floor + 1);
  beginPlayerTurn(true);
  setLog(enemies.map(describeIntent).join(" "));
}

function drawCards(count) {
  for (var i = 0; i < count; i++) {
    if (CombatState.drawPile.length === 0) {
      if (CombatState.discardPile.length === 0) return;
      CombatState.drawPile = shuffleInPlace(CombatState.discardPile.splice(0), RunRng);
      LanternAudio.shuffle();
    }
    if (CombatState.hand.length >= 10) return;
    CombatState.hand.push(CombatState.drawPile.pop());
  }
}

function beginPlayerTurn(firstTurn) {
  CombatState.turn++;
  RunState.turnsTaken++;
  CombatState.block = firstTurn ? CombatState.block : 0;
  CombatState.energy = CombatState.maxEnergy;
  var drawCount = 5 + (firstTurn && hasRelic("golden-bell") ? 1 : 0);
  drawCards(drawCount);
  SelectedCardIndex = -1;
  el("turn-banner").textContent = "Your turn · Turn " + CombatState.turn;
  renderCombat();
}

function renderCombat() {
  updateTopBar();
  el("energy-value").textContent = CombatState.energy;
  el("energy-max").textContent = "/ " + CombatState.maxEnergy;
  el("draw-count").textContent = CombatState.drawPile.length;
  el("discard-count").textContent = CombatState.discardPile.length;
  var status = [];
  if (CombatState.block > 0) status.push('<span class="status-chip block">Block ' + CombatState.block + "</span>");
  if (CombatState.strength > 0) status.push('<span class="status-chip str">Brightness +' + CombatState.strength + "</span>");
  status.push('<span class="status-chip">HP ' + RunState.hp + "/" + RunState.maxHp + "</span>");
  el("player-status").innerHTML = status.join("");
  renderEnemies();
  renderHand();
}

function renderEnemies() {
  var row = el("enemy-row");
  row.innerHTML = "";
  CombatState.enemies.forEach(function (enemy, idx) {
    var div = document.createElement("div");
    div.className = "enemy" + (enemy.hp <= 0 ? " dead" : "");
    div.id = "enemy-" + idx;
    var pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    var statusLine = "";
    if (enemy.block > 0) statusLine += "Block " + enemy.block + "  ";
    if (enemy.ink > 0) statusLine += "Ink " + enemy.ink + "  ";
    if (enemy.strength > 0) statusLine += "STR +" + enemy.strength;
    div.innerHTML =
      '<div class="enemy-art">' + enemyArtSvg(enemy.art) + "</div>" +
      '<div class="enemy-name">' + enemy.name + "</div>" +
      '<div class="enemy-hpbar"><div class="enemy-hpfill" style="width:' + pct + '%"></div></div>' +
      '<div class="enemy-hptext">' + Math.max(0, enemy.hp) + " / " + enemy.maxHp + " HP</div>" +
      (enemy.hp > 0 ? intentBadgeHtml(enemy) : '<span class="intent-badge intent-defend">DISPERSED</span>') +
      '<div class="enemy-status">' + statusLine + "</div>";
    div.title = enemy.hp > 0 ? describeIntent(enemy) : enemy.name + " has dispersed.";
    if (enemy.hp > 0 && SelectedCardIndex >= 0) {
      var card = CombatState.hand[SelectedCardIndex];
      if (card && card.target === "enemy") div.classList.add("targetable");
    }
    div.addEventListener("click", function () { onEnemyClicked(idx); });
    row.appendChild(div);
  });
}

function cardElement(card, index, onClick) {
  var div = document.createElement("div");
  var playable = CombatState && card.cost <= CombatState.energy;
  div.className = "card card-" + card.type +
    (index >= 0 && index === SelectedCardIndex ? " selected" : "") +
    (CombatState && !playable ? " unplayable" : "");
  div.innerHTML =
    '<div class="card-cost">' + card.cost + "</div>" +
    (index >= 0 && index < 9 ? '<div class="card-key">' + (index + 1) + "</div>" : "") +
    '<div class="card-name">' + card.name + "</div>" +
    '<div class="card-art">' + cardArtSvg(card.art) + "</div>" +
    '<div class="card-type">' + card.type + "</div>" +
    '<div class="card-text">' + card.text + "</div>";
  if (onClick) div.addEventListener("click", onClick);
  return div;
}

function renderHand() {
  var hand = el("hand");
  hand.innerHTML = "";
  CombatState.hand.forEach(function (card, idx) {
    hand.appendChild(cardElement(card, idx, function () { onCardClicked(idx); }));
  });
  if (CombatState.hand.length === 0) {
    var empty = document.createElement("div");
    empty.style.cssText = "color:#bdb2ff;font-size:16px;padding:30px";
    empty.textContent = "No charms left this turn — end the turn to draw a fresh hand.";
    hand.appendChild(empty);
  }
}

function onCardClicked(index) {
  if (!CombatState || CombatState.busy || CombatState.over) return;
  var card = CombatState.hand[index];
  if (!card) return;
  if (card.cost > CombatState.energy) { setLog("Not enough lantern energy for " + card.name + " (needs " + card.cost + ")."); return; }
  LanternAudio.card();
  if (card.target === "enemy") {
    SelectedCardIndex = SelectedCardIndex === index ? -1 : index;
    if (SelectedCardIndex >= 0) setLog(card.name + " ready — click a spirit to aim it.");
    renderCombat();
  } else {
    playCard(index, null);
  }
}

function onEnemyClicked(enemyIndex) {
  if (!CombatState || CombatState.busy || CombatState.over) return;
  if (SelectedCardIndex < 0) return;
  playCard(SelectedCardIndex, enemyIndex);
}

function damageEnemy(enemy, amount, anchorIndex) {
  var remaining = amount;
  if (enemy.block > 0) {
    var absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  enemy.hp -= remaining;
  var anchor = el("enemy-" + anchorIndex);
  if (anchor) { anchor.classList.remove("shake"); void anchor.offsetWidth; anchor.classList.add("shake"); }
  floatNumber("-" + amount, anchor, "#ffd27a");
  LanternAudio.attack();
  if (enemy.hp <= 0) setLog(enemy.name + " disperses into paper scraps!");
}

function damagePlayer(amount) {
  var remaining = amount;
  if (CombatState.block > 0) {
    var absorbed = Math.min(CombatState.block, remaining);
    CombatState.block -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    RunState.hp = clampHp(RunState.hp - remaining);
    LanternAudio.hurt();
    floatNumber("-" + remaining, el("player-figure"), "#ff8a7a");
  } else {
    LanternAudio.block();
    floatNumber("BLOCKED", el("player-figure"), "#5ec8e6");
  }
}

function playCard(handIndex, enemyIndex) {
  var card = CombatState.hand[handIndex];
  if (!card || card.cost > CombatState.energy) return;
  CombatState.energy -= card.cost;
  CombatState.hand.splice(handIndex, 1);
  SelectedCardIndex = -1;
  RunState.cardsPlayed++;
  var messages = [];
  if (card.damage > 0) {
    var total = card.damage + CombatState.strength;
    if (card.target === "all") {
      CombatState.enemies.forEach(function (e, i) { if (e.hp > 0) damageEnemy(e, total, i); });
      messages.push(card.name + " lights the whole street for " + total + "!");
    } else {
      var target = CombatState.enemies[enemyIndex];
      if (target && target.hp > 0) { damageEnemy(target, total, enemyIndex); messages.push(card.name + " hits " + target.name + " for " + total + "."); }
    }
  }
  if (card.ink > 0) {
    var inkTarget = CombatState.enemies[enemyIndex];
    if (inkTarget && inkTarget.hp > 0) { inkTarget.ink += card.ink; messages.push(inkTarget.name + " is stained with " + card.ink + " Ink."); }
  }
  if (card.block > 0) { CombatState.block += card.block; LanternAudio.block(); messages.push("You gain " + card.block + " Block."); }
  if (card.strength > 0) { CombatState.strength += card.strength; messages.push("Your lanterns burn brighter (+" + card.strength + ")."); }
  if (card.heal > 0) { RunState.hp = clampHp(RunState.hp + card.heal); messages.push("Warm tea heals " + card.heal + " HP."); }
  if (card.energy > 0) { CombatState.energy += card.energy; messages.push("Kindled: +" + card.energy + " Energy."); }
  if (card.draw > 0) { drawCards(card.draw); messages.push("You draw " + card.draw + "."); }
  CombatState.discardPile.push(card);
  if (messages.length) setLog(messages.join(" "));
  renderCombat();
  checkCombatEnd();
}

function checkCombatEnd() {
  if (!CombatState || CombatState.over) return;
  if (RunState.hp <= 0) { CombatState.over = true; endRun(false); return; }
  if (livingEnemies(CombatState.enemies).length === 0) {
    CombatState.over = true;
    winCombat();
  }
}

function endTurn() {
  if (!CombatState || CombatState.busy || CombatState.over) return;
  CombatState.busy = true;
  LanternAudio.turn();
  CombatState.discardPile = CombatState.discardPile.concat(CombatState.hand.splice(0));
  SelectedCardIndex = -1;
  el("turn-banner").textContent = "Spirits act…";
  renderCombat();
  var queue = livingEnemies(CombatState.enemies);
  var step = 0;
  function nextEnemyActs() {
    if (RunState.hp <= 0) { CombatState.busy = false; checkCombatEnd(); return; }
    if (step >= queue.length) {
      // Ink ticks at the end of the spirits' turn.
      CombatState.enemies.forEach(function (e, i) {
        if (e.hp > 0 && e.ink > 0) {
          e.hp -= e.ink;
          floatNumber("Ink -" + e.ink, el("enemy-" + i), "#c39bff");
          e.ink = Math.max(0, e.ink - 1);
          if (e.hp <= 0) setLog(e.name + " dissolves in ink!");
        }
        if (e.hp > 0) advanceIntent(e);
      });
      CombatState.busy = false;
      renderCombat();
      if (livingEnemies(CombatState.enemies).length === 0) { checkCombatEnd(); return; }
      setLog(CombatState.enemies.filter(function (e) { return e.hp > 0; }).map(describeIntent).join(" "));
      beginPlayerTurn(false);
      return;
    }
    var enemy = queue[step++];
    if (enemy.hp <= 0) { nextEnemyActs(); return; }
    var intent = enemy.intent;
    enemy.block = 0;
    if (intent.kind === "attack") {
      damagePlayer(intent.value + enemy.strength);
      setLog(enemy.name + " uses " + intent.label + "!");
    } else if (intent.kind === "defend") {
      enemy.block += intent.value;
      setLog(enemy.name + " uses " + intent.label + " (+" + intent.value + " Block).");
    } else if (intent.kind === "buff") {
      enemy.strength += intent.value;
      setLog(enemy.name + " uses " + intent.label + " (+" + intent.value + " Strength).");
    }
    renderCombat();
    setTimeout(nextEnemyActs, 620);
  }
  setTimeout(nextEnemyActs, 420);
}

function winCombat() {
  RunState.fightsWon++;
  var node = CombatState.node;
  var goldGain = node.kind === "boss" ? 60 : node.kind === "elite" ? 35 : 18 + Math.floor(RunRng() * 10);
  if (hasRelic("jade-coin")) goldGain += 10;
  RunState.gold += goldGain;
  RunState.goldEarned += goldGain;
  if (hasRelic("red-string")) RunState.hp = clampHp(RunState.hp + 3);
  LanternAudio.coin();
  LanternAudio.victory();
  updateTopBar();
  if (node.kind === "boss") { completeCurrentRoom(); return; }
  openReward(goldGain, node.kind === "elite");
}

// ---------- Rewards, rest, shop, events ----------
function openReward(goldGain, isElite) {
  showScreen("screen-reward");
  el("reward-heading").textContent = isElite ? "Elite dispersed — a relic and a charm" : "The stall is safe — choose a charm";
  el("reward-caption").textContent = "You earned " + goldGain + " gold. Add one paper charm to your deck, or skip and keep the deck lean.";
  var extra = "";
  if (isElite) {
    var relic = randomUnownedRelic(RunState.relics, RunRng);
    if (relic) { gainRelic(relic.id); extra = "Relic claimed: " + relic.name + " — " + relic.text; }
  }
  el("reward-extra").textContent = extra;
  var holder = el("reward-cards");
  holder.innerHTML = "";
  var picks = randomRewardCards(3, RunRng);
  picks.forEach(function (card) {
    holder.appendChild(cardElement(card, -1, function () {
      RunState.deck.push(makeCardInstance(card.id, false));
      LanternAudio.card();
      updateTopBar();
      completeCurrentRoom();
    }));
  });
}

function openShop() {
  showScreen("screen-shop");
  el("shop-caption").textContent = "You have " + RunState.gold + " gold. Charms cost 45, the relic costs 90.";
  var holder = el("shop-cards");
  holder.innerHTML = "";
  var picks = randomRewardCards(3, RunRng);
  picks.forEach(function (card) {
    var wrap = document.createElement("div");
    var price = document.createElement("span");
    price.className = "shop-price";
    price.textContent = "45 gold";
    var cardEl = cardElement(card, -1, function () {
      if (RunState.gold < 45) { el("shop-caption").textContent = "Not enough gold for " + card.name + " (needs 45)."; return; }
      RunState.gold -= 45;
      RunState.deck.push(makeCardInstance(card.id, false));
      LanternAudio.coin();
      cardEl.style.opacity = "0.35";
      cardEl.style.pointerEvents = "none";
      price.textContent = "SOLD";
      updateTopBar();
      el("shop-caption").textContent = card.name + " added to your deck. You have " + RunState.gold + " gold.";
    });
    wrap.appendChild(cardEl);
    wrap.appendChild(price);
    holder.appendChild(wrap);
  });
  var relicHolder = el("shop-relic");
  relicHolder.innerHTML = "";
  var relic = randomUnownedRelic(RunState.relics, RunRng);
  if (relic) {
    var btn = document.createElement("button");
    btn.className = "btn-choice";
    btn.innerHTML = "<strong>Relic: " + relic.name + "</strong><span>" + relic.text + "</span><span class=\"shop-price\">90 gold</span>";
    btn.addEventListener("click", function () {
      if (RunState.gold < 90) { el("shop-caption").textContent = "Not enough gold for the relic (needs 90)."; return; }
      RunState.gold -= 90;
      gainRelic(relic.id);
      btn.disabled = true;
      btn.innerHTML = "<strong>" + relic.name + " — claimed</strong><span>" + relic.text + "</span>";
      el("shop-caption").textContent = relic.name + " is yours. You have " + RunState.gold + " gold.";
    });
    relicHolder.appendChild(btn);
  }
}

var EVENT_LIBRARY = [
  { title: "The Paper Crane Seller",
    text: "An old seller folds cranes that glow faintly. “One for luck, keeper? My cranes remember every hand they visit.”",
    choices: [
      { label: "Buy a glowing crane (30 gold)", detail: "Gain a Paper Crane+ card", apply: function () { if (RunState.gold >= 30) { RunState.gold -= 30; RunState.deck.push(makeCardInstance("paper-crane", true)); return "The crane settles into your deck, brighter than before."; } return "You count your coins — not enough. The seller bows anyway."; } },
      { label: "Help fold for an hour", detail: "Heal 10 HP", apply: function () { RunState.hp = clampHp(RunState.hp + 10); return "Quiet work, warm hands. You feel restored."; } },
      { label: "Keep walking", detail: "Gain 20 gold", apply: function () { RunState.gold += 20; RunState.goldEarned += 20; return "A dropped purse by the stall — the market provides."; } }
    ] },
  { title: "The Ink Well Shrine",
    text: "A shrine built around a bottomless ink well. Spirits whisper that the ink remembers every name ever written in it.",
    choices: [
      { label: "Dip a charm in the ink", detail: "Gain Ink Stain+", apply: function () { RunState.deck.push(makeCardInstance("ink-stain", true)); return "The charm drinks deep. Your Ink will bite harder."; } },
      { label: "Offer 8 HP of light", detail: "Lose 8 HP, gain a random relic", apply: function () { RunState.hp = clampHp(RunState.hp - 8); var r = randomUnownedRelic(RunState.relics, RunRng); if (r) { gainRelic(r.id); return "The well returns a gift: " + r.name + "."; } return "The well is silent — you already carry every gift."; } },
      { label: "Bow and leave", detail: "Nothing happens", apply: function () { return "Some wells are best left unexamined."; } }
    ] },
  { title: "The Lost Kite Child",
    text: "A small spirit child has lost a kite to the rooftops. It sniffles sparks. The kite string is tangled around a chimney two stalls away.",
    choices: [
      { label: "Climb up and fetch it", detail: "Lose 6 HP, gain 40 gold", apply: function () { RunState.hp = clampHp(RunState.hp - 6); RunState.gold += 40; RunState.goldEarned += 40; return "Scraped knees, grateful sparks, and a pocketful of thanks."; } },
      { label: "Give the child a lantern", detail: "Heal 12 HP", apply: function () { RunState.hp = clampHp(RunState.hp + 12); return "The child's glow warms you back. Kindness is a kind of fuel."; } },
      { label: "Point at the chimney and hurry on", detail: "Gain a Kindle card", apply: function () { RunState.deck.push(makeCardInstance("kindle", false)); return "You hurry — but the market slips a charm into your sleeve."; } }
    ] }
];

function openEvent() {
  showScreen("screen-event");
  var ev = EVENT_LIBRARY[Math.floor(RunRng() * EVENT_LIBRARY.length)];
  el("event-heading").textContent = ev.title;
  el("event-text").textContent = ev.text;
  var holder = el("event-choices");
  holder.innerHTML = "";
  ev.choices.forEach(function (choice) {
    var btn = document.createElement("button");
    btn.className = "btn-choice";
    btn.innerHTML = "<strong>" + choice.label + "</strong><span>" + choice.detail + "</span>";
    btn.addEventListener("click", function () {
      var result = choice.apply();
      LanternAudio.coin();
      updateTopBar();
      el("event-text").textContent = result;
      holder.innerHTML = "";
      var cont = document.createElement("button");
      cont.className = "btn-primary";
      cont.textContent = "Back to the Lantern Road";
      cont.addEventListener("click", completeCurrentRoom);
      holder.appendChild(cont);
    });
    holder.appendChild(btn);
  });
}

// ---------- Run end ----------
function endRun(won) {
  showScreen("screen-end");
  if (won) {
    LanternAudio.victory();
    el("end-heading").textContent = "Dawn breaks over the market";
    el("end-text").textContent = "The Lantern Eater bursts into a thousand harmless paper scraps. Stall by stall, the night market lights up again — and every lantern you carried still burns.";
  } else {
    LanternAudio.defeat();
    el("end-heading").textContent = "The last lantern goes out";
    el("end-text").textContent = "The spirits dim your light on floor " + RunState.floor + ". But a keeper always returns next night, with a new deck and a new road.";
  }
  el("end-stats").innerHTML =
    '<div class="end-stat"><b>' + RunState.floor + " / 8</b><span>Floors reached</span></div>" +
    '<div class="end-stat"><b>' + RunState.fightsWon + "</b><span>Fights won</span></div>" +
    '<div class="end-stat"><b>' + RunState.deck.length + "</b><span>Cards in deck</span></div>" +
    '<div class="end-stat"><b>' + RunState.relics.length + "</b><span>Relics</span></div>" +
    '<div class="end-stat"><b>' + RunState.cardsPlayed + "</b><span>Charms played</span></div>" +
    '<div class="end-stat"><b>' + RunState.turnsTaken + "</b><span>Turns taken</span></div>";
  updateTopBar();
}

// ---------- Wiring ----------
function wireControls() {
  el("btn-start").addEventListener("click", function () { startRun(); });
  el("btn-end-turn").addEventListener("click", endTurn);
  el("btn-skip-reward").addEventListener("click", function () {
    RunState.gold += 12; RunState.goldEarned += 12; LanternAudio.coin(); updateTopBar(); completeCurrentRoom();
  });
  el("btn-rest-heal").addEventListener("click", function () {
    RunState.hp = clampHp(RunState.hp + 22); LanternAudio.block(); updateTopBar(); completeCurrentRoom();
  });
  el("btn-rest-upgrade").addEventListener("click", function () {
    var idx = Math.floor(RunRng() * RunState.deck.length);
    var old = RunState.deck[idx];
    RunState.deck[idx] = makeCardInstance(old.id, true);
    LanternAudio.relic(); updateTopBar(); completeCurrentRoom();
  });
  el("btn-rest-leave").addEventListener("click", function () {
    RunState.gold += 15; RunState.goldEarned += 15; LanternAudio.coin(); updateTopBar(); completeCurrentRoom();
  });
  el("btn-leave-shop").addEventListener("click", completeCurrentRoom);
  el("btn-restart").addEventListener("click", function () { startRun(); });
  document.addEventListener("keydown", function (ev) {
    if (!CombatState || el("screen-combat").classList.contains("hidden")) return;
    if (ev.key === "e" || ev.key === "E") { endTurn(); return; }
    if (ev.key === "Escape") { SelectedCardIndex = -1; renderCombat(); return; }
    var n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 9) onCardClicked(n - 1);
  });
}

// Screenshot hooks: real game states, staged through the game's own functions.
function stageCoverCombat() {
  startRun(20261213);
  var node = RunState.road.rows[0][0];
  RunState.currentNodeId = node.id; RunState.floor = 1;
  startCombat(node);
  // A lively mid-fight hand: five readable charms, full energy, intent showing.
  CombatState.hand = [
    makeCardInstance("paper-cut", false),
    makeCardInstance("wax-shield", false),
    makeCardInstance("ink-stain", false),
    makeCardInstance("bright-flame", false),
    makeCardInstance("festival-flurry", false)
  ];
  CombatState.energy = 3;
  CombatState.block = 5;
  CombatState.enemies[0].hp = Math.max(10, CombatState.enemies[0].maxHp - 9);
  setLog(describeIntent(CombatState.enemies[0]) + " Plan your charms: Ink first, then cut bright.");
  renderCombat();
}
function stageMapView() {
  startRun(20261213);
  var first = RunState.road.rows[0][0];
  first.done = true; RunState.currentNodeId = first.id; RunState.floor = 1;
  openMap("Floor 1 cleared. Choose the next glowing stall — the Lantern Eater waits at the top.");
}
function stageRewardView() {
  startRun(20261213);
  RunState.gold = 86; RunState.floor = 2;
  openReward(24, true);
}
function stageBossView() {
  startRun(20261213);
  var boss = RunState.road.rows[7][0];
  RunState.currentNodeId = boss.id; RunState.floor = 8;
  RunState.deck.push(makeCardInstance("grand-illumination", false));
  RunState.deck.push(makeCardInstance("ember-call", false));
  gainRelic("brass-wick"); gainRelic("golden-bell");
  startCombat(boss);
  CombatState.hand = [
    makeCardInstance("grand-illumination", false),
    makeCardInstance("ember-call", false),
    makeCardInstance("wax-melt", false),
    makeCardInstance("festival-guard", false),
    makeCardInstance("paper-crane", false)
  ];
  CombatState.enemies[0].hp = 92;
  setLog(describeIntent(CombatState.enemies[0]) + " Spend the big charms wisely.");
  renderCombat();
}

window.PaperLanternDeck = {
  startRun: startRun,
  stageCoverCombat: stageCoverCombat,
  stageMapView: stageMapView,
  stageRewardView: stageRewardView,
  stageBossView: stageBossView,
  getRun: function () { return RunState; },
  getCombat: function () { return CombatState; },
  playCard: playCard,
  endTurn: endTurn,
  onCardClicked: onCardClicked,
  onEnemyClicked: onEnemyClicked
};

wireControls();
showScreen("screen-title");
