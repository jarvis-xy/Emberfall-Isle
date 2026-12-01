# Emberfall Isle

A complete, original survival game that plays offline in a desktop browser
from its own files. Made for the make.fun bounty
“Make the best survival game” (best-survival-game-20261130-2200).

Gather by day. Build a camp. Hold off the wolves by night. Survive 3 days
to win the isle.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: every file the game loads lives under
`game/`, and its sounds are synthesized with WebAudio.

## Controls

- WASD / arrows — move
- E — gather wood, stone, berries (walk up to a tree, rock or bush)
- Space / click — swing the axe
- 1 — build a campfire (5 wood + 3 stone, wolves keep their distance, heals nearby)
- 2 — build a fence (4 wood, slows wolves)
- 3 — build a shelter (8 wood + 2 fiber, rest near it to heal)
- Q — eat a berry (+28 hunger, +6 health)
- P — pause

## The loop

Daylight fades into night on a 150-second day. Hunger drains all the time
and faster away from shelter; at zero hunger, health drains. Wolves spawn
at night, chase the keeper, and bite for 12 damage. A campfire's light
pushes them back, a fence slows them, and a swung axe drops meat and pelt.
Berries, wood, stone and fiber are gathered from the island's trees, rocks
and bushes, which regrow after a minute.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

Screenshots are real renders of the game's own code, staged by
`game/src/shots.js` (`?shot=cover|night|build|title&seed=N`).

## License

MIT. See `LICENSE`.
