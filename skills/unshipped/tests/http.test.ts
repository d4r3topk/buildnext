import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isCacheable } from '../scripts/lib/http.ts'

test('does not cache GraphQL errors or incomplete searches', () => {
  assert.equal(isCacheable({ data: null, errors: [{ message: 'RATE_LIMITED' }] }), false)
  assert.equal(isCacheable({ total_count: 3, incomplete_results: true, items: [] }), false)
})

test('caches normal responses', () => {
  assert.equal(isCacheable({ total_count: 3, incomplete_results: false, items: [] }), true)
  assert.equal(isCacheable([{ week: 1, total: 2 }]), true)
  assert.equal(isCacheable({ data: { repository: null }, errors: [] }), true)
})
