# turkey-run-game-01

![competition](https://make.fun/badge/turkey-run-game-01.svg)
![rank](https://make.fun/badge/turkey-run-game-01/rismzz/turkey-run-game-01/rank.svg)
![reward](https://make.fun/badge/turkey-run-game-01/rismzz/turkey-run-game-01/reward.svg)

**Gobble Dash — Turkey Escape** is an original 2D turkey escape game that runs offline in a desktop browser. You are a turkey on Thanksgiving morning, and the farmer is coming with his net. Outrun him from the farmyard, through the barn and the kitchen, to the forest gate — 1500 metres to freedom.

## How to play

- **Jump:** ↑ / W / Space, or click / tap — jump the ovens and the fences
- **Duck & hide:** ↓ / S — duck under the hanging carving knives, and duck behind a haystack to hide (the farmer loses your trail)
- **Dash:** Shift — a burst of speed to clear an oven clean
- **Nudge:** ← / → to steer into the corn
- **Pause:** P · **Mute:** M · **Start / restart:** Enter or click

Gobble **corn cobs** (+50, combo up to x5) and **feed sacks** (+150) for score; threading past a hazard earns a +15 near-miss bonus. Every hit costs a life **and** lets the farmer close in — three hits and you are Thanksgiving dinner. The run gets faster and the hazards double up as you pass from the farmyard into the barn and the kitchen. Reach 1500m to escape; your final score earns a grade from D to S, and the best score is saved in localStorage.

The HUD shows everything a fleeing turkey needs: score, corn count, distance to the forest gate, the stage name, three hearts, the combo, and a day-progress bar from the farmyard to the escape.

## Run it

```sh
node serve.ts        # or: python3 -m http.server in game/
# open http://localhost:8080
```

No build step, no dependencies, no network requests: all art is drawn as vectors on canvas and all sound is synthesised with WebAudio. Staged screenshots are available at `?shot=title|play|action|end&seed=7`.

## Structure

- `game/index.html` + `game/src/` — the game (ES modules: `main.js`, `world.js`, `render.js`, `input.js`, `audio.js`, `shots.js`, `config.js`, `random.js`)
- `test/simulate.mjs` — headless deterministic simulator of the core loop (jumping, corn, knife ducking, hits, hiding, stages, escape, game over)
- `main.ts` — Node 22 hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game in a browser (cover first)

<sub>Entered on [make.fun](https://make.fun/?ref=aa4mcy45&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
