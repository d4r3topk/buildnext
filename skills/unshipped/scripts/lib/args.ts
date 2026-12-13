export interface ParsedArgs {
  command: string | undefined
  flags: ReadonlyMap<string, readonly string[]>
  booleans: ReadonlySet<string>
}

/**
 * Parses `cmd --key value --key=value --switch`. Keys in `booleanKeys` never
 * take a value; every other key requires one. Repeated keys collect values.
 */
export function parseArgs(argv: readonly string[], booleanKeys: ReadonlySet<string> = new Set()): ParsedArgs {
  const [first, ...rest] = argv
  const command = first?.startsWith('--') ? undefined : first
  const tokens = command === undefined ? argv : rest
  const flags = new Map<string, string[]>()
  const booleans = new Set<string>()

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token === undefined) continue
    if (!token.startsWith('--')) throw new Error(`Unexpected argument "${token}"`)
    const [key = '', inlineValue] = token.slice(2).split(/=(.*)/s)
    if (booleanKeys.has(key)) {
      booleans.add(key)
      continue
    }
    const value = inlineValue ?? tokens[index + 1]
    if (value === undefined || (inlineValue === undefined && value.startsWith('--'))) {
      throw new Error(`--${key} needs a value`)
    }
    if (inlineValue === undefined) index += 1
    flags.set(key, [...(flags.get(key) ?? []), value])
  }

  return { command, flags, booleans }
}

/** Throws on any flag not in `allowed`, so typos fail loudly instead of being ignored. */
export function assertKnownFlags(args: ParsedArgs, allowed: ReadonlySet<string>): void {
  const unknown = [...args.flags.keys(), ...args.booleans].filter((key) => !allowed.has(key))
  if (unknown.length > 0) throw new Error(`Unknown flag(s): ${unknown.map((key) => `--${key}`).join(', ')}`)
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
