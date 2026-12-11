# Values and variables

## Carving variables

`carve` makes a new variable. Delve calls variables **runes**, because you carve them into stone.

```delve play
carve gold = 10
carve name = "Brannoc"
shout name, "has", gold, "gold"
```

```output
Brannoc has 10 gold
```

Once a rune is carved, change it with plain `=` (no `carve`):

```delve
carve depth = 0
depth = 5
depth += 1      # also -=, *= and /=
```

If you leave the value off, the rune starts out `hollow`:

```delve
carve foreman    # hollow until someone is put in charge
```

Two rules keep you out of trouble:

1. **You must carve before you use.** Setting a rune that was never carved is an error, which catches typos:

   ```output
   Cave-in! in mine.dlv, line 4
     4 | dept = 3
       | ^
     No rune named 'dept' was carved. Use 'carve dept = ...' to make one. Did you mean 'depth'?
   ```

2. **You can't carve the same name twice in one block.** Drop the `carve` to change it instead.

## Bedrock (constants)

`bedrock` is a rune that can never change. By habit, bedrock names are written in `CAPITALS`.

```delve
bedrock MAX_DEPTH = 20
MAX_DEPTH = 30    # Cave-in! 'MAX_DEPTH' is bedrock and can't be changed
```

## Names

Rune names use letters, digits and `_`, and can't start with a digit: `gold`, `ore_count`, `level2`. Names are case sensitive, so `Gold` and `gold` are different runes.

The [keywords](../reference/keywords) can't be used as names.

## Kinds of value

Every value in Delve is one of these kinds. `kind(x)` tells you which.

| Kind | Looks like | Notes |
| --- | --- | --- |
| `number` | `42`, `-3`, `12.5`, `1_000_000` | Whole numbers and decimals are the same kind. `_` is ignored, for readability. |
| `text` | `"Hello"` | Double quotes only. See [Text](./text). |
| `truth` | `aye`, `nay` | Yes and no. |
| `hollow` | `hollow` | Nothing at all. |
| `list` | `[1, 2, 3]` | See [Lists and maps](./lists-and-maps). |
| `map` | `{ gold: 5, iron: 2 }` | See [Lists and maps](./lists-and-maps). |
| `forge` | `forge(x) => x * 2` | Functions are values. See [Forges](./forges). |
| `crew` | `Dwarf` | A crew itself. See [Crews](./crews). |
| *the crew's name* | `hire Dwarf("Odrik")` | A hired dwarf's kind is its crew's name, like `Dwarf`. |
| `tunnel` | `unearth math` | A module. See [Unearthing](./unearthing). |

```delve play
shout kind(42), kind("ore"), kind(aye), kind(hollow), kind([1]), kind({ a: 1 })
```

```output
number text truth hollow list map
```

## Truthiness

When Delve needs a yes or no, as in `should` or `dig while`, these values count as **no**:

- `nay`
- `hollow`
- `0`
- `""` (empty text)

**Everything else counts as yes**, including empty lists `[]` and empty maps `{}`.

## Turning one kind into another

| Forge | Does | Example |
| --- | --- | --- |
| `text(x)` | Any value as text | `text(42)` is `"42"` |
| `number(x)` | Text or a truth as a number | `number("3.5")` is `3.5`, `number(aye)` is `1` |

`number` quakes if the text isn't a number, so wrap it in a [`brace`](./errors) if the text came from a user:

```delve play
carve answer = "forty"
brace {
    shout number(answer) + 1
} crumble err {
    shout "That's no number: {err}"
}
```

```output
That's no number: Can't turn "forty" into a number
```

## Arithmetic

```delve play
shout 7 + 2, 7 - 2, 7 * 2, 7 / 2, 7 % 2, 2 ** 3
```

```output
9 5 14 3.5 1 8
```

Division always gives an exact answer (`7 / 2` is `3.5`). Use `math.floor` from the [math tunnel](../reference/tunnels#math) to round down. Dividing by zero is an error: `Can't split by zero`.

Decimals are tidied when printed, so `0.1 + 0.2` shows as `0.3`.
