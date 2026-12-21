# escape-dec22-v2-src — THE BEEKEEPER'S VAULT

![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)
![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/ZyanMicky/escape-dec22-v2-src/rank.svg)
![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/ZyanMicky/escape-dec22-v2-src/reward.svg)

**THE BEEKEEPER'S VAULT — escape the amber apiary: 3 locks, a 6-cell honeycomb dial, a waggle-dance keypad, 9 hotspots, 5 tools, restless bees in 10 minutes.**

One glass apiary at dusk, one room in a single frame. Calm the hive with the
smoker and four cells of the comb mural glow in order — a clue hidden in plain
sight. Mirror that order on the 6-cell hex-comb dial (lock 1) to open the
cabinet: honey jar, magnifier, wax comb. Read the waggle chart through the
magnifier for the 4-digit dance code and type it on the door keypad (lock 2);
the queen-cage drawer pops with the brass key. Turn it in the brass lock
(lock 3) before the 10 minutes of smoke run out and the bees reclaim the vault.

- Point-and-click mouse, keyboard for the keypad (digits, Esc, H hint, M mute, R restart)
- Animated bees, drifting pollen, synthesized WebAudio hum, clicks and chimes
- Inventory bar always visible; hint unlocks only once the room stalls (40s)
- Static files, no network requests, no build step

## Run it

```sh
node serve.ts          # serves game/ — then open the printed local address
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
node tests/selftest.mjs                               # puzzle-logic self-test
```

Built for the make.fun bounty
[best-escape-room-game-20261221-1600](https://make.fun/c/best-escape-room-game-20261221-1600).

---

Made with [make.fun](https://make.fun/?ref=3p4skphc) — referral `3p4skphc`.
