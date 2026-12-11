# Errors

Things go wrong underground. Delve's errors say **what** broke, **where**, and, when it can, **how to fix it**.

## Reading an error

```output
Cave-in! in dig.dlv, line 3
  3 |   haul gld + x
    |        ^
  No rune named 'gld' was carved. Did you mean 'gold'?
    while running forge count, called from dig.dlv line 5
```

1. **The headline** says what kind of trouble it is, and the file and line.
2. **The line itself**, with a `^` under the exact spot.
3. **The message**, in plain words, often with a suggestion.
4. **The trail**: which forges were running, most recent first. Repeated calls are folded into one line with a count, like `(x799)`.

There are three kinds:

| Headline | Means |
| --- | --- |
| **Bad seam!** | The code is shaped wrong: a missing `}`, a stray comma. Delve found it before running anything. |
| **Cave-in!** | Something broke while running: an unknown rune, adding text to a number, a slot out of reach. |
| **Quake!** | Your own script raised an error with `quake`, and nothing caught it. |

## brace and crumble

Put risky work in a `brace` block. If anything inside it caves in or quakes, Delve jumps to the `crumble` block instead of stopping the script.

```delve play
brace {
    carve n = number("seven")
    shout "Got {n}"
} crumble err {
    shout "Couldn't read that: {err}"
}
shout "Still digging."
```

```output
Couldn't read that: Can't turn "seven" into a number
Still digging.
```

The name after `crumble` (here `err`) holds what went wrong. For a Cave-in, that's the message as text. The name is optional: `} crumble { ... }` works when you don't need it.

Bad seams can't be caught, because they happen before the script runs.

## quake

`quake` raises your own error. It stops the current forge, and every forge that called it, until a `brace` catches it.

```delve play
forge check_air(level) {
    should level < 20 {
        quake "Bad air at {level}%!"
    }
    haul "Air is fine"
}

brace {
    shout check_air(50)
    shout check_air(5)
    shout "never reached"
} crumble problem {
    shout "Evacuate: {problem}"
}
```

```output
Air is fine
Evacuate: Bad air at 5%!
```

You can quake with any value, not just text. A map is handy when the catcher needs details:

```delve play
brace {
    quake { code: 404, tunnel: "east shaft" }
} crumble err {
    shout "Error {err.code} in the {err.tunnel}"
}
```

```output
Error 404 in the east shaft
```

To pass an error on after looking at it, quake again inside `crumble`:

```delve
brace {
    risky_work()
} crumble err {
    shout "Logging: {err}"
    quake err
}
```

## Common Cave-ins

See the [error message reference](../reference/errors) for a list of common messages and what to do about each.
