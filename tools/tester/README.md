# AI tester toolkit

A testing layer for vision-model playtesters. It does **not** change the game. It gives the tester
what a human player has and a screenshot-only model lacks: a sense of where it is, which way it is
facing, and a memory of what it has seen. It never tells the tester where the objective is: no
target bearing or distance, no pathfinding. Wayfinding is part of the game.

## Run

```sh
npm run build && npx vite preview --port 4173 &          # or point --url at the live site
node tools/tester/server.mjs --run /tmp/run1 [--stuck] [--map] [--url URL] [--w 960 --h 540]
node tools/tester/t.mjs <command> [args]                  # one action per call
```

Default URL is `http://localhost:4173/last-commit/en/?lite`. In the cloud container the software
GPU renders about 2 fps, so each action takes about 5-15 s; walking is slow but distances are exact.

Files in the run dir:

- `shots/NNNN.png`: one screenshot per action (`NNNN-map.png` too with `--map`).
- `notes.md`: the tester's own notes, each stamped by the driver with true position, facing and in-game clock.
- `log.jsonl`: one line per action for the analyst (time, action, result, true position, room,
  facing, blocked/moved, fps, page errors, and the current objective/compass target). The tester must not read it.
- `node tools/tester/analyze.mjs /tmp/run1` summarises the log (distance, blocked moves, stalls).

## Commands

| Command | What it does |
|---|---|
| `turn <deg>` | Turn right (+) or left (-). Capped at 45° per call. |
| `look <deg>` | Look up (+) or down (-), up to 30° per call. `level` looks level again. |
| `walk <m> [run]` | Walk forward up to 3 m (5 m with `run`, which holds Shift). Reports how far you really moved and says BLOCKED when something stopped you. |
| `back <m>` / `left <m>` / `right <m>` | Step back, or strafe left/right (up to 3 m). |
| `e` | Press E (use / read / close). `hold-e <sec>` holds it. |
| `key <Code> [n]` | Press a key n times: `KeyB`, `Escape`, `Enter`, `Tab`, `Digit1`, `Space`, `ArrowUp`... |
| `type <text>` | Type text (Prismbook chat / terminal). |
| `click <x> <y>` | Click at screenshot pixel x,y (title menu, Prismbook tabs, choices). |
| `wait <sec>` | Wait (max 15 s), then screenshot. |
| `shot` | Just take a screenshot. |
| `note <text>` | Add to your notes. Your true position, facing and clock are stamped on automatically. |

Every call prints: step number, what happened, **your true position** (`outside (x, z)` or
`inside <room> (x, z)` relative to the room centre), facing as a compass bearing (N = -z, E = +x),
why you can't move if the game is holding you (Prismbook open, note open, cutscene), the screenshot
path, and **your whole notes file**. Read the screenshot after every call.

Flags:

- `--stuck`: after 3 blocked moves in a row, the driver backs up 1.2 m and turns 90° right, and notes it.
  Blocked means you pressed a movement key and did not move; moves while the game holds you
  (reading, Prismbook, cutscenes) don't count.
- `--map`: also writes a top-down tester-only minimap per step: your position, heading and trail,
  building and tree colliders, 70 m across, north up. No objective or marker.

## Brief for the tester (paste into the tester's prompt)

You are a first-time player of the game. Play it only through `node tools/tester/t.mjs`, and look at
every screenshot it prints with the Read tool. Do not read the game's source, docs, the run's
`log.jsonl`, or earlier playtest reports: you are playing blind.

1. **Short steps.** Turn at most 45° and walk at most 3 m per action, and look at the screenshot
   before the next one. When you arrive somewhere new, turn 45° at a time to look around.
2. **Keep notes like a map.** Write a `note` whenever you: see a landmark, building, sign or path;
   find a door, ladder or anything you can use; get blocked or hit a dead end; get a new objective;
   or choose a route and why. The driver stamps your coordinates. Read your notes (printed every
   step) before planning a route, and use the coordinates: N = -z, E = +x.
3. **Move like a person.** Think about which way you're going, route around buildings rather than
   into them, and remember where things were. When the movement says BLOCKED, don't repeat the same
   move: step back, turn, and go around.
4. **Report** in `<run>/report.md`: timeline, every time you were lost (step range, what you were
   looking for, what finally worked), bugs, confusing wayfinding, and notes on these tools.
   Don't report the compass pointing straight through walls; only report a compass pointing the
   wrong way, or a missing hint for the next step.
