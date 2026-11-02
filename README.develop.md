# Develop branch

`develop` is the integration branch for this frontend.

## Rules

- Create **all** feature, fix, and docs branches **from `develop`**.
- Merge reviewed work **back into `develop`** (PRs target `develop`).
- **Do not push anything to `main`.**
- **Do not merge anything into `main`.**

`main` stays protected and unused for day-to-day development.

## Branch names

| Kind         | Example                          |
| ------------ | -------------------------------- |
| Feature      | `feat/ui-kit`, `feat/login-page` |
| Fix          | `fix/button-focus-ring`          |
| Docs / chore | `docs/api-notes`, `chore/deps`   |

## Local flow

```text
git checkout develop
git pull origin develop
git checkout -b feat/<short-name>
# … commit on the feature branch …
# open a PR: feat/<short-name> → develop
```

After the PR is approved and merged into `develop`, delete the feature branch. Start the next task again from an up-to-date `develop`.
