# Tunnels: scroll, math, clock

Built-in tunnels come with Delve. Unearth them by name, without quotes or `./`:

```delve
unearth math                      # then math.sqrt(16)
unearth { sqrt, pi } from math    # then sqrt(16)
unearth clock as time             # then time.now()
```

## scroll

Reading and writing files. Paths are relative to the folder you ran `delve` from. See the [Files guide](../guide/files).

| Forge | Does |
| --- | --- |
| `scroll.read(path)` | The whole file, as text |
| `scroll.lines(path)` | The file as a list of lines (no trailing empty line) |
| `scroll.write(path, text)` | Replaces the file with `text`, creating it if needed |
| `scroll.append(path, text)` | Adds `text` to the end of the file, creating it if needed |
| `scroll.exists(path)` | `aye` if there's a file or folder at `path` |
| `scroll.list(folder?)` | Sorted names in a folder (default: the current folder) |

If a file can't be read or written, scroll caves in with the reason:

```output
Couldn't read scroll 'vault.txt': no such file
Couldn't write scroll 'logs': it's a folder
```

## math

| Name | Does | Example | Result |
| --- | --- | --- | --- |
| `math.floor(x)` | Round down | `math.floor(3.7)` | `3` |
| `math.ceil(x)` | Round up | `math.ceil(3.2)` | `4` |
| `math.round(x)` | Round to the nearest whole number | `math.round(2.5)` | `3` |
| `math.abs(x)` | Distance from zero | `math.abs(-4)` | `4` |
| `math.sqrt(x)` | Square root | `math.sqrt(16)` | `4` |
| `math.min(...)` | The smallest | `math.min(4, 2, 9)` | `2` |
| `math.max(...)` | The largest | `math.max([4, 2, 9])` | `9` |
| `math.sum(...)` | All added up | `math.sum([1, 2, 3])` | `6` |
| `math.pi` | Pi | `math.pi` | `3.1415926536` |

`min`, `max` and `sum` take either several numbers or one list of numbers.

```delve play
unearth math
carve loads = [12, 7, 30]
shout "Heaviest {math.max(loads)}, total {math.sum(loads)}, average {math.round(math.sum(loads) / tally(loads))}"
```

```output
Heaviest 30, total 49, average 16
```

## clock

| Forge | Gives back | Example |
| --- | --- | --- |
| `clock.now()` | Milliseconds since 1 January 1970, for timing things | `1765488000000` |
| `clock.today()` | Today's date as text | `"2026-12-11"` |
| `clock.time()` | The time of day as text | `"21:38:14"` |
| `clock.nap(seconds)` | Pauses, like `nap()` | |

```delve
unearth clock
carve start = clock.now()
# ... hard work ...
shout "Took {clock.now() - start} ms"
```
