/* Coins, XP, levels, stars and unlocking. No page code in here, so it can be tested in Node. */
const Progress = (() => {
  const RANKS = ['Scribbler', 'Doodler', 'Sketcher', 'Line tamer', 'Shape builder', 'Colour mixer', 'Illustrator', 'Storyteller', 'Studio artist', 'Master artist'];
  const LEVEL_BONUS = 30, DAILY_BONUS = 10;

  const fresh = () => ({ v: 1, xp: 0, coins: 0, stars: {}, unlocked: [], streak: 0, lastDay: '', book: [], draft: null, voice: false, paper: false });
  const restore = saved => {
    const s = fresh();
    if (!saved || typeof saved !== 'object') return s;
    for (const k in s) if (saved[k] != null && typeof saved[k] === (s[k] === null ? 'object' : typeof s[k]) && Array.isArray(saved[k]) === Array.isArray(s[k])) s[k] = saved[k];
    return s;
  };

  // Level 2 takes 60 XP, and each level after that takes 30 more than the last.
  const level = xp => {
    let n = 1, need = 60;
    while (xp >= need) { xp -= need; n++; need += 30; }
    return { n, into: xp, need, rank: RANKS[Math.min(n, RANKS.length) - 1] };
  };

  const isOpen = (s, item, lessons) => {
    if (item.kind === 'lesson') { const i = lessons.indexOf(item); return i === 0 || !!s.stars[lessons[i - 1].id]; }
    return !item.price || s.unlocked.includes(item.id);
  };
  const unlock = (s, item) => {
    if (!item.price || s.unlocked.includes(item.id) || s.coins < item.price) return false;
    s.coins -= item.price;
    s.unlocked.push(item.id);
    return true;
  };

  const dayBefore = day => {
    const [y, m, d] = day.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d - 1));
    return t.toISOString().slice(0, 10);
  };
  // The streak to show: a missed day means it is over.
  const streak = (s, today) => s.lastDay === today || s.lastDay === dayBefore(today) ? s.streak : 0;

  // Pay out for a finished drawing. Returns what was earned, line by line.
  const finish = (s, item, stars, today) => {
    const before = level(s.xp).n, had = s.stars[item.id] || 0, lines = [];
    const pay = (label, coins) => { s.coins += coins; lines.push({ label, coins }); };
    if (!had) pay(item.kind === 'lesson' ? 'Lesson finished' : 'Episode finished', item.kind === 'lesson' ? 25 : 20);
    else pay('Practice', 5);
    if (stars > had) pay(stars - had === 1 ? 'New star' : 'New stars', (stars - had) * 5);
    if (s.lastDay !== today) {
      s.streak = streak(s, today) + 1;
      s.lastDay = today;
      pay('First drawing today', DAILY_BONUS);
    }
    const xp = had ? 10 : 40 + stars * 10;
    s.xp += xp;
    s.stars[item.id] = Math.max(had, stars);
    const now = level(s.xp);
    if (now.n > before) pay(`Reached level ${now.n}`, LEVEL_BONUS * (now.n - before));
    return { xp, lines, coins: lines.reduce((t, l) => t + l.coins, 0), levelUp: now.n > before ? now : null };
  };

  // How closely the drawing followed the guide: cover = share of guide drawn, tidy = share of ink near it.
  const rate = (cover, tidy) => cover < .25 ? 0 : cover >= .85 && tidy >= .7 ? 3 : cover >= .55 && tidy >= .5 ? 2 : 1;

  return { fresh, restore, level, isOpen, unlock, finish, streak, rate };
})();
if (typeof module !== 'undefined') module.exports = Progress;
