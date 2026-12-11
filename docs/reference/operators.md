# Operators

## Arithmetic

| Operator | Does | Example | Result |
| --- | --- | --- | --- |
| `+` | Add numbers, join text, join lists | `[1] + [2]` | `[1, 2]` |
| `-` | Subtract, or negate | `10 - 4` | `6` |
| `*` | Multiply, or repeat text | `"ho" * 3` | `"hohoho"` |
| `/` | Divide (exact) | `7 / 2` | `3.5` |
| `%` | Remainder, with the divisor's sign | `-7 % 3` | `2` |
| `**` | Power (groups right to left) | `2 ** 3 ** 2` | `512` |

`+` is strict: both sides must be numbers, both text, or both lists. Dividing by zero is a Cave-in.

## Comparing

| Operator | Does |
| --- | --- |
| `is`, `==` | Equal. Compares lists and maps by contents. |
| `is not`, `!=` | Not equal |
| `<`, `>`, `<=`, `>=` | Order. Numbers with numbers, text with text (dictionary order). |

Different kinds are never equal: `1 is "1"` and `1 is aye` are both `nay`.

## Logic

| Operator | Does |
| --- | --- |
| `a and b` | If `a` is falsy, gives `a`; otherwise gives `b` |
| `a or b` | If `a` is truthy, gives `a`; otherwise gives `b` |
| `not a` | `aye` if `a` is falsy, otherwise `nay` |
| `a ?? b` | `a`, unless it's `hollow`, then `b` |

`and`, `or` and `??` only work out the right side when they need it.

## Reaching in

| Operator | Does | Example |
| --- | --- | --- |
| `a.b` | A map key, field, method or tunnel offering | `prices.gold` |
| `a[i]` | A list slot, text character or map key | `cart[-1]` |
| `a?.b` | Like `.`, but gives `hollow` if `a` is `hollow` | `foreman?.name` |
| `f(...)` | Calls a forge | `roll(1, 6)` |

## Ranges

| Operator | Does | Example | Result |
| --- | --- | --- | --- |
| `a to b` | Numbers from `a` to `b`, both included | `1 to 4` | `[1, 2, 3, 4]` |
| `a to b by s` | With a step | `10 to 0 by -5` | `[10, 5, 0]` |

Without `by`, a range counts down if `b` is less than `a`.

## Assignment

| Operator | Does |
| --- | --- |
| `=` | Set a rune, slot, key or field |
| `+=` `-=` `*=` `/=` | Work out and set: `gold += 5` is `gold = gold + 5` |

## Precedence

From loosest to tightest. Operators on the same row are worked out left to right, except `**`.

| Level | Operators |
| --- | --- |
| 1 | `=` `+=` `-=` `*=` `/=` |
| 2 | `??` |
| 3 | `or` |
| 4 | `and` |
| 5 | `not` |
| 6 | `is` `is not` `==` `!=` |
| 7 | `<` `>` `<=` `>=` |
| 8 | `to` `by` |
| 9 | `+` `-` |
| 10 | `*` `/` `%` |
| 11 | unary `-` |
| 12 | `**` |
| 13 | `.` `?.` `[ ]` `( )` |

So `not a is b` means `not (a is b)`, and `1 to n + 1` means `1 to (n + 1)`. When in doubt, use parentheses.
