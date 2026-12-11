# Command line and the forge

## Running scripts

```sh
delve run path/to/script.dlv
delve path/to/script.dlv        # the same, shorter
```

If the script finishes, `delve` exits with code `0`. If it stops on an error, the error goes to standard error and `delve` exits with code `1`, so scripts work well in shell pipelines and CI.

| Command | Does |
| --- | --- |
| `delve run <file>` | Run a script |
| `delve <file>` | Same as above |
| `delve` | Open the forge (interactive prompt) |
| `delve --version` | Print the version |
| `delve --help` | Print usage |

## The forge

`delve` on its own opens **the forge**, a prompt for trying things out:

```
$ delve
Delve 0.1.0. Welcome to the forge. Type 'leave' to head home.
forge> carve ores = ["iron", "gold"]
forge> ores.smelt(forge(o) => o.upper())
["IRON", "GOLD"]
forge> should tally(ores) > 1 {
  ...>     shout "a good haul"
  ...> }
a good haul
forge> leave

Rock on, and safe travels.
```

- Type an expression and the forge shows its value.
- Runes and forges you carve stay around for the rest of the session.
- If a line leaves a `{`, `(` or `[` open, the forge shows `...>` and waits for the rest.
- Errors are shown, and the forge keeps going.
- Type `leave` or press **Ctrl+D** to quit.

## Input and output

`shout` writes to standard output. `ask()` reads one line from standard input, so you can pipe answers in:

```sh
echo "Gimli" | delve run gate.dlv
```

When standard input runs out, `ask()` gives back `hollow`.

## Repeatable dice

`roll()` is random. To make a run repeatable, for tests or bug reports, set `DELVE_SEED` to any whole number:

```sh
DELVE_SEED=42 delve run dig.dlv
```

The same seed gives the same rolls every time.
