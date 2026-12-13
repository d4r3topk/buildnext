import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getList, getNumber, getString, parseArgs } from '../scripts/lib/args.ts'
import { nextLink } from '../scripts/lib/http.ts'

test('parses repeatable flags, booleans and the command', () => {
  const args = parseArgs(['repos', '--query', 'a b', '--query', 'c', '--history', '--limit', '5'])
  assert.equal(args.command, 'repos')
  assert.deepEqual(getList(args, 'query'), ['a b', 'c'])
  assert.equal(args.booleans.has('history'), true)
  assert.equal(getNumber(args, 'limit', 1), 5)
  assert.equal(getString(args, 'run', 'x'), 'x')
})

test('rejects negative or non-numeric numbers', () => {
  assert.throws(() => getNumber(parseArgs(['x', '--limit', '-2']), 'limit', 1))
  assert.throws(() => getNumber(parseArgs(['x', '--limit', 'ten']), 'limit', 1))
})

test('reads the next page from a Link header', () => {
  const link = '<https://api.github.com/r?page=2>; rel="next", <https://api.github.com/r?page=9>; rel="last"'
  assert.equal(nextLink(link), 'https://api.github.com/r?page=2')
  assert.equal(nextLink(null), undefined)
})
