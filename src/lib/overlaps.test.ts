import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Entry } from '../types';
import { findOverlaps } from './overlaps.ts';

const entry = (id: number, date: string, startTime: string, endTime: string): Entry => ({
  id, date, startTime, endTime, description: `Task ${id}`, user: 'Me',
  client: 'Client', project: 1, projectName: 'Project', tag: '', hours: 1,
});
const saved = entry(1, '2026-11-02', '10:00', '12:00');

test('detects intersecting, identical and enclosing ranges, excluding self and adjacent tasks', () => {
  for (const [start, end] of [['9', '11'], ['11', '13'], ['10', '12'], ['9', '13'], ['10:30', '11']]) {
    assert.deepEqual(findOverlaps(entry(2, saved.date, start, end), [saved]), [saved]);
  }
  for (const [start, end] of [['8', '10'], ['12', '13'], ['10', '10']]) {
    assert.deepEqual(findOverlaps(entry(2, saved.date, start, end), [saved]), []);
  }
  assert.deepEqual(findOverlaps(saved, [saved]), []);
  assert.deepEqual(findOverlaps(entry(2, '2026-11-03', '10', '12'), [saved]), []);
});

test('detects overnight overlaps across dates in both directions', () => {
  const night = entry(2, '2026-11-01', '23:30', '01:00');
  const morning = entry(3, '2026-11-02', '00:30', '02:00');
  assert.deepEqual(findOverlaps(night, [morning]), [morning]);
  assert.deepEqual(findOverlaps(morning, [night]), [night]);
  assert.deepEqual(findOverlaps(entry(4, '2026-11-02', '1', '2'), [night]), []);
});

test('warns for a single endpoint inside a saved range and ignores missing or invalid ranges', () => {
  assert.deepEqual(findOverlaps(entry(2, saved.date, '11', ''), [saved]), [saved]);
  assert.deepEqual(findOverlaps(entry(2, saved.date, '', '11'), [saved]), [saved]);
  for (const [start, end] of [['', ''], ['25', ''], ['10', ''], ['', '12']]) {
    assert.deepEqual(findOverlaps(entry(2, saved.date, start, end), [saved]), []);
  }
  assert.deepEqual(findOverlaps(saved, [entry(2, saved.date, '11', '')]), []);
});
