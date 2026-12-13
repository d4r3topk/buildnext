# Contributing

Thanks for helping. This file covers how to run the project, what goes where, and how to send a change.

## Setup

Node 22.18 or newer. No runtime dependencies.

```bash
npm install        # TypeScript and Node types, for typechecking only
npm run check      # typecheck + tests
```

Run a script directly: `node skills/unshipped/scripts/cli.ts --help`.

## Where things go

- **Scripts** (`skills/*/scripts/`) only fetch outside data or do math that must give the same answer every time. Anything that needs judgment belongs in `SKILL.md` instructions.
- **Tests** live next to the skill in `tests/` and use recorded fixtures, never live API calls.
- **New analysis:** add a script command plus a test, then a step in the skill that uses it.
- **Rubric changes:** edit `skills/idea-score/rubric.md` and explain the reason in the pull request, with an example idea that scores differently.

## Commits and pull requests

- [Conventional Commits](https://www.conventionalcommits.org/): `feat(unshipped): ...`, `fix(idea-score): ...`, `docs: ...`, `test: ...`, `chore: ...`.
- One logical change per commit. Run `npm run check` before pushing.
- Describe the user-visible effect in the pull request and link the issue it addresses.

## Writing style

Docs and skill output follow the same rules: lead with the point, absolute dates, units on numbers, numbers instead of adjectives, a source for every claim.
