# The king's ledger

Count the ore in the vault, price it, and write a report. Shows `scroll`, maps, `brace`/`crumble`, and unearthing your own file.

This example has three files. **`ledger.dlv`** is the one you run:

<<< ../../examples/ledger.dlv

It unearths prices from **`appraise.dlv`**:

<<< ../../examples/appraise.dlv

And reads the vault's list of ore, **`vault.txt`**:

<<< ../../examples/vault.txt{text}

Running it prints the report and also writes it to `ledger.txt`:

```output
THE KING'S LEDGER
gold: 2 (100 crowns)
iron: 3 (15 crowns)
starmetal: 1 (400 crowns)
Total: 515 crowns
```

<a class="example-run" href="../playground#example=ledger">Open in the playground ▸</a>

## How it works

- **`unearth scroll`** brings in the built-in file tunnel.
- **`unearth { price_of, CURRENCY } from "./appraise.dlv"`** pulls two names out of `appraise.dlv`. `PRICES` isn't offered, so it stays private to that file.
- The file reading is wrapped in **`brace`**. If `vault.txt` is missing, `crumble` explains, then **`quake`s** again to stop the script, since there's nothing to report.
- **`hoard[ore] = (hoard[ore] or 0) + 1`** counts each ore. A missing key reads as `hollow`, so `or 0` starts the count. (`?? 0` would work just as well.)
- **`mine each ore, count in hoard`** goes through the map's keys and values.
- **`report += "...\n"`** builds up the text a line at a time.

::: tip Run it from the examples folder
`scroll` paths are relative to where you run `delve`, so `cd examples` first. `unearth` paths are relative to the script, so they work from anywhere.
:::

## Try this

- Add `copper` to `vault.txt`. It has no price, so `price_of` gives `0`. Make the report say "(no price)" instead.
- Sort the report by worth, biggest first. (Hint: `hoard.pairs()` and `sort`.)
