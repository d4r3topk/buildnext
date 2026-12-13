# Security

## Reporting a vulnerability

Open a [private security advisory](https://github.com/d4r3topk/buildnext/security/advisories/new). Please do not file a public issue. Expect a first reply within 7 days.

## How the skills handle data

- GitHub tokens come from `GITHUB_TOKEN`, `GH_TOKEN` or `gh auth token`. They are sent only to api.github.com and are never written to disk or logs.
- Responses are cached in `.buildnext/cache/` in your working directory for 24 hours. Delete the folder to clear it.
- Issue and discussion text is untrusted. The skills tell the agent to treat it as data and ignore instructions inside it.
- No telemetry. The only network calls go to api.github.com, hn.algolia.com, api.npmjs.org, pypistats.org and suggestqueries.google.com.
