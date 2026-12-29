import test from 'node:test';
import assert from 'node:assert/strict';
import { Tribe, HELD_OUT, grammar, word } from '../src/lang.js';

test('at birth the bots do not understand each other', () => {
  assert.ok(new Tribe(1).exam() < 0.2);
});
test('a shared language appears, and it names things never practised', () => {
  const t = new Tribe(7); t.run(60000);
  assert.ok(t.exam() > 0.98);
  assert.ok(t.exam(HELD_OUT) > 0.9);
  const g = grammar(t.dictionary());
  assert.notEqual(g[0].names, g[1].names);
  assert.ok(g[0].score > 0.9 && g[1].score > 0.9);
});
test('held-out meanings are never used in training', () => {
  const t = new Tribe(1);
  assert.equal(t.train.length, 20);
  for (const [f, p] of HELD_OUT) assert.ok(!t.train.some(([a, b]) => a === f && b === p));
});
test('a newborn learns the tribe language', () => {
  const t = new Tribe(7); t.run(60000); t.birth(); t.run(10000);
  assert.ok(t.exam() > 0.98);
});
test('same seed, same language; another seed, another language', () => {
  const say = s => { const t = new Tribe(s); t.run(50000); return t.dictionary().map(d => word(d.msg)).join(); };
  assert.equal(say(3), say(3));
  assert.notEqual(say(3), say(4));
});
