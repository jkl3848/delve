# Installation

Delve runs on [Node.js](https://nodejs.org). You need **Node 18 or newer**. Check with:

```sh
node --version
```

## Install

Clone the repository, build the interpreter, and link the `delve` command onto your `PATH`:

```sh
git clone https://github.com/jkl3848/delve.git
cd delve
npm install      # installs TypeScript and builds the interpreter into dist/
npm link         # puts `delve` on your PATH
```

Check it worked:

```sh
delve --version
```

```output
0.1.0
```

If you'd rather not link it, run scripts with `node bin/delve.js` in place of `delve`:

```sh
node bin/delve.js run examples/hello.dlv
```

To update later, `git pull` and run `npm install` again. To remove the command, run `npm unlink -g delve-lang`.

## Hacking on Delve

The interpreter lives in `src/`. Run the test suite with:

```sh
npm test
```

## Editor setup

Delve files end in **`.dlv`**. There's no editor plugin yet. Until there is, these settings get you most of the way:

- Indent with **4 spaces**.
- Set `#` as the line comment character.
- If your editor lets you borrow a syntax, **Ruby** or **CoffeeScript** highlighting is a close enough fit (both use `#` for comments and `"{...}"`-style interpolation).

::: tip No install? No problem.
The [playground](/playground) runs the real interpreter in your browser. Everything except reading files from your own disk works there.
:::

## Next

Write [your first script](./first-script).
