# STATUS — turkey-run-game-01 — Gobble Dash (Turkey Escape)

- Prize: $250, 20 paid places (1st $50, 2nd $35, 3rd $25, 4th–10th $10, 11th–20th $7)
- Deadline: 2026-11-29T02:00:00Z (09:00 WIB)
- max_per_day: 10
- Blind round 1 cutoff: 2026-11-27T14:00:00Z (21:00 WIB)

## What was built

Original 2D canvas side-scrolling runner **Gobble Dash — Turkey Escape**, offline, no
network, no dependencies. A turkey escapes becoming Thanksgiving dinner: the farmer
chases with a net, ovens (jump), hanging carving knives (duck), fences (jump),
haystacks (duck behind them to hide — the farmer loses the trail), corn (+50, combo
to x5) and feed sacks (+150). Three stages — farmyard, barn, kitchen — then the
forest gate at 1500m. HUD: score, corn, distance, stage, 3 hearts, combo, and a
day-progress bar to escape. Title screen, pause (P), mute (M), WebAudio synth
sounds + plucky music loop, particles, screen shake, score popups, animated turkey
(running legs, flapping wings), high score in localStorage, grade D–S on the end
screen, restart via Enter/click. Staged shots via `?shot=title|play|action|end&seed=7`.

## Local test results

- `node test/simulate.mjs`: **SIM OK — all 31 checks passed** (jump/land, deterministic
  replay, corn collection + scoring, oven hit = 1 life + farmer closes in, knife:
  standing = hit / ducking = safe, 3 hits = CAUGHT!, haystack hide pushes farmer
  back +75, 1500m = ESCAPED!, stage progression, grade thresholds, hands-off run
  spawns waves and ends caught at 260m as designed).
- Live browser play test (headless Chromium, no `?shot`): Enter starts the run,
  Space jumps, status line reads "Run! Jump the ovens, duck the knives, grab the
  corn.", **zero page errors**; live frame reached score 127 / 63m with 3 hearts.
- Staged scenes verified in Node before screenshotting: title (score 0), play
  (alive 516m, 2 lives, score 2658, stage THE BARN), action (alive 618m, farmer
  gap forced to 84, 1 life), end (CAUGHT!, score 3394, 727m, grade B, 1 hide).
- All 4 screenshots opened and inspected visually: title, live HUD gameplay,
  close farmer chase with GOBBLE! bubble, and the CAUGHT! end screen with RUN
  AGAIN button. All are real renders of this game, unedited.

## main.ts run

- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` → `gobble-dash: wrote
  out/dossier.json with 4 screenshots (1-title.png, 2-play.png, 3-action.png, 4-end.png)`
- dossier.json 584,218 bytes (< 1.5 MiB cap), all 9 game source files listed.
- Second run to a different directory: dossier **byte-identical** (deterministic);
  output game/ and screenshots/ match the repo sources.
- Gate self-checks: game/ is 49,333 bytes (≤48 MiB), 0 symlinks, no `http://` /
  `https://` references in game/ code, index.html 883 bytes (≤1 MiB).
- Kit has **no local grade** (program/v1: scorer stays on the server); the
  `check` command needs repo + transcripts, which is the parent's step.

## Screenshots

- `screenshots/1-title.png` — 120,553 bytes, 1024×576 (cover)
- `screenshots/2-play.png` — 76,559 bytes, 1024×576
- `screenshots/3-action.png` — 83,205 bytes, 1024×576
- `screenshots/4-end.png` — 118,727 bytes, 1024×576
- All ≤256 KiB, long side ≤1280, short side ≥480.

## TODO for the parent (agen utama)

- Repo URL: TODO — create public GitHub repo as rismzz, commit, push, set About
  (homepage https://make.fun/bounty/turkey-run-game-01 + topic makefun).
- Commit SHA: TODO.
- Bundle location: TODO — bundle transcripts with the fresh kit (parent session
  chain + --system-prompt, per the run-record rule), run kit check, then submit.
  This worker ran NO git/gh/submit/bundle commands.

## SIAP SUBMIT — menunggu agen utama
