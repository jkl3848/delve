# Files with scroll

The `scroll` tunnel reads and writes files. Unearth it first:

```delve
unearth scroll
```

## Reading

```delve
carve whole = scroll.read("notes.txt")        # all of it, as text
carve lines = scroll.lines("vault.txt")       # a list, one item per line
```

`scroll.lines` drops the empty line that a final new line would leave, and handles both Unix and Windows line endings.

## Writing

```delve
scroll.write("report.txt", "Total: 515 crowns\n")    # replace the file
scroll.append("log.txt", "Shift ended\n")            # add to the end
```

Both create the file if it isn't there. Neither adds a new line for you.

## Checking and listing

```delve
should scroll.exists("vault.txt") { ... }
shout scroll.list("examples")    # file names in a folder, sorted
shout scroll.list()              # the current folder
```

## Paths

File paths in `scroll` are relative to **the folder you ran `delve` from**, not the script's folder. (That's different from [`unearth`](./unearthing#paths), which is relative to the script.) If a script needs to find files next to itself, run it from its own folder.

## When a file isn't there

Reading a file that doesn't exist is a Cave-in, so wrap file work in a `brace`:

```delve
brace {
    carve lines = scroll.lines("vault.txt")
} crumble err {
    shout "The vault is locked: {err}"
}
```

```output
The vault is locked: Couldn't read scroll 'vault.txt': no such file
```

## A full example

```delve play
unearth scroll

scroll.write("tally.txt", "iron\ngold\niron\n")

carve counts = {}
mine each ore in scroll.lines("tally.txt") {
    counts[ore] = (counts[ore] ?? 0) + 1
}
shout counts
```

```output
{iron: 2, gold: 1}
```

In the [playground](/playground), files live in the editor's tabs. A script that writes a file adds a new tab for it.
