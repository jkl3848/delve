# Text

Text goes in **double quotes**, on one line. Use `\n` for a new line inside it.

```delve
carve motto = "Dig deep, drink deep"
```

## Dropping values into text

Anything inside `{ }` in text is worked out and dropped in. You can put any expression there, even calls and other text.

```delve play
carve ore = "gold"
carve count = 3
shout "Found {count} {ore}, worth {count * 50} crowns"
shout "Biggest: {[4, 9, 2].sort().last()}"
shout "Helmet: {hollow ?? "missing"}"
```

```output
Found 3 gold, worth 150 crowns
Biggest: 9
Helmet: missing
```

## Escapes

| Write | To get |
| --- | --- |
| `\n` | a new line |
| `\t` | a tab |
| `\"` | a double quote |
| `\\` | a backslash |
| `\{` and `\}` | literal braces |

```delve play
shout "Rune of \"warding\"\n\{ not a value \}"
```

```output
Rune of "warding"
{ not a value }
```

## Joining text

`+` joins two pieces of text. It will **not** join text to a number, to save you from `"5" + 1` becoming `"51"`:

```delve
carve n = 5
shout "Gold: " + n          # Cave-in! Can't add text and number.
shout "Gold: " + text(n)    # works
shout "Gold: {n}"           # better
```

`*` repeats text: `"-" * 20` gives twenty dashes.

## Comparing text

`is` checks two texts are the same. `<`, `>`, `<=` and `>=` compare them in dictionary order, so `"axe" < "pick"` is `aye`.

## Looking inside text

Text is made of characters, and you can read them by slot (counting from 0), count them, or mine through them:

```delve play
carve word = "anvil"
shout word[0], word[-1], tally(word)
mine each letter in word {
    shout letter.upper()
}
```

```output
a l 5
A
N
V
I
L
```

Text can't be changed in place (`word[0] = "A"` is an error). Make new text instead.

## Text methods

The most used ones:

```delve play
carve line = "  iron, gold, iron  "
shout line.trim()
shout line.trim().split(", ")
shout line.upper()
shout line.has("gold"), line.trim().starts_with("iron")
shout line.replace("iron", "coal")
```

```output
iron, gold, iron
["iron", "gold", "iron"]
  IRON, GOLD, IRON  
aye aye
  coal, gold, coal  
```

See [Text methods](../reference/text) for the full list.
