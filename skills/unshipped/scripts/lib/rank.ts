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
  crossRepoBonus: 0.5,
} as const

const DECLINED_LABELS = ['wontfix', "won't fix", 'declined', 'out of scope', 'out-of-scope', 'not planned', 'invalid']
const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000

const round2 = (value: number): number => Math.round(value * 100) / 100

function isDeclined(labels: readonly string[]): boolean {
  return labels.some((label) => DECLINED_LABELS.includes(label.toLowerCase()))
}

export function scoreIssue(issue: IssueRecord, now: Date): IssueScore {
  const yearsOpen = Math.max(0, (now.getTime() - new Date(issue.createdAt).getTime()) / MS_PER_YEAR)
  const otherReactions = Math.max(0, issue.reactionsTotal - issue.reactionsPlusOne)
  const breakdown = {
    plusOne: round2(RANK_WEIGHTS.plusOne * Math.log1p(issue.reactionsPlusOne)),
    otherReactions: round2(RANK_WEIGHTS.otherReactions * Math.log1p(otherReactions)),
    comments: round2(RANK_WEIGHTS.comments * Math.log1p(issue.comments)),
    age: round2(Math.min(RANK_WEIGHTS.maxAgeYears, yearsOpen)),
    declinedPenalty: isDeclined(issue.labels) ? -RANK_WEIGHTS.declinedPenalty : 0,
  }
  const score = round2(Object.values(breakdown).reduce((sum, part) => sum + part, 0))
  return { url: issue.url, score, breakdown }
}

/**
 * Groups issues by cluster (issues not in any cluster become their own
 * cluster), scores each cluster as the sum of its issue scores times a bonus
 * for being asked in several repos, and returns clusters best-first.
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
      const base = issueScores.reduce((sum, entry) => sum + entry.score, 0)
      return {
        id: cluster.id,
        label: cluster.label,
        score: round2(base * crossRepoMultiplier),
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
