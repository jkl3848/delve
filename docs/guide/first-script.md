# Your first script

Make a file called `hello.dlv`:

```delve play
shout "Hello from under the mountain!"
```

Run it:

```sh
delve run hello.dlv
```

```output
Hello from under the mountain!
```

`shout` prints whatever comes after it and ends the line. That's a whole Delve program.

## Asking questions

Let's greet whoever is at the door. Make `gate.dlv`:

```delve play input=Gimli
# gate.dlv: a dwarf greets a traveler at the mountain gate
carve name = ask("Who knocks at the mountain gate? ")

should name is "" {
    shout "Speak your name, stranger!"
} or should tally(name) > 12 {
    shout "A long name. You must be an elf."
} otherwise {
    shout "Welcome, {name}! Wipe your boots."
}
```

```output
Who knocks at the mountain gate? Gimli
Welcome, Gimli! Wipe your boots.
```

A few new things here:

- **`#` starts a rune**, which is what Delve calls a comment. Delve skips everything after it on that line.
- **`carve name = ...`** makes a new variable called `name`.
- **`ask(...)`** prints a prompt, waits for the user to type a line, and gives you back what they typed as text.
- **`should ... or should ... otherwise`** is Delve's `if / else if / else`. Each branch is a block in `{ }`.
- **`is`** compares two values. You can use `==` too, if your fingers insist.
- **`tally(name)`** counts things: letters in text, items in a list, keys in a map.
- **`"Welcome, {name}!"`**: anything inside `{ }` in text is worked out and dropped in.

::: tip In the playground
`ask()` reads its answers from the **Input** box, one line per question. Put a name in there before you press Run.
:::

## Using the forge

Run `delve` with no file and you get **the forge**, an interactive prompt where you can try things a line at a time:

```
$ delve
Delve 0.1.0. Welcome to the forge. Type 'leave' to head home.
forge> carve gold = 12
forge> gold * 3
36
forge> forge double(x) => x * 2
forge> double(gold)
24
forge> leave

Rock on, and safe travels.
```

The forge prints the value of any expression you type. If a line opens a `{` and doesn't close it, the forge waits for the rest. See [Command line and the forge](./cli) for more.

## Next

Learn about [values and variables](./values), or jump to the [tour](../examples/tour) to see everything at once.
