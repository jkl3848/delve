# Keywords

Delve has 35 keywords. None of them can be used as a rune name.

## Runes

| Keyword | Does | Example |
| --- | --- | --- |
| `carve` | Makes a new rune (variable). Without `= value`, it starts `hollow`. | `carve gold = 10` |
| `bedrock` | Makes a rune that can never change. Needs a value. | `bedrock MAX_DEPTH = 20` |

[Guide: Values and variables](../guide/values)

## Values

| Keyword | Does |
| --- | --- |
| `aye` | True |
| `nay` | False |
| `hollow` | Nothing (null) |

## Output

| Keyword | Does | Example |
| --- | --- | --- |
| `shout` | Prints its values, separated by spaces, then a new line. `shout` alone prints an empty line. | `shout "Depth", depth` |

## Choices

| Keyword | Does | Example |
| --- | --- | --- |
| `should` | If | `should gold > 10 { ... }` |
| `or should` | Else if | `} or should gold > 5 { ... }` |
| `otherwise` | Else | `} otherwise { ... }` |

[Guide: Choices and loops](../guide/control-flow)

## Loops

| Keyword | Does | Example |
| --- | --- | --- |
| `dig while` | Repeats while a condition holds | `dig while depth < 20 { ... }` |
| `mine each ... in` | Goes through a list, text or map | `mine each ore, i in sack { ... }` |
| `to` | Inclusive range of numbers | `1 to 10` |
| `by` | Step for a range | `0 to 100 by 10` |
| `bail` | Leaves the loop (break) | `should r is 1 { bail }` |
| `onward` | Skips to the next round (continue) | `should ore is hollow { onward }` |

## Forges

| Keyword | Does | Example |
| --- | --- | --- |
| `forge` | Makes a forge (function) | `forge strike(ore, force = 2) { ... }` |
| `haul` | Returns a value from a forge. `haul` alone returns `hollow`. | `haul gold * 2` |

[Guide: Forges](../guide/forges)

## Crews

| Keyword | Does | Example |
| --- | --- | --- |
| `crew` | Makes a crew (class). It holds only forges. | `crew Dwarf { ... }` |
| `of` | Inherits from a parent crew | `crew Smith of Dwarf { ... }` |
| `hire` | Makes a member of a crew, calling its `build` forge | `hire Smith("Hilda")` |
| `my` | The member a forge was called on (self) | `my.name = name` |
| `kin` | The parent crew's forges (super) | `kin.build(name)` |

`build` isn't a keyword, but it's the name Delve looks for when hiring.

[Guide: Crews](../guide/crews)

## Errors

| Keyword | Does | Example |
| --- | --- | --- |
| `brace` | Starts a block that might fail (try) | `brace { ... }` |
| `crumble` | Runs if the brace block failed (catch). The name is optional. | `crumble err { ... }` |
| `quake` | Raises an error with any value (throw) | `quake "Bad air!"` |

[Guide: Errors](../guide/errors)

## Unearthing

| Keyword | Does | Example |
| --- | --- | --- |
| `unearth` | Brings in another file or a built-in tunnel (import) | `unearth "./tools.dlv"` |
| `offer` | Makes a `carve`, `bedrock`, `forge` or `crew` available to other files (export) | `offer forge price_of(ore) { ... }` |
| `as` | Renames what you unearth | `unearth "./tools" as kit` |
| `from` | Names the file in a `{ }` unearth | `unearth { max } from math` |

[Guide: Unearthing other files](../guide/unearthing)

## Operators that are words

| Keyword | Does | Example |
| --- | --- | --- |
| `is` | Equal (deep) | `ore is "gold"` |
| `is not` | Not equal | `ore is not hollow` |
| `and` | Both | `lit and fueled` |
| `or` | Either | `name or "stranger"` |
| `not` | Opposite | `not tired` |

[Operators](./operators)
