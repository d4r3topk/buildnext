# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [0.1.1] - 2026-12-13

### Fixed
- Example reports: every card has a dated "why now" signal; the MCP buildnext report explains gates G1 and G3 and states the inference cap correctly; the analytics report lists its queries and search terms.
- Report paths are the same in the spec and every skill: `buildnext-reports/<YYYY-MM-DD>-<skill>-<slug>.md`.
- Spec matches the code: `cli.ts` subcommands, `score.ts` in the layout, inference cap scoped to evidence dimensions.
- README: buildnext returns up to two ideas that clear the bar, or "don't build yet"; removed an unsourced comparison claim.

## [0.1.0] - 2026-12-13

### Added
- `unshipped` skill: ranks unmet asks across GitHub issues and Discussions, merges duplicates across repos, explains each score, adds takeoff years, interest by year and Google search demand, and writes decision-first reports.
- `idea-score` skill: gates plus a weighted 0-100 rubric (star potential, pain, gap, marketability, buildability, scope, self-use, compounding, defensibility), extendable through a profile file.
- `buildnext` skill: domain and background to the 2 best ideas with a plan, after 2-3 revision rounds, or "don't build yet".
- CLI commands `repos`, `issues`, `signals`, `search`, `rank` with a 24h cache and rate-limit backoff.
- Claude Code plugin and marketplace manifests; `/unshipped`, `/score`, `/buildnext` commands.
- `score.ts` for idea-score totals, weight renormalization and verdicts.
- Example reports: self-hosted web analytics; MCP servers (unshipped and buildnext).

### Security
- GitHub token sent only to https://api.github.com; repo names restricted to `owner/name`; run files kept inside the working directory; cache written atomically with user-only permissions.
