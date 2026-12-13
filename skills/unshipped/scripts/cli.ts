#!/usr/bin/env node
// unshipped data CLI: fetches outside data and does the ranking math.
// All judgment (classification, clustering, summaries) happens in SKILL.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, isAbsolute } from 'node:path'
import { assertKnownFlags, assertRepoName, getList, getNumber, getString, parseArgs, type ParsedArgs } from './lib/args.ts'
import { githubHeaders, resolveGithubToken, type FetchOptions } from './lib/http.ts'
import { rankClusters, sanitizeClusters, type IssueRecord } from './lib/rank.ts'
import {
  countHackerNewsStories,
  countReposCreated,
  fetchDiscussions,
  getRepo,
  getStarHistory,
  googleSuggestions,
  npmDownloadsByMonth,
  pypiDownloadsByMonth,
  searchIssues,
  searchRepos,
  type RepoRecord,
} from './lib/sources.ts'
import { computeTakeoff, type Takeoff } from './lib/takeoff.ts'

const USAGE = `unshipped data CLI

Usage: node cli.ts <command> --run <dir> [options]

Commands:
  repos    --query "<github search>" (repeatable) --repo owner/name (repeatable)
           [--limit 15] [--min-stars 50] [--history]           -> repos.json
  issues   [--per-repo 40] [--include-closed] [--no-discussions] -> issues.json
           (issues + open GitHub Discussions; upvotes count as 👍)
  signals  --term "<phrase>" (repeatable) [--years 8]
           [--npm <pkg>] [--pypi <pkg>]                          -> signals.json
  search   --term "<phrase>" (repeatable)                        -> search.json
           (Google autocomplete for the term and intent variants)
  rank     [--clusters <file>] [--exclude <file>]                -> ranked.json
           (exclude file: {"<url>": "reason"}; default <run>/excluded.json)

Common: --run <dir> (default .buildnext/runs/latest), --refresh (bypass 24h cache)
Auth:   GITHUB_TOKEN / GH_TOKEN, else \`gh auth token\`.`

interface RepoWithTakeoff extends RepoRecord {
  takeoff: Takeoff | null
}

/** Keeps every file the CLI reads or writes inside the working directory. */
function insideCwd(path: string): string {
  const absolute = resolve(path)
  const fromCwd = relative(process.cwd(), absolute)
  if (fromCwd.startsWith('..') || isAbsolute(fromCwd)) throw new Error(`Path must be inside the working directory: ${path}`)
  return absolute
}

function readJson<T>(path: string): T {
  if (!existsSync(path)) throw new Error(`Missing ${path}. Run the previous step first.`)
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T
  } catch {
    throw new Error(`Not valid JSON: ${path}`)
  }
}

function writeJson(path: string, data: unknown): void {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
  process.stderr.write(`wrote ${path}\n`)
}

/** Runs one unit of work; on failure warns and returns undefined so the rest of the run continues. */
async function attempt<T>(label: string, work: () => Promise<T>): Promise<T | undefined> {
  try {
    return await work()
  } catch (error) {
    process.stderr.write(`warning: skipped ${label}: ${error instanceof Error ? error.message : String(error)}\n`)
    return undefined
  }
}

function fetchOptionsFor(args: ParsedArgs, withAuth: boolean): FetchOptions {
  const token = withAuth ? resolveGithubToken() : undefined
  if (withAuth && !token) process.stderr.write('warning: no GitHub token; limits are 10 searches/min and 60 requests/h\n')
  return { cacheDir: '.buildnext/cache', refresh: args.booleans.has('refresh'), headers: githubHeaders(token) }
}

