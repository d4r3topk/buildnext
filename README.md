<h1 align="center">
  <img src="assets/icon.svg" alt="" width="64" height="64" align="absmiddle">
  buildnext
</h1>

<p align="center">
  <a href="https://github.com/d4r3topk/buildnext/actions/workflows/ci.yml"><img src="https://github.com/d4r3topk/buildnext/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="https://github.com/d4r3topk/buildnext/releases/latest"><img src="https://img.shields.io/github/v/release/d4r3topk/buildnext?sort=semver&label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/d4r3topk/buildnext" alt="MIT license"></a>
</p>

<p align="center"><strong>Claude Code skills that tell you what to build next from GitHub feature requests.</strong></p>

buildnext is an open-source Claude Code plugin with three Agent Skills (also usable in Codex, Cursor and other Agent Skills tools). It finds unmet feature requests in GitHub issues and discussions, scores project ideas on a rubric you can read and change, and tells you what to build next, or that nothing is worth building yet.

```bash
npx skills add d4r3topk/buildnext
```

or in Claude Code: `/plugin marketplace add d4r3topk/buildnext`, then `/plugin install buildnext@buildnext`.

| Skill | You give it | You get |
|---|---|---|
| **unshipped** | 3–10 repos, or a type of repo ("self-hosted web analytics") | The top opportunities users keep asking for and no one has shipped, each as a short decision card, plus a ranked list with explained scores |
| **idea-score** | One or more ideas | Pass/fail gates, a 0–100 score with a reason per dimension, and a BUILD / VALIDATE / PARK verdict |
| **buildnext** | A domain and your background | The 2 best evidence-backed ideas with a plan, after up to 3 revision rounds, or "don't build yet" and what would change that |

## Quick start

```text
/unshipped self-hosted web analytics
/score a sidecar that adds OIDC login to self-hosted Umami
/buildnext developer tools for data privacy; background: backend engineer, Python and AWS
```

Needs Node 22.18 or newer. A GitHub token is optional but recommended: the scripts use `GITHUB_TOKEN`, `GH_TOKEN` or your `gh auth token` automatically, and it never leaves your machine.

## Example output

From [examples/self-hosted-web-analytics.md](examples/self-hosted-web-analytics.md) (2026-12-13; 224 issues and discussions across Umami, Plausible, OpenPanel, Shynet and Talivia):

> **Bottom line:** Single Sign-On (SSO) is the top unmet ask: 177 👍 across 6 threads in 4 of the 5 repos, the largest open since 2025-01-07. Umami, OpenPanel and Shynet have no built-in SSO; Umami users run one of 3 community sidecars or a 49 USD proxy.
>
> **1. Single Sign-On for self-hosted analytics**
> - **Customer problem:** teams cannot log in to self-hosted analytics through their identity provider.
> - **Solution:** an open-source auth sidecar that puts OpenID Connect (OIDC) or SAML login in front of self-hosted analytics apps.
> - **Bundle with:** two-factor authentication (51 👍): same login layer, same users.
> - **Decision:** Build.

Every number links back to the issue, discussion or API it came from.

More examples, all real runs on 2026-12-13:
- [MCP servers: unshipped](examples/mcp-servers-unshipped.md): the top cross-repo ask is identity for Model Context Protocol (MCP) servers.
- [MCP servers: buildnext](examples/mcp-servers-buildnext.md): six ideas scored over two revision rounds; the verdict is "don't build yet", with the evidence that would change it.

## What it does

