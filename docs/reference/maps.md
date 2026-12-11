# Map methods

| Method | Gives back | Changes the map? |
| --- | --- | --- |
| `keys()` | a list of keys, in the order they were added | no |
| `values()` | a list of values, in the same order | no |
| `pairs()` | a list of `[key, value]` lists | no |
| `has(key)` | `aye` if the key is there | no |
| `remove(key)` | the value that was there, or `hollow` | **yes** |

```delve play
carve stock = { gold: 3, iron: 12 }
shout stock.keys(), stock.values()
shout stock.pairs()
shout stock.has("gold"), stock.has("coal")
shout stock.remove("iron"), stock
```

```output
["gold", "iron"] [3, 12]
[["gold", 3], ["iron", 12]]
aye nay
12 {gold: 3}
```

## Reading and setting

| Write | Does |
| --- | --- |
| `m.key` | Reads a key written as a name. Missing keys give `hollow`. |
| `m["any key"]` | Reads any key, including ones in a rune or with spaces |
| `m.key = v`, `m["k"] = v` | Adds or changes a key |
| `tally(m)` | Counts the keys |
| `mine each k, v in m { }` | Goes through every key and value |

`has(key)` tells a key that's set to `hollow` apart from one that isn't there at all.

::: tip Method names win
If a map has a key called `keys`, `m.keys` is still the method. Use `m["keys"]` to reach the key.
:::
