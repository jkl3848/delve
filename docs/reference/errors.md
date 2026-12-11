# Error messages

Delve's errors come in three kinds. See [the Errors guide](../guide/errors) for how to read them and how to catch them.

| Headline | When | Can `brace` catch it? |
| --- | --- | --- |
| **Bad seam!** | The code is shaped wrong. Found before anything runs. | No |
| **Cave-in!** | Something broke while running. | Yes, `err` is the message |
| **Quake!** | A `quake` that nothing caught. | Yes, `err` is the quaked value |

## Common Bad seams

| Message | Usually means |
| --- | --- |
| `This block was never closed with '}'` | A `{` is missing its `}`. Check the block that starts above. |
| `Found a '}' with no '{' to close` | One `}` too many. |
| `Expected ']' to close the list, but found '}'` | A list is missing its `]`. |
| `Text can't run across lines. Close it with " or use \n for a new line` | A missing closing `"`. |
| `'mine' is a Delve keyword, so it can't be used as a name to carve` | Pick a different name. See [Keywords](./keywords). |
| `A bedrock rune needs a value: bedrock X = ...` | `bedrock` always needs `=`. |
| `Found 'otherwise' without a 'should' before it` | An `otherwise` is loose, often after a stray `}`. |
| `Found 'crumble' without a 'brace' before it` | Same, for `crumble`. |
| `A crew holds only forges, like: forge build(name) { ... }` | Fields go in `build` as `my.x = ...`, not directly in the crew. |
| `Only carve, bedrock, forge and crew can be offered to other files` | `offer` goes right before one of those. |

## Common Cave-ins

| Message | Usually means |
| --- | --- |
| `No rune named 'x' was carved. Did you mean 'y'?` | A typo, or a rune used outside the block it was carved in. |
| `No rune named 'x' was carved. Use 'carve x = ...' to make one.` | Setting a rune that doesn't exist yet. Add `carve`. |
| `'x' was already carved here. Drop the 'carve' to change its value.` | Carving the same name twice in one block. |
| `'X' is bedrock and can't be changed` | Assigning to a constant. |
| `Can't add number and text. Use "{...}" inside text, or text(x) to turn a value into text.` | `+` with mixed kinds. |
| `Can't compare truth with number using <` | Often `1 < x < 3`. Write `1 < x and x < 3`. |
| `Can't split by zero` | Dividing by `0`. |
| `Slot 5 is out of reach: this list has 3 slots (0 to 2)` | Reading past the end of a list. |
| `Can't look for '.name' in hollow. Use '?.' if the value might be hollow.` | Something you expected to be there is `hollow`. |
| `This Dwarf has no 'bead'. Did you mean 'beard'?` | A field or method name typo. |
| `forge f needs 'b', but it wasn't given` | Too few things passed to a forge. |
| `forge f takes 1 thing, but was given 2` | Too many things passed. |
| `Can't turn "seven" into a number` | `number()` on text that isn't a number. |
| `The tunnel went too deep: forge f kept calling forges 800 levels down.` | A forge calls itself with no way to stop. |
| `bail or onward was used outside of a loop` | `bail`/`onward` in the wrong place. |
| `haul was used outside of a forge` | `haul` at the top of a file. |
| `There is no built-in tunnel named 'maths'. Did you mean 'math'?` | Built-in tunnels are `scroll`, `math` and `clock`. Your own files need a path in quotes. |
| `Tunnel loop: a.dlv unearths a file that unearths it back` | Two files unearth each other. Move the shared part to a third file. |
| `Couldn't read scroll 'x.txt': no such file` | The file isn't there. `scroll` paths are relative to where you ran `delve`. |
