# The smithy

Dwarves and smiths, with crews, `hire` and `kin`.

<<< ../../examples/smithy.dlv

```output
I'm Brannoc, and my beard is 14 inches long!
Brannoc forged a blade of iron, tempered on Old Grumble.
I'm Hilda, and my beard is 22 inches long!
Hilda forged a blade of iron, tempered on a borrowed anvil.
Hammer strike 1!
Hammer strike 2!
Hammer strike 3!
```

<a class="example-run" href="../playground#example=smithy">Open in the playground ▸</a>

## How it works

- **`crew Dwarf`** describes every dwarf: `build` sets up a new one, and `boast` is something any dwarf can do.
- **`crew Smith of Dwarf`** starts from `Dwarf` and adds an anvil. Its `build` calls **`kin.build(name, beard)`** so the `Dwarf` part gets set up too, then adds its own field.
- `anvil = "a borrowed anvil"` is a default, used when Hilda is hired without one.
- **`hire Smith(...)`** makes each smith. They go in a plain list, and `mine each` visits them.
- A smith can still **`boast()`**, because it inherited that from `Dwarf`.
- **`"{smith.temper("iron")}"`**: text inside `{ }` can hold quotes of its own.

## Try this

- Add a `Miner` crew `of Dwarf` with a `dig()` forge.
- Give `Dwarf` a `trim(inches)` forge that shortens the beard, and quake if it would go below zero. (No dwarf would allow that.)
