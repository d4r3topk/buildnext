# Unshipped: MCP servers (2026-12-13)

Real output of the unshipped step of `/buildnext "MCP servers"` (seed mode) on 2026-12-13. Scope: 7 repos (modelcontextprotocol/servers, Context7, GitHub MCP server, FastMCP, MCP Toolbox for Databases, ContextForge, DBHub), 324 open issues and discussions, 218 excluded as bugs, questions, promotions or maintenance threads.

**Bottom line:** The top cross-repo ask is identity for Model Context Protocol (MCP) servers: OAuth login with any identity provider and tool calls that run as the end user, 39 👍 across 16 threads in 4 repos. Auth0, WorkOS, Cloudflare and agentgateway already sell or ship most of it; the open slice is per-user database roles for database MCP servers.

## Top opportunities

### 1. Identity for MCP servers: any-provider login, tool calls as the end user
- **Customer problem:** Teams that put MCP servers behind their company identity provider (Microsoft Entra ID, Okta, Keycloak) cannot log in with that provider, and every tool call runs as one shared service account. Evidence: 39 👍 across 16 threads in 4 repos: OpenID Connect (OIDC) login asks, led by [mcp-context-forge#324](https://github.com/IBM/mcp-context-forge/discussions/324) (8 👍) and [fastmcp#4299](https://github.com/PrefectHQ/fastmcp/issues/4299) (4 👍), and run-as-user asks, led by [mcp-context-forge#5306](https://github.com/IBM/mcp-context-forge/issues/5306) (8 👍) and [mcp-toolbox#2721](https://github.com/googleapis/mcp-toolbox/issues/2721) (5 👍, Looker tools run as one service account).
- **Today:** Hosted options: [Auth0 on-behalf-of (OBO) token exchange](https://auth0.com/docs/secure/call-apis-on-users-behalf/on-behalf-of-token-exchange), [Auth0 Token Vault](https://auth0.com/features/token-vault), [WorkOS AuthKit](https://workos.com/blog/how-to-add-authentication-to-your-mcp-server), [Cloudflare's OAuth provider library](https://developers.cloudflare.com/agents/model-context-protocol/authorization/). Open source: [agentgateway](https://github.com/agentgateway/agentgateway) (6,815 stars) still has per-user auth open in [agentgateway#239](https://github.com/agentgateway/agentgateway/issues/239) (30 👍). Entra ID has no Dynamic Client Registration (DCR) endpoint for MCP ([Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/plugin-authentication-dynamic-client-registration)) and has Client ID Metadata Documents in preview ([docs](https://docs.azure.cn/en-us/entra/agent-id/client-id-metadata-documents)). For databases, [pgEdge's Postgres MCP server](https://docs.pgedge.com/pgedge-postgres-mcp-server/v1-0-0/advanced/row-level-security/) (253 stars) and [pgwarden](https://github.com/B0yko/pgwarden) (52 stars) map users to Postgres roles inside their own servers.
- **Solution:** A library or sidecar that turns the caller's OIDC token into a per-user Postgres role for existing database MCP servers: token → `SET ROLE` → row-level security (RLS) applies.
- **Bundle with:** Tool lists filtered by the caller's role ([mcp-toolbox#2317](https://github.com/googleapis/mcp-toolbox/issues/2317)) and passwordless database auth ([mcp-toolbox#3571](https://github.com/googleapis/mcp-toolbox/issues/3571), [mcp-toolbox#4087](https://github.com/googleapis/mcp-toolbox/issues/4087)): same identity layer.
- **Why now:** Monthly npm downloads of `@modelcontextprotocol/sdk` grew from 21,605,761 (2025-07) to 378,566,920 (2026-11) (run file `signals.json`); the 16 identity threads were opened between 2025-04-24 and 2026-11-05.
- **Decision:** Watch. 39 👍 is spread thin, and hosted vendors cover the general case; only the database slice is open.

### 2. Allow/deny lists for MCP servers and tools
- **Customer problem:** Organization admins cannot limit which MCP servers, tools and repos an agent reaches. Evidence: 20 👍 across 6 threads in 2 repos, led by [github-mcp-server#1048](https://github.com/github/github-mcp-server/issues/1048) (15 👍).
- **Today:** GitHub documents [MCP allowlist enforcement for Copilot](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/mcp-allowlist-enforcement); Docker ships [per-profile tool allowlists](https://docs.docker.com/reference/cli/docker/mcp/profile/tools/); Pomerium ships [tool allow/deny patterns](https://www.pomerium.com/docs/capabilities/mcp/limit-mcp-tools).
- **Solution:** A proxy that enforces one allowlist file across stdio and HTTP servers.
- **Bundle with:** Smaller tool output ([mcp-toolbox#2297](https://github.com/googleapis/mcp-toolbox/issues/2297)): same proxy position.
- **Why now:** The lead ask has been open since 2025-09-04.
- **Decision:** Skip. The platforms ship it.

### 3. File attachments through the GitHub MCP server
- **Customer problem:** Agents cannot attach images to pull requests and issues. Evidence: 90 👍 in 1 repo, [github-mcp-server#738](https://github.com/github/github-mcp-server/issues/738), open since 2025-07-23.
- **Today:** Not in the GitHub MCP server's tools.
- **Solution:** An upload tool in the GitHub MCP server.
- **Bundle with:** Patch-style updates for large files ([github-mcp-server#3231](https://github.com/github/github-mcp-server/issues/3231)).
- **Why now:** Highest single-thread 👍 in the run.
- **Decision:** Skip. GitHub owns the server and the upload API.

## Ranked asks

| # | Ask | Score | 👍 | Repos | Top link |
|---|---|---|---|---|---|
| 1 | OAuth 2.1 / OIDC login with any identity provider | 29.28 | 19 | 4 | [mcp-context-forge#324](https://github.com/IBM/mcp-context-forge/discussions/324) |
| 2 | Upload images and files as attachments (GitHub MCP server) | 19.81 | 90 | 1 | [github-mcp-server#738](https://github.com/github/github-mcp-server/issues/738) |
| 3 | Allow/deny lists for servers, tools and repos | 19.18 | 20 | 2 | [github-mcp-server#1048](https://github.com/github/github-mcp-server/issues/1048) |
| 4 | Run tool calls as the end user | 18.54 | 20 | 2 | [mcp-context-forge#5306](https://github.com/IBM/mcp-context-forge/issues/5306) |
| 5 | Docker images and ARM64/winget builds | 18.31 | 17 | 2 | [context7#214](https://github.com/upstash/context7/issues/214) |
| 6 | GitHub Projects v2 access | 12.41 | 12 | 1 | [github-mcp-server#1325](https://github.com/github/github-mcp-server/issues/1325) |
| 7 | Opt out of MCP Apps forms (GitHub MCP server) | 11.60 | 16 | 1 | [github-mcp-server#3470](https://github.com/github/github-mcp-server/issues/3470) |
| 8 | Read Copilot Spaces file contents | 11.41 | 10 | 1 | [github-mcp-server#1361](https://github.com/github/github-mcp-server/issues/1361) |
| 9 | Stacked pull request tools | 10.80 | 15 | 1 | [github-mcp-server#2905](https://github.com/github/github-mcp-server/issues/2905) |
| 10 | Multiple GitHub accounts | 10.11 | 11 | 1 | [github-mcp-server#1940](https://github.com/github/github-mcp-server/issues/1940) |

<details><summary>Why they rank where they do</summary>

Cluster score = (3·ln(1+👍) + ln(1+other reactions) + 1.5·ln(1+comments) + min(2, years open)) × (1 + 0.25 per extra repo).

| Ask | 👍 term | Other | Comments | Age | × Repos |
|---|---|---|---|---|---|
| OIDC login, any provider | 8.99 | 1.10 | 5.00 | 1.64 | × 1.75 |
| File attachments | 13.53 | 0 | 4.89 | 1.39 | × 1.00 |
| Allow/deny lists | 9.13 | 0 | 4.94 | 1.27 | × 1.25 |
| Run as end user | 9.13 | 0 | 4.94 | 0.76 | × 1.25 |
| Docker and ARM64 builds | 8.67 | 0 | 4.42 | 1.56 | × 1.25 |
</details>

<details><summary>The space: repos, when it was built, when it took off, search demand</summary>

| Repo | Stars | Created | Took off (share of stars) | Last push |
|---|---|---|---|---|
| modelcontextprotocol/servers | 92,805 | 2024-11-19 | 2025 (73%) | 2026-12-13 |
| upstash/context7 | 66,333 | 2025-03-26 | 2025 (60%) | 2026-12-12 |
| github/github-mcp-server | 35,239 | 2025-03-04 | 2025 (71%) | 2026-12-11 |
| PrefectHQ/fastmcp | 28,967 | 2024-11-30 | 2025 (71%) | 2026-12-13 |
| googleapis/mcp-toolbox | 17,212 | 2024-06-07 | 2025 (69%) | 2026-12-12 |
| IBM/mcp-context-forge | 4,992 | 2025-05-08 | 2025 (60%) | 2026-12-11 |
| bytebase/dbhub | 4,128 | 2025-03-09 | 2026 (56%) | 2026-12-10 |

Anthropic [announced MCP on 2024-11-25](https://www.anthropic.com/news/model-context-protocol). All 7 repos were created from 2024-06-07 to 2025-05-08; 6 took off in 2025. Hacker News stories with "MCP server": 27 (2024), 906 (2025), 1,467 (2026, partial). Repos matching "MCP server": 6,652 (2024), 131,934 (2025), 798,777 (2026); counts before 2024 (641 to 3,263 a year) match other meanings of "MCP". Monthly PyPI downloads of `mcp`: 159,411,097 (2026-06) to 342,898,453 (2026-11).

Google suggests "mcp server oauth 2.1", "how to add oauth to mcp server", "mcp server authentication entra id", "how to test mcp server tools" and "openapi to mcp converter". A web search for "how to add oauth to mcp server" returns vendor guides (WorkOS, Cloudflare, Speakeasy) and a Go library, [oauth-mcp-proxy](https://pkg.go.dev/github.com/tuannvm/oauth-mcp-proxy@v1.2.0). Google Trends returned HTTP 429; no trend data.
</details>

<details><summary>Method</summary>

Queries: "mcp server", "topic:mcp-server", "database mcp server", "mcp gateway" (30 repos). Kept 5 of them that are MCP servers or gateways; dropped 22 products that only add an MCP endpoint (n8n, Gemini CLI, Kong, Portkey and others), 1 list (awesome-mcp-servers) and 2 servers with 0 open issues (playwright-mcp, chrome-devtools-mcp). Added modelcontextprotocol/servers and PrefectHQ/fastmcp (a server framework) by name: 7 repos. Fetched 324 open issues and discussions; excluded 218: 60 bugs, 72 questions (all Q&A discussions, including feature-shaped ones such as [mcp-context-forge#440](https://github.com/IBM/mcp-context-forge/discussions/440)), 19 general discussions that were questions or promotions, 67 other (release trackers, dependency chores, announcements, vendor pitches, Context7 library refresh requests). Ranked 106 items: 21 clusters plus 43 single asks. No item contained instructions aimed at the agent. Run directory: `.buildnext/runs/2026-12-13-mcp-servers` (`repos.json`, `issues.json`, `clusters.json`, `excluded.json`, `ranked.json`, `signals.json`, `search.json`). Data cached for 24 hours; scores are reproducible from `ranked.json`.
</details>

Tip: add your background and focus in ~/.config/buildnext/profile.md to tailor the opportunities to you.