async function runRepos(args: ParsedArgs, runDir: string): Promise<void> {
  const options = fetchOptionsFor(args, true)
  const limit = getNumber(args, 'limit', 15, 100)
  const minStars = getNumber(args, 'min-stars', 50, 1_000_000)
  const found = new Map<string, RepoRecord>()

  for (const query of getList(args, 'query')) {
    const scoped = query.includes('stars:') ? query : `${query} stars:>=${minStars}`
    const results = (await attempt(`query "${query}"`, () => searchRepos(`${scoped} archived:false`, limit, options))) ?? []
    for (const repo of results) found.set(repo.fullName.toLowerCase(), repo)
  }
  for (const name of getList(args, 'repo')) {
    const repo = await attempt(`repo ${name}`, () => getRepo(assertRepoName(name), options))
    if (repo) found.set(repo.fullName.toLowerCase(), repo)
  }
  if (found.size === 0) throw new Error('Give at least one --query or --repo.')

  const repos: RepoWithTakeoff[] = []
  for (const repo of found.values()) {
    const history = args.booleans.has('history')
      ? await attempt(`star history for ${repo.fullName}`, () => getStarHistory(repo.fullName, options))
      : undefined
    repos.push({ ...repo, takeoff: history ? computeTakeoff(history) : null })
  }
  writeJson(join(runDir, 'repos.json'), repos.sort((a, b) => b.stars - a.stars))
}

async function runIssues(args: ParsedArgs, runDir: string): Promise<void> {
  const options = fetchOptionsFor(args, true)
  const repos = readJson<RepoRecord[]>(join(runDir, 'repos.json'))
  const perRepo = getNumber(args, 'per-repo', 40, 100)
  const includeClosed = args.booleans.has('include-closed')
  const issues: IssueRecord[] = []
  const hasToken = Boolean(options.headers && 'Authorization' in options.headers)
  if (!hasToken && !args.booleans.has('no-discussions')) process.stderr.write('warning: GitHub Discussions need a token; skipping them\n')
  const withDiscussions = hasToken && !args.booleans.has('no-discussions')
  for (const repo of repos) {
    const name = assertRepoName(repo.fullName)
    issues.push(...((await attempt(`issues for ${name}`, () => searchIssues(name, perRepo, includeClosed, options))) ?? []))
    if (withDiscussions) issues.push(...((await attempt(`discussions for ${name}`, () => fetchDiscussions(name, perRepo, options))) ?? []))
  }
  writeJson(join(runDir, 'issues.json'), issues)
}

async function runSignals(args: ParsedArgs, runDir: string): Promise<void> {
  const options = fetchOptionsFor(args, true)
  const years = getNumber(args, 'years', 8, 20)
  const now = new Date()
  const currentYear = now.getUTCFullYear()
  const yearRange = Array.from({ length: years }, (_, index) => currentYear - years + 1 + index)

  const terms = []
  for (const term of getList(args, 'term')) {
    const hackerNewsStoriesByYear: Record<string, number> = {}
    const reposCreatedByYear: Record<string, number> = {}
    for (const year of yearRange) {
      const stories = await attempt(`HN ${term} ${year}`, () => countHackerNewsStories(term, year, options))
      const created = await attempt(`repo count ${term} ${year}`, () => countReposCreated(term, year, options))
      if (stories !== undefined) hackerNewsStoriesByYear[year] = stories
      if (created !== undefined) reposCreatedByYear[year] = created
    }
    terms.push({ term, hackerNewsStoriesByYear, reposCreatedByYear })
  }
  if (terms.length === 0) throw new Error('Give at least one --term.')

  const npm = getList(args, 'npm')
  const pypi = getList(args, 'pypi')
  const packages = []
  for (const name of npm) {
    const downloadsByMonth = await attempt(`npm ${name}`, () => npmDownloadsByMonth(name, now, options))
    if (downloadsByMonth) packages.push({ registry: 'npm', name, downloadsByMonth })
  }
  for (const name of pypi) {
    const downloadsByMonth = await attempt(`PyPI ${name}`, () => pypiDownloadsByMonth(name, options))
    if (downloadsByMonth) packages.push({ registry: 'pypi', name, downloadsByMonth })
  }

  writeJson(join(runDir, 'signals.json'), {
    generatedAt: now.toISOString(),
    note: `${currentYear} is a partial year.`,
    terms,
    packages,
  })
}

