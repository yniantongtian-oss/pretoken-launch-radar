import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSnapshot } from '../lib/model.ts';

function snapshot(as_of, slugs = ['alpha', 'beta']) {
  return JSON.stringify({
    as_of, source: 'fixture', floor_usd: 1, watchlist: [],
    protocols: slugs.map(slug => ({ slug, name: 'Shared name', tvl_usd: 42 })),
  });
}

test('accepts leap days and distinct protocols with matching display names', () => {
  const s = parseSnapshot(snapshot('2024-02-29'));
  assert.deepEqual(s.protocols.map(p => p.slug), ['alpha', 'beta']);
});

test('rejects dates that JavaScript silently rolls into another month', () => {
  for (const date of ['2025-02-29', '2026-11-31', '2026-13-01']) {
    assert.throws(() => parseSnapshot(snapshot(date)), /as_of/);
  }
});

test('rejects ambiguous identities before any model fitting', () => {
  for (const slugs of [['alpha', 'alpha'], [' '], [' beta']]) {
    assert.throws(() => parseSnapshot(snapshot('2026-01-01', slugs)), /slug/);
  }
});
