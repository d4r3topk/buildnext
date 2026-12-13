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

export function getNumber(args: ParsedArgs, key: string, fallback: number): number {
  const raw = args.flags.get(key)?.at(-1)
  if (raw === undefined) return fallback
  const value = Number(raw)
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`--${key} must be a non-negative number, got "${raw}"`)
  }
  return value
}
