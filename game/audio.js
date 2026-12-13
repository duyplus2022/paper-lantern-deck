// Paper Lantern Deck — tiny WebAudio bleeps, no audio files.
// Every sound is synthesized in code: paper cuts, bell chimes, lantern pops.
"use strict";
var LanternAudio = (function () {
  var ctx = null;
  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, startOffset, duration, type, volume) {
    var ac = ensureContext();
    if (!ac) return;
    var t0 = ac.currentTime + (startOffset || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }
  function playCard() { tone(660, 0, 0.09, "triangle", 0.1); tone(880, 0.05, 0.09, "triangle", 0.08); }
  function playAttack() { tone(220, 0, 0.1, "square", 0.07); tone(160, 0.06, 0.14, "sawtooth", 0.06); }
  function playBlock() { tone(330, 0, 0.12, "sine", 0.12); tone(495, 0.04, 0.12, "sine", 0.09); }
  function playHurt() { tone(140, 0, 0.18, "sawtooth", 0.1); }
  function playCoin() { tone(990, 0, 0.08, "sine", 0.1); tone(1320, 0.07, 0.12, "sine", 0.1); }
  function playTurn() { tone(523, 0, 0.1, "triangle", 0.09); }
  function playVictory() { tone(523, 0, 0.16, "triangle", 0.12); tone(659, 0.14, 0.16, "triangle", 0.12); tone(784, 0.28, 0.24, "triangle", 0.12); tone(1046, 0.44, 0.34, "sine", 0.12); }
  function playDefeat() { tone(392, 0, 0.2, "sine", 0.1); tone(330, 0.18, 0.2, "sine", 0.1); tone(262, 0.36, 0.34, "sine", 0.1); }
  function playRelic() { tone(784, 0, 0.12, "sine", 0.11); tone(1175, 0.1, 0.2, "sine", 0.11); }
  function playShuffle() { tone(440, 0, 0.06, "triangle", 0.07); tone(550, 0.05, 0.06, "triangle", 0.07); tone(660, 0.1, 0.08, "triangle", 0.07); }
  function playMapPick() { tone(587, 0, 0.1, "triangle", 0.1); tone(880, 0.08, 0.14, "sine", 0.09); }
  return {
    unlock: ensureContext,
    card: playCard,
    attack: playAttack,
    block: playBlock,
    hurt: playHurt,
    coin: playCoin,
    turn: playTurn,
    victory: playVictory,
    defeat: playDefeat,
    relic: playRelic,
    shuffle: playShuffle,
    mapPick: playMapPick
  };
})();
