# Delve for other languages

Already know Python or JavaScript? Here's the whole of Delve, side by side with what you'd write there.

## Words

| Delve | Python | JavaScript |
| --- | --- | --- |
| `carve x = 1` | `x = 1` | `let x = 1` |
| `bedrock MAX = 20` | `MAX = 20` (by convention) | `const MAX = 20` |
| `x = 2` (change it) | `x = 2` | `x = 2` |
| `shout a, b` | `print(a, b)` | `console.log(a, b)` |
| `ask("Name? ")` | `input("Name? ")` | `prompt("Name? ")` |
| `aye` / `nay` | `True` / `False` | `true` / `false` |
| `hollow` | `None` | `null` |
| `# rune` | `# comment` | `// comment` |
| `#[ ... ]#` | `""" ... """` | `/* ... */` |
| `"Hi {name}"` | `f"Hi {name}"` | `` `Hi ${name}` `` |

## Choices and loops

| Delve | Python | JavaScript |
| --- | --- | --- |
| `should x > 1 { }` | `if x > 1:` | `if (x > 1) { }` |
| `or should x > 0 { }` | `elif x > 0:` | `else if (x > 0) { }` |
| `otherwise { }` | `else:` | `else { }` |
| `dig while x < 10 { }` | `while x < 10:` | `while (x < 10) { }` |
| `mine each x in list { }` | `for x in list:` | `for (const x of list) { }` |
| `mine each x, i in list { }` | `for i, x in enumerate(list):` | `list.forEach((x, i) => { })` |
| `mine each k, v in map { }` | `for k, v in d.items():` | `for (const [k, v] of Object.entries(m)) { }` |
| `mine each n in 1 to 10 { }` | `for n in range(1, 11):` | `for (let n = 1; n <= 10; n++) { }` |
| `bail` | `break` | `break` |
| `onward` | `continue` | `continue` |

::: warning Ranges include both ends
`1 to 10` counts 1, 2, ... 10. That's one more than Python's `range(1, 10)`.
:::

## Operators

| Delve | Python | JavaScript |
| --- | --- | --- |
| `a is b` or `a == b` | `a == b` | `a === b` (but deep, for lists and maps) |
| `a is not b` or `a != b` | `a != b` | `a !== b` |
| `and` / `or` / `not` | `and` / `or` / `not` | `&&` / `\|\|` / `!` |
| `a ?? b` | `a if a is not None else b` | `a ?? b` |
| `a?.b` | (none) | `a?.b` |
| `a ** b` | `a ** b` | `a ** b` |

## Functions

| Delve | Python | JavaScript |
| --- | --- | --- |
| `forge add(a, b) { haul a + b }` | `def add(a, b): return a + b` | `function add(a, b) { return a + b }` |
| `forge add(a, b) => a + b` | `add = lambda a, b: a + b` | `const add = (a, b) => a + b` |
| `forge greet(n, t = "miner")` | `def greet(n, t="miner")` | `function greet(n, t = "miner")` |
| `list.smelt(forge(x) => x * 2)` | `[x * 2 for x in list]` | `list.map(x => x * 2)` |
| `list.sift(forge(x) => x > 2)` | `[x for x in list if x > 2]` | `list.filter(x => x > 2)` |

## Classes

| Delve | Python | JavaScript |
| --- | --- | --- |
| `crew Smith of Dwarf { }` | `class Smith(Dwarf):` | `class Smith extends Dwarf { }` |
| `forge build(name) { }` | `def __init__(self, name):` | `constructor(name) { }` |
| `my.name` | `self.name` | `this.name` |
| `kin.build(name)` | `super().__init__(name)` | `super(name)` |
| `hire Smith("Hilda")` | `Smith("Hilda")` | `new Smith("Hilda")` |

## Errors and modules

| Delve | Python | JavaScript |
| --- | --- | --- |
| `brace { } crumble err { }` | `try: ... except Exception as err:` | `try { } catch (err) { }` |
| `quake "Bad air!"` | `raise Exception("Bad air!")` | `throw new Error("Bad air!")` |
| `offer forge f() { }` | (everything is exported) | `export function f() { }` |
| `unearth "./tools.dlv"` | `import tools` | `import * as tools from './tools.js'` |
| `unearth { f } from "./tools"` | `from tools import f` | `import { f } from './tools.js'` |

## Things that might surprise you

- **`"5" + 1` is an error.** Delve never quietly turns numbers into text. Write `"{x}"` or `text(x)`.
- **`is` compares deeply.** `[1, 2] is [1, 2]` is `aye`, and so is `{a: 1} is {a: 1}`.
- **`%` follows the divisor's sign.** `-7 % 3` is `2`, like Python, not `-1` like JavaScript.
- **Lists start at slot 0**, and a negative slot counts from the end: `list[-1]` is the last item.
- **Reading past the end is an error**, not `undefined`. Reading a missing **map** key gives `hollow`.
- **Every block has its own scope.** A rune carved inside `should { }` is gone after the `}`.
- **Truthiness:** `nay`, `hollow`, `0` and `""` count as false. Everything else, including `[]` and `{}`, counts as true.
