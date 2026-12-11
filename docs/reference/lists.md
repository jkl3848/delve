# List methods

Call these with a dot: `cart.load("iron")`. Methods that take a forge run it on each item.

| Method | Gives back | Changes the list? |
| --- | --- | --- |
| [`load(x, ...)`](#load) | the list | yes |
| [`unload()`](#unload) | the last item, or `hollow` | yes |
| [`has(x)`](#has) | `aye` or `nay` | no |
| [`index_of(x)`](#index-of) | a slot number, or `hollow` | no |
| [`join(sep)`](#join) | text | no |
| [`smelt(f)`](#smelt) | a new list | no |
| [`sift(f)`](#sift) | a new list | no |
| [`seek(f)`](#seek) | an item, or `hollow` | no |
| [`each(f)`](#each) | `hollow` | no |
| [`sort(f?)`](#sort) | the list | **yes** |
| [`reverse()`](#reverse) | a new list | no |
| [`slice(a?, b?)`](#slice) | a new list | no |
| [`first()`](#first-and-last) | the first item, or `hollow` | no |
| [`last()`](#first-and-last) | the last item, or `hollow` | no |

## load

Adds one or more items to the end.

```delve play
carve cart = ["iron"]
cart.load("gold", "coal")
shout cart
```

```output
["iron", "gold", "coal"]
```

## unload

Takes the last item off and gives it back. Gives `hollow` if the list is empty.

## has

`aye` if the list holds a value equal to `x` (compared like `is`).

## index_of

The slot of the first item equal to `x`, or `hollow` if there isn't one.

```delve play
carve tools = ["pick", "axe", "lamp"]
shout tools.has("axe"), tools.index_of("axe"), tools.index_of("drill")
```

```output
aye 1 hollow
```

## join

Joins the items into text, with `sep` between them. Without `sep`, items are joined with nothing between.

```delve play
shout ["iron", "gold"].join(", "), [1, 2, 3].join()
```

```output
iron, gold 123
```

## smelt

Runs `f` on each item and gives back a new list of the results. If `f` takes two things, it also gets the slot number.

## sift

Gives back a new list of only the items where `f(item)` is truthy. If `f` takes two things, it also gets the slot number.

## seek

Gives back the first item where `f(item)` is truthy, or `hollow`.

```delve play
carve loads = [4, 8, 15, 16]
shout loads.smelt(forge(x) => x * 10)
shout loads.sift(forge(x, i) => i > 1)
shout loads.seek(forge(x) => x > 5)
```

```output
[40, 80, 150, 160]
[15, 16]
8
```

## each

Runs `f` on each item, for its effect. Same as a `mine each` loop. If `f` takes two things, it also gets the slot number.

## sort

Sorts the list in place and gives it back. Without a forge, numbers go smallest first and text goes in dictionary order; a list mixing the two is a Cave-in. With a forge `f(a, b)`, return a negative number to put `a` first, a positive one to put `b` first, or `0` if they're even.

```delve play
carve dwarves = [{ name: "Odrik", beard: 14 }, { name: "Hilda", beard: 22 }]
dwarves.sort(forge(a, b) => b.beard - a.beard)
shout dwarves.smelt(forge(d) => d.name)
```

```output
["Hilda", "Odrik"]
```

## reverse

A new list in the opposite order. The original isn't changed.

## slice

A new list from slot `a` up to, but not including, slot `b`. Leave out `b` to go to the end, or both to copy the whole list. Negative slots count from the end.

```delve play
carve n = [10, 20, 30, 40]
shout n.slice(1, 3), n.slice(2), n.slice(-1), n.slice()
```

```output
[20, 30] [30, 40] [40] [10, 20, 30, 40]
```

## first and last

The first or last item, or `hollow` if the list is empty. Safer than `list[0]`, which is a Cave-in on an empty list.
