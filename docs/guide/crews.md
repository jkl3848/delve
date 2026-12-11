# Crews (classes)

A **crew** describes a kind of thing: what it knows and what it can do. You **hire** members of a crew to get things of that kind.

```delve play
crew Dwarf {
    forge build(name, beard) {
        my.name = name
        my.beard = beard
    }

    forge boast() {
        shout "I'm {my.name}, and my beard is {my.beard} inches long!"
    }
}

carve odrik = hire Dwarf("Odrik", 14)
odrik.boast()
shout odrik.name, kind(odrik)
```

```output
I'm Odrik, and my beard is 14 inches long!
Odrik Dwarf
```

- **`crew Name { }`** describes the crew. By habit, crew names start with a capital letter.
- **Forges inside the crew** are its methods.
- **`build`** is the special forge that runs when someone is hired. Use it to set things up.
- **`my`** is the member the forge was called on (`self` or `this` elsewhere).
- **`hire Name(...)`** makes a new member and passes the things to `build`.

## Fields

A member's fields are whatever you set on `my`. You can also read and set them from outside with a dot:

```delve
odrik.beard += 1
```

Reading a field that was never set is an error, with a suggestion if you're close:

```output
This Dwarf has no 'bead'. Did you mean 'beard'?
```

## Inheritance with of

`crew Smith of Dwarf` makes a crew that starts with everything a `Dwarf` has, then adds or replaces forges. Inside it, **`kin`** reaches the parent crew's version of a forge.

```delve play
crew Dwarf {
    forge build(name) { my.name = name }
    forge greet() => "Hail, I'm {my.name}"
}

crew Smith of Dwarf {
    forge build(name, anvil = "a borrowed anvil") {
        kin.build(name)
        my.anvil = anvil
    }

    forge greet() => kin.greet() + ". I work {my.anvil}."
}

shout (hire Smith("Hilda", "Old Grumble")).greet()
shout (hire Smith("Brannoc")).greet()
```

```output
Hail, I'm Hilda. I work Old Grumble.
Hail, I'm Brannoc. I work a borrowed anvil.
```

## Methods are values too

Taking a forge off a member without calling it keeps it tied to that member, so you can hand it around:

```delve play
crew Lamp {
    forge build(color) { my.color = color }
    forge glow() => "a {my.color} glow"
}
carve glow = (hire Lamp("red")).glow
shout glow()
```

```output
a red glow
```

## Printing

Shouting a member shows its crew and fields:

```delve
shout hire Dwarf("Odrik", 14)    # Dwarf {name: "Odrik", beard: 14}
```
