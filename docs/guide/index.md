# What is Delve?

Delve is a small scripting language for dwarves, and for anyone who has ever wanted their code to sound like a day down the mine. You `carve` variables, `forge` functions, `mine` through lists and `haul` back results.

```delve play
forge greet(name) {
    haul "Good shift, {name}!"
}

mine each dwarf in ["Brannoc", "Hilda", "Odrik"] {
    shout greet(dwarf)
}
```

```output
Good shift, Brannoc!
Good shift, Hilda!
Good shift, Odrik!
```

## What it's for

Delve is made for **fun scripts and small standalone tools**: a dice roller, a text adventure, a script that tidies a folder or counts the words in a file. It has its own interpreter, written in TypeScript and running on Node.js, so it runs anywhere Node does.

It is **not** built for speed. If you need to crunch a billion numbers, bring a bigger drill.

## What it feels like

If you've written Python, JavaScript or Ruby, you already know most of Delve. Only the words are different:

- **Blocks use braces** `{ }`, and new lines end statements. Semicolons are optional.
- **No types to declare.** A value knows what kind of thing it is; you don't have to tell it.
- **Text drops in values** with `{...}`: `"Depth {depth}"`.
- **Adding is strict.** `"5" + 1` is an error, not `"51"`, so mistakes surface early.
- **Errors explain themselves.** They point at the exact spot and often suggest a fix.

## The words, at a glance

| Delve | You might know it as |
| --- | --- |
| `carve x = 1` | `let x = 1` |
| `bedrock MAX = 20` | `const MAX = 20` |
| `forge name(a, b) { }` | `function` / `def` |
| `haul x` | `return x` |
| `shout x` | `print(x)` |
| `should` / `or should` / `otherwise` | `if` / `else if` / `else` |
| `dig while` | `while` |
| `mine each x in list` | `for x in list` |
| `bail` / `onward` | `break` / `continue` |
| `aye` / `nay` / `hollow` | `true` / `false` / `null` |
| `crew` / `hire` / `my` / `kin` | `class` / `new` / `self` / `super` |
| `brace` / `crumble` / `quake` | `try` / `catch` / `throw` |
| `unearth` / `offer` | `import` / `export` |

There's a fuller translation table in [Delve for other languages](./coming-from).

## Where to go next

- **[Install Delve](./installation)** and run your first script, or
- **[Try it in the playground](/playground)** without installing anything, or
- **[Take the tour](../examples/tour)** if you learn best by reading code.
