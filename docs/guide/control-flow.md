# Choices and loops

## should, or should, otherwise

```delve play
carve r = 8

should r is 10 {
    shout "Starmetal!"
} or should r >= 7 {
    shout "Gold"
} or should r >= 4 {
    shout "Iron"
} otherwise {
    shout "Just rock"
}
```

```output
Gold
```

You can have as many `or should` branches as you like, and `otherwise` is optional. Short branches fit on one line:

```delve
should ore is hollow { onward }
```

Conditions use [truthiness](./values#truthiness): `nay`, `hollow`, `0` and `""` count as no.

## Comparing and combining

| Write | Means |
| --- | --- |
| `a is b`, `a == b` | equal |
| `a is not b`, `a != b` | not equal |
| `<` `>` `<=` `>=` | less, greater (numbers with numbers, text with text) |
| `a and b` | both |
| `a or b` | either |
| `not a` | the opposite |

`and` and `or` stop as soon as they know the answer, and give back the value that decided it. So `or` works as a fallback:

```delve
carve name = ask("Name? ") or "stranger"
```

`??` is a stricter fallback: it only steps in when the left side is `hollow`, so `0` and `""` are kept.

## dig while

`dig while` repeats a block as long as its condition holds.

```delve play
carve depth = 0
dig while depth < 3 {
    depth += 1
    shout "Depth {depth}"
}
```

```output
Depth 1
Depth 2
Depth 3
```

## mine each

`mine each` goes through every item in a list, every character in text, or every key in a map.

```delve play
mine each tool in ["pick", "shovel"] {
    shout "Grab the {tool}"
}
mine each tool, slot in ["pick", "shovel"] {
    shout "{slot}: {tool}"
}
```

```output
Grab the pick
Grab the shovel
0: pick
1: shovel
```

With a second name, you also get the slot number (for lists and text) or the value (for maps).

## Ranges

`a to b` makes a list of numbers from `a` to `b`, **including both ends**. Add `by` to change the step. Ranges count down too.

```delve play
shout 1 to 5
shout 0 to 20 by 5
shout 3 to 1
mine each n in 1 to 3 {
    shout "Hammer strike {n}!"
}
```

```output
[1, 2, 3, 4, 5]
[0, 5, 10, 15, 20]
[3, 2, 1]
Hammer strike 1!
Hammer strike 2!
Hammer strike 3!
```

## bail and onward

`bail` leaves the loop right away. `onward` skips to the next round.

```delve play
mine each n in 1 to 10 {
    should n % 2 is 0 { onward }   # skip even numbers
    should n > 7 { bail }          # stop after 7
    shout n
}
```

```output
1
3
5
7
```

Using `bail` or `onward` outside a loop is an error.

::: warning Endless digging
A `dig while` whose condition never turns false runs forever. Press **Ctrl+C** to stop a script in the terminal. The [playground](/playground) stops runs after ten seconds.
:::
