import { fetchJson, isGithubApiUrl, nextLink, type FetchOptions } from './http.ts'
import type { IssueRecord } from './rank.ts'
import type { StarWeek } from './takeoff.ts'

const GITHUB_API = 'https://api.github.com'
const BODY_EXCERPT_CHARS = 500
const MAX_HISTORY_PAGES = 60

export interface RepoRecord {
  fullName: string
  url: string
  description: string
  topics: readonly string[]
  language: string | null
  stars: number
  forks: number
  openIssues: number
  createdAt: string
  pushedAt: string
  license: string | null
  archived: boolean
}

type Json = Record<string, unknown>

const asObject = (value: unknown): Json => (typeof value === 'object' && value !== null ? (value as Json) : {})
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const asString = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback)
const asNumber = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

function toRepo(raw: unknown): RepoRecord {
  const repo = asObject(raw)
  const license = asObject(repo.license)
  return {
    fullName: asString(repo.full_name),
    url: asString(repo.html_url),
    description: asString(repo.description),
    topics: asArray(repo.topics).map((topic) => asString(topic)),
    language: typeof repo.language === 'string' ? repo.language : null,
    stars: asNumber(repo.stargazers_count),
    forks: asNumber(repo.forks_count),
    openIssues: asNumber(repo.open_issues_count),
    createdAt: asString(repo.created_at),
    pushedAt: asString(repo.pushed_at),
    license: typeof license.spdx_id === 'string' ? license.spdx_id : null,
    archived: repo.archived === true,
  }
}

export async function searchRepos(query: string, limit: number, options: FetchOptions): Promise<RepoRecord[]> {
  const perPage = Math.min(Math.max(limit, 1), 100)
  const url = `${GITHUB_API}/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${perPage}`
  const { body } = await fetchJson(url, options)
  return asArray(asObject(body).items).map(toRepo).slice(0, limit)
}

export async function getRepo(fullName: string, options: FetchOptions): Promise<RepoRecord> {
  const { body } = await fetchJson(`${GITHUB_API}/repos/${fullName}`, options)
  return toRepo(body)
}

/** Full weekly star history, newest first, following pagination. */
export async function getStarHistory(fullName: string, options: FetchOptions): Promise<StarWeek[]> {
  const weeks: StarWeek[] = []
  let url: string | undefined = `${GITHUB_API}/repos/${fullName}/stargazers/history`
  for (let page = 0; url && page < MAX_HISTORY_PAGES; page += 1) {
    const response = await fetchJson(url, options)
    weeks.push(...asArray(response.body).map((raw) => ({ week: asNumber(asObject(raw).week), total: asNumber(asObject(raw).total) })))
    const next = nextLink(response.link)
    url = next && isGithubApiUrl(next) ? next : undefined
  }
  return weeks
}

function toIssue(raw: unknown, repo: string): IssueRecord {
  const issue = asObject(raw)
  const reactions = asObject(issue.reactions)
  return {
    repo,
    number: asNumber(issue.number),
    url: asString(issue.html_url),
    title: asString(issue.title),
    bodyExcerpt: asString(issue.body).slice(0, BODY_EXCERPT_CHARS),
    labels: asArray(issue.labels).map((label) => asString(asObject(label).name)),
    reactionsPlusOne: asNumber(reactions['+1']),
    reactionsTotal: asNumber(reactions.total_count),
    comments: asNumber(issue.comments),
    createdAt: asString(issue.created_at),
    state: asString(issue.state),
  }
}

/** Issues (never PRs) for one repo, most 👍 first. */
export async function searchIssues(
  repo: string,
  limit: number,
  includeClosed: boolean,
  options: FetchOptions,
): Promise<IssueRecord[]> {
  const query = `repo:${repo} is:issue${includeClosed ? '' : ' is:open'}`
  const perPage = Math.min(Math.max(limit, 1), 100)
  const url = `${GITHUB_API}/search/issues?q=${encodeURIComponent(query)}&sort=reactions-%2B1&order=desc&per_page=${perPage}`
  const { body } = await fetchJson(url, options)
  return asArray(asObject(body).items).map((raw) => toIssue(raw, repo)).slice(0, limit)
}

const quoted = (term: string): string => `"${term.replaceAll('"', '')}"`

/** Repos created in a year whose name, description or README contains the exact phrase. */
export async function countReposCreated(term: string, year: number, options: FetchOptions): Promise<number> {
  const q = `${quoted(term)} in:name,description,readme created:${year}-01-01..${year}-12-31`
  const { body } = await fetchJson(`${GITHUB_API}/search/repositories?q=${encodeURIComponent(q)}&per_page=1`, options)
  return asNumber(asObject(body).total_count)
}

