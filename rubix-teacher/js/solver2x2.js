/* ============================================================
   Rubix Teacher — 2x2 (Pocket Cube) solver
   The back-bottom-left corner is treated as fixed: it defines the
   colour scheme, so the whole solve uses U, R and F only for the
   first layer, then standard OLL / PBL algorithms for the top.
   ============================================================ */
(function (RT) {
  const { Cube, parseSeq, tidy, COLOR_PAIRS } = RT;
  const U = 0, R = 1, F = 2, D = 3, L = 4, B = 5;
  const A = s => parseSeq(s, 2);

  const opp = c => { for (const [a, b] of COLOR_PAIRS) { if (a === c) return b; if (b === c) return a; } return c; };

  /* corner facelets for n = 2 (same table as the 3x3, index 2 -> 1) */
  const CORNERS = [
    { n: 'UFR', p: [[U, 1, 1], [F, 0, 1], [R, 0, 0]] },
    { n: 'UFL', p: [[U, 1, 0], [L, 0, 1], [F, 0, 0]] },
    { n: 'UBL', p: [[U, 0, 0], [B, 0, 1], [L, 0, 0]] },
    { n: 'UBR', p: [[U, 0, 1], [R, 0, 1], [B, 0, 0]] },
    { n: 'DFR', p: [[D, 0, 1], [R, 1, 0], [F, 1, 1]] },
    { n: 'DFL', p: [[D, 0, 0], [F, 1, 0], [L, 1, 1]] },
    { n: 'DBL', p: [[D, 1, 0], [L, 1, 0], [B, 1, 1]] },
    { n: 'DBR', p: [[D, 1, 1], [B, 1, 0], [R, 1, 1]] }
  ];
  const C = nm => CORNERS.find(x => x.n === nm);
  const at = (c, t) => c.s[t[0]][t[1]][t[2]];

  /* colour scheme taken from the fixed DBL corner */
  function scheme(cube) {
    const dbl = C('DBL');
    const d = at(cube, dbl.p[0]), l = at(cube, dbl.p[1]), b = at(cube, dbl.p[2]);
    const sc = []; sc[D] = d; sc[L] = l; sc[B] = b; sc[U] = opp(d); sc[R] = opp(l); sc[F] = opp(b);
    return sc;
  }
  const cornerSolved = (cube, sc, nm) => C(nm).p.every(t => at(cube, t) === sc[t[0]]);
  const bottomCount = (cube, sc) => ['DBL', 'DFR', 'DFL', 'DBR'].filter(nm => cornerSolved(cube, sc, nm)).length;
  const topOriented = (cube, sc) => ['UFR', 'UFL', 'UBL', 'UBR'].filter(nm => at(cube, C(nm).p[0]) === sc[U]).length;
  const topPlaced = (cube, sc) => ['UFR', 'UFL', 'UBL', 'UBR'].filter(nm => {
    const got = C(nm).p.map(t => at(cube, t)).sort().join();
    const want = C(nm).p.map(t => sc[t[0]]).sort().join();
    return got === want;
  }).length;

  /* --- first layer: breadth-first over U / R / F only ------------- */
  const FL_MOVES = ["U", "U'", "U2", "R", "R'", "R2", "F", "F'", "F2"];
  function firstLayerSearch(cube, sc, targets) {
    const done = c => targets.every(nm => cornerSolved(c, sc, nm));
    if (done(cube)) return [];
    const path = [];
    function dfs(c, depth, lastFace) {
      if (depth === 0) return done(c);
      for (let i = 0; i < FL_MOVES.length; i++) {
        const face = (i / 3) | 0;
        if (face === lastFace) continue;
        const t = c.clone(); t.applyAll(A(FL_MOVES[i]));
        path.push(FL_MOVES[i]);
        if (dfs(t, depth - 1, face)) return true;
        path.pop();
      }
      return false;
    }
    for (let d = 1; d <= 7; d++) { path.length = 0; if (dfs(cube, d, -1)) return path.slice(); }
    return null;
  }

  const YMAP = { R: 'B', B: 'L', L: 'F', F: 'R', U: 'U', D: 'D' };
  function rotY(alg, k) {
    let a = alg;
    for (let i = 0; i < k; i++) a = a.map(m => ({ f: YMAP[m.f] || m.f, w: m.w, inner: m.inner, dir: m.dir }));
    return a;
  }
  const Us = ['', 'U', 'U2', "U'"];

  function solve2x2(startCube) {
    const cube = startCube.clone();
    const sc = scheme(cube);
    const steps = [];
    const push = (phase, title, moves, note) => { const m = tidy(moves); if (m.length) steps.push({ phase, title, moves: m, note }); };
    const cn = i => RT.COLORS[i].name;

    /* 1. bottom layer */
    const targets = ['DBL'];
    for (const nm of ['DFR', 'DFL', 'DBR']) {
      targets.push(nm);
      const res = firstLayerSearch(cube, sc, targets);
      if (res === null) return { ok: false, reason: 'first layer search failed', steps };
      const mvs = res.flatMap(s => A(s));
      cube.applyAll(mvs);
      push('f1', `Place the ${nm.replace('D', 'bottom-')} corner`, mvs,
        `Keep the back-bottom-left corner still — it is your anchor. Build the whole ${cn(sc[D])} face around it using only U, R and F.`);
    }
    if (bottomCount(cube, sc) !== 4) return { ok: false, reason: 'first layer incomplete', steps };

    /* 2. orient the top face (OLL) */
    const OLL = [
      { s: "R U R' U R U2 R'", n: 'Sune' },
      { s: "R U2 R' U' R U' R'", n: 'Anti-Sune' },
      { s: "F R U R' U' F'", n: 'F-alg' },
      { s: "R2 U2 R U2 R2", n: 'double-corner (H)' },
      { s: "F R U' R' U' R U R' F'", n: 'Pi' },
      { s: "R U R' U' R' F R F'", n: 'T-alg' }
    ];
    for (let g = 0; g < 4 && topOriented(cube, sc) < 4; g++) {
      const cands = [];
      for (let k = 0; k < 4; k++) for (const u of Us) for (const o of OLL)
        cands.push({ moves: [...A(u), ...rotY(A(o.s), k)], n: o.n });
      const guard = t => bottomCount(t, sc) === 4;
      let got = null;
      for (const cd of cands) { const t = cube.clone(); t.applyAll(cd.moves); if (guard(t) && topOriented(t, sc) === 4) { cube.copyFrom(t); got = cd; break; } }
      if (!got) for (const cd of cands) { const t = cube.clone(); t.applyAll(cd.moves); if (guard(t) && topOriented(t, sc) > topOriented(cube, sc)) { cube.copyFrom(t); got = cd; break; } }
      if (!got) return { ok: false, reason: 'stuck orienting the top', steps };
      push('oll', `Turn every ${cn(sc[U])} sticker face-up`, got.moves,
        `${got.n}: the bottom layer is rebuilt automatically at the end, so run the whole algorithm before you judge it.`);
    }

    /* 3. permute the top (PBL) */
    const PBL = [
      { s: "R U R' U' R' F R2 U' R' U' R U R' F'", n: 'adjacent swap (T-perm)' },
      { s: "F R U' R' U' R U R' F' R U R' U' R' F R F'", n: 'diagonal swap (Y-perm)' },
      { s: "x R2 F2 R U2 R U2 R' F R U R' U' R' F R2 U' R' U2 R U2 R' F2 x'", n: 'double swap' }
    ];
    for (let g = 0; g < 4 && !isDone(cube, sc); g++) {
      const cands = [];
      for (let k = 0; k < 4; k++) for (const u of Us) for (const p of PBL)
        cands.push({ moves: [...A(u), ...rotY(A(p.s), k)], n: p.n });
      let got = null;
      for (const cd of cands) { const t = cube.clone(); t.applyAll(cd.moves); if (isDone(t, sc)) { cube.copyFrom(t); got = cd; break; } }
      if (!got) for (const cd of cands) {
        const t = cube.clone(); t.applyAll(cd.moves);
        if (bottomCount(t, sc) === 4 && topOriented(t, sc) === 4 && topPlaced(t, sc) > topPlaced(cube, sc)) { cube.copyFrom(t); got = cd; break; }
      }
      if (!got) break;
      push('pbl', 'Swap the top corners into place', got.moves, `${got.n} — this moves corners around without twisting them.`);
    }
    for (let i = 0; i < 4 && !isDone(cube, sc); i++) { cube.applyAll(A('U')); push('finish', 'Line up the top', A('U'), 'A final turn of the top face.'); }

    const all = steps.flatMap(s => s.moves);
    const check = startCube.clone(); check.applyAll(all);
    return { ok: check.isSolved(), steps, moves: tidy(all), verified: check.isSolved() };
  }
  function isDone(cube, sc) { return bottomCount(cube, sc) === 4 && topOriented(cube, sc) === 4 && topPlaced(cube, sc) === 4; }

  RT.solve2x2 = solve2x2;
  RT._2x2 = { CORNERS, scheme, bottomCount, topOriented, topPlaced };
})(window.RT);
