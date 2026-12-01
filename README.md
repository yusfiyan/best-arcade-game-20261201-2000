[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/yusfiyan/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/yusfiyan/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# EMBER MOTH — keep the lantern lit

An original arcade game for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). A moth guards a lantern in a night garden. Embers drift out of the flame; bats swoop in from the dark. One verb: **DASH**.

## How to play

- **Steer** with WASD, the arrow keys, or the mouse — the moth flies where you point.
- **SPACE or click to DASH**: a burst of speed on a short cooldown.
- **Dash through an ember: 15 points. Touch one: 5.** Chain embers within 2.5 seconds to build a combo up to x5. Gold embers pay 25 / 50.
- **Dash through a bat: 25 points** — you scare it off. A bat that touches you costs a life.
- **Three lives.** Waves are named and never end: DUSK, MOONRISE, MIDNIGHT, WITCHING HOUR, DEEP NIGHT… each one spawns bats faster and meaner.
- **P** pauses, **M** mutes, **R** restarts instantly after game over.

The score sits at the top of the screen, lives in the top-left corner, the wave and its name at the top right, and game over shows the final score and the best.

## Run it

No build step, no network: open `game/index.html` from any static server.

```sh
node serve.ts
# game/ is on http://localhost:8080
```

Screenshots are staged deterministically: `game/index.html?shot=start|play|dash|end&seed=7` replays the same night every time (see `shots.json`).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` — the page; `game/src/` holds the game, one file per job: `config.js` (tuning + wave table), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `audio.js` (synthesized WebAudio sounds, no audio files), `world.js` (rules, spawning, collisions, score, waves), `render.js` (every pixel, canvas paths), `shots.js` (screenshot staging + autopilot), `main.js` (boot + fixed-step loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code.

## License

MIT — see [LICENSE](LICENSE).
