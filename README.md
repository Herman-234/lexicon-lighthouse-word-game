# The Lexicon Lighthouse — 30 Levels, 7 Keepers, 18 Lantern Charms

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Herman-234/lexicon-lighthouse-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Herman-234/lexicon-lighthouse-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete, self-contained browser word game. You are the new Keeper of the Lexicon
Lighthouse: every night the fog steals words from the sea and scatters their letters.
Rebuild each word from its letters, answer its riddle, and light it home.

**The wordplay twist — fogged letters + the word-chain:** some letters are hidden as
"?" and must be guessed from the riddle clue alone (never shown in the rack), and the
last letter of each solved word lights the first slot of the next level — the chain
must not break. Storm levels add a ticking fog clock.

**Contents:** 30 story levels across 7 chapters, each chapter run by a named keeper
(Mara the Tide-Reader, Old Fenwick, Sister Anselma, Captain Brine, Wren the
Cartographer, Duchess Vellum, Keeper Ivo); 18 usable lantern charms (reveal, shuffle,
+time, double score, decoy net, auto-place, hint, streak shield); a 60-word Endless
Fog mode; streaks, time bonuses, and progress saved on-device.

## Rules

- Read the riddle, tap rack letters (or type them) to fill the slots, press **Light It!**
- Fogged letters show as "?" — click one and type your guess from the clue.
- Wrong guesses cost your streak (unless a streak-shield charm is armed).
- Storm levels (Chapter 4) are timed — beat the fog clock.
- Earn a bonus charm every 5 levels; charms are one-shot boosts.

## Controls

- Mouse/touch: tap rack tiles to place, tap a filled slot to take a letter back.
- Keyboard: type letters to place them, Enter to submit.

## Play it

No build step, no network: serve the `game/` folder with any static server
(`node serve.ts`, then open http://localhost:8080) or open `game/index.html`
directly in a browser.

## Entry

Built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (falling back to `/output`, then `./output`) and writes
`dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
