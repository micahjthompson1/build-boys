const test = require('node:test'), assert = require('node:assert');
const C = require('../js/content.js'), P = require('../js/progress.js');

test('artwork is well formed and stays on the sheet', () => {
  assert.equal(new Set(C.all.map(x => x.id)).size, C.all.length);
  for (const item of C.all) {
    assert.ok(item.steps.length >= 4, item.id);
    for (const step of item.steps) {
      assert.ok(C.linesOf(step).length, `${item.id}: a step with nothing to draw`);
      for (const p of step.slice(1).map(C.parse)) {
        assert.match(p.d, /^M[-\d. MLQCZ]+$/, item.id);
        const nums = p.d.match(/-?[\d.]+/g).map(Number);
        assert.ok(nums.length % 2 === 0 && nums.every(v => v >= 0 && v <= 400), `${item.id}: ${p.d}`);
        if (p.fill) assert.match(p.fill, /^#[0-9a-f]{3,6}$/);
      }
    }
  }
});

test('search understands questions, other names and typos', () => {
  const first = q => C.search(q)[0]?.id;
  assert.equal(first('how to draw a cat'), 'cat');
  assert.equal(first('puppy'), 'dog');
  assert.equal(first('How do I draw a RABBIT?'), 'bunny');
  assert.equal(first('draggon'), 'dragon');
  assert.equal(first('unicron'), 'unicorn');
  assert.equal(first('dogs'), 'dog');
  assert.equal(first('snowman'), 'circles');
  assert.deepEqual(C.search('helicopter'), []);
  assert.equal(C.search('').length, C.episodes.length);
  assert.ok(C.search('', 'Food').every(x => x.cat === 'Food'));
});

test('levels, rewards and practice', () => {
  const s = P.fresh(), cat = C.byId('cat');
  const r = P.finish(s, cat, 3, '2026-01-31');
  assert.equal(r.levelUp.n, 2);
  assert.equal(s.coins, 20 + 15 + 10 + 30);
  const again = P.finish(s, cat, 2, '2026-01-31');
  assert.equal(again.coins, 5);
  assert.equal(s.stars.cat, 3, 'a worse try never loses stars');
});

test('streak counts days in a row and resets after a gap', () => {
  const s = P.fresh(), cat = C.byId('cat');
  P.finish(s, cat, 1, '2026-02-28'); P.finish(s, cat, 1, '2026-03-01');
  assert.equal(s.streak, 2);
  assert.equal(P.streak(s, '2026-03-02'), 2);
  assert.equal(P.streak(s, '2026-03-03'), 0);
  P.finish(s, cat, 1, '2026-03-05');
  assert.equal(s.streak, 1);
});

test('unlocking costs coins once and never goes negative', () => {
  const s = P.fresh(), dog = C.byId('dog');
  assert.equal(P.unlock(s, dog), false);
  s.coins = dog.price + 5;
  assert.equal(P.unlock(s, dog), true);
  assert.equal(P.unlock(s, dog), false);
  assert.equal(s.coins, 5);
  assert.ok(P.isOpen(s, dog, C.lessons));
});

test('lessons open in order', () => {
  const s = P.fresh();
  assert.ok(P.isOpen(s, C.lessons[0], C.lessons));
  assert.ok(!P.isOpen(s, C.lessons[1], C.lessons));
  P.finish(s, C.lessons[0], 1, '2026-01-01');
  assert.ok(P.isOpen(s, C.lessons[1], C.lessons));
});

test('a one-star beginner can unlock everything in one day with little repeating', () => {
  const s = P.fresh(); let repeats = 0;
  const day = '2026-01-01';
  [...C.lessons, ...C.episodes.filter(x => !x.price)].forEach(x => P.finish(s, x, 1, day));
  for (const x of C.episodes.filter(x => x.price)) {
    while (!P.unlock(s, x)) { P.finish(s, C.byId('cat'), 1, day); repeats++; }
    P.finish(s, x, 1, day);
  }
  assert.ok(repeats <= 40, `needed ${repeats} repeats`);
});

test('damaged saves fall back to defaults', () => {
  assert.deepEqual(P.restore('junk'), P.fresh());
  const s = P.restore({ coins: 'lots', xp: 50, stars: [], book: {} });
  assert.equal(s.xp, 50); assert.equal(s.coins, 0); assert.deepEqual(s.book, []); assert.deepEqual(s.stars, {});
});

test('profiles: old saves become the first person, bad data is dropped', () => {
  assert.deepEqual(P.people(null), { list: [{ id: 'first', name: 'Me', face: 'cat' }], now: 'first' });
  const f = P.people({ list: [{ id: 'a', name: 'Sam', face: 'zebra' }, 7, { name: 'x' }], now: 'gone' });
  assert.deepEqual(f, { list: [{ id: 'a', name: 'Sam', face: 'cat' }], now: 'a' });
  assert.ok(P.FACES.every(C.byId));
  assert.equal(P.cleanName('  Big   Sam ', f.list).name, 'Big Sam');
  assert.ok(P.cleanName('sam', f.list).error);
  assert.equal(P.cleanName('Sam', f.list, 'a').name, 'Sam');
  assert.ok(P.cleanName('  ', f.list).error);
});

test('feedback replies are checked, and tracing feedback names the weak step', () => {
  assert.equal(P.readFeedback(null), null);
  assert.equal(P.readFeedback({ drawing: 'yes', good: 'x' }), null);
  const r = P.readFeedback({ drawing: true, stars: 99, good: ' Nice ', improve: 5 });
  assert.deepEqual(r, { drawing: true, stars: 3, good: 'Nice', improve: '', tip: '' });
  assert.equal(P.readFeedback({ drawing: true, stars: 'lots', good: 'x' }).stars, 1);
  assert.match(P.review([{ text: 'Head', cover: 1 }, { text: 'Tail', cover: .2 }], .9).improve, /Tail/);
  assert.match(P.review([{ text: 'Head', cover: 1 }], .9).improve, /Nothing was missed/);
});
