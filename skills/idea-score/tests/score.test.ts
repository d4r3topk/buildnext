import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeScore, resolveWeights, type DimensionInput } from '../scripts/score.ts'

const all = (score: number, tag: 'E' | 'I' = 'E'): Record<string, DimensionInput> =>
  Object.fromEntries(['star_potential', 'pain', 'gap', 'marketability', 'buildability', 'scope', 'self_use', 'compounding', 'defensibility'].map((key) => [key, { score, tag }]))

test('default weights sum to 100 with a known background', () => {
  const weights = resolveWeights({ backgroundKnown: true })
  assert.equal(Math.round(Object.values(weights).reduce((sum, value) => sum + value, 0)), 100)
  assert.equal(weights.self_use, 8)
})

test('drops self-use and rescales when the background is unknown', () => {
  const weights = resolveWeights({ backgroundKnown: false })
  assert.equal(weights.self_use, undefined)
  assert.equal(Math.round(Object.values(weights).reduce((sum, value) => sum + value, 0)), 100)
})

test('adds a profile dimension and renormalizes', () => {
  const weights = resolveWeights({ backgroundKnown: true, weights: { monetization: 10 } })
  assert.ok((weights.monetization ?? 0) > 9)
  assert.equal(Math.round(Object.values(weights).reduce((sum, value) => sum + value, 0)), 100)
})

test('gives BUILD at 4/5 everywhere and PARK at 2/5', () => {
  assert.equal(computeScore({ dimensions: all(4), backgroundKnown: true }).total, 80)
  assert.equal(computeScore({ dimensions: all(4), backgroundKnown: true }).verdict, 'BUILD')
  assert.equal(computeScore({ dimensions: all(2), backgroundKnown: true }).verdict, 'PARK')
})

test('caps at VALIDATE when most evidence dimensions are inferred', () => {
  const result = computeScore({ dimensions: all(5, 'I'), backgroundKnown: true })
  assert.equal(result.verdict, 'VALIDATE')
  assert.equal(result.cappedByInference, true)
})

test('ignores judgment dimensions when applying the inference cap', () => {
  const dimensions = {
    ...all(4, 'I'),
    star_potential: { score: 4, tag: 'E' as const },
    pain: { score: 4, tag: 'E' as const },
    gap: { score: 4, tag: 'E' as const },
  }
  const result = computeScore({ dimensions, backgroundKnown: true })
  assert.equal(result.cappedByInference, false)
  assert.equal(result.verdict, 'BUILD')
})

test('rejects on a failed gate and flags borderline totals', () => {
  assert.equal(computeScore({ dimensions: all(5), backgroundKnown: true, gatesFailed: ['G1'] }).verdict, 'REJECT')
  const near = computeScore({ dimensions: all(4), backgroundKnown: true, threshold: 80.5 })
  assert.equal(near.borderline, true)
})

test('refuses missing or out-of-range scores', () => {
  assert.throws(() => computeScore({ dimensions: { pain: { score: 3, tag: 'E' } } }))
  assert.throws(() => computeScore({ dimensions: { ...all(3), pain: { score: 7, tag: 'E' } }, backgroundKnown: true }))
})
