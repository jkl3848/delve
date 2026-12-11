# Delve

**A scripting language for dwarves.** 📖 **[Read the docs](https://jkl3848.github.io/delve/)** · ⛏️ **[Try it in your browser](https://jkl3848.github.io/delve/playground)**

Delve is a small, friendly scripting language with its own interpreter: you `carve` variables, `forge` functions, `mine` through lists and `haul` back results. It is made for fun, for scripts and for small standalone tools, not for speed.

```
carve name = ask("Who knocks at the mountain gate? ")

should name is "" {
    shout "Speak your name, stranger!"
} otherwise {
    shout "Welcome, {name}! Wipe your boots."
}
```

## Getting started

You need [Node.js](https://nodejs.org) 18 or newer.

```sh
git clone <this repo>
cd delve
npm install          # also builds the interpreter
npm link             # optional: puts `delve` on your PATH

delve run examples/hello.dlv
delve                # opens the forge, an interactive prompt
```

Without `npm link`, use `node bin/delve.js run examples/hello.dlv`.

## The language at a glance

| Delve | Means | Example |
| --- | --- | --- |
| `carve` | variable | `carve gold = 10` |
| `bedrock` | constant | `bedrock MAX_DEPTH = 20` |
| `forge name(...) { }` | function | `forge strike(pick, force = 2) { ... }` |
| `forge(x) => ...` | short or nameless forge | `sack.smelt(forge(ore) => ore.upper())` |
| `haul` | return | `haul gold * 2` |
| `shout` | print | `shout "Depth {depth}: struck {ore}"` |
| `ask(prompt)` | read a line of input | `carve name = ask("Name? ")` |
| `should` / `or should` / `otherwise` | if / else if / else | `should r is 10 { } or should r > 5 { } otherwise { }` |
| `dig while` | while loop | `dig while depth < 20 { }` |
| `mine each ... in` | for-each loop | `mine each ore, i in sack { }` |
| `a to b by step` | inclusive range | `mine each n in 1 to 10 { }` |
| `bail` / `onward` | break / continue | `should ore is hollow { onward }` |
| `aye` / `nay` / `hollow` | true / false / null | `carve tired = nay` |
| `is` / `is not` | equal / not equal (`==` and `!=` work too) | `should ore is "gold" { }` |
| `and` / `or` / `not` / `??` | logic and fallback | `hoard[ore] ?? 0` |
| `?.` | look inside only if not hollow | `foreman?.name` |
| `crew Name of Parent { }` | class, with inheritance | `crew Smith of Dwarf { }` |
| `forge build(...)` | constructor | `forge build(name) { my.name = name }` |
| `hire` | create an instance | `hire Smith("Hilda", 22)` |
| `my` / `kin` | self / super | `kin.build(name)` |
| `brace { } crumble err { }` | try / catch | |
| `quake` | throw an error | `quake "Bad air!"` |
| `unearth` / `offer` | import / export | see below |
| `#` and `#[ ... ]#` | runes (comments) | |

Blocks use `{ }`. New lines end statements, so semicolons are optional. Text uses double quotes, and `{...}` inside text drops in any value.

**Truthiness:** `nay`, `hollow`, `0` and `""` count as false. Everything else counts as true.

**Strict adding:** `"5" + 1` is an error, not `"51"`. Put values in text with `"{x}"` or `text(x)`.

## Built-in forges

`tally(x)` (length), `roll(1, 6)` (random whole number), `ask(prompt)`, `nap(seconds)`, `text(x)`, `number(x)`, `kind(x)`.

**Lists:** `load(...)`, `unload()`, `has(x)`, `index_of(x)`, `join(sep)`, `smelt(f)` (map), `sift(f)` (filter), `seek(f)` (find), `each(f)`, `sort(f?)`, `reverse()`, `slice(a, b)`, `first()`, `last()`.

**Text:** `split(sep)`, `trim()`, `upper()`, `lower()`, `has(x)`, `starts_with(x)`, `ends_with(x)`, `replace(a, b)`, `slice(a, b)`, `chars()`, `lines()`.

**Maps:** `keys()`, `values()`, `pairs()`, `has(key)`, `remove(key)`. `map.key` and `map["key"]` both read a value; a missing key gives `hollow`.

## Unearthing other files

Any file can `offer` its forges, crews and runes to other files:

```
# tools.dlv
offer bedrock CURRENCY = "crowns"
offer forge price_of(ore) => PRICES[ore] ?? 0
```

Then bring them in, with paths relative to the file doing the unearthing:

```
unearth "./tools.dlv"                          # use tools.price_of(...)
unearth "./tools.dlv" as shop                  # use shop.price_of(...)
unearth { price_of, CURRENCY } from "./tools"  # use price_of(...) directly
```

Each file runs once, however many times it is unearthed, and a file that unearths itself in a loop gets a clear error.

**Built-in tunnels** come with Delve:

| Tunnel | What's inside |
| --- | --- |
| `scroll` | `read(path)`, `lines(path)`, `write(path, text)`, `append(path, text)`, `exists(path)`, `list(folder)` |
| `math` | `floor`, `ceil`, `round`, `abs`, `sqrt`, `min`, `max`, `sum`, `pi` |
| `clock` | `now()`, `today()`, `time()`, `nap(seconds)` |

```
unearth scroll
unearth { max } from math
```

## When things go wrong

Errors say what broke and where, and suggest a fix when they can:

```
Cave-in! in dig.dlv, line 3
  3 |   haul gld + x
    |        ^
  No rune named 'gld' was carved. Did you mean 'gold'?
    while running forge count, called from dig.dlv line 5
```

A **Bad seam!** is a syntax mistake, a **Cave-in!** is a runtime error, and a **Quake!** is an error your script raised with `quake` that nobody caught.

## Examples

| File | Shows |
| --- | --- |
| [`hello.dlv`](examples/hello.dlv) | The smallest script |
| [`gate.dlv`](examples/gate.dlv) | Input and choices |
| [`dig.dlv`](examples/dig.dlv) | Loops, forges, random rolls |
| [`smithy.dlv`](examples/smithy.dlv) | Crews, hiring, `kin` |
| [`ledger.dlv`](examples/ledger.dlv) | Files, maps, errors, unearthing [`appraise.dlv`](examples/appraise.dlv) |
| [`tour.dlv`](examples/tour.dlv) | Everything else |

## Contributing and releases

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch rules, versioning and how releases are cut.
Release notes live in [CHANGELOG.md](CHANGELOG.md).

## How it works

Delve is a tree-walking interpreter written in TypeScript:

1. `src/lexer.ts` turns source text into tokens.
2. `src/parser.ts` turns tokens into a syntax tree (recursive descent, with Pratt parsing for operators).
3. `src/interpreter.ts` walks the tree: scopes, closures, crews, errors and unearthing.
4. `src/builtins.ts` holds the built-in forges, methods and tunnels.
5. `src/cli.ts` runs scripts and the forge prompt.

Run the tests with `npm test`. Set `DELVE_SEED=<number>` to make `roll` repeatable.

## Working on the docs

The docs site lives in `docs/` and is built with [VitePress](https://vitepress.dev). Every push to the default branch publishes it to GitHub Pages.

```sh
npm install            # build the interpreter first; the playground and checks use it
cd docs
npm install
npm run dev            # live preview at http://localhost:5173/delve/
npm run check          # run every runnable example and compare it to the output shown
```
