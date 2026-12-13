# Unshipped: self-hosted web analytics (2026-12-13)

Real output of `/unshipped self-hosted web analytics` on 2026-12-13 with default settings: 5 repos (Umami, Plausible, OpenPanel, Shynet, Talivia), 224 open issues and discussions, 150 excluded as bugs, support questions or release threads, 74 ranked.

**Bottom line:** Single Sign-On (SSO) is the top unmet ask: 177 👍 across 6 threads in 4 of the 5 repos, the largest open since 2025-01-07. Umami, OpenPanel and Shynet have no built-in SSO; Umami users run one of 3 community sidecars or a 49 USD proxy. Build an open-source SSO layer for self-hosted analytics.

## Top opportunities

### 1. Single Sign-On for self-hosted analytics
- **Customer problem:** Teams that self-host analytics cannot log in through their identity provider (Okta, Authentik, Keycloak, Google Workspace), so each dashboard user is a separate local account. Evidence: 177 👍 across 6 threads in 4 repos, led by [umami#3163](https://github.com/umami-software/umami/issues/3163) (159 👍, open since 2025-01-07), plus LDAP and SAML asks in [plausible#635](https://github.com/plausible/analytics/discussions/635) and [plausible#5690](https://github.com/plausible/analytics/discussions/5690), and [openpanel#465](https://github.com/Openpanel-dev/openpanel/issues/465).
- **Today:** For Umami: 3 community OpenID Connect (OIDC) sidecars ([vanutp](https://codeberg.org/vanutp/umami-sso), [nefix](https://codeberg.org/nefix/umami-sso), [RogerSik](https://codeberg.org/RogerSik/umami-sso)) and a [49 USD proxy](https://nlplugins.pages.dev/plugins/umami-oidc-auth.html). Plausible [documents Security Assertion Markup Language (SAML) SSO](https://plausible.io/docs/sso), which requires owners to enable two-factor authentication first. Matomo sells [SAML login as a plugin](https://matomo.org/docs/login-saml/) for self-hosted installs.
- **Solution:** An open-source auth sidecar that puts OIDC or SAML login in front of self-hosted analytics apps and maps identity-provider users to app accounts; Umami first, then OpenPanel and Shynet.
- **Bundle with:** Two-factor authentication (2FA): 51 👍 across 2 repos ([umami#1195](https://github.com/umami-software/umami/discussions/1195)). Same login layer, same users.
- **Why now:** New repos with "self-hosted web analytics" in their name, description or README: 9 (2024), 42 (2025), 252 (2026). Google suggests "umami analytics sso" as a query.
- **Decision:** Build. 177 👍, 4 repos, and buyers already pay 49 USD for a closed workaround.

### 2. Data access: custom events, a full API and exports
- **Customer problem:** Self-hosters collect data but cannot query or move it: event-level queries and funnels, an API that can read and write all fields, raw exports. Evidence: 53 👍 across 15 threads in 4 repos, for example [shynet#42](https://github.com/milesmcc/shynet/issues/42) (12 👍), [shynet#34](https://github.com/milesmcc/shynet/issues/34) (8 👍), [umami#3120](https://github.com/umami-software/umami/issues/3120), [umami#1824](https://github.com/umami-software/umami/discussions/1824) (9 👍).
- **Today:** Each project has its own partial API; the open asks above list the missing parts.
- **Solution:** A connector that copies events from self-hosted analytics into DuckDB or Parquet files for SQL queries.
- **Bundle with:** Import and migration of historical data: 46 👍 across 2 repos ([umami#1085](https://github.com/umami-software/umami/discussions/1085), 38 👍). The same data pipe, run in both directions.
- **Why now:** The asks were opened from 2020-05-17 ([shynet#34](https://github.com/milesmcc/shynet/issues/34)) to 2024-12-18 ([umami#3120](https://github.com/umami-software/umami/issues/3120)) and were all still open on 2026-12-13.
- **Decision:** Watch. Revisit when one thread passes 25 👍.

### 3. Import and migrate historical data
- **Customer problem:** Teams switching tools lose years of history. Evidence: 46 👍 across 4 threads in 2 repos, led by [umami#1085](https://github.com/umami-software/umami/discussions/1085) (38 👍).
- **Today:** No common migration path between self-hosted tools appears in the threads above; [umami#3708](https://github.com/umami-software/umami/discussions/3708) asks for one even between Umami's own databases.
- **Solution:** A migration CLI that converts exports between self-hosted analytics tools.
- **Bundle with:** Exports from opportunity 2.
- **Why now:** [umami#3708](https://github.com/umami-software/umami/discussions/3708), opened 2025-11-08, asks for migration between Umami's own databases; the lead ask has been open since 2022-03-20.
- **Decision:** Skip as a standalone; fold into opportunity 2.

## Ranked asks

| # | Ask | Score | 👍 | Repos | Top link |
|---|---|---|---|---|---|
| 1 | Single Sign-On (OIDC, SAML, LDAP, proxy auth) | 47.64 | 177 | 4 | [umami#3163](https://github.com/umami-software/umami/issues/3163) |
| 2 | Custom events with event-level queries and funnels | 29.96 | 24 | 4 | [shynet#42](https://github.com/milesmcc/shynet/issues/42) |
| 3 | Two-factor authentication | 27.95 | 51 | 2 | [umami#1195](https://github.com/umami-software/umami/discussions/1195) |
| 4 | Import and migrate historical data | 26.86 | 46 | 2 | [umami#1085](https://github.com/umami-software/umami/discussions/1085) |
| 5 | Full read/write API | 23.91 | 18 | 3 | [shynet#34](https://github.com/milesmcc/shynet/issues/34) |
| 6 | Export raw and aggregated data | 21.14 | 11 | 2 | [umami#1824](https://github.com/umami-software/umami/discussions/1824) |
| 7 | Automatic data retention and purging | 20.39 | 19 | 2 | [umami#3230](https://github.com/umami-software/umami/discussions/3230) |
| 8 | Google Search Console integration | 20.18 | 42 | 1 | [umami#645](https://github.com/umami-software/umami/discussions/645) |
| 9 | Full referrer URLs | 19.18 | 23 | 2 | [umami#2995](https://github.com/umami-software/umami/discussions/2995) |
| 10 | SQLite backend | 17.18 | 13 | 1 | [umami#930](https://github.com/umami-software/umami/discussions/930) |

<details><summary>Why they rank where they do</summary>

Cluster score = (3·ln(1+👍) + ln(1+other reactions) + 1.5·ln(1+comments) + min(2, years open)) × (1 + 0.25 per extra repo).

| Ask | 👍 term | Other | Comments | Age | × Repos |
|---|---|---|---|---|---|
| Single Sign-On | 15.55 | 3.93 | 5.74 | 2 | × 1.75 |
| Custom events | 9.66 | 0.69 | 4.77 | 2 | × 1.75 |
| Two-factor authentication | 11.85 | 3.81 | 4.70 | 2 | × 1.25 |
| Import and migrate | 11.55 | 2.94 | 5.00 | 2 | × 1.25 |
| Full API | 8.83 | 0.69 | 4.42 | 2 | × 1.50 |
</details>

<details><summary>The space: repos, when it was built, when it took off, search demand</summary>

| Repo | Stars | Created | Took off (share of stars) | Last push |
|---|---|---|---|---|
| umami-software/umami | 40,766 | 2020-07-17 | 2025 (27%, spread out) | 2026-12-13 |
| plausible/analytics | 30,093 | 2018-12-04 | 2026 (21%, spread out) | 2026-12-11 |
| Openpanel-dev/openpanel | 7,377 | 2024-02-29 | 2024 (44%) | 2026-12-09 |
| milesmcc/shynet | 3,155 | 2020-04-09 | 2020 (32%) | 2026-03-15 |
| talivia-group/talivia | 2,085 | 2026-07-29 | 2026 (100%) | 2026-11-16 |

The leaders were built from 2018 to 2020 and still grow steadily; OpenPanel and Talivia took off in their first year. Repos with "self-hosted web analytics" in name, description or README: 10 (2022), 12 (2023), 9 (2024), 42 (2025), 252 (2026). Hacker News stories with the phrase: 2, 1, 1, 0, 5.

Google suggests "self hosted analytics github", "best self hosted web analytics" and "self hosted google analytics alternative"; "umami analytics sso" is a suggestion on its own. A web search for Umami SSO returns only the community sidecars and the paid proxy listed above.
</details>

<details><summary>Method</summary>

Repos: the 5 largest self-hosted web analytics projects on GitHub by stars (repo query "self-hosted web analytics", at least 1,000 stars). Search terms: "self hosted analytics", "umami sso". Fetched 40 open issues per repo sorted by 👍, plus up to 40 open GitHub Discussions per repo (upvotes count as 👍): 224 items. Excluded 150 bugs, support questions, release threads and show-and-tell posts. Ranked 74 items: 21 clusters plus single asks. Plausible takes feature requests in Discussions, so its issues carry few reactions. Data cached for 24 hours; scores are reproducible from `ranked.json`. This was a pre-release run in a scratch run directory, before the dated `.buildnext/runs/<YYYY-MM-DD>-<slug>` layout; its run files are not in this repo.
</details>
