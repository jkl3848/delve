---
layout: home
title: Delve
titleTemplate: A scripting language for dwarves

hero:
  name: Delve
  text: A scripting language for dwarves
  tagline: Carve variables, forge functions, mine through lists and haul back results. Small, friendly, and built for fun scripts and handy tools.
  image:
    src: /hero.svg
    alt: A mountain with a lit tunnel and a pickaxe
  actions:
    - theme: brand
      text: Start digging
      link: /guide/
    - theme: alt
      text: Try it in your browser
      link: /playground
    - theme: alt
      text: GitHub
      link: https://github.com/jkl3848/delve

features:
  - icon: ⛏️
    title: Reads like a shift log
    details: carve, forge, haul, shout. Every keyword is a word a working dwarf would use, and every one of them maps to something you already know.
    link: /guide/coming-from
    linkText: Translate from Python or JavaScript
  - icon: 🔥
    title: Errors that help
    details: A Cave-in! points at the exact column, says what broke in plain words, and suggests the rune you probably meant.
    link: /guide/errors
    linkText: Reading error messages
  - icon: 🪨
    title: Small and solid
    details: Braces, no types to declare, strict adding, closures, crews with inheritance, and a module system. One interpreter, no build step.
    link: /reference/keywords
    linkText: The full keyword list
  - icon: 📜
    title: Batteries in the pack
    details: Read and write files with scroll, do sums with math, tell the time with clock. Ask the user a question with ask().
    link: /reference/tunnels
    linkText: Built-in tunnels
---

<div class="home-sample">

## Forty seconds of Delve

```delve play
# Dig down until the tunnel caves in
carve depth = 0
carve sack = []

dig while depth < 10 {
    depth += 1
    carve r = roll(1, 10)
    should r is 10 {
        sack.load("starmetal")
    } or should r >= 7 {
        sack.load("gold")
    }
}

carve gold = sack.sift(forge(ore) => ore is "gold")
shout "Hauled {tally(sack)} ores, {tally(gold)} of them gold."
```

```sh
git clone https://github.com/jkl3848/delve.git && cd delve
npm install && npm link
delve run examples/dig.dlv
```

</div>

<style>
.home-sample {
  max-width: 760px;
  margin: 48px auto 0;
  padding: 0 24px;
}
.home-sample h2 {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 16px;
  border: 0;
}
</style>
