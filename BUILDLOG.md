# Build log

Decisions, releases and adoption numbers, newest first. Dates are absolute.

## 2026-12-13: v0.1.0

**Shipped:** unshipped, idea-score and buildnext as one Claude Code plugin; a CLI with repos, issues, signals, search and rank commands; three example reports (self-hosted web analytics; MCP servers unshipped and buildnext).

**Decisions**
- **Scripts only for outside data and math.** Fetching and ranking must give exact, repeatable numbers. Classifying, merging duplicate asks and writing ideas stay with the agent, fresh each run, so the skills adapt to new domains without code changes.
- **Rank clusters on combined demand.** The first version summed per-issue scores. On the self-hosted analytics run, "custom events" (17 👍 across 4 repos) outranked "two-factor auth" (51 👍) and "Search Console" (42 👍) only because it had more issues. Summing reactions before the log, with a 0.25 bonus per extra repo, fixed the order.
- **Read GitHub Discussions too.** Plausible (30,092 stars) takes feature requests in Discussions; its issues alone showed 0 👍 on top items.
- **Decision cards first.** Reports open with at most 3 opportunities (problem, today, solution, bundle, why now, decision); rankings and method are collapsed.
- **Default rubric scores star potential and marketability, not monetization.** Monetization is one profile line away for those who want it.

- **Arithmetic belongs in scripts.** Review on 2026-12-13 found the agent computing weighted totals and renormalized weights by hand. `score.ts` now does it; the agent only judges 0-5 scores.
- **Hardening from three reviews (code, security, product vision).** The token is sent only to api.github.com; repo names, paths and numeric flags are validated; error responses are no longer cached; one failing repo no longer aborts a run; agent-written clusters are validated so no issue counts twice; reports and cards were cut to what a reader needs to decide.

**Numbers at launch:** 0 stars, 0 installs.
