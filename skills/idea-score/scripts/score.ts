#!/usr/bin/env node
// idea-score math: weighted total, weight renormalization and verdict.
// The agent does the judgment (0-5 scores, tags, reasons); this file does the arithmetic.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const DEFAULT_WEIGHTS: Readonly<Record<string, number>> = {
  star_potential: 16,
  pain: 16,
  gap: 14,
  marketability: 12,
  buildability: 12,
  scope: 10,
  self_use: 8,
  compounding: 7,
  defensibility: 5,
}

export const DEFAULT_THRESHOLD = 75

/**
 * Dimensions judged from the idea's own definition and the builder's plan.
 * They are never backed by fetched evidence, so they do not count toward the
 * "mostly inferred" cap. All other dimensions (including profile-added ones)
 * should be backed by fetched data.
 */
export const JUDGMENT_DIMENSIONS: ReadonlySet<string> = new Set(['buildability', 'scope', 'self_use', 'compounding', 'defensibility'])
const VALIDATE_FLOOR = 60
const BORDERLINE_MARGIN = 1

export interface DimensionInput {
  score: number
  tag: 'E' | 'I'
}

export interface ScoreInput {
  dimensions: Readonly<Record<string, DimensionInput>>
  /** Profile overrides and additions; set a weight to 0 to drop a dimension. */
  weights?: Readonly<Record<string, number>>
  threshold?: number
  /** Self-use is only scored when the builder's background is known. */
  backgroundKnown?: boolean
  gatesFailed?: readonly string[]
}

export interface ScoreResult {
  total: number
  verdict: 'BUILD' | 'VALIDATE' | 'PARK' | 'REJECT'
  borderline: boolean
  cappedByInference: boolean
  weightsUsed: Record<string, number>
  points: Record<string, number>
  missing: string[]
}

const round1 = (value: number): number => Math.round(value * 10) / 10

/** Merges profile weights, drops self-use without a background, and rescales to sum 100. */
export function resolveWeights(input: Pick<ScoreInput, 'weights' | 'backgroundKnown'>): Record<string, number> {
  const merged: Record<string, number> = { ...DEFAULT_WEIGHTS, ...input.weights }
  const active = Object.entries(merged).filter(([key, weight]) => weight > 0 && (key !== 'self_use' || input.backgroundKnown === true))
  const sum = active.reduce((total, [, weight]) => total + weight, 0)
  if (sum === 0) throw new Error('All weights are zero.')
  return Object.fromEntries(active.map(([key, weight]) => [key, round1((weight / sum) * 100)]))
}

export function computeScore(input: ScoreInput): ScoreResult {
  const weightsUsed = resolveWeights(input)
  const missing = Object.keys(weightsUsed).filter((key) => input.dimensions[key] === undefined)
  if (missing.length > 0) throw new Error(`Missing scores for: ${missing.join(', ')}`)

  const points: Record<string, number> = {}
  for (const [key, weight] of Object.entries(weightsUsed)) {
    const dimension = input.dimensions[key]
    if (!dimension || !Number.isInteger(dimension.score) || dimension.score < 0 || dimension.score > 5) {
      throw new Error(`Score for ${key} must be a whole number 0-5`)
    }
    points[key] = round1((dimension.score / 5) * weight)
  }
  const total = round1(Object.values(points).reduce((sum, value) => sum + value, 0))
  const threshold = input.threshold ?? DEFAULT_THRESHOLD
  const evidenceKeys = Object.keys(weightsUsed).filter((key) => !JUDGMENT_DIMENSIONS.has(key))
  const inferred = evidenceKeys.filter((key) => input.dimensions[key]?.tag === 'I').length
  const cappedByInference = inferred > evidenceKeys.length / 2

  let verdict: ScoreResult['verdict'] = total >= threshold ? 'BUILD' : total >= VALIDATE_FLOOR ? 'VALIDATE' : 'PARK'
  if (verdict === 'BUILD' && cappedByInference) verdict = 'VALIDATE'
  if ((input.gatesFailed ?? []).length > 0) verdict = 'REJECT'
  const borderline = [threshold, VALIDATE_FLOOR].some((edge) => Math.abs(total - edge) <= BORDERLINE_MARGIN)

  return { total, verdict, borderline, cappedByInference, weightsUsed, points, missing }
}

function main(): void {
  const path = process.argv[2]
  if (!path || path === '--help') {
    process.stdout.write('Usage: node score.ts <scores.json>\n  {"dimensions": {"pain": {"score": 4, "tag": "E"}, ...}, "weights": {...}, "threshold": 75, "backgroundKnown": true, "gatesFailed": []}\n')
    return
  }
  const input = JSON.parse(readFileSync(path, 'utf8')) as ScoreInput
  process.stdout.write(`${JSON.stringify(computeScore(input), null, 2)}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main()
  } catch (error) {
    process.stderr.write(`error: ${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
