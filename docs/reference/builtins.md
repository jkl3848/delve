# Built-in forges

These forges are always there; no `unearth` needed. They're bedrock, so you can't carve over them by accident.

## tally(x)

Counts the items in a list, the characters in text, or the keys in a map.

```delve play
shout tally([4, 8, 15]), tally("anvil"), tally({ a: 1, b: 2 })
```

```output
3 5 2
```

Tallying anything else (like a number) is a Cave-in.

## roll(a, b)

A random whole number from `a` to `b`, both included. With one number, rolls from 1 to that number.

```delve
roll(1, 6)     # a six-sided die
roll(20)       # 1 to 20
```

Set `DELVE_SEED` to make rolls repeatable. See [Command line](../guide/cli#repeatable-dice).

## ask(prompt)

Prints `prompt` (if given), waits for the user to type a line, and gives back what they typed, as text, without the new line. Gives `hollow` if there's no more input.

```delve
carve name = ask("Name? ")
carve age = number(ask("Age? "))
```

## nap(seconds)

Pauses the script. Decimals are fine: `nap(0.5)` waits half a second.

## text(x)

Any value as text, the same way `shout` and `"{x}"` would show it.

```delve play
shout text(42) + "!", text([1, "a"]), text(hollow)
```

```output
42! [1, "a"] hollow
```

## number(x)

Text or a truth as a number. Numbers pass through unchanged. Anything else, or text that isn't a number, is a Cave-in.

```delve play
shout number("12.5") * 2, number(aye), number(" 7 ")
```

```output
25 1 7
```

## kind(x)

The kind of a value, as text: `"number"`, `"text"`, `"truth"`, `"hollow"`, `"list"`, `"map"`, `"forge"`, `"crew"`, `"tunnel"`, or the crew name for a hired member.

```delve play
crew Dwarf { }
shout kind(3), kind(nay), kind(kind), kind(Dwarf), kind(hire Dwarf())
```

```output
number truth forge crew Dwarf
```
