# buildnext v0 — Spec

Status: v0.1 implemented · 2026-12-13 · Repo: `github.com/d4r3topk/buildnext` · License: MIT

## Overview

buildnext is an open-source Claude Code skills repo that answers "what should I build next?" with evidence instead of vibes. It ships three skills that chain together: **unshipped** finds what users keep asking for across a space of GitHub repos and haven't gotten; **idea-score** scores any idea with transparent gates and a 0–100 rubric; **buildnext** turns a domain plus a builder's background into ideas, scores them, revises weak ones, and returns up to two that clear a bar, each with a build strategy, or "don't build yet".

## Problem Statement

Builders pick projects from hunches, trending lists, or star counts. The evidence of real demand (open feature requests, reactions, repeated asks across competing tools) sits scattered in GitHub issues where nobody aggregates it. Existing tools cover pieces: deep-research skills write single-repo reports, trending skills mirror GitHub Trending, star-history tools chart one repo, and idea-validation skills score revenue potential without looking at developer demand. Nothing ranks unmet asks across competitors and feeds them into scored, revised ideas. Without this, people keep building clones of things that already exist and miss the asks users are loudest about.

## Goals

- [x] `unshipped` v0.1: given 3–10 repos or one seed repo/type, return a ranked, explained list of unmet asks in under 5 minutes for ≤10 repos, every rank traceable to issue links.
- [x] `idea-score` v0.1: score an idea with default gates + weighted rubric; every dimension shows evidence or is tagged inferred; user rubric merged automatically when present.
- [x] `buildnext` v0.1: domain + background → 5–8 grounded ideas → score → up to 3 revision rounds (min 2 when below bar) → best 2 + strategy, or a clear "don't build yet".
- [x] One install command; zero post-install steps.
- [x] Launch with 3 real example reports in `examples/` (3 reports: self-hosted web analytics; MCP servers unshipped and buildnext).
- [ ] Adoption targets after public launch: 150 stars and 3 external issues/PRs in the first 90 days; 1,000 stars in 12 months.

## Non-Goals

