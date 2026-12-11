# Digging down

Dig deeper and deeper, striking ore, until the tunnel caves in. Shows `dig while`, forges, `roll`, lists, `bail` and `onward`.

<<< ../../examples/dig.dlv

Every run is different. Here's one (run with `DELVE_SEED=3` to get the same):

```output
Depth 3: struck iron
Depth 5: struck iron
Depth 7: struck iron
Depth 8: struck gold
Depth 9: struck gold
Depth 10: struck gold
Depth 11: struck gold
Depth 13: struck iron
Depth 14: struck gold
Depth 15: struck gold
Depth 16: struck iron
Cave-in at depth 18! Everyone out!
Hauled 11 ores up the mountain, 6 of them gold.
```

<a class="example-run" href="../playground#example=dig">Open in the playground ▸</a>

## How it works

- **`bedrock MAX_DEPTH = 20`** sets a limit that can't change.
- **`forge strike()`** rolls a ten-sided die and hauls back an ore name, or `hollow` for plain rock. Notice that each `haul` leaves the forge straight away, so the last line, `haul hollow`, only runs if no branch hauled first.
- **`dig while depth < MAX_DEPTH`** keeps going until the limit, but:
  - a roll of 1 on a d20 is a cave-in, and **`bail`** leaves the loop early;
  - when `strike()` finds only rock, **`onward`** skips to the next depth without loading anything.
- **`sack.sift(...)`** keeps only the gold, using a short forge as the test.

## Try this

- Make cave-ins more likely the deeper you go: `roll(1, 30 - depth)`.
- Keep a map of how many of each ore you found, like in [the king's ledger](./ledger).
- Add a `nap(0.2)` in the loop so the digging feels slower and more dramatic.
