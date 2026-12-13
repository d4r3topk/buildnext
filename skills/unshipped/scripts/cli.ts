#!/usr/bin/env node
// unshipped data CLI: fetches outside data and does the ranking math.
// All judgment (classification, clustering, summaries) happens in SKILL.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, isAbsolute } from 'node:path'
import { assertRepoName, getList, getNumber, getString, parseArgs, type ParsedArgs } from './lib/args.ts'
import { githubHeaders, resolveGithubToken, type FetchOptions } from './lib/http.ts'
import { rankClusters, type Cluster, type IssueRecord } from './lib/rank.ts'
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
    for (const repo of await searchRepos(`${scoped} archived:false`, limit, options)) found.set(repo.fullName, repo)
  }
  for (const name of getList(args, 'repo')) found.set(name, await getRepo(assertRepoName(name), options))
  if (found.size === 0) throw new Error('Give at least one --query or --repo.')

  const repos: RepoWithTakeoff[] = []
  for (const repo of found.values()) {
    const takeoff = args.booleans.has('history') ? computeTakeoff(await getStarHistory(repo.fullName, options)) : null
    repos.push({ ...repo, takeoff })
  }
  writeJson(join(runDir, 'repos.json'), repos.sort((a, b) => b.stars - a.stars))
}

async function runIssues(args: ParsedArgs, runDir: string): Promise<void> {
  const options = fetchOptionsFor(args, true)
  const repos = readJson<RepoRecord[]>(join(runDir, 'repos.json'))
  const perRepo = getNumber(args, 'per-repo', 40, 100)
  const includeClosed = args.booleans.has('include-closed')
  const issues: IssueRecord[] = []
  const withDiscussions = !args.booleans.has('no-discussions')
  for (const repo of repos) {
    const name = assertRepoName(repo.fullName)
    issues.push(...(await searchIssues(name, perRepo, includeClosed, options)))
    if (withDiscussions) issues.push(...(await fetchDiscussions(name, perRepo, options)))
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
      hackerNewsStoriesByYear[year] = await countHackerNewsStories(term, year, options)
      reposCreatedByYear[year] = await countReposCreated(term, year, options)
    }
    terms.push({ term, hackerNewsStoriesByYear, reposCreatedByYear })
  }
  if (terms.length === 0) throw new Error('Give at least one --term.')

  const npm = getList(args, 'npm')
  const pypi = getList(args, 'pypi')
  const packages = []
  for (const name of npm) packages.push({ registry: 'npm', name, downloadsByMonth: await npmDownloadsByMonth(name, now, options) })
  for (const name of pypi) packages.push({ registry: 'pypi', name, downloadsByMonth: await pypiDownloadsByMonth(name, options) })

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
  for (const term of terms) results.push({ term, suggestions: await googleSuggestions(term, options) })
  writeJson(join(runDir, 'search.json'), {
    generatedAt: new Date().toISOString(),
    source: 'Google autocomplete (unofficial, no key): shows demand exists, not volume',
    results,
  })
}

function runRank(args: ParsedArgs, runDir: string): void {
  const excludePath = insideCwd(getString(args, 'exclude', join(runDir, 'excluded.json')))
  const excluded = existsSync(excludePath) ? readJson<Record<string, string>>(excludePath) : {}
  const issues = readJson<IssueRecord[]>(join(runDir, 'issues.json')).filter((issue) => !(issue.url in excluded))
  const clustersPath = insideCwd(getString(args, 'clusters', join(runDir, 'clusters.json')))
  const clusters = existsSync(clustersPath) ? readJson<Cluster[]>(clustersPath) : []
  if (clusters.length === 0) process.stderr.write('note: no clusters file; ranking issues individually\n')
  process.stderr.write(`ranking ${issues.length} items (${Object.keys(excluded).length} excluded)\n`)
  const ranked = rankClusters(issues, clusters, new Date())
  writeJson(join(runDir, 'ranked.json'), ranked)
  for (const cluster of ranked.slice(0, 10)) {
    process.stdout.write(`${cluster.rank}. [${cluster.score}] ${cluster.label} (${cluster.distinctRepos} repos, ${cluster.totals.plusOne} 👍)\n`)
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2))
  if (!args.command || args.booleans.has('help')) {
    process.stdout.write(`${USAGE}\n`)
    return
  }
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
