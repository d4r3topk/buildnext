export interface ParsedArgs {
  command: string | undefined
  flags: ReadonlyMap<string, readonly string[]>
  booleans: ReadonlySet<string>
}

/**
 * Parses `cmd --key value --key value2 --flag` into a command, repeatable
 * string flags and boolean switches. A flag followed by another flag (or
 * nothing) is treated as a boolean.
 */
export function parseArgs(argv: readonly string[]): ParsedArgs {
  const [command, ...rest] = argv
  const flags = new Map<string, string[]>()
  const booleans = new Set<string>()

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index]
    if (token === undefined || !token.startsWith('--')) continue
    const key = token.slice(2)
    const next = rest[index + 1]
    if (next === undefined || next.startsWith('--')) {
      booleans.add(key)
      continue
    }
    flags.set(key, [...(flags.get(key) ?? []), next])
    index += 1
  }

  return { command: command?.startsWith('--') ? undefined : command, flags, booleans }
}

export function getString(args: ParsedArgs, key: string, fallback: string): string {
  return args.flags.get(key)?.at(-1) ?? fallback
}

export function getList(args: ParsedArgs, key: string): readonly string[] {
  return args.flags.get(key) ?? []
}

export function getNumber(args: ParsedArgs, key: string, fallback: number, max: number): number {
  const raw = args.flags.get(key)?.at(-1)
  if (raw === undefined) return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new Error(`--${key} must be a whole number from 0 to ${max}, got "${raw}"`)
  }
  return value
}

const REPO_PATTERN = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/

/** Accepts only GitHub `owner/name` identifiers, so input can't reach other API paths. */
export function assertRepoName(value: string): string {
  const isDotSegment = value.split('/').some((part) => part === '.' || part === '..')
  if (!REPO_PATTERN.test(value) || isDotSegment) throw new Error(`Not a GitHub owner/name: "${value}"`)
  return value
}
