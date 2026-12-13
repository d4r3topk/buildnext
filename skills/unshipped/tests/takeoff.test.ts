import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeTakeoff, starsByYear } from '../scripts/lib/takeoff.ts'

const week = (iso: string, total: number) => ({ week: Date.parse(iso) / 1000, total })

test('sums weekly stars by calendar year', () => {
  assert.deepEqual(starsByYear([week('2023-03-01', 5), week('2023-09-01', 5), week('2024-02-01', 2)]), { '2023': 10, '2024': 2 })
})

test('picks the year with the most stars and reports its share', () => {
  const result = computeTakeoff([week('2022-05-01', 10), week('2023-05-01', 70), week('2024-05-01', 20)])
  assert.equal(result.takeoffYear, 2023)
  assert.equal(result.takeoffShare, 0.7)
  assert.equal(result.confidence, 'high')
})

test('marks spread-out growth as low confidence', () => {
  const weeks = [2019, 2020, 2021, 2022, 2023, 2024].map((year) => week(`${year}-06-01`, 10))
  const result = computeTakeoff(weeks)
  assert.equal(result.takeoffYear, 2019)
  assert.equal(result.confidence, 'low')
})

test('returns null for a repo without stars', () => {
  assert.equal(computeTakeoff([]).takeoffYear, null)
})
