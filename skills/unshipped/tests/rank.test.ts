import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rankClusters, scoreIssue, type IssueRecord } from '../scripts/lib/rank.ts'

const NOW = new Date('2026-12-01T00:00:00Z')

function issue(overrides: Partial<IssueRecord>): IssueRecord {
  return {
    repo: 'a/one',
    number: 1,
    url: 'https://github.com/a/one/issues/1',
    title: 'Add SSO',
    bodyExcerpt: '',
    labels: [],
    reactionsPlusOne: 0,
    reactionsTotal: 0,
    comments: 0,
    createdAt: '2026-11-01T00:00:00Z',
    state: 'open',
    ...overrides,
  }
}

test('scores an issue with every term in the breakdown', () => {
  const result = scoreIssue(issue({ reactionsPlusOne: 9, reactionsTotal: 12, comments: 4, createdAt: '2025-12-01T00:00:00Z' }), NOW)
  assert.equal(result.breakdown.plusOne, 6.91)
  assert.equal(result.breakdown.otherReactions, 1.39)
  assert.equal(result.breakdown.comments, 2.41)
  assert.equal(result.breakdown.age, 1)
  assert.equal(result.breakdown.declinedPenalty, 0)
  assert.equal(result.score, 11.71)
})

test('caps the age term at two years', () => {
  const result = scoreIssue(issue({ createdAt: '2018-01-01T00:00:00Z' }), NOW)
  assert.equal(result.breakdown.age, 2)
})

test('penalizes issues labeled as declined', () => {
  const result = scoreIssue(issue({ labels: ['WontFix'] }), NOW)
  assert.equal(result.breakdown.declinedPenalty, -3)
})

test('ranks a cross-repo cluster above a larger single-repo issue', () => {
  const shared = [
    issue({ repo: 'a/one', number: 1, url: 'u1', reactionsPlusOne: 10, reactionsTotal: 10 }),
    issue({ repo: 'b/two', number: 2, url: 'u2', reactionsPlusOne: 10, reactionsTotal: 10 }),
  ]
  const loner = issue({ repo: 'a/one', number: 3, url: 'u3', title: 'Dark mode', reactionsPlusOne: 60, reactionsTotal: 60 })
  const ranked = rankClusters([...shared, loner], [{ id: 'sso', label: 'SSO login', issueUrls: ['u1', 'u2'] }], NOW)
  assert.equal(ranked[0]?.id, 'sso')
  assert.equal(ranked[0]?.distinctRepos, 2)
  assert.equal(ranked[0]?.crossRepoMultiplier, 1.5)
  assert.equal(ranked[1]?.label, 'Dark mode')
  assert.deepEqual(ranked.map((cluster) => cluster.rank), [1, 2])
})

test('turns unclustered issues into singleton clusters and drops empty clusters', () => {
  const ranked = rankClusters([issue({ url: 'u1' })], [{ id: 'ghost', label: 'Nothing', issueUrls: ['missing'] }], NOW)
  assert.equal(ranked.length, 1)
  assert.equal(ranked[0]?.id, 'a/one#1')
})

test('gives the same order on repeated runs', () => {
  const issues = [issue({ url: 'u1', title: 'B' }), issue({ url: 'u2', title: 'A', number: 2 })]
  const first = rankClusters(issues, [], NOW).map((cluster) => cluster.label)
  const second = rankClusters([...issues].reverse(), [], NOW).map((cluster) => cluster.label)
  assert.deepEqual(first, second)
})
