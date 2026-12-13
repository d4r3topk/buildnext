export interface IssueRecord {
  repo: string
  number: number
  url: string
  title: string
  bodyExcerpt: string
  labels: readonly string[]
  reactionsPlusOne: number
  reactionsTotal: number
  comments: number
  createdAt: string
  state: string
}

export interface Cluster {
  id: string
  label: string
  issueUrls: readonly string[]
}

export interface IssueScore {
  url: string
  score: number
  breakdown: {
    plusOne: number
    otherReactions: number
    comments: number
    age: number
    declinedPenalty: number
  }
}

export interface RankedCluster {
  rank: number
  id: string
  label: string
  score: number
  /** Cluster score before the cross-repo multiplier, with each term. */
  breakdown: IssueScore['breakdown']
  distinctRepos: number
  crossRepoMultiplier: number
  totals: { plusOne: number; reactions: number; comments: number; issues: number }
  repos: readonly string[]
  issues: readonly IssueScore[]
}

/** Every coefficient used in ranking. Documented in the README; change here only. */
export const RANK_WEIGHTS = {
  plusOne: 3,
  otherReactions: 1,
  comments: 1.5,
  maxAgeYears: 2,
  declinedPenalty: 3,
  crossRepoBonus: 0.25,
} as const

const DECLINED_LABELS = ['wontfix', "won't fix", 'declined', 'out of scope', 'out-of-scope', 'not planned', 'invalid']
const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000

const round2 = (value: number): number => Math.round(value * 100) / 100

function isDeclined(labels: readonly string[]): boolean {
  return labels.some((label) => DECLINED_LABELS.includes(label.toLowerCase()))
}

interface Demand {
  plusOne: number
  otherReactions: number
  comments: number
  yearsOpen: number
  declined: boolean
}

function scoreDemand(demand: Demand): IssueScore['breakdown'] {
  return {
    plusOne: round2(RANK_WEIGHTS.plusOne * Math.log1p(demand.plusOne)),
    otherReactions: round2(RANK_WEIGHTS.otherReactions * Math.log1p(demand.otherReactions)),
    comments: round2(RANK_WEIGHTS.comments * Math.log1p(demand.comments)),
    age: round2(Math.min(RANK_WEIGHTS.maxAgeYears, demand.yearsOpen)),
    declinedPenalty: demand.declined ? -RANK_WEIGHTS.declinedPenalty : 0,
  }
}

const sumBreakdown = (breakdown: IssueScore['breakdown']): number =>
  round2(Object.values(breakdown).reduce((sum, part) => sum + part, 0))

function yearsSince(iso: string, now: Date): number {
  const created = new Date(iso).getTime()
  return Number.isFinite(created) ? Math.max(0, (now.getTime() - created) / MS_PER_YEAR) : 0
}

function demandOf(issue: IssueRecord, now: Date): Demand {
  return {
    plusOne: issue.reactionsPlusOne,
    otherReactions: Math.max(0, issue.reactionsTotal - issue.reactionsPlusOne),
    comments: issue.comments,
    yearsOpen: yearsSince(issue.createdAt, now),
    declined: isDeclined(issue.labels),
  }
}

export function scoreIssue(issue: IssueRecord, now: Date): IssueScore {
  const breakdown = scoreDemand(demandOf(issue, now))
  return { url: issue.url, score: sumBreakdown(breakdown), breakdown }
}

/**
 * Scores a cluster on its combined demand (summed reactions and comments,
 * oldest age) so one ask split across many small issues does not outrank a
 * single heavily upvoted one. Declined only if every member was declined.
 */
function scoreClusterDemand(members: readonly IssueRecord[], now: Date): IssueScore['breakdown'] {
  const demands = members.map((issue) => demandOf(issue, now))
  return scoreDemand({
    plusOne: demands.reduce((sum, demand) => sum + demand.plusOne, 0),
    otherReactions: demands.reduce((sum, demand) => sum + demand.otherReactions, 0),
    comments: demands.reduce((sum, demand) => sum + demand.comments, 0),
    yearsOpen: Math.max(...demands.map((demand) => demand.yearsOpen)),
    declined: demands.every((demand) => demand.declined),
  })
}

