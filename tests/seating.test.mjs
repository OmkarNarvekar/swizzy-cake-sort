import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seat, inARow } from '../src/view/seating.js';

const oneGroup = (seats) => seats.filter((s) => !seats.includes((s + 5) % 6)).length <= 1;

test('arrivals sit next to their match and leave it where it is', () => {
  const r = seat([1], [0], 2, 3);
  assert.deepEqual(r.mates, [0]);
  assert.deepEqual([...r.arrive].sort(), [4, 5]);
});

test('a match boxed in by others hops out to join the arrivals', () => {
  const r = seat([0, 2], [1], 2, 4);
  assert.deepEqual([...r.arrive, ...r.mates].sort(), [3, 4, 5]);
});

test('an empty plate offers the seats facing the arrivals', () => {
  assert.deepEqual(seat([], [], 1, 4.2).arrive, [4]);
});

test('seats read in order round the plate, across the join', () => {
  assert.deepEqual(inARow([0, 1, 5]), [5, 0, 1]);
  assert.deepEqual(inARow([0, 1, 2, 3, 4, 5]), [0, 1, 2, 3, 4, 5]);
});

test('every possible plate: no clashes, others untouched, grouped whenever they fit', () => {
  for (let mask = 0; mask < 3 ** 6; mask++) {
    const others = [], mates = [];
    for (let i = 0, m = mask; i < 6; i++, m = Math.floor(m / 3)) { if (m % 3 === 1) others.push(i); if (m % 3 === 2) mates.push(i); }
    for (let count = 1; count <= 6 - others.length - mates.length; count++) {
      for (const toward of [0, 1.5, 4]) {
        const r = seat(others, mates, count, toward);
        const all = [...others, ...r.mates, ...r.arrive];
        assert.equal(r.arrive.length, count);
        assert.equal(r.mates.length, mates.length);
        assert.equal(new Set(all).size, all.length, 'two slices in one seat');
        assert.ok(all.every((s) => Number.isInteger(s) && s >= 0 && s < 6));
        const group = [...r.mates, ...r.arrive];
        const fits = [0, 1, 2, 3, 4, 5].some((s) => group.every((_, i) => !others.includes((s + i) % 6)));
        if (fits) assert.ok(oneGroup(group), JSON.stringify({ others, mates, count, r }));
        else assert.deepEqual(r.mates, mates);
      }
    }
  }
});