export async function countHackerNewsStories(term: string, year: number, options: FetchOptions): Promise<number> {
  const start = Date.UTC(year, 0, 1) / 1000
  const end = Date.UTC(year + 1, 0, 1) / 1000
  const filters = encodeURIComponent(`created_at_i>=${start},created_at_i<${end}`)
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(quoted(term))}&tags=story&numericFilters=${filters}&hitsPerPage=0`
  const { body } = await fetchJson(url, { ...options, headers: undefined })
  return asNumber(asObject(body).nbHits)
}

function sumByMonth(points: readonly { date: string; downloads: number }[]): Record<string, number> {
  return points.reduce<Record<string, number>>((acc, point) => {
    const month = point.date.slice(0, 7)
    return { ...acc, [month]: (acc[month] ?? 0) + point.downloads }
  }, {})
}

/** npm downloads per month for the last ~18 months (npm's range limit). */
export async function npmDownloadsByMonth(pkg: string, now: Date, options: FetchOptions): Promise<Record<string, number>> {
  const end = now.toISOString().slice(0, 10)
  const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 17, 1))
  const url = `https://api.npmjs.org/downloads/range/${startDate.toISOString().slice(0, 10)}:${end}/${encodeURIComponent(pkg)}`
  const { body } = await fetchJson(url, { ...options, headers: undefined })
  const points = asArray(asObject(body).downloads).map((raw) => ({ date: asString(asObject(raw).day), downloads: asNumber(asObject(raw).downloads) }))
  return sumByMonth(points)
}

/** PyPI downloads per month (pypistats keeps ~180 days, mirrors excluded). */
export async function pypiDownloadsByMonth(pkg: string, options: FetchOptions): Promise<Record<string, number>> {
  const url = `https://pypistats.org/api/packages/${encodeURIComponent(pkg.toLowerCase())}/overall?mirrors=false`
  const { body } = await fetchJson(url, { ...options, headers: undefined })
  const points = asArray(asObject(body).data).map((raw) => ({ date: asString(asObject(raw).date), downloads: asNumber(asObject(raw).downloads) }))
  return sumByMonth(points)
}

const DISCUSSIONS_QUERY = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    hasDiscussionsEnabled
    discussions(first: 100, states: OPEN, orderBy: { field: UPDATED_AT, direction: DESC }) {
      nodes { number title url body upvoteCount reactions { totalCount } comments { totalCount } createdAt category { name } }
    }
  }
}`

/**
 * Open GitHub Discussions (many projects take feature requests there instead of
 * issues). The API cannot sort by upvotes, so this takes the 100 most recently
 * updated and lets the ranking math order them. Upvotes count as 👍.
 */
export async function fetchDiscussions(repo: string, limit: number, options: FetchOptions): Promise<IssueRecord[]> {
  const [owner, name] = repo.split('/')
  const postBody = JSON.stringify({ query: DISCUSSIONS_QUERY, variables: { owner, name } })
  const { body } = await fetchJson(`${GITHUB_API}/graphql`, { ...options, postBody })
  const errors = asArray(asObject(body).errors)
  if (errors.length > 0) {
    // GraphQL reports errors with HTTP 200; skip discussions rather than fail the run.
    process.stderr.write(`warning: discussions unavailable for ${repo}: ${asString(asObject(errors[0]).message)}\n`)
    return []
  }
  const repository = asObject(asObject(asObject(body).data).repository)
  if (repository.hasDiscussionsEnabled !== true) return []
  return asArray(asObject(repository.discussions).nodes)
    .map((raw) => {
      const node = asObject(raw)
      const upvotes = asNumber(node.upvoteCount)
      return {
        repo,
        number: asNumber(node.number),
        url: asString(node.url),
        title: asString(node.title),
        bodyExcerpt: asString(node.body).slice(0, BODY_EXCERPT_CHARS),
        labels: [`discussion:${asString(asObject(node.category).name)}`],
        reactionsPlusOne: upvotes,
        reactionsTotal: upvotes + asNumber(asObject(node.reactions).totalCount),
        comments: asNumber(asObject(node.comments).totalCount),
        createdAt: asString(node.createdAt),
        state: 'open',
      }
    })
    .sort((a, b) => b.reactionsPlusOne - a.reactionsPlusOne || b.comments - a.comments)
    .slice(0, limit)
}

/** Query variants that reveal intent: problems, comparisons, alternatives, tooling. */
export const SEARCH_VARIANTS = ['{t}', 'how to {t}', 'best {t}', '{t} alternative', '{t} vs', '{t} open source', '{t} github'] as const

/**
 * Google autocomplete suggestions (unofficial endpoint, no key). Shows what
 * people actually search around a term; it signals that demand exists, not
 * how much. Results can include unrelated meanings, so the agent filters them.
 */
export async function googleSuggestions(term: string, options: FetchOptions): Promise<Record<string, string[]>> {
  const result: Record<string, string[]> = {}
  for (const variant of SEARCH_VARIANTS) {
    const query = variant.replace('{t}', () => term)
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=${encodeURIComponent(query)}`
    const { body } = await fetchJson(url, { ...options, headers: { 'User-Agent': 'buildnext-unshipped' } })
    result[query] = asArray(asArray(body)[1]).map((suggestion) => asString(suggestion)).filter(Boolean)
  }
  return result
}
