# Unearthing other files

Bigger scripts are easier to work with in pieces. Any `.dlv` file can **offer** things, and any other file can **unearth** them.

## Offering

Put `offer` in front of a `carve`, `bedrock`, `forge` or `crew` to make it available to other files. Everything else stays private to the file.

```delve
# appraise.dlv: prices at the trading post
bedrock PRICES = { gold: 50, iron: 5, starmetal: 400 }   # private

offer bedrock CURRENCY = "crowns"

offer forge price_of(ore) {
    haul PRICES[ore] ?? 0
}
```

## Unearthing

There are three ways to bring a file in:

```delve
unearth "./appraise.dlv"                             # use appraise.price_of(...)
unearth "./appraise.dlv" as shop                     # use shop.price_of(...)
unearth { price_of, CURRENCY } from "./appraise"     # use price_of(...) directly
```

- The first form gives you a **tunnel** named after the file. Its offerings are fields on it.
- `as` picks a different name for the tunnel.
- The `{ }` form pulls out just the names you list. Rename as you go with `as`: `unearth { price_of as appraise } from "./appraise"`.

The `.dlv` on the end is optional.

### Paths

Paths are relative to **the file doing the unearthing**, not to where you ran `delve` from. So `unearth "./tools"` always finds `tools.dlv` next to the current file, and `unearth "../shared/tools"` goes up a folder first.

### Each file runs once

However many files unearth it, each file runs only once, and they all share the same offerings. That means a file's top-level code (like setting up a price list) only happens once.

If two files unearth each other, Delve stops with a clear error instead of digging in circles:

```output
Tunnel loop: a.dlv unearths a file that unearths it back
```

Asking for a name a file doesn't offer is an error too, with a suggestion:

```output
Tunnel appraise doesn't offer 'price_off'. Did you mean 'price_of'?
```

## Built-in tunnels

Three tunnels come with Delve. Unearth them by name, without quotes:

```delve
unearth scroll                 # files: scroll.read("notes.txt")
unearth math                   # sums: math.sqrt(16)
unearth { now, today } from clock
```

| Tunnel | What's inside |
| --- | --- |
| `scroll` | read and write files |
| `math` | rounding, roots, min, max, sum, pi |
| `clock` | the date and time, and a nap |

See [Tunnels](../reference/tunnels) for everything in them.

## A worked example

[The king's ledger](../examples/ledger) unearths `appraise.dlv` and the `scroll` tunnel to price a vault full of ore.