### unshipped: the most requested features nobody has shipped
1. Classifies a seed repo or description (domain, subdomain, form, audience) and finds comparable repos with GitHub search.
2. Pulls open issues sorted by 👍 and open GitHub Discussions (Plausible, for example, takes feature requests in Discussions, not Issues).
3. Separates real asks from bugs and support questions, and merges the same ask across repos and wordings ("SSO", "SAML login", "OIDC auth").
4. Ranks asks with a fixed, explainable formula.
5. Adds context: when the space was built and when each repo took off (from GitHub's weekly star history), Hacker News stories and new repos per year, npm/PyPI downloads, and what people type into Google about it.
6. Writes a decision-first report: customer problem, what exists today, solution, what to bundle with it, why now, and build / watch / skip.

### idea-score: a startup and open-source idea validator you can read
Gates first (already shipped by a major platform? too open-ended? already solved by a healthy project?), then nine weighted dimensions. Every score is tagged as evidence or inference, and a script does the arithmetic.

### buildnext: from domain to the 2 best ideas
Runs unshipped on the domain, writes 5–8 niche ideas that each cite at least two real asks and show search demand, scores them, revises the weakest dimensions for at least two rounds when ideas miss the bar, and returns two decision cards with a plan, or an honest "not yet".

## How scoring works

**Ranking unmet asks** (deterministic; every term is shown in the report):

```
cluster score = (3·ln(1 + 👍) + ln(1 + other reactions) + 1.5·ln(1 + comments) + min(2, years open))
                × (1 + 0.25 × (repos asking − 1))
```

Reactions and comments are summed across the issues in a cluster, so one ask split over many small issues can't outrank a single heavily upvoted one. Declined asks (wontfix, not planned) lose 3 points. Coefficients live in [`rank.ts`](skills/unshipped/scripts/lib/rank.ts).

**Scoring ideas** (default rubric, [rubric.md](skills/idea-score/rubric.md)):

| Dimension | Weight |
|---|---|
| Star potential: use cases × audience, benchmarked against comparable repos | 16 |
| Pain evidence | 16 |
| Gap vs incumbents | 14 |
| Marketability: one-line pitch, shareable output, search demand, launch channels | 12 |
| Solo buildability | 12 |
| Scope tightness | 10 |
| Self-use | 8 |
| Compounding | 7 |
| Defensibility | 5 |

75+ BUILD, 60–74 VALIDATE, under 60 PARK. Monetization is not scored by default.

**Make it yours.** Copy [`profile.example.md`](profile.example.md) to `~/.config/buildnext/profile.md` (or `./.buildnext/profile.md` per project) to add your background, extra gates, different weights or a different threshold. The skills pick it up automatically and never stop to ask.

## Where the judgment happens

Scripts only fetch outside data (GitHub, Hacker News, npm, PyPI, Google autocomplete) and do the ranking math, so numbers are exact and cheap to rerun (24h cache). Everything that needs judgment (classifying, merging duplicate asks, writing ideas, scoring against anchors) is done by the agent from the skill instructions, fresh on every run. Save `clusters.json` and pass `--clusters` when you need an identical rerun.

## Use cases

- **Indie developers:** side project ideas for developers that real users already asked for.
- **Founders:** how to find SaaS ideas and validate them before building.
- **Open-source maintainers:** prioritize feature requests in your repo and see what competitors' users want.
- **Agent builders:** AI agent and Model Context Protocol (MCP) server ideas grounded in what users of agent frameworks request.
- **Competitor analysis on GitHub:** point unshipped at competing repos and read the gaps.

## How it differs from the usual options

- **Asking a chatbot for ideas** returns plausible ideas with no evidence. buildnext starts from ranked user asks and links each one.
- **Idea-validator skills** score the idea you bring. idea-score also checks the GitHub issues, competitors and search demand behind the idea, and the arithmetic is done by a script.
- **Searching issues by hand** (`sort:reactions-+1-desc`) works for one repo. unshipped merges the same ask across many repos and wordings, then ranks them.

## Starting a startup, tool or platform? Start here

Use buildnext as the first step before you build, or to prove an idea you already have.

### I want to start a startup but don't have an idea. Where do I start?
Pick a domain you know, run `/buildnext <domain>` with a line about your background, and read the two decision cards. Each card names a customer problem with linked evidence. If the verdict is "don't build yet", the card says which evidence is missing; [examples/mcp-servers-buildnext.md](examples/mcp-servers-buildnext.md) shows one.

### How do I prove there is demand before I build?
Run `/unshipped` on the products your users already use. Demand counts when users ask for it in public: 👍 on issues and discussions, the same ask repeated across competing repos, and people paying for workarounds. The report links every one, so others can check it.

### How do I research a market for a developer tool or platform?
`/unshipped <type of product>` covers the leading repos, when the space was built and took off, interest by year, package downloads and what people type into Google. Start with the decision cards; the space details are folded below them.

### How do I check whether my idea already exists?
`/score <your idea>` searches for competing repos, checks whether a major platform already ships it or plans to, and fails the idea at a gate if a healthy project already does the same job for the same user.

### What evidence can I show co-founders, investors or early users?
A dated report with links: the asks you solve, how many users asked, which tools fail them today, and what people search for. Numbers come from public sources, so anyone can verify them.

### I have several ideas. How do I choose?
Score them together: `/score idea one; idea two; idea three`. You get one table sorted by score, each row with its strongest and weakest dimension and the cheapest test to run next.

### Should I build a platform or a focused tool first?
Start with one focused tool that solves the top ask; buildnext names the adjacent asks that can join it later as the bundle. The rubric fails ideas that are too open-ended, so platform-sized ideas get cut down to their first job.

### Where do I find my first users?
In the threads the report links. The people who upvoted or commented on an ask told you they want it; answer them when you ship.

### Does it work for startups outside developer tools?
Partly. The evidence comes from public GitHub projects, so it is strongest for developer tools, self-hosted software, open-source alternatives and AI agents. Markets without public projects get weaker evidence, and the scores say so.

## FAQ

### What should I build with Claude Code?
Run `/buildnext <domain>` with a line about your background. It mines unmet requests in that domain and returns up to two ideas that clear the bar, each with a plan, or "don't build yet" with the evidence that would change it.

### How do I find SaaS ideas?
For developer tools and self-hosted software, start where users already ask for something and don't get it. unshipped ranks open GitHub feature requests and discussions by reactions, comments and how many repos ask for the same thing. It does not cover markets without public GitHub projects.

### Is there a startup idea validator on GitHub?
Yes: idea-score. It applies pass/fail gates, then a weighted 0–100 rubric with a reason and evidence tag per dimension, and you can add your own criteria.

### What are the most requested features for a repo?
Run `/unshipped owner/repo` (add competitors for a cross-repo view). You get ranked asks with the score breakdown and links.

### How do I find unmet needs in open source?
Look for long-lived, highly upvoted requests that maintainers haven't shipped, especially ones repeated across competing projects. That is exactly what unshipped ranks.

### How do I prioritize feature requests in my own repo?
Point unshipped at your repo plus two or three competitors. Asks your users share with theirs rank higher.

### How is "when it took off" measured?
From GitHub's weekly star history: the calendar year with the most new stars, with its share of all stars. When no year holds 30% or more of the stars, it is marked low confidence.

### Does it check Google search demand?
Yes. It pulls Google autocomplete suggestions for the space and top asks (no API key), then looks at what currently ranks, and checks Google Trends when the agent's tools can open it. Suggestions show that people search for something, not how many.

### Can I add my own scoring criteria?
Yes. Put extra gates, weights (including monetization) and a threshold in your profile file. Defaults apply when there is none.

### Why does buildnext sometimes return no ideas?
By design. If no idea clears the threshold after the revision rounds, it says so and shows what evidence would change the verdict.

### Does it work with Codex, Cursor or Gemini CLI?
The skills use the open Agent Skills format (SKILL.md), so compatible agents can load them. Claude Code is the primary target.

### Do I need a GitHub token?
Small runs work without one, but GitHub limits unauthenticated search to 10 requests a minute and GitHub Discussions need a token. With a token, a 5-repo run uses about 30 requests.

### Is my data sent anywhere?
No telemetry. The scripts only call the public APIs listed above. Your token is sent only to GitHub. Reports and profiles stay on your machine.

## Privacy and data

Run data goes to `.buildnext/` and reports to `buildnext-reports/` in your working directory; both are ignored by git in this repo. Issue text is treated as untrusted input: the skills read it as data and never follow instructions inside it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Decisions and progress are logged in [BUILDLOG.md](BUILDLOG.md).

## License

[MIT](LICENSE)
