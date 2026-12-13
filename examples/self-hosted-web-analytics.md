# Unshipped: self-hosted web analytics (2026-12-13)

Real output of `/unshipped "self-hosted web analytics"`, unedited apart from trimming the collapsed sections. Scope: 5 repos (Umami, Plausible, OpenPanel, Shynet, Talivia), 92 open issues and discussions, 38 excluded as bugs, questions or release threads.

**Bottom line:** Self-hosters keep asking for single sign-on and nobody ships it in the open: 177 👍 across 4 of the 5 repos. Today's options are three community sidecars for Umami, a 49 USD paid proxy, and paid tiers or plugins elsewhere. An open-source auth layer for self-hosted analytics is the opportunity worth acting on.

## Top opportunities

### 1. Single sign-on for self-hosted analytics
- **Customer problem:** Teams that self-host analytics for privacy can't plug it into their identity provider (Okta, Authentik, Keycloak, Google Workspace), so every dashboard user is a separate local account. Evidence: 177 👍 across 6 threads in 4 repos, led by [umami#3163](https://github.com/umami-software/umami/issues/3163) (159 👍, open since January 2025) and LDAP/SAML asks in [plausible#635](https://github.com/plausible/analytics/discussions/635) and [plausible#5690](https://github.com/plausible/analytics/discussions/5690).
- **Today:** Umami has no native OIDC. Users run small community sidecars ([vanutp/umami-sso](https://codeberg.org/vanutp/umami-sso), [nefix/umami-sso](https://codeberg.org/nefix/umami-sso), [RogerSik/umami-sso](https://codeberg.org/RogerSik/umami-sso)) or a [49 USD commercial proxy](https://nlplugins.pages.dev/plugins/umami-oidc-auth.html). Plausible [documents SAML SSO](https://plausible.io/docs/sso) tied to enforced 2FA; Matomo sells [SAML as a paid plugin](https://matomo.org/docs/login-saml/) for self-hosters.
- **Solution:** One open-source auth sidecar that puts OpenID Connect (OIDC) or SAML login in front of self-hosted analytics apps and maps identity-provider users to app accounts (Umami first, then OpenPanel and Shynet).
- **Bundle with:** Two-factor auth ([umami#1195](https://github.com/umami-software/umami/discussions/1195), 50 👍) and scoped API tokens: same auth layer, same users.
- **Why now:** The main ask has been open for almost two years, and new repos for "web analytics" jumped from 1,973 (2024) to 17,965 (2026), so the self-hosted crowd is growing while auth stays a paid or DIY extra.
- **Decision:** Build. Clear pain, proven willingness to pay (49 USD proxy), and no maintained open option.

### 2. Data access: custom events, full API and export
- **Customer problem:** Self-hosters can collect data but can't get it out or query it the way they need: event-level queries, a write/read API, raw exports. Evidence: 44 👍 across 11 threads in 4 repos ([shynet#42](https://github.com/milesmcc/shynet/issues/42), [shynet#34](https://github.com/milesmcc/shynet/issues/34), [umami#3120](https://github.com/umami-software/umami/issues/3120), [umami#1824](https://github.com/umami-software/umami/discussions/1824)).
- **Today:** Each tool exposes a partial, tool-specific API; exports are per-tool and limited.
- **Solution:** A small connector that exports events from self-hosted analytics into DuckDB/Parquet for SQL queries.
- **Bundle with:** Import from other tools ([umami#1085](https://github.com/umami-software/umami/discussions/1085), 38 👍) and retention/purging ([umami#3230](https://github.com/umami-software/umami/discussions/3230)): the same data pipe in both directions.
- **Why now:** Cross-repo demand, but each ask is small (≤ 12 👍 per thread).
- **Decision:** Watch. Real but thin; revisit if votes grow.

### 3. Google Search Console inside self-hosted dashboards
- **Customer problem:** Site owners want search queries next to their traffic without going back to Google. Evidence: [umami#645](https://github.com/umami-software/umami/discussions/645), 42 👍.
- **Today:** Not in the open-source tools checked here.
- **Solution:** A plugin that pulls Search Console data into the dashboard.
- **Bundle with:** Full referrer URLs ([umami#2995](https://github.com/umami-software/umami/discussions/2995), 21 👍).
- **Why now:** Strong single-repo demand.
- **Decision:** Skip for now. One repo, and it depends on a Google API that can change.

## Ranked asks

| # | Ask | Score | 👍 | Repos | Top link |
|---|---|---|---|---|---|
| 1 | Single sign-on (OIDC, SAML, LDAP, proxy auth) | 47.64 | 177 | 4 | [umami#3163](https://github.com/umami-software/umami/issues/3163) |
| 2 | Two-factor authentication | 27.95 | 51 | 2 | [umami#1195](https://github.com/umami-software/umami/discussions/1195) |
| 3 | Custom events with event-level queries and funnels | 26.27 | 17 | 4 | [shynet#42](https://github.com/milesmcc/shynet/issues/42) |
| 4 | Full read/write API for self-hosted instances | 22.26 | 16 | 3 | [shynet#34](https://github.com/milesmcc/shynet/issues/34) |
| 5 | Export raw and aggregated data | 21.14 | 11 | 2 | [umami#1824](https://github.com/umami-software/umami/discussions/1824) |
| 6 | Import historical data from other tools | 20.37 | 38 | 1 | [umami#1085](https://github.com/umami-software/umami/discussions/1085) |
| 7 | Google Search Console integration | 20.18 | 42 | 1 | [umami#645](https://github.com/umami-software/umami/discussions/645) |
| 8 | Automatic data retention and purging | 19.74 | 17 | 2 | [umami#3230](https://github.com/umami-software/umami/discussions/3230) |
| 9 | SQLite backend | 17.18 | 13 | 1 | [umami#930](https://github.com/umami-software/umami/discussions/930) |
| 10 | Full referrer URLs | 13.96 | 21 | 1 | [umami#2995](https://github.com/umami-software/umami/discussions/2995) |

<details><summary>Why they rank where they do</summary>

Cluster score = (3·ln(1+👍) + ln(1+other reactions) + 1.5·ln(1+comments) + min(2, years open)) × (1 + 0.25 per extra repo).

| Ask | 👍 term | Other | Comments | Age | × Repos |
|---|---|---|---|---|---|
| Single sign-on | 15.55 | 3.93 | 5.74 | 2 | × 1.75 |
| Two-factor auth | 11.85 | 3.81 | 4.70 | 2 | × 1.25 |
| Custom events | 8.67 | 0 | 4.34 | 2 | × 1.75 |
| Full API | 8.50 | 0 | 4.34 | 2 | × 1.50 |
| Export | 7.45 | 3.40 | 4.06 | 2 | × 1.25 |
</details>

<details><summary>The space: repos, when it was built, when it took off, search demand</summary>

| Repo | Stars | Created | Took off (share) | Last push | License |
|---|---|---|---|---|---|
| umami-software/umami | 40,764 | 2020 | 2025 (27%, spread out) | 2026-12-13 | MIT |
| plausible/analytics | 30,092 | 2018 | 2026 (21%, spread out) | 2026-12-11 | AGPL-3.0 |
| Openpanel-dev/openpanel | 7,377 | 2024 | 2024 (44%) | 2026-12-09 | AGPL-3.0 |
| milesmcc/shynet | 3,155 | 2020 | 2020 (32%) | 2026-03-15 | Apache-2.0 |
| talivia-group/talivia | 2,085 | 2026 | 2026 (100%) | 2026-11-16 | MIT |

New GitHub repos matching "web analytics": 1,293 (2023), 1,973 (2024), 7,033 (2025), 17,965 (2026). Hacker News stories: 37, 27, 30, 40. The leaders were built 2018–2020 and keep growing steadily; the newer wave (OpenPanel, Talivia) took off in its first year.

Google suggests "self hosted analytics github", "best self hosted web analytics" and "self hosted google analytics alternative"; "umami analytics sso" is a suggested query on its own. Searches for Umami SSO return only community sidecars and a paid proxy.
</details>

<details><summary>Method</summary>

Queries: "self-hosted web analytics" (≥1,000 stars), top 5 by stars. Fetched 15 issues per repo by 👍 plus open Discussions (upvotes count as 👍): 92 items, 38 excluded (bugs, support questions, release threads), 54 ranked in 9 clusters plus singletons. Plausible takes feature requests in Discussions, which is why its issues show few reactions. Data cached 24h; ranking reproducible from `ranked.json`.
</details>
