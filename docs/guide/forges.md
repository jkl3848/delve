# Forges (functions)

A **forge** takes some things in, works on them, and hauls something back out.

```delve play
forge strike(ore, force) {
    carve chunks = force * 2
    haul "{chunks} chunks of {ore}"
}

shout strike("iron", 3)
```

```output
6 chunks of iron
```

- `forge name(params) { ... }` makes a forge.
- `haul value` sends a value back and leaves the forge. `haul` on its own sends back `hollow`.
- A forge that ends without a `haul` gives back `hollow`.

## Short forges

If a forge only works out one value, write it with `=>`:

```delve
forge square(n) => n * n
forge is_heavy(load) => load > 50
```

## Default values

Give a parameter a default with `=`. It's used when the caller leaves that thing out.

```delve play
forge greet(name, title = "miner") {
    haul "Good shift, {title} {name}."
}
shout greet("Odrik")
shout greet("Hilda", "foreman")
```

```output
Good shift, miner Odrik.
Good shift, foreman Hilda.
```

Calling a forge with too few or too many things is an error, so a missing argument never sneaks through as `hollow`:

```output
forge strike needs 'force', but it wasn't given
forge square takes 1 thing, but was given 2
```

## Use before you write

Forges can be called from anywhere in their block, even above where they're written. That lets you put the main part of a script at the top and the helpers underneath.

```delve play
shout double(21)

forge double(n) => n * 2
```

```output
42
```

## Forges are values

A forge can be stored in a rune, put in a list, passed to another forge, or hauled out of one. A forge with no name is written `forge(params) => ...` or `forge(params) { ... }`.

```delve play
forge twice(f, x) => f(f(x))
carve add_ten = forge(n) => n + 10
shout twice(add_ten, 1)
```

```output
21
```

## Closures

A forge remembers the runes around it when it was made, even after the forge that made it has finished.

```delve play
forge make_counter() {
    carve count = 0
    haul forge() {
        count += 1
        haul count
    }
}

carve tick = make_counter()
tick()
tick()
shout tick()
```

```output
3
```

## Scope

Runes carved inside a forge belong to that forge. A forge can read and change runes from outside it, but `carve` always makes a new one in the current block.

## Recursion

Forges can call themselves. Delve stops a forge that goes more than 800 calls deep, with an error that shows where the loop was:

```output
Cave-in! in loop.dlv, line 1
  1 | forge dive(n) => dive(n + 1)
    |                  ^
  The tunnel went too deep: forge dive kept calling forges 800 levels down. Check that it has a way to stop.
    while running forge dive, called from loop.dlv line 1 (x799)
    while running forge dive, called from loop.dlv line 2
```

## Built-in forges

Delve comes with a handful of forges ready to use: `tally`, `roll`, `ask`, `nap`, `text`, `number` and `kind`. See [Built-in forges](../reference/builtins).
