# Lists and maps

## Lists

A list holds values in order, inside `[ ]`. Lists can hold any mix of kinds.

```delve play
carve cart = ["iron", "gold"]
cart.load("coal")           # add to the end
shout cart, tally(cart)
shout cart[0], cart[-1]     # first and last
cart[1] = "starmetal"       # change a slot
shout cart
shout cart.unload(), cart   # take from the end
```

```output
["iron", "gold", "coal"] 3
iron coal
["iron", "starmetal", "coal"]
coal ["iron", "starmetal"]
```

Slots count from **0**. A negative slot counts back from the end, so `cart[-1]` is the last item. Reading a slot past the end is an error that tells you how big the list really is:

```output
Slot 5 is out of reach: this list has 3 slots (0 to 2)
```

Use `first()` and `last()` if a list might be empty; they give `hollow` instead of an error.

### Smelt, sift and seek

These three take a forge and run it on every item. Short forges with `=>` are handy here.

| Method | Gives back | Like |
| --- | --- | --- |
| `smelt(f)` | a new list of `f(item)` for each item | `map` |
| `sift(f)` | a new list of the items where `f(item)` is truthy | `filter` |
| `seek(f)` | the first item where `f(item)` is truthy, or `hollow` | `find` |

```delve play
carve loads = [4, 8, 15, 16, 23, 42]
shout loads.smelt(forge(x) => x * 2)
shout loads.sift(forge(x) => x % 2 is 0)
shout loads.seek(forge(x) => x > 10)
```

```output
[8, 16, 30, 32, 46, 84]
[4, 8, 16, 42]
15
```

If the forge takes two things, `smelt`, `sift` and `each` also hand it the slot number:

```delve play
shout ["axe", "pick"].smelt(forge(tool, i) => "{i + 1}. {tool}")
```

```output
["1. axe", "2. pick"]
```

### Sorting

`sort()` puts numbers or text in order. It changes the list itself and also hands it back. Give it a forge to choose the order yourself: the forge gets two items and returns a negative number if the first should come first.

```delve play
carve beards = [14, 22, 9]
shout beards.sort()
shout beards.sort(forge(a, b) => b - a)    # longest first
```

```output
[9, 14, 22]
[22, 14, 9]
```

`reverse()` and `slice()` give you a **new** list and leave the old one alone. `load`, `unload` and `sort` change the list in place.

### Joining lists

`+` joins two lists into a new one: `[1, 2] + [3]` is `[1, 2, 3]`. `join(sep)` turns a list into text: `["a", "b"].join(", ")` is `"a, b"`.

See [List methods](../reference/lists) for everything else.

## Maps

A map pairs keys with values, inside `{ }`. Keys are usually names, but any text or number can be a key if you put it in quotes or use a number.

```delve play
carve prices = { gold: 50, iron: 5, "star metal": 400 }
shout prices.gold, prices["iron"], prices["star metal"]
prices.coal = 2              # add or change a key
prices["gold"] += 10
shout prices
shout prices.mithril         # a missing key is hollow
```

```output
50 5 400
{gold: 60, iron: 5, "star metal": 400, coal: 2}
hollow
```

Two shortcuts when building a map: `{ name }` is short for `{ name: name }`, and `{ [k]: v }` works out the key from a rune.

```delve play
carve ore = "gold"
carve depth = 12
shout { ore, depth, [ore + "_price"]: 50 }
```

```output
{ore: "gold", depth: 12, gold_price: 50}
```

`map.key` and `map["key"]` do the same thing. Use the `[ ]` form when the key is in a rune, or has spaces in it.

Because a missing key gives `hollow`, `??` makes a natural default:

```delve play
carve hoard = {}
mine each ore in ["gold", "iron", "gold"] {
    hoard[ore] = (hoard[ore] ?? 0) + 1
}
shout hoard
```

```output
{gold: 2, iron: 1}
```

Maps remember the order keys were added in.

### Going through a map

`mine each` gives you each key and value:

```delve play
carve crew_sizes = { drillers: 4, haulers: 2 }
mine each role, size in crew_sizes {
    shout "{role}: {size}"
}
shout crew_sizes.keys(), crew_sizes.values(), crew_sizes.has("scouts")
```

```output
drillers: 4
haulers: 2
["drillers", "haulers"] [4, 2] nay
```

See [Map methods](../reference/maps) for the rest.

## Comparing

`is` compares lists and maps by what's in them, all the way down:

```delve play
shout [1, [2, 3]] is [1, [2, 3]], { a: 1 } is { a: 1 }
```

```output
aye aye
```

## Sharing

Lists and maps are shared, not copied. If two runes hold the same list, a change through one shows up in the other. To get a copy of a list, use `list.slice()`.
