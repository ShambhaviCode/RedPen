import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK, PEOPLE, TOPICS, FULL, ROUNDS, paper, score, remark, dress } from '../public/js/quiz.js';
import { MEDALS, earned, engraved, keepDay } from '../public/js/medals.js';
import { check } from '../public/js/check.js';

const topics = Object.keys(TOPICS);
test('everybody gets one question on each topic from their own life, and there are three more for everyone', () => {
  assert.deepEqual(Object.keys(BANK).filter((k) => k !== 'any').sort(), Object.keys(PEOPLE).sort());
  for (const who of Object.keys(PEOPLE)) assert.deepEqual(BANK[who].map((q) => q.t), topics, who);
  for (const t of topics) assert.ok(BANK.any.filter((q) => q.t === t).length >= 3, t);
  for (const q of Object.values(BANK).flat()) { assert.equal(new Set(q.a).size, 3, q.ask); assert.ok(q.why.length > 20 && !/\d/.test(q.ask + q.a + q.why), q.ask); }
});
test('a test has eight questions, two on each topic, and full marks are 16', () => {
  for (const who of [...Object.keys(PEOPLE), 'nobody']) {
    const list = paper(who);
    assert.equal(list.length, 8);
    for (const t of topics) assert.equal(list.filter((q) => q.t === t).length, 2);
    for (const q of list) assert.deepEqual(q.options.map((o) => o.points).sort(), [0, 1, 2]);
    assert.equal(new Set(list.map((q) => q.ask)).size, 8);
  }
  const all = score(paper('job').map((q) => ({ t: q.t, points: 2 })));
  assert.deepEqual([all.total, all.weakest], [FULL, null]);
});
test('the weakest topic is the one to work on, and every score has a remark', () => {
  const s = score([{ t: 'spend', points: 2 }, { t: 'save', points: 1 }, { t: 'borrow', points: 0 }, { t: 'safe', points: 2 }]);
  assert.deepEqual([s.total, s.weakest, s.by.borrow], [5, 'borrow', 0]);
  for (let n = 0; n <= FULL; n++) assert.ok(remark(n));
});
test('a situation written for a job gets the fixed answers, and a plain one fills every gap', () => {
  const own = dress({ safe: 'a caller says he is from the hospital payroll and wants the code on your phone' });
  assert.deepEqual(own.map((o) => [o.t, Boolean(o.written)]), [['spend', false], ['save', false], ['borrow', false], ['safe', true]]);
  assert.equal(own[3].ask, 'A caller says he is from the hospital payroll and wants the code on your phone.');
  assert.match(own[3].a[0], /^Hang up/);
  assert.deepEqual(paper('job', own).slice(0, 4).map((o) => o.ask), own.map((o) => o.ask));
  assert.equal(dress({ safe: 'Someone calls you and asks for the code on your code on your phone.' })[3].ask, 'Someone calls you and asks for the code on your phone.');
});
test('a situation with a number, a link, a question, nobody in it or another topic is replaced', () => {
  const kept = (raw) => dress(raw).filter((o) => o.written).length;
  assert.equal(kept({ spend: 'You see a new stethoscope in the hospital shop, on offer today.' }), 1);
  for (const bad of ['You see a stethoscope on offer for ₹500 today.', 'You save 20 percent on this offer.', 'You see an offer on https://shop.example today.', 'You see a stethoscope on offer. Do you buy it?', 'A stethoscope is on offer in the shop.', 'You buy.', '', null, `You see an offer on ${'x'.repeat(200)}`]) assert.equal(kept({ spend: bad }), 0, String(bad));
  assert.equal(kept({ save: 'Your teacher gives you extra marks for your project.' }), 0);
  assert.equal(dress(null).length, 4);
});
test('every bill in the game has two or three things wrong, found by the same check as a real bill', () => {
  const kinds = new Set();
  for (const { id, bill, wanted } of ROUNDS) {
    const wrong = check(bill).flags.filter((f) => f.amount > 0 && !f.fine);
    assert.ok(wanted && wrong.length >= 2 && wrong.length <= 3, id);
    wrong.forEach((f) => kinds.add(f.kind));
  }
  assert.ok(kinds.size >= 7, [...kinds].join());
});
test('badges come from things you did, and nothing else', () => {
  assert.deepEqual(earned({ checked: 0, saved: 0, skipped: 0, cut: 0, best: 0, kept: 0 }), []);
  assert.deepEqual(earned({ checked: 2, saved: 0, skipped: 1, cut: 0, best: 13, kept: 6, pledged: true }), ['first', 'wait', 'pledge']);
  assert.equal(earned({ checked: 1, saved: 1, planned: true, skipped: 1, limit: true, cut: 1, won: true, perfect: true, best: 14, safe: true, pledged: true, kept: 7 }).length, MEDALS.length);
  assert.equal(new Set(MEDALS.map((m) => engraved(m).match(/class="lines" d="([^"]+)/)[1])).size, MEDALS.length);
});
test('a day counts once, however often you tap it', () => {
  assert.deepEqual(keepDay(keepDay(['2026-12-26'], '2026-12-27'), '2026-12-27'), ['2026-12-26', '2026-12-27']);
  assert.deepEqual(keepDay(null, 'nonsense'), []);
});
