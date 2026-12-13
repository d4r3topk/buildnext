import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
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
  return JSON.parse(readFileSync(path, 'utf8')) as JsonResponse
}

function waitMsFor(response: Response, attempt: number): number {
  const retryAfter = Number(response.headers.get('retry-after'))
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, MAX_WAIT_MS)
  const reset = Number(response.headers.get('x-ratelimit-reset'))
  if (response.headers.get('x-ratelimit-remaining') === '0' && Number.isFinite(reset)) {
    return Math.min(Math.max(reset * 1000 - Date.now(), 1000), MAX_WAIT_MS)
  }
  // Exponential backoff so transient errors and secondary rate limits can clear.
  return Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_WAIT_MS)
}

function isRetryable(status: number): boolean {
  return status === 403 || status === 429 || status >= 500
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** GET a JSON URL with a 24h file cache and retry on rate limits / server errors. */
export async function fetchJson(url: string, options: FetchOptions): Promise<JsonResponse> {
  const cachePath = cachePathFor(options.cacheDir, options.postBody ? `${url}\n${options.postBody}` : url)
  if (!options.refresh) {
    const cached = readCache(cachePath)
    if (cached) return cached
  }

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, {
      method: options.postBody ? 'POST' : 'GET',
      headers: options.postBody ? { ...options.headers, 'Content-Type': 'application/json' } : options.headers,
      body: options.postBody,
    })
    if (response.ok) {
      const result: JsonResponse = { body: await response.json(), link: response.headers.get('link') }
      mkdirSync(options.cacheDir, { recursive: true })
      writeFileSync(cachePath, JSON.stringify(result))
      return result
    }
    if (!isRetryable(response.status) || attempt === MAX_RETRIES) {
      throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`)
    }
    await sleep(waitMsFor(response, attempt))
  }
  throw new Error(`Exhausted retries for ${url}`)
}