/**
 * Groups issues by cluster (issues not in any cluster become their own
 * cluster), scores each cluster on its combined demand times a bonus for
 * being asked in several repos, and returns clusters best-first.
 */
export function rankClusters(
  issues: readonly IssueRecord[],
  clusters: readonly Cluster[],
  now: Date,
): RankedCluster[] {
  const byUrl = new Map(issues.map((issue) => [issue.url, issue]))
  const clustered = new Set(clusters.flatMap((cluster) => cluster.issueUrls))
  const singletons: Cluster[] = issues
    .filter((issue) => !clustered.has(issue.url))
    .map((issue) => ({ id: `${issue.repo}#${issue.number}`, label: issue.title, issueUrls: [issue.url] }))

  const scored = [...clusters, ...singletons]
    .map((cluster): Omit<RankedCluster, 'rank'> | undefined => {
      const members = cluster.issueUrls
        .map((url) => byUrl.get(url))
        .filter((issue): issue is IssueRecord => issue !== undefined)
      if (members.length === 0) return undefined
      const repos = [...new Set(members.map((issue) => issue.repo))].sort()
      const crossRepoMultiplier = 1 + RANK_WEIGHTS.crossRepoBonus * (repos.length - 1)
      const issueScores = members.map((issue) => scoreIssue(issue, now)).sort((a, b) => b.score - a.score)
      const breakdown = scoreClusterDemand(members, now)
      return {
        id: cluster.id,
        label: cluster.label,
        score: round2(sumBreakdown(breakdown) * crossRepoMultiplier),
        breakdown,
        distinctRepos: repos.length,
        crossRepoMultiplier,
        totals: {
          plusOne: members.reduce((sum, issue) => sum + issue.reactionsPlusOne, 0),
          reactions: members.reduce((sum, issue) => sum + issue.reactionsTotal, 0),
          comments: members.reduce((sum, issue) => sum + issue.comments, 0),
          issues: members.length,
        },
        repos,
        issues: issueScores,
      }
    })
    .filter((cluster): cluster is Omit<RankedCluster, 'rank'> => cluster !== undefined)
    .sort((a, b) => b.score - a.score || b.totals.issues - a.totals.issues || a.label.localeCompare(b.label))

  return scored.map((cluster, index) => ({ rank: index + 1, ...cluster }))
}

export interface SanitizedClusters {
  clusters: Cluster[]
  unmatchedUrls: string[]
  duplicateUrls: string[]
}

/**
 * Validates agent-written clusters: drops malformed entries, de-duplicates URLs,
 * keeps each URL in its first cluster only (so no issue is counted twice) and
 * reports URLs that match no fetched issue.
 */
export function sanitizeClusters(raw: unknown, knownUrls: ReadonlySet<string>): SanitizedClusters {
  const entries = Array.isArray(raw) ? raw : []
  const assigned = new Set<string>()
  const unmatchedUrls: string[] = []
  const duplicateUrls: string[] = []
  const clusters: Cluster[] = []

  for (const entry of entries) {
    if (typeof entry !== 'object' || entry === null) continue
    const record = entry as Record<string, unknown>
    if (typeof record.id !== 'string' || typeof record.label !== 'string' || !Array.isArray(record.issueUrls)) continue
    const urls: string[] = []
    for (const url of new Set(record.issueUrls.filter((value): value is string => typeof value === 'string'))) {
      if (!knownUrls.has(url)) unmatchedUrls.push(url)
      else if (assigned.has(url)) duplicateUrls.push(url)
      else {
        assigned.add(url)
        urls.push(url)
      }
    }
    if (urls.length > 0) clusters.push({ id: record.id, label: record.label, issueUrls: urls })
  }
  return { clusters, unmatchedUrls, duplicateUrls }
}
