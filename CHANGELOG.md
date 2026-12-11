# Changelog

All notable changes to Delve are written down here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and Delve uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
While Delve is below 1.0, a minor bump (0.x.0) may change the language,
and a patch bump (0.x.y) only fixes bugs.

## [Unreleased]

## [0.1.0] - 2026-12-11

### Added

- First cut of the Delve interpreter: lexer, parser and tree-walking interpreter on Node.
- Variables (`carve`, `bedrock`), functions (`forge`, `haul`), output (`shout`) and input (`ask()`).
- Control flow: `should` / `or should` / `otherwise`, `dig while`, `mine each ... to ... by`, `bail`, `onward`.
- Values `aye`, `nay` and `hollow`; lists and maps.
- Crews (classes) with `crew`, `of`, `build`, `hire`, `my` and `kin`.
- Error handling with `brace` / `crumble` / `quake`.
- Modules with `unearth` / `offer`, plus the `scroll`, `math` and `clock` tunnels.
- `delve` CLI with a REPL, `--version` and `--help`.
- Example programs in `examples/`.

[Unreleased]: https://github.com/jkl3848/delve/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/jkl3848/delve/releases/tag/v0.1.0
