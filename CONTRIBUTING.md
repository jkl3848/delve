# Contributing to Delve

## Branches

- `main` is the only long-lived branch. It is protected: nobody pushes to it directly,
  force-pushes and deletion are blocked, and every change lands through a pull request
  with a green `ci` check.
- Work on a short-lived branch (`feat/...`, `fix/...`, `docs/...`) and open a PR into `main`.
- PRs are squash-merged, so `main` has one commit per change. Write the PR title the way you
  want that commit to read, e.g. `Add mine each over maps` or `Fix crumble losing the line number`.

## Before you open a PR

```sh
npm ci
npm test
```

Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for anything a Delve
user would notice (new keyword, changed behaviour, bug fix). Docs-only and CI-only changes
can skip it.

## Versions

Delve follows [Semantic Versioning](https://semver.org/):

| Bump  | Before 1.0 (now)                      | From 1.0 on                         |
|-------|----------------------------------------|-------------------------------------|
| major | not used                               | breaking language or CLI change      |
| minor | `0.x.0`: new features, may break code  | new features, old scripts still run |
| patch | `0.x.y`: bug fixes only                | bug fixes only                      |

Pre-releases use a suffix: `0.2.0-rc.1`. They are marked as pre-releases on GitHub.

The version lives in `package.json` (and `VERSION` in `src/cli.ts`). A test fails if they
drift apart, or if `CHANGELOG.md` has no section for the current version.

## Cutting a release

1. Open a PR named `Release v0.2.0` that:
   - sets `"version"` in `package.json` and `package-lock.json` (`npm version 0.2.0 --no-git-tag-version`),
   - sets `VERSION` in `src/cli.ts`,
   - renames `## [Unreleased]` in `CHANGELOG.md` to `## [0.2.0] - YYYY-MM-DD`, adds a fresh
     empty `## [Unreleased]` above it, and updates the compare links at the bottom.
2. Merge it once `ci` is green.
3. Tag the merge commit on `main` and push the tag:

   ```sh
   git switch main && git pull
   git tag -a v0.2.0 -m "Delve v0.2.0"
   git push origin v0.2.0
   ```

4. The **Release** workflow re-runs the tests, checks the tag matches `package.json` and is
   on `main`, then publishes a GitHub Release with that version's CHANGELOG section as the
   notes and the `npm pack` tarball attached.

Release tags (`v*`) are protected: they can't be moved or deleted once pushed.
If a release is broken, ship a new patch version instead of re-tagging.