async function runSearch(args: ParsedArgs, runDir: string): Promise<void> {
  const options = fetchOptionsFor(args, false)
  const terms = getList(args, 'term')
  if (terms.length === 0) throw new Error('Give at least one --term.')
  const results = []
  for (const term of terms) {
    const suggestions = await attempt(`Google suggestions for ${term}`, () => googleSuggestions(term, options))
    if (suggestions) results.push({ term, suggestions })
  }
  writeJson(join(runDir, 'search.json'), {
    generatedAt: new Date().toISOString(),
    source: 'Google autocomplete (unofficial, no key): shows demand exists, not volume',
    results,
  })
}

function runRank(args: ParsedArgs, runDir: string): void {
  const excludePath = insideCwd(getString(args, 'exclude', join(runDir, 'excluded.json')))
  const excluded = existsSync(excludePath) ? readJson<Record<string, string>>(excludePath) : {}
  const issues = readJson<IssueRecord[]>(join(runDir, 'issues.json')).filter((issue) => !Object.hasOwn(excluded, issue.url))
  const clustersPath = insideCwd(getString(args, 'clusters', join(runDir, 'clusters.json')))
  const rawClusters: unknown = existsSync(clustersPath) ? readJson<unknown>(clustersPath) : []
  const { clusters, unmatchedUrls, duplicateUrls } = sanitizeClusters(rawClusters, new Set(issues.map((issue) => issue.url)))
  if (clusters.length === 0) process.stderr.write('note: no valid clusters; ranking issues individually\n')
  if (unmatchedUrls.length > 0) process.stderr.write(`warning: ${unmatchedUrls.length} cluster URLs match no fetched item: ${unmatchedUrls.slice(0, 5).join(', ')}\n`)
  if (duplicateUrls.length > 0) process.stderr.write(`warning: ${duplicateUrls.length} URLs appeared in more than one cluster; kept the first\n`)
  process.stderr.write(`ranking ${issues.length} items (${Object.keys(excluded).length} excluded)\n`)
  const clustered = new Set(clusters.flatMap((cluster) => cluster.issueUrls))
  const unclassified = issues.filter((issue) => !clustered.has(issue.url)).length
  if (unclassified > 0 && clusters.length > 0) {
    process.stderr.write(`note: ${unclassified} items are in no cluster and not excluded; each ranks as its own ask\n`)
  }
  const ranked = rankClusters(issues, clusters, new Date())
  writeJson(join(runDir, 'ranked.json'), ranked)
  for (const cluster of ranked.slice(0, 10)) {
    process.stdout.write(`${cluster.rank}. [${cluster.score}] ${cluster.label} (${cluster.distinctRepos} repos, ${cluster.totals.plusOne} 👍)\n`)
  }
}

const BOOLEAN_FLAGS = new Set(['help', 'refresh', 'history', 'include-closed', 'no-discussions'])
const COMMON_FLAGS = ['run', 'refresh', 'help']
const COMMAND_FLAGS: Readonly<Record<string, readonly string[]>> = {
  repos: ['query', 'repo', 'limit', 'min-stars', 'history'],
  issues: ['per-repo', 'include-closed', 'no-discussions'],
  signals: ['term', 'years', 'npm', 'pypi'],
  search: ['term'],
  rank: ['clusters', 'exclude'],
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), BOOLEAN_FLAGS)
  if (!args.command || args.booleans.has('help')) {
    process.stdout.write(`${USAGE}\n`)
    return
  }
  const commandFlags = COMMAND_FLAGS[args.command]
  if (!commandFlags) throw new Error(`Unknown command "${args.command}".\n\n${USAGE}`)
  assertKnownFlags(args, new Set([...COMMON_FLAGS, ...commandFlags]))
  const runDir = insideCwd(getString(args, 'run', '.buildnext/runs/latest'))
  mkdirSync(runDir, { recursive: true })

  switch (args.command) {
    case 'repos':
      return runRepos(args, runDir)
    case 'issues':
      return runIssues(args, runDir)
    case 'signals':
      return runSignals(args, runDir)
    case 'search':
      return runSearch(args, runDir)
    case 'rank':
      return runRank(args, runDir)
    default:
      throw new Error(`Unknown command "${args.command}".\n\n${USAGE}`)
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`error: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
