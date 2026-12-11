# Text methods

Text never changes in place, so every method gives back something new.

| Method | Gives back |
| --- | --- |
| [`split(sep?)`](#split) | a list of text |
| [`trim()`](#trim) | text without spaces at either end |
| [`upper()`](#upper-and-lower) | text in capitals |
| [`lower()`](#upper-and-lower) | text in small letters |
| [`has(x)`](#has-starts-with-ends-with) | `aye` if `x` appears anywhere |
| [`starts_with(x)`](#has-starts-with-ends-with) | `aye` if the text begins with `x` |
| [`ends_with(x)`](#has-starts-with-ends-with) | `aye` if the text ends with `x` |
| [`replace(a, b)`](#replace) | text with every `a` swapped for `b` |
| [`slice(a?, b?)`](#slice) | part of the text |
| [`chars()`](#chars-and-lines) | a list of single characters |
| [`lines()`](#chars-and-lines) | a list of lines |

## split

Breaks text apart at every `sep`. Without `sep`, splits on any run of spaces, tabs or new lines, and drops empty pieces.

```delve play
shout "iron,gold,,coal".split(",")
shout "  dig   deep  ".split()
```

```output
["iron", "gold", "", "coal"]
["dig", "deep"]
```

## trim

Removes spaces, tabs and new lines from both ends.

## upper and lower

```delve play
shout "Rock and Stone".upper(), "Rock and Stone".lower()
```

```output
ROCK AND STONE rock and stone
```

## has, starts_with, ends_with

```delve play
carve file = "ledger.dlv"
shout file.has("dge"), file.starts_with("led"), file.ends_with(".txt")
```

```output
aye aye nay
```

## replace

Swaps **every** `a` for `b`.

```delve play
shout "iron, iron, gold".replace("iron", "coal")
```

```output
coal, coal, gold
```

## slice

Characters from slot `a` up to, but not including, slot `b`. Negative slots count from the end.

```delve play
shout "Hello".slice(1, 3), "Hello".slice(-3), "Hello".slice(0, -1)
```

```output
el llo Hell
```

## chars and lines

`chars()` splits text into single characters. `lines()` splits it at line breaks (Unix or Windows).

```delve play
shout "axe".chars(), "one\ntwo".lines()
```

```output
["a", "x", "e"] ["one", "two"]
```

## Not methods, but handy

- `tally(t)` counts characters.
- `t[i]` reads one character. `t[-1]` is the last.
- `mine each c in t { }` goes through every character.
- `"-" * 10` repeats text.
