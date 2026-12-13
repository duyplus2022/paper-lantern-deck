// Paper Lantern Deck — the branching Lantern Road map.
// Eight floors of stalls and spirits; every road ends at the Lantern Eater,
// so the map itself shows the whole run and its final room.
"use strict";
var MAP_KIND_INFO = {
  combat: { name: "Spirit Fight", icon: "fight" },
  elite: { name: "Elite Spirit", icon: "elite" },
  rest: { name: "Rest Stall", icon: "rest" },
  shop: { name: "Charm Shop", icon: "shop" },
  event: { name: "Strange Event", icon: "event" },
  boss: { name: "Lantern Eater", icon: "boss" }
};

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rng) {
  var copy = list.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
  }
  return copy;
}

function buildLanternRoad(seed) {
  var rng = mulberry32(seed || 20261213);
  var rows = [];
  var floorKinds = [
    ["combat", "combat"],
    ["combat", "event", "combat"],
    ["elite", "combat", "rest"],
    ["shop", "combat", "event"],
    ["combat", "elite", "rest"],
    ["event", "shop", "combat"],
    ["rest", "combat", "elite"],
    ["boss"]
  ];
  var nodeId = 0;
  for (var r = 0; r < floorKinds.length; r++) {
    var kinds = r === floorKinds.length - 1 ? floorKinds[r] : shuffled(floorKinds[r], rng);
    var row = [];
    for (var c = 0; c < kinds.length; c++) {
      row.push({
        id: nodeId++, floor: r, col: c, kind: kinds[c],
        name: MAP_KIND_INFO[kinds[c]].name,
        next: [], done: false
      });
    }
    rows.push(row);
  }
  for (var f = 0; f < rows.length - 1; f++) {
    for (var i = 0; i < rows[f].length; i++) {
      var node = rows[f][i];
      var targets = [];
      for (var j = 0; j < rows[f + 1].length; j++) {
        var dist = Math.abs(rows[f + 1][j].col - node.col);
        if (rows[f + 1].length === 1 || dist <= 1) targets.push(rows[f + 1][j].id);
      }
      if (targets.length === 0) targets.push(rows[f + 1][0].id);
      node.next = targets;
    }
    // Guarantee every room on the next floor can be reached.
    for (var k = 0; k < rows[f + 1].length; k++) {
      var targetId = rows[f + 1][k].id;
      var reachable = rows[f].some(function (n) { return n.next.indexOf(targetId) !== -1; });
      if (!reachable) {
        var nearest = rows[f][Math.min(k, rows[f].length - 1)];
        nearest.next.push(targetId);
      }
    }
  }
  return { rows: rows, rngState: seed || 20261213 };
}

function flattenRoad(road) {
  var all = [];
  road.rows.forEach(function (row) { row.forEach(function (n) { all.push(n); }); });
  return all;
}

function findNode(road, nodeId) {
  var all = flattenRoad(road);
  for (var i = 0; i < all.length; i++) if (all[i].id === nodeId) return all[i];
  return null;
}

function reachableNodeIds(road, currentNodeId) {
  if (currentNodeId === null || currentNodeId === undefined) {
    return road.rows[0].map(function (n) { return n.id; });
  }
  var current = findNode(road, currentNodeId);
  return current ? current.next.slice() : [];
}

function mapNodeIconSvg(kind) {
  var icons = {
    fight: '<svg viewBox="0 0 40 40"><path d="M8 32 L26 14 L32 8 L29 16 L13 34Z" fill="#ff8a7a"/><rect x="6" y="29" width="9" height="4" rx="1" fill="#ffd27a" transform="rotate(-40 10 31)"/></svg>',
    elite: '<svg viewBox="0 0 40 40"><path d="M20 4 L24 15 L36 15 L27 22 L30 34 L20 27 L10 34 L13 22 L4 15 L16 15Z" fill="#c39bff" stroke="#5b2d8e" stroke-width="2"/></svg>',
    rest: '<svg viewBox="0 0 40 40"><path d="M7 15 H29 V21 a8 7 0 0 1 -8 7 H15 a8 7 0 0 1 -8 -7Z" fill="#7de8b0"/><path d="M29 17 q7 1 4 6 q-2 4 -5 3" fill="none" stroke="#7de8b0" stroke-width="3"/><path d="M14 10 q2 -3 0 -6 M21 10 q2 -3 0 -6" stroke="#5ec8e6" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    shop: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="#ffd27a" stroke="#a86f12" stroke-width="3"/><rect x="15" y="15" width="10" height="10" fill="#fff3d6"/></svg>',
    event: '<svg viewBox="0 0 40 40"><path d="M20 4 C27 13 33 18 33 25 a13 11 0 1 1 -26 0 C7 18 13 13 20 4Z" fill="#5ec8e6"/><circle cx="20" cy="26" r="4" fill="#141233"/></svg>',
    boss: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="20" rx="13" ry="15" fill="#e63a2e" stroke="#7a140d" stroke-width="2"/><circle cx="15" cy="16" r="2.5" fill="#ffd27a"/><circle cx="25" cy="16" r="2.5" fill="#ffd27a"/><path d="M11 24 q9 6 18 0 q-2 7 -9 7 q-7 0 -9 -7Z" fill="#141233"/></svg>'
  };
  return icons[MAP_KIND_INFO[kind] ? MAP_KIND_INFO[kind].icon : "fight"] || icons.fight;
}

function describeRoomKind(kind) {
  var lines = {
    combat: "A market spirit blocks the stall. Win a charm and gold.",
    elite: "A stronger spirit guards a relic. High risk, high glow.",
    rest: "Warm tea and quiet light. Heal or re-ink a charm.",
    shop: "Spend gold on charms and a small relic.",
    event: "Something strange is happening at this stall.",
    boss: "The Lantern Eater waits at the end of the road."
  };
  return lines[kind] || lines.combat;
}

function renderLanternRoad(road, currentNodeId, onPick) {
  var board = document.getElementById("map-board");
  board.innerHTML = "";
  var reachable = reachableNodeIds(road, currentNodeId);
  // Draw from the boss (top) down to the first stalls (bottom).
  for (var r = road.rows.length - 1; r >= 0; r--) {
    var rowEl = document.createElement("div");
    rowEl.className = "map-row";
    road.rows[r].forEach(function (node) {
      var btn = document.createElement("button");
      var isReachable = reachable.indexOf(node.id) !== -1 && !node.done;
      btn.className = "map-node kind-" + node.kind +
        (node.done ? " done" : "") +
        (node.id === currentNodeId ? " current" : "") +
        (isReachable ? " reachable" : " locked");
      btn.innerHTML = '<span class="node-icon">' + mapNodeIconSvg(node.kind) + '</span>' +
        '<span class="node-name">' + node.name + "</span>" +
        '<span class="node-floor">Floor ' + (node.floor + 1) + (node.done ? " · cleared" : "") + "</span>";
      btn.title = describeRoomKind(node.kind);
      btn.disabled = !isReachable;
      if (isReachable) {
        btn.addEventListener("click", function () { onPick(node); });
      }
      rowEl.appendChild(btn);
    });
    board.appendChild(rowEl);
  }
}
