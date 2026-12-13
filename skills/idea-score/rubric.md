# idea-score default rubric

Version 0.1. Users extend or override it in their profile (`extra_gates`, `weights`, `threshold`). Monetization is not scored by default.

## Gates (any fail = REJECT, with the reason)

| Gate | Fails when |
|---|---|
| G1 Platform-native | A major AI lab, cloud provider, or the platform the idea depends on (e.g. GitHub, the skill registry) already ships it, or has announced or plausibly will within 18 months. |
| G2 Too open-ended | The definition lacks one narrow job, one named user, and one concrete output ("input → output"). Judge the definition, not the topic: a broad intent passes once re-scoped and named. |
| G3 Solved | A healthy open-source project (active in the last 6 months, clearly more traction than this idea could reach in a year) already does the same job for the same user. |
| User gates | Each `extra_gates` entry from the profile, applied literally. |

## Dimensions (0–5 each, weighted to 100)

| Dimension | Key | Weight | 0 | 3 | 5 |
|---|---|---|---|---|---|
| Star potential | `star_potential` | 16 | Likely < 50 stars; one narrow use case, tiny audience | ~500–1k; 2–3 use cases, comparable repos sit in the hundreds to low thousands | 5k+; 5+ use cases, comparable repos have 5k+ |
| Pain evidence | `pain` | 16 | No observable asks | Repeated asks: tens of 👍 across issues or threads | Hundreds of 👍, asks across several repos, people paying for worse workarounds |
| Gap vs incumbents | `gap` | 14 | Strong, active incumbents do it well | Incumbents partial, stale, or awkward | Nothing does it, or only abandoned attempts |
| Marketability | `marketability` | 12 | Hard to explain, nothing to show | Clear one-liner, a demo exists, Google suggests the use case | Instant one-liner, shareable output, proven search terms, timely hook, obvious launch channels |
| Solo buildability | `buildability` | 12 | Months, needs a team or special access | 3–6 weeks for a useful v0.1 | ≤ 2 weeks for a useful v0.1 |
| Scope tightness | `scope` | 10 | Platform or "does everything" | One job, fuzzy user or output | One job, named user, concrete input → output |
| Self-use | `self_use` | 8 | Builder would never use it | Monthly | Weekly or more |
| Compounding | `compounding` | 7 | Stand-alone | Feeds one other tool or content stream | Feeds several tools, content and reputation |
| Defensibility | `defensibility` | 5 | Clonable in a weekend | Own data or a multi-step workflow | Accumulating data, community, or hard-won know-how |

**Score** = Σ (dimension / 5 × weight), rounded to 1 decimal, computed by `scripts/score.ts`.

Profile `weights` use the keys above (and may add new ones such as `monetization`); weights are rescaled to sum to 100. **Self-use** is scored only when the builder's background is known; otherwise it is dropped and the rest rescaled.

## Verdict bands (threshold overridable)

- ≥ 75 **BUILD**
- 60–74.9 **VALIDATE**: name the single cheapest test that would move the score.
- < 60 **PARK**
- Within 1 point of a band edge: add "(borderline)".

## Evidence tags

Tag each dimension `E` (fetched evidence: repo stats, issue counts, docs pages, data the unshipped CLI fetched, including Google suggestions) or `I` (inferred). Web-search snippets you did not open, and pages that failed to load, count as `I`.

Evidence dimensions: star potential, pain, gap, marketability, and any profile-added dimension. Judgment dimensions (buildability, scope, self-use, compounding, defensibility) are judged from the idea's definition and the builder's plan; tag them for the reader, but they never trigger the cap. If more than half of the evidence dimensions are `I`, the verdict cannot exceed VALIDATE.
