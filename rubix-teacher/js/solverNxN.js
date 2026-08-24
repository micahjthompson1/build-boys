/* ============================================================
   Rubix Teacher — NxN (4x4 .. 21x21) reduction solver
     stage 1  centres
     stage 2  edge pairing
     stage 3  solve the result like a 3x3 (+ parity fixes)
   ============================================================ */
(function (RT) {
  const { Cube, parseSeq, tidy, COLORS, COLOR_PAIRS } = RT;
  const U = 0, R = 1, F = 2, D = 3, L = 4, B = 5;

  /* ---- face permutation produced by a rotation ------------------- */
  function facePerm(moves, n) {
    const lab = new Cube(n);
    for (let f = 0; f < 6; f++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) lab.s[f][r][c] = f;
    lab.applyAll(moves);
    const p = [];
    for (let f = 0; f < 6; f++) p[f] = lab.s[f][0][0];   // face f now shows the old face p[f]
    return p;
  }

  /* the 24 orientations, as move strings */
  const ORIENTATIONS = [
    '', 'y', 'y2', "y'",
    'x', 'x y', 'x y2', "x y'",
    'x2', 'x2 y', 'x2 y2', "x2 y'",
    "x'", "x' y", "x' y2", "x' y'",
    'z', 'z y', 'z y2', "z y'",
    "z'", "z' y", "z' y2", "z' y'"
  ];

  /* ---- target colour for each face ------------------------------- */
  function deduceScheme(cube) {
    const n = cube.n;
    if (n % 2 === 1) {                       // odd cube: the fixed centre says it all
      const m = (n - 1) / 2;
      return [0, 1, 2, 3, 4, 5].map(f => cube.s[f][m][m]);
    }
    /* even cube: pick the colour arrangement that matches the most stickers,
       restricted to arrangements where opposite faces get opposite colours */
    const opp = c => { for (const [a, b] of COLOR_PAIRS) { if (a === c) return b; if (b === c) return a; } return c; };
    const counts = [];
    for (let f = 0; f < 6; f++) { const t = new Array(6).fill(0); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) t[cube.s[f][r][c]]++; counts.push(t); }
    let best = null, bestScore = -1;
    const all = [0, 1, 2, 3, 4, 5];
    for (const cu of all) for (const cf of all) {
      if (cf === cu || cf === opp(cu)) continue;
      for (const cr of all) {
        if (cr === cu || cr === opp(cu) || cr === cf || cr === opp(cf)) continue;
        const sc = []; sc[U] = cu; sc[D] = opp(cu); sc[F] = cf; sc[B] = opp(cf); sc[R] = cr; sc[L] = opp(cr);
        let score = 0; for (let f = 0; f < 6; f++) score += counts[f][sc[f]];
        if (score > bestScore) { bestScore = score; best = sc; }
      }
    }
    return best;
  }

  /* ---- centre helpers -------------------------------------------- */
  const centreCount = (cube, f, col) => {
    const n = cube.n; let k = 0;
    for (let r = 1; r < n - 1; r++) for (let c = 1; c < n - 1; c++) if (cube.s[f][r][c] === col) k++;
    return k;
  };
  const centreDone = (cube, f, col) => centreCount(cube, f, col) === (cube.n - 2) * (cube.n - 2);

  /* inner vertical slice at spatial column c (0 = left) */
  const slice = (n, c, dir) => ({ f: 'R', w: n - c, inner: true, dir });

  /* ---- stage 1 : centres ----------------------------------------- */
  function solveCentres(cube, scheme, emit) {
    const n = cube.n;
    const target = (n - 2) * (n - 2);
    const solvedCols = [];
    /* five centres are enough — the sixth has nowhere else to be */
    for (let step = 0; step < 5; step++) {
      /* choose the next colour: the one already closest to done */
      let pick = null, pickScore = -1;
      for (let f = 0; f < 6; f++) {
        const col = scheme[f];
        if (solvedCols.includes(col)) continue;
        const sc = centreCount(cube, f, col);
        if (sc > pickScore) { pickScore = sc; pick = col; }
      }
      if (!orientForColour(cube, scheme, pick, solvedCols, emit)) return false;
      const _okB = buildUCentre(cube, scheme, pick, solvedCols, emit);
      RT._nxn.trace.push({ step, colour: pick, ok: _okB, reached: centreCount(cube, U, pick), goal: (cube.n - 2) * (cube.n - 2), sidesSolved: [1,2,4,5].filter(f=>solvedCols.includes(scheme[f])).length });
      if (!_okB) return false;
      solvedCols.push(pick);
    }
    return true;
  }

  /* rotate the whole cube so the wanted colour sits on U and an
     unsolved face sits on F (F is used as scratch space) */
  function orientForColour(cube, scheme, col, solvedCols, emit) {
    const n = cube.n;
    for (const o of ORIENTATIONS) {
      const mv = parseSeq(o, n);
      const p = facePerm(mv, n);
      if (scheme[p[U]] !== col) continue;
      const fCol = scheme[p[F]];
      if (solvedCols.includes(fCol)) continue;
      if (mv.length) { cube.applyAll(mv); emit(mv, 'rotate'); }
      /* rotate the scheme with the cube */
      const ns = []; for (let f = 0; f < 6; f++) ns[f] = scheme[p[f]];
      for (let f = 0; f < 6; f++) scheme[f] = ns[f];
      return true;
    }
    return false;
  }

  function centresIntact(cube, scheme, solvedCols) {
    for (let f = 0; f < 6; f++) if (solvedCols.includes(scheme[f]) && !centreDone(cube, f, scheme[f])) return false;
    return true;
  }

  const Umv = k => ({ f: 'U', w: 1, inner: false, dir: k });
  const Fmv = k => ({ f: 'F', w: 1, inner: false, dir: k });
  /* inner horizontal slice at row i (0 = top) */
  const hslice = (n, i, dir) => ({ f: 'U', w: i + 1, inner: true, dir });

  function buildUCentre(cube, scheme, col, solvedCols, emit) {
    const n = cube.n, goal = (n - 2) * (n - 2);
    const sidesFree = [F, R, B, L].every(f => !solvedCols.includes(scheme[f]));
    let stall = 0;
    const maxIter = 60 * n * n + 3000;

    for (let iter = 0; iter < maxIter && centreCount(cube, U, col) < goal; iter++) {
      const before = centreCount(cube, U, col);
      let best = null, bestSc = before, bestSecond = -1;
      const tryMoves = moves => {
        const t = cube.clone(); t.applyAll(moves);
        if (!centresIntact(t, scheme, solvedCols)) return;
        const sc = centreCount(t, U, col);
        if (sc < before) return;
        const second = centreCount(t, F, col);
        if (sc > bestSc || (sc === bestSc && second > bestSecond)) { best = moves; bestSc = sc; bestSecond = second; }
      };
      const commutators = pre => {
        for (let c = 1; c <= n - 2; c++) for (let k = 1; k <= 3; k++) for (const d of [1, 3])
          tryMoves([...pre, slice(n, c, d), Umv(k), slice(n, c, 4 - d)]);
      };

      /* tier 1 — plain line swaps */
      commutators([]);
      if (bestSc > before) { cube.applyAll(best); emit(best, 'centre'); stall = 0; continue; }

      /* tier 2 — spin the scratch face / the top first */
      for (let j = 0; j < 4; j++) for (let m = 0; m < 4; m++) {
        if (!j && !m) continue;
        commutators([...(j ? [Fmv(j)] : []), ...(m ? [Umv(m)] : [])]);
      }
      if (bestSc > before) { cube.applyAll(best); emit(best, 'centre'); stall = 0; continue; }

      /* tier 3 — assemble a complete correct line on the scratch face, then
         swap it into the top. Horizontal slices and F turns never touch the
         U centre at all, so assembly is always safe for the face being built. */
      {
        let aBest = null, aGain = 0, aSecond = -1;
        for (let c = 1; c <= n - 2; c++) {
          for (let fj = 0; fj < 4; fj++) {
            const pre = fj ? [Fmv(fj)] : [];
            const t = cube.clone(); t.applyAll(pre);
            const stage = [];
            for (let i = 1; i <= n - 2; i++) {
              if (t.s[F][i][c] === col) continue;
              if (!sidesFree) continue;
              for (let d = 1; d <= 3; d++) {
                const q = t.clone(); q.applyAll([hslice(n, i, d)]);
                if (q.s[F][i][c] === col) { t.copyFrom(q); stage.push(hslice(n, i, d)); break; }
              }
            }
            for (let k = 1; k <= 3; k++) for (const d of [1, 3]) {
              const full = [...pre, ...stage, slice(n, c, d), Umv(k), slice(n, c, 4 - d)];
              const t2 = cube.clone(); t2.applyAll(full);
              if (!centresIntact(t2, scheme, solvedCols)) continue;
              const g = centreCount(t2, U, col) - before;
              const sec = centreCount(t2, F, col);
              if (g > aGain || (g === aGain && g > 0 && sec > aSecond)) { aBest = full; aGain = g; aSecond = sec; }
            }
          }
        }
        if (aBest && aGain > 0) { cube.applyAll(aBest); emit(aBest, "centre"); stall = 0; continue; }
      }

      /* tier 4 — shake: any score-preserving move, to break out of a rut.
         Neutral line-swaps matter most: they push finished pieces back out to
         the scratch face so a full correct line can be assembled there. */
      const shakes = [];
      for (let c = 1; c <= n - 2; c++) for (let k = 1; k <= 3; k++) for (const d of [1, 3])
        shakes.push([slice(n, c, d), Umv(k), slice(n, c, 4 - d)]);
      for (let j = 1; j < 4; j++) for (let c = 1; c <= n - 2; c++) for (let k = 1; k <= 3; k++)
        shakes.push([Fmv(j), slice(n, c, 1), Umv(k), slice(n, c, 3)]);
      for (let m = 1; m <= 3; m++) shakes.push([Fmv(m)]);
      for (let m = 1; m <= 3; m++) shakes.push([Umv(m)]);
      if (sidesFree) for (let i = 1; i <= n - 2; i++) for (let d = 1; d <= 3; d++) shakes.push([hslice(n, i, d)]);
      for (let m = 1; m <= 3; m++) shakes.push(parseSeq(m === 1 ? 'y' : m === 2 ? 'y2' : "y'", n));
      const usable = [];
      for (const sh of shakes) {
        const t = cube.clone(); t.applyAll(sh);
        if (!centresIntact(t, scheme, solvedCols)) continue;
        if (centreCount(t, U, col) < before) continue;
        usable.push({ sh, s: centreCount(t, F, col) });
      }
      if (!usable.length) { stall++; if (stall > 2) return false; continue; }
      usable.sort((a, b) => b.s - a.s);
      const top = usable.filter(x => x.s === usable[0].s);
      const chosen = (stall > 6 ? usable[(Math.random() * Math.min(usable.length, 12)) | 0] : top[(Math.random() * top.length) | 0]).sh;
      const isRot = "xyz".includes(chosen[0].f);
      cube.applyAll(chosen);
      if (isRot) {
        const p = facePerm(chosen, n); const ns = []; for (let f = 0; f < 6; f++) ns[f] = scheme[p[f]];
        for (let f = 0; f < 6; f++) scheme[f] = ns[f];
      }
      emit(chosen, isRot ? 'rotate' : 'centre');
      stall++;
      if (stall > 400) return false;
    }
    return centreCount(cube, U, col) === goal;
  }

  RT._nxn = { deduceScheme, solveCentres, centreCount, centreDone, facePerm, slice, hslice, ORIENTATIONS, buildUCentre, orientForColour, trace: [] };
})(window.RT);
