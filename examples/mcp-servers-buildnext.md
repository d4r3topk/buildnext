# buildnext: MCP servers (2026-12-13)

Real output of `/buildnext "MCP servers"` on 2026-12-13 for a backend developer (TypeScript, Python, databases, APIs). Scope: 7 repos, 324 open issues and discussions, 218 excluded; 6 ideas scored over 2 revision rounds.

**Verdict:** Don't build yet: none of the 6 ideas reaches 75/100; the best scores 65.8, held back by 4 open 👍 of evidence.
**The space:** Model Context Protocol (MCP) server repos were built mostly in 2024–2025 and took off in 2025 (6 of 7 repos, [unshipped report](mcp-servers-unshipped.md)); search demand: Google suggests "mcp server oauth 2.1", "how to test mcp server tools" and "openapi to mcp converter".

## 1. OpenAPI-to-MCP conformance kit: 65.8/100 VALIDATE
- **Customer problem:** Python backend developers who turn REST APIs into MCP tools with FastMCP `from_openapi` get tool calls that fail on valid API behavior: non-JSON success bodies, a second success code (202), JSON-encoded query parameters. Evidence: 4 👍 across 4 open threads in 2 repos ([fastmcp#5367](https://github.com/PrefectHQ/fastmcp/issues/5367), 3 👍; [fastmcp#6574](https://github.com/PrefectHQ/fastmcp/issues/6574); [fastmcp#6265](https://github.com/PrefectHQ/fastmcp/issues/6265); [mcp-context-forge#6713](https://github.com/IBM/mcp-context-forge/issues/6713)), plus 10 👍 on closed OpenAPI regressions ([fastmcp#1372](https://github.com/PrefectHQ/fastmcp/issues/1372), 5 👍; [fastmcp#1941](https://github.com/PrefectHQ/fastmcp/issues/1941), 3 👍; [fastmcp#5682](https://github.com/PrefectHQ/fastmcp/issues/5682), 2 👍).
- **Solution:** A pytest plugin with OpenAPI fixture specs: OpenAPI spec → per-operation pass/fail report for the MCP tools FastMCP generates from it.
- **Bundle with:** Reusable stateful test scenarios ([fastmcp#6154](https://github.com/PrefectHQ/fastmcp/discussions/6154)) and test docs ([fastmcp#3091](https://github.com/PrefectHQ/fastmcp/issues/3091)), then other generators ([fastapi_mcp](https://github.com/tadata-org/fastapi_mcp), 12,036 stars; [openapi-mcp-generator](https://github.com/harsha-iiiv/openapi-mcp-generator), 651 stars): same fixtures, same test runner.
- **Why it wins:** Today's testing tools check a running server, not spec-to-tool fidelity: [MCP Inspector](https://github.com/modelcontextprotocol/inspector) (11,478 stars), [mcp-attest](https://github.com/Balanov/mcp-attest) (13 stars, authorization), [mcplint](https://github.com/quanticsoul4772/mcplint) (5 stars). Google suggests "openapi to mcp converter" and "how to test mcp server tools"; a web search for "how to test mcp server" returns guides ([Microsoft](https://learn.microsoft.com/en-sg/windows/ai/mcp/servers/test-mcp-server), [Stainless](https://www.stainless.com/mcp/how-to-test-mcp-servers)), not a fidelity tool.
- **Why now:** The 3 open FastMCP threads were opened from 2026-09-30 to 2026-11-19; monthly PyPI downloads of [`fastmcp`](https://pypi.org/project/fastmcp/) went from 58,638,617 (2026-06) to 85,289,570 (2026-11) (run file `signals.json`).
- **Decision:** Validate first. Gap and fit are there; demand is 4 open 👍.
- **What would change the verdict:** FastMCP maintainers agreeing to run the fixtures in their continuous integration, or 30 👍 across open OpenAPI-conversion issues in 2 or more generators. Cheapest test: post 5 failing fixtures in a [PrefectHQ/fastmcp](https://github.com/PrefectHQ/fastmcp/discussions) discussion and count replies and 👍 after 14 days.

## 2. Postgres role mapper for database MCP servers: 59.4/100 PARK (borderline)
- **Customer problem:** Teams that run [DBHub](https://github.com/bytebase/dbhub) (4,128 stars) or [Postgres MCP Pro](https://github.com/crystaldba/postgres-mcp) (3,535 stars) behind Okta, Microsoft Entra ID or Keycloak run every query as one database user, so row-level security (RLS) never sees the person asking. Evidence: 20 👍 across 8 threads in 2 repos for tool calls that run as the end user ([mcp-context-forge#5306](https://github.com/IBM/mcp-context-forge/issues/5306), 8 👍; [mcp-toolbox#2721](https://github.com/googleapis/mcp-toolbox/issues/2721), 5 👍), plus [agentgateway#239](https://github.com/agentgateway/agentgateway/issues/239) (30 👍). The 6 most-👍 issues in DBHub and in Postgres MCP Pro do not ask for it.
- **Solution:** A TypeScript library for MCP database servers: caller's OpenID Connect (OIDC) JSON Web Token (JWT) → `SET LOCAL ROLE` per transaction → Postgres RLS filters the rows.
- **Bundle with:** Tool lists filtered by the caller's role ([mcp-toolbox#2317](https://github.com/googleapis/mcp-toolbox/issues/2317)) and passwordless database auth ([mcp-toolbox#3571](https://github.com/googleapis/mcp-toolbox/issues/3571), [mcp-toolbox#4087](https://github.com/googleapis/mcp-toolbox/issues/4087)): same identity layer.
- **Why it wins:** [pgEdge's MCP server](https://docs.pgedge.com/pgedge-postgres-mcp-server/v1-0-0/advanced/row-level-security/) (253 stars) and [pgwarden](https://github.com/B0yko/pgwarden) (52 stars) map users to roles only inside their own servers; MCP Toolbox has [authenticated parameters](https://googleapis.github.io/genai-toolbox/resources/authservices) and an open ask to filter tools by token scopes ([mcp-toolbox#4725](https://github.com/googleapis/mcp-toolbox/issues/4725)). Google suggests only "mcp server row level security".
- **Why now:** The two lead asks were opened on 2026-03-12 ([mcp-toolbox#2721](https://github.com/googleapis/mcp-toolbox/issues/2721)) and 2026-06-18 ([mcp-context-forge#5306](https://github.com/IBM/mcp-context-forge/issues/5306)); monthly npm downloads of [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk) went from 21,605,761 (2025-07) to 378,566,920 (2026-11) (run file `signals.json`).
- **Decision:** Park. No host server's users ask for it.
- **What would change the verdict:** An open ask with 10 👍 or more in DBHub or Postgres MCP Pro for per-user roles, or a maintainer of either saying they would merge the middleware.

<details><summary>All ideas and scores</summary>

| Idea | User → output | Total | Verdict | Key asks |
|---|---|---|---|---|
| OpenAPI-to-MCP conformance kit | FastMCP `from_openapi` users → per-operation pass/fail report | 65.8 | VALIDATE | [fastmcp#5367](https://github.com/PrefectHQ/fastmcp/issues/5367), [fastmcp#6574](https://github.com/PrefectHQ/fastmcp/issues/6574) |
| Postgres role mapper | DBHub / Postgres MCP Pro teams on an OIDC provider → queries under the caller's role | 59.4 | PARK (borderline) | [mcp-context-forge#5306](https://github.com/IBM/mcp-context-forge/issues/5306), [mcp-toolbox#2721](https://github.com/googleapis/mcp-toolbox/issues/2721) |
| Schema-scoped tool generator | MCP Toolbox users on Postgres → `tools.yaml` for chosen tables | 50.6 | PARK | [mcp-toolbox#3217](https://github.com/googleapis/mcp-toolbox/issues/3217), [mcp-toolbox#1527](https://github.com/googleapis/mcp-toolbox/issues/1527) |
| OAuth front door for any identity provider | Python/TypeScript MCP servers on Entra ID → OAuth 2.1 endpoint | 48.6 | REJECT (G1: Entra [Client ID Metadata Documents preview](https://docs.azure.cn/en-us/entra/agent-id/client-id-metadata-documents); G3: [agentgateway](https://github.com/agentgateway/agentgateway), 6,815 stars) | [mcp-context-forge#324](https://github.com/IBM/mcp-context-forge/discussions/324), [fastmcp#4299](https://github.com/PrefectHQ/fastmcp/issues/4299) |
| Tool allowlist proxy | Org admins → one allowlist enforced across servers | 45.0 | REJECT (G1: [GitHub MCP allowlist enforcement](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/mcp-allowlist-enforcement), [Docker profiles](https://docs.docker.com/reference/cli/docker/mcp/profile/tools/)) | [github-mcp-server#1048](https://github.com/github/github-mcp-server/issues/1048), [mcp-toolbox#4605](https://github.com/googleapis/mcp-toolbox/issues/4605) |
| Per-user token vault for MCP gateways | ContextForge operators → per-user downstream tokens | 39.2 | REJECT (G1: [Auth0 Token Vault](https://auth0.com/features/token-vault)) | [mcp-context-forge#4006](https://github.com/IBM/mcp-context-forge/issues/4006), [mcp-context-forge#5043](https://github.com/IBM/mcp-context-forge/issues/5043) |

Gates, from the [idea-score rubric](../skills/idea-score/rubric.md): **G1 platform-native** (a major AI lab, cloud provider or the host platform ships it, or plausibly will within 18 months); **G3 solved** (a healthy open-source project already does the same job for the same user).

The inference cap (verdict at most VALIDATE when more than half of the evidence dimensions are inferred) did not apply to any idea; every total is below 75 on its own. Per-idea gate and score tables stayed in the local run and are not in this repo.
</details>

<details><summary>Revision log</summary>

| Round | Idea | Change | Total |
|---|---|---|---|
| 1 | OpenAPI conformance kit | Narrowed the user to FastMCP `from_openapi`; added 3 closed regressions (10 👍) as pain evidence | 60.2 → 63.4 |
| 1 | Postgres role mapper | Narrowed the user from "MCP database servers" to DBHub and Postgres MCP Pro teams; output named (`SET LOCAL ROLE` per transaction) | 55.0 → 57.0 |
| 1 | Schema-scoped tool generator | No change found: Google's own repo holds the ask ([mcp-toolbox#3217](https://github.com/googleapis/mcp-toolbox/issues/3217)) | 50.6 → 50.6 |
| 2 | OpenAPI conformance kit | Cut v0.1 to fixtures plus a pytest plugin for FastMCP only (other generators moved to the bundle) | 63.4 → 65.8 |
| 2 | Postgres role mapper | Cut v0.1 to Postgres and the TypeScript MCP software development kit (SDK) only | 57.0 → 59.4 |
| 2 | Schema-scoped tool generator | No change found; [mcp-toolbox#4725](https://github.com/googleapis/mcp-toolbox/issues/4725) shows Google working on scoped tools | 50.6 → 50.6 |
</details>

<details><summary>Evidence</summary>

[Unshipped report](mcp-servers-unshipped.md); run directory `.buildnext/runs/2026-12-13-mcp-servers`; score inputs `.buildnext/runs/score-<slug>.json` and search runs `.buildnext/runs/score-<slug>/`. This run predates the current score-file naming (`.buildnext/runs/<YYYY-MM-DD>-<slug>/score-<idea-slug>-r<round>.json`); totals were re-checked with the current `score.ts` and match.
</details>