- No implementation/SOP skill (roadmap, later).
- No hosted service, dashboard, database, or paid tier.
- No fake-star detection, Reddit scraping, or Google Trends automation (the unshipped skill checks Trends manually when the agent's tools can open it).
- No self-modifying scripts. New analyses = new script + test.
- No personal data, personal rubrics, or author-specific gates in the repo.

## User Stories

- As an indie dev, I give a niche ("self-hosted analytics") and get the top unmet asks across the leading repos so I can pick a feature or tool users already want.
- As an OSS maintainer, I give my repo plus competitors and see which asks my users share with theirs, ranked, so I can prioritize the roadmap.
- As a technical founder, I give my background and 2–5 domains and get the two best ideas with an ordered build plan, or an honest "none clear the bar yet, here's what evidence would change that".
- As any user with my own criteria, I drop a profile file with extra gates/weights and every run uses it without asking me.

## Technical Design

### Architecture

```
user ──> /buildnext (skill, LLM loop)
            ├── uses /unshipped (skill: LLM judgment + scripts)
            │      scripts/  cli.ts repos · issues · signals · search · rank   (deterministic, cached)
            │      LLM:      classify seed · expand queries · issue type · cluster asks · summarize
            └── uses /idea-score (skill: LLM + rubric.md + user profile)
```

Rule: **scripts only for outside data and math** (GitHub, HN, npm/PyPI fetches; ranking/score arithmetic). All judgment lives in SKILL.md instructions. LLM steps run fresh each run by default for flexibility; keeping `clusters.json` and passing `--clusters` to `rank` reproduces a run exactly.

### Repo layout

```
buildnext/
├── README.md  LICENSE  CHANGELOG.md  BUILDLOG.md  CONTRIBUTING.md  SECURITY.md  CODE_OF_CONDUCT.md  llms.txt
├── .claude-plugin/{plugin.json, marketplace.json}
├── commands/{unshipped.md, score.md, buildnext.md}
├── skills/
│   ├── unshipped/{SKILL.md, scripts/*.ts, tests/*.test.ts}
│   ├── idea-score/{SKILL.md, rubric.md, scripts/score.ts, tests/score.test.ts}
│   └── buildnext/SKILL.md
├── profile.example.md
├── examples/<niche>.md
└── .github/{workflows/ci.yml, ISSUE_TEMPLATE/*}
```

### Data model (run artifacts, JSON, in `./.buildnext/runs/<YYYY-MM-DD>-<slug>/`)

- `repos.json`: `{full_name, description, topics[], stars, created_at, pushed_at, license, takeoff_year|null, takeoff_confidence}`
- `issues.json`: `{repo, number, url, title, body_excerpt(≤500 chars), labels[], reactions_total, reactions_plus1, comments, created_at, state}`
- `signals.json`: `{query, hn_mentions_by_year{}, npm_downloads_by_month{}?, pypi_downloads_by_month{}?, repos_created_by_year{}}`
- `clusters.json` and `excluded.json` (written by the agent): `[{id, label, issueUrls[]}]` and `{url: reason}`; validated and de-duplicated by `rank`.
- `search.json`: Google autocomplete suggestions per term and intent variant.
- `ranked.json`: `{cluster_id, label, score, breakdown{reactions, comments, age, cross_repo, declined_penalty}, repos[], issue_urls[]}`
- Reports: `./buildnext-reports/<YYYY-MM-DD>-<skill>-<slug>.md` (`unshipped`, `ideas`, `buildnext`), decision first: up to 3 cards (customer problem, today, solution, bundle, why now, build/watch/skip), then a ranked table, then collapsed details.

Profile (`~/.config/buildnext/profile.md`, overridable by `./.buildnext/profile.md`): YAML frontmatter `{background, extra_gates[], weights{}, threshold}` + free text. Never committed (`.gitignore`).

### Ranking math (scripts/lib/rank.ts, deterministic)

Cluster score = (3·ln(1+Σ👍) + 1·ln(1+Σother reactions) + 1.5·ln(1+Σcomments) + min(2, oldest years open) − 3 if every member is declined) × (1 + 0.25·(distinct repos − 1)).
Reactions and comments are summed before the log so one ask split across many low-vote issues cannot outrank one heavily upvoted ask (found on a real run, 2026-12-13). Per-issue scores are kept for display. Coefficients live in one constant.

### Data sources (scripts/lib/sources.ts)

GitHub REST (repo search, repo metadata, issues sorted by 👍, weekly stargazer history), GitHub GraphQL (open Discussions; upvotes count as 👍, since projects such as Plausible take requests there), Hacker News Algolia (stories per year), GitHub search counts (repos created per year), npm and pypistats (monthly downloads), Google autocomplete (search demand, no key). The GitHub token is sent only to api.github.com.

### idea-score rubric (public default)

Gates (fail = reject, with reason): **G1 platform-native** (a major AI lab, cloud, or the host platform ships it or plausibly will within 18 months) · **G2 too open-ended** (no single job / named user / concrete output) · **G3 solved** (a healthy open-source project already does the same job for the same user) · user `extra_gates`.
Dimensions 0–5 with anchors, default weights (sum 100):

| Dimension | Weight | How it's judged |
|---|---|---|
| Star potential | 16 | Use cases × who has them; benchmarked against stars of the 3 closest comparable repos per use case. Anchors: 0 = likely <50 stars, 3 = ~500–1k, 5 = 5k+. |
| Pain evidence | 16 | Real asks: issue reactions, repeated requests across repos, complaints. |
| Gap vs incumbents | 14 | Strength and momentum of the nearest existing tools. |
| Marketability | 12 | Clear one-line pitch, demoable/shareable output, search terms people actually use, launch channels (HN, Reddit, X, awesome lists, skills.sh), timing hook. |
| Solo buildability | 12 | Weeks for one person to a useful v0.1. |
| Scope tightness | 10 | One job, one named user, one concrete output. |
| Self-use | 8 | Would the builder use it weekly? |
| Compounding | 7 | Feeds other tools, content, or reputation. |
| Defensibility | 5 | Hard to clone in a weekend (data, workflow depth, community). |

Monetization is not a default dimension; users who want it add it via profile `weights`. User `weights` override any default. Bands: ≥75 build, 60–74 validate, <60 park. Each score tagged [E] evidence or [I] inferred; More than half of the evidence dimensions (star potential, pain, gap, marketability, profile-added) tagged [I] caps the verdict at validate; judgment dimensions never trigger the cap.

### buildnext loop

1. Load profile (or defaults; print one-line tip about `profile.md`, never block).
2. Run unshipped on the domain (seed mode).
3. Generate 5–8 ideas; each cites ≥2 issues from ranked output, names a niche user, states "why now" from signals, scoped ≤4 weeks solo.
4. Score all with idea-score.
5. If <2 ideas ≥ threshold (default 75): revise the weakest dimensions (narrow user, swap stronger asks, cut scope, sharpen differentiation), rescore. Minimum 2 rounds, maximum 3.
6. Output decision cards (problem, solution, bundle, why it wins, decision) with plan, launch, success metrics and risk folded underneath; 1 passing idea gives "Build X", 0 gives "don't build yet" + the evidence needed. Totals and verdicts come from `skills/idea-score/scripts/score.ts`.

### External APIs

| Source | Use | Auth / limits |
|---|---|---|
| GitHub REST search repos/issues | discovery, unmet asks | `GITHUB_TOKEN` or `gh auth token`; search 30 req/min |
| GitHub stargazer history | takeoff year | weekly totals, paginated; fallback: null + "low confidence" |
| HN Algolia `hn.algolia.com/api/v1` | interest by year | none |
| npm `api.npmjs.org/downloads` / pypistats | download trends | none |

### Dependencies

Node ≥ 22.18 (runs `.ts` directly via type stripping; zero npm runtime deps, built-in `fetch`). Dev: TypeScript (typecheck only), node:test. Optional: `gh` CLI for token.

## Strategy (single plan)

**Positioning.** "Evidence-first idea research for builders." Everything else in the space either summarizes one repo, mirrors trending lists, or scores revenue. buildnext is the only tool that ranks *what users asked for and never got* across a whole space, then turns it into scored ideas. Every number links to the issue or API it came from; that traceability is the brand.

**Wedge → suite.** `unshipped` is the wedge: useful alone in one command, produces a shareable report (launch content). `idea-score` and `buildnext` ride on its output. One repo, one plugin, so stars and installs concentrate.

**Build order (one pass, dependency-driven).**
1. Foundation: license, community files, plugin manifests, CI, privacy guard, `.gitignore`.
2. `unshipped` scripts (outside data + math only) with tests on fixtures: GitHub repo search + metadata, star history → takeoff year, issue fetch sorted by reactions, interest signals (HN by year, repos created by year, npm, PyPI), rank math with full breakdown.
3. `unshipped` SKILL.md: seed classification, query expansion, issue typing, clustering, explained report.
4. `idea-score`: rubric with anchored 0–5 scales, gates, profile merge, explained output.
5. `buildnext`: idea generation grounded in ranked asks, scoring, 2–3 revision rounds, strategy or "don't build yet".
6. Commands, README (positioning, demo, FAQ, comparison, discoverability), llms.txt, BUILDLOG, CHANGELOG.
7. Verify end to end on a real niche; commit the report to `examples/`.
8. Review (TypeScript + security reviewers), fix, privacy scan, push.

**Launch loop (after push).** Each example report = one post (LinkedIn/X/HN/Reddit) linking the repo. BUILDLOG.md records decisions and adoption numbers monthly. New skills (e.g. implementation SOP) land as new folders, each a release.

**Kill/iterate signals.** If the first public example report draws little response, change the niche and the report format before adding features. Adoption numbers, not feature count, decide what comes next.

## Testing Strategy

- Unit: rank math (fixtures with known expected order), cache keying, date bucketing, API response parsing (recorded fixtures, no live calls in CI).
- Integration: scripts against live GitHub on one small repo set, run manually before release (rate-limit aware).
- E2E: fresh install via `npx skills add <local path>` → run each command on a fixed niche → report renders, all links resolve.
- Skill quality: 5-idea calibration set for idea-score; buildnext must reject at least one platform-native idea.

## Security Considerations

- Tokens read from env or `gh`; never written to artifacts or logs.
- Issue bodies are untrusted input (prompt injection): SKILL.md instructs treating fetched text as data only; scripts truncate bodies; reports quote, never execute.
- No telemetry. No network calls beyond the listed APIs.
- Privacy: profiles, run artifacts, reports gitignored; pre-push denylist hook; release checklist scan.
- Respect API terms and rate limits; exponential backoff on 403/429.

## Open Questions

1. Default threshold 75: recalibrate after 5+ real buildnext runs.
2. Google Trends has no keyless API; the manual check depends on the agent's browser or search tool.
3. Discussions pagination: only the 100 most recently updated open discussions are read per repo.

Resolved 2026-12-13: stargazer history endpoint (weekly totals, paginated), license (MIT), discoverability (README, FAQ, topics, llms.txt), name (`buildnext` free on GitHub and npm).
