# Repository rulesets

These JSON files are the branch and tag protection for this repo, kept here so they're
reviewable. GitHub doesn't apply them automatically. To apply or update one:

Settings → Rules → Rulesets → New ruleset ▾ → **Import a ruleset** → pick the file → **Create**.

- `protect-main.json`: no direct pushes, force-pushes or deletion on `main`; changes land by
  squash-merged PR with the `ci` check green and up to date with `main`; review threads must be
  resolved. Needs 0 approvals so a solo maintainer can merge their own PRs; raise
  `required_approving_review_count` once there are more maintainers.
- `protect-release-tags.json`: `v*` tags can't be deleted or moved once pushed.
