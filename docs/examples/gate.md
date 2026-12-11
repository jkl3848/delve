# The mountain gate

A dwarf greets whoever knocks. Shows `ask`, text, and `should`.

<<< ../../examples/gate.dlv

```output
Who knocks at the mountain gate? Gimli
Welcome, Gimli! Wipe your boots.
```

<a class="example-run" href="../playground#example=gate">Open in the playground ▸</a>

## How it works

- **`ask(...)`** prints its prompt and waits for a line of input. Whatever's typed comes back as text, and is carved into `name`.
- **`should ... or should ... otherwise`** picks the first branch whose check holds. If nobody typed anything, `name` is `""`, so the first branch runs.
- **`tally(name)`** counts the characters in the name.
- **`"Welcome, {name}!"`** drops the name into the text.

## Try this

- Give a special greeting to anyone named `"Durin"`.
- Use `name.trim()` so a name typed with spaces around it still counts.
- Ask a second question with another `ask`, like what they've come to trade.
