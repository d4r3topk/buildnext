import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertKnownFlags, assertRepoName, getList, getNumber, getString, parseArgs } from '../scripts/lib/args.ts'
import { isGithubApiUrl, nextLink } from '../scripts/lib/http.ts'

test('parses repeatable flags, booleans and the command', () => {
  const args = parseArgs(['repos', '--query', 'a b', '--query', 'c', '--history', '--limit', '5'], new Set(['history']))
  assert.equal(args.command, 'repos')
  assert.deepEqual(getList(args, 'query'), ['a b', 'c'])
  assert.equal(args.booleans.has('history'), true)
  assert.equal(getNumber(args, 'limit', 1, 100), 5)
  assert.equal(getString(args, 'run', 'x'), 'x')
})

test('rejects negative, non-numeric, fractional and too-large numbers', () => {
  assert.throws(() => getNumber(parseArgs(['x', '--limit', '-2']), 'limit', 1, 100))
  assert.throws(() => getNumber(parseArgs(['x', '--limit', 'ten']), 'limit', 1, 100))
  assert.throws(() => getNumber(parseArgs(['x', '--limit', '1.5']), 'limit', 1, 100))
  assert.throws(() => getNumber(parseArgs(['x', '--years', '1e9']), 'years', 1, 20))
})

test('accepts owner/name repos and rejects anything that could reach other API paths', () => {
  assert.equal(assertRepoName('umami-software/umami'), 'umami-software/umami')
  for (const bad of ['../user', 'a/..', 'a/b/c', 'a/b+OR+x', 'a/b&per_page=1', 'a']) {
    assert.throws(() => assertRepoName(bad), bad)
  }
})

test('recognizes only https api.github.com URLs as GitHub API', () => {
  assert.equal(isGithubApiUrl('https://api.github.com/repos/a/b'), true)
  assert.equal(isGithubApiUrl('https://api.github.com.evil.example/x'), false)
  assert.equal(isGithubApiUrl('http://api.github.com/x'), false)
  assert.equal(isGithubApiUrl('https://hn.algolia.com/api/v1/search'), false)
})

test('reads the next page from a Link header', () => {
  const link = '<https://api.github.com/r?page=2>; rel="next", <https://api.github.com/r?page=9>; rel="last"'
  assert.equal(nextLink(link), 'https://api.github.com/r?page=2')
  assert.equal(nextLink(null), undefined)
})

test('supports --key=value and keeps boolean flags from swallowing values', () => {
  const args = parseArgs(['repos', '--limit=7', '--history', '--query', 'x'], new Set(['history']))
  assert.equal(getNumber(args, 'limit', 1, 100), 7)
  assert.equal(args.booleans.has('history'), true)
  assert.deepEqual(getList(args, 'query'), ['x'])
})

test('fails loudly on a missing value, a stray argument or an unknown flag', () => {
  assert.throws(() => parseArgs(['repos', '--run']))
  assert.throws(() => parseArgs(['repos', '--history', 'true'], new Set(['history'])))
  assert.throws(() => assertKnownFlags(parseArgs(['repos', '--min-star', '5']), new Set(['min-stars'])))
})
