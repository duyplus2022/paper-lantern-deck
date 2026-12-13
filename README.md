# paper-lantern-deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/duyplus2022/paper-lantern-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/duyplus2022/paper-lantern-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**Paper Lantern Deck** is an original roguelike deckbuilder set in a floating night market. You are the lantern keeper: market spirits are stealing the light stall by stall, and your only weapons are paper charms. Build a deck run by run, read every spirit's intent before it strikes, and reach the Lantern Eater at the end of the Lantern Road before dawn.

## The game at a glance

- **A complete run loop** — title screen, a branching map of rooms (spirit fights, elites, rest stalls, a charm shop, strange events, and the final boss), card rewards after every fight, and a dawn victory or defeat screen with run statistics and one-click restart.
- **A deck you build as you go** — start with Paper Cuts and Wax Shields, then draft from 16 paper charms: Ink Stain ticks damage over time, Bright Flame raises every attack, Paper Crane and Kindle keep your hand and energy flowing, Ember Call lights up the whole street.
- **Enemies with readable intents** — every spirit shows its next move above its head (ATTACK with the exact number, DEFEND, or BUFF), so each turn is a small puzzle: block the big hit, race the buff, or let Ink finish the job.
- **Relics that bend the rules** — six market relics (Brass Wick, Paper Umbrella, Jade Coin, Red String, Moon Cake Tin, Golden Bell) reward elite fights and shop visits.
- **A warm night-market look** — deep indigo skies, glowing amber lanterns, vermilion accents, and hand-drawn SVG charms and spirits, all in plain HTML/CSS/JavaScript with synthesized WebAudio bleeps. No libraries, no network, no build step.

## How to play

1. **Choose a road.** On the Lantern Road map, click a glowing room. Fights earn charms and gold, elites guard relics, rest stalls heal or upgrade a charm, the shop sells power, and events gamble. Every road ends at the Lantern Eater on floor 8.
2. **Play charms.** You have 3 lantern energy per turn and draw 5 cards. Click a card, then click a spirit to aim it (cards that target yourself play immediately). Block absorbs damage and fades at the start of your next turn.
3. **End the turn.** Press the End Turn button or the **E** key. Spirits act on their shown intents, Ink ticks, and you draw a fresh hand. Keys **1–5** play cards from your hand; **Esc** cancels a selected card.
4. **Grow stronger.** After each fight, pick 1 of 3 charms (or skip for gold). Spend gold in the shop, heal at rest stalls, and stack Brightness + Ink combos to survive the boss's 118 HP.

**Keeper's tips:** play Ink Stain before your cuts so the stain ticks while you block; save Festival Guard for ATTACK 12+ intents; a lean deck draws its best charms more often, so skipping a reward is sometimes the strongest move.

## Running it

Open `game/index.html` in any desktop browser — it plays fully offline. To produce the Make.fun hand-in bundle (game, screenshots and `dossier.json`), run:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/index.html` — screens and layout (title, map, combat, reward, rest, shop, event, end).
- `game/style.css` — the night-market palette, cards, intents and map styling.
- `game/cards.js` — the 16 paper charms, starter deck, six relics, and card art.
- `game/enemies.js` — the six market spirits, their move cycles, intents and art.
- `game/map.js` — the branching eight-floor Lantern Road generator and renderer.
- `game/audio.js` — synthesized WebAudio bleeps (no audio files).
- `game/game.js` — the run loop and combat engine: turns, energy, block, Ink, rewards, shop, events, boss, and run statistics.
- `main.ts` — the Make.fun hand-in program (copies `game/` and `screenshots/`, writes `dossier.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## Screenshots

The four screenshots in `screenshots/` are unedited browser renders of the game itself: a mid-fight cover (hand, energy, intents, deck and discard piles), the Lantern Road map, a charm reward choice, and the Lantern Eater boss fight.

## License

MIT — see `LICENSE`. Every name, charm, spirit and stall in Paper Lantern Deck was invented for this market.
