import test from 'node:test';
import assert from 'node:assert/strict';
import {searchCandidates} from '../dist/search.mjs';
import {makeSearchPlan, selectBlend} from '../dist/engine.mjs';

const track = (id, extra = {}) => ({id: String(id), uri: 'spotify:track:' + id,
  name: 'Song ' + id, artists: [{id: 'artist' + (Number(id) % 8)}], duration_ms: 200000, ...extra});
const options = {selectedGenres: ['salsa'], count: 50, artists: '', decade: '', clean: false};
test('refills beyond the first twenty results when deduplication leaves only 37 songs', async () => {
  const queries = makeSearchPlan(options)[0].queries;
  const calls = [];
  const {pools} = await searchCandidates(options, async (q, offset) => {
    const index = queries.indexOf(q);
    calls.push({q, offset});
    return {tracks: {items: Array.from({length: 10}, (_, i) => track(offset < 20 ? (index * 20 + offset + i) % 37 : 37 + index * 10 + i)), next: 'more'}};
  });
  assert(calls.some(call => call.offset >= 20));
  assert.equal(selectBlend(pools, options).length, 50);
  assert(calls.length <= 36);
});
test('three-style party expands the guide artists and keeps artist, era and clean filters', async () => {
  const settings = {...options, selectedGenres: ['salsa', 'bachata', 'reggaeton'], artists: 'Héctor Lavoe', primaryWeight: 50, decade: '1990-1999', clean: true};
  const plan = makeSearchPlan(settings);
  const initial = new Map(plan.flatMap((p, g) => p.queries.map(q => [q, g])));
  let extraQueries = 0;
  const {pools} = await searchCandidates(settings, async (q, offset) => {
    assert(q.endsWith(' year:1990-1999'));
    const known = initial.has(q);
    if (!known) extraQueries++;
    const base = known ? initial.get(q) * 100 : 1000 + extraQueries * 100;
    return {tracks: {items: Array.from({length: 10}, (_, i) => track(base + i, {explicit: i < 2})), next: 'more'}};
  });
  const result = selectBlend(pools, settings);
  assert(extraQueries > 0);
  assert.equal(result.length, 50);
  assert(result.every(t => !t.explicit));
  assert(result.every(t => settings.selectedGenres.includes(t._genre)));
  assert(plan[0].queries[0].includes('Héctor Lavoe'));
});
test('stops after the initial spread when enough unique songs exist', async () => {
  let calls = 0;
  const {pools, requests} = await searchCandidates(options, async () => ({tracks: {items: Array.from({length: 10}, (_, i) => track(calls * 10 + i)), next: (++calls, 'more')}}));
  assert.equal(requests, 12);
  assert.equal(selectBlend(pools, options).length, 50);
});
test('ends exhausted queries and does not loop over an empty catalogue', async () => {
  const {requests, pools, limited} = await searchCandidates(options, async () => ({tracks: {items: [], next: null}}));
  assert.equal(requests, 6);
  assert.equal(limited, false);
  assert.equal(selectBlend(pools, options).length, 0);
});
test('duplicate-heavy searches have a hard request budget and never pad the playlist', async () => {
  const {requests, pools, limited} = await searchCandidates(options, async () => ({tracks: {items: Array(10).fill(track(1)), next: 'more'}}));
  assert.equal(requests, 36);
  assert.equal(limited, true);
  assert.equal(selectBlend(pools, options).length, 1);
});
test('stops immediately on a Spotify error instead of retrying the remaining requests', async () => {
  let calls = 0;
  await assert.rejects(searchCandidates(options, async () => { calls++; throw Error('Spotify pidió una pausa'); }), /pausa/);
  assert.equal(calls, 1);
});
