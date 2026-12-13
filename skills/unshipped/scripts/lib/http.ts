import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const MAX_RETRIES = 4
const BASE_BACKOFF_MS = 2000
const MAX_WAIT_MS = 65_000

export interface FetchOptions {
  cacheDir: string
  refresh: boolean
  headers?: Readonly<Record<string, string>>
  /** JSON body; switches the request to POST and becomes part of the cache key. */
  postBody?: string
}

export interface JsonResponse {
  body: unknown
  link: string | null
}

/** GITHUB_TOKEN / GH_TOKEN first, then the GitHub CLI. Never logged or cached. */
export function resolveGithubToken(): string | undefined {
  const fromEnv = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN
  if (fromEnv) return fromEnv
  try {
    const token = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return token || undefined
  } catch {
    return undefined
  }
}

export function githubHeaders(token: string | undefined): Record<string, string> {
  const base = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'buildnext-unshipped',
  }
  return token ? { ...base, Authorization: `Bearer ${token}` } : base
}

export function nextLink(link: string | null): string | undefined {
  if (!link) return undefined
  const match = /<([^>]+)>;\s*rel="next"/.exec(link)
  return match?.[1]
}

function cachePathFor(cacheDir: string, url: string): string {
  const key = createHash('sha256').update(url).digest('hex').slice(0, 32)
  return join(cacheDir, `${key}.json`)
}

function readCache(path: string): JsonResponse | undefined {
  if (!existsSync(path)) return undefined
  if (Date.now() - statSync(path).mtimeMs > CACHE_TTL_MS) return undefined
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as JsonResponse
  } catch {
    return undefined // A corrupt entry is a cache miss.
  }
}

function writeCache(cacheDir: string, path: string, result: JsonResponse): void {
  // Private to the user (may hold private-repo issue text) and atomic via rename.
  mkdirSync(cacheDir, { recursive: true, mode: 0o700 })
  const temporary = `${path}.${process.pid}.tmp`
  writeFileSync(temporary, JSON.stringify(result), { mode: 0o600 })
  renameSync(temporary, path)
}

const GITHUB_API_HOST = 'api.github.com'

export function isGithubApiUrl(url: string): boolean {
  const parsed = new URL(url)
  return parsed.protocol === 'https:' && parsed.hostname === GITHUB_API_HOST
}

/** The token is only ever sent to the GitHub API, whatever headers a caller passes. */
function headersFor(url: string, headers: Readonly<Record<string, string>> | undefined): Record<string, string> {
  const base = { ...headers }
  if (isGithubApiUrl(url)) return base
  const { Authorization: _dropped, ...rest } = base
  return rest
}

const REQUEST_TIMEOUT_MS = 30_000

/** Ms to wait before retrying, or undefined when the response should not be retried. */
function retryDelayMs(response: Response, attempt: number): number | undefined {
  const retryAfter = Number(response.headers.get('retry-after'))
  const rateLimited = response.headers.get('x-ratelimit-remaining') === '0'
  if (response.status === 403 && !rateLimited && !(retryAfter > 0)) return undefined // permissions, not a limit
  if (response.status !== 403 && response.status !== 429 && response.status < 500) return undefined
  if (retryAfter > 0) return Math.min(retryAfter * 1000, MAX_WAIT_MS)
  const reset = Number(response.headers.get('x-ratelimit-reset'))
  if (rateLimited && Number.isFinite(reset)) {
    const untilReset = reset * 1000 - Date.now()
    if (untilReset > MAX_WAIT_MS) {
      throw new Error(`Rate limited until ${new Date(reset * 1000).toISOString()}. Set GITHUB_TOKEN or run \`gh auth login\` for higher limits.`)
    }
    return Math.max(untilReset, 1000)
  }
  // Exponential backoff so transient errors and secondary rate limits can clear.
  return Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_WAIT_MS)
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** GraphQL errors and incomplete searches arrive as HTTP 200; never cache them. */
export function isCacheable(body: unknown): boolean {
  if (typeof body !== 'object' || body === null) return true
  const record = body as Record<string, unknown>
  const hasErrors = Array.isArray(record.errors) && record.errors.length > 0
  return !hasErrors && record.incomplete_results !== true
}

/** GET a JSON URL with a 24h file cache and retry on rate limits / server errors. */
export async function fetchJson(url: string, options: FetchOptions): Promise<JsonResponse> {
  const cachePath = cachePathFor(options.cacheDir, options.postBody ? `${url}\n${options.postBody}` : url)
  if (!options.refresh) {
    const cached = readCache(cachePath)
    if (cached) return cached
  }

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    let response: Response
    try {
      response = await fetch(url, {
        method: options.postBody ? 'POST' : 'GET',
        headers: options.postBody
          ? { ...headersFor(url, options.headers), 'Content-Type': 'application/json' }
          : headersFor(url, options.headers),
        body: options.postBody,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
    } catch (error) {
      // Network failure or timeout: retry with backoff, keep the URL in the final error.
      if (attempt === MAX_RETRIES) throw new Error(`Network error for ${url}: ${error instanceof Error ? error.message : String(error)}`)
      await sleep(Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_WAIT_MS))
      continue
    }
    if (response.ok) {
      const result: JsonResponse = { body: await response.json(), link: response.headers.get('link') }
      if (isCacheable(result.body)) writeCache(options.cacheDir, cachePath, result)
      return result
    }
    const delay = attempt === MAX_RETRIES ? undefined : retryDelayMs(response, attempt)
    await response.body?.cancel()
    if (delay === undefined) throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`)
    await sleep(delay)
  }
  throw new Error(`Exhausted retries for ${url}`)
}
