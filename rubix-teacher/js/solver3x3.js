/* ============================================================
   Rubix Teacher — 3x3 layer-by-layer (beginner method) solver
   Produces human-followable steps with explanations.
   ============================================================ */
(function (RT) {
  const { Cube, parseSeq, seqToString, tidy } = RT;
  const U = 0, R = 1, F = 2, D = 3, L = 4, B = 5;

  /* ---- piece tables (n = 3) ------------------------------------- */
  const EDGES = [
    { n: 'UF', a: [U, 2, 1], b: [F, 0, 1] },
    { n: 'UR', a: [U, 1, 2], b: [R, 0, 1] },
    { n: 'UB', a: [U, 0, 1], b: [B, 0, 1] },
    { n: 'UL', a: [U, 1, 0], b: [L, 0, 1] },
    { n: 'DF', a: [D, 0, 1], b: [F, 2, 1] },
    { n: 'DR', a: [D, 1, 2], b: [R, 2, 1] },
    { n: 'DB', a: [D, 2, 1], b: [B, 2, 1] },
    { n: 'DL', a: [D, 1, 0], b: [L, 2, 1] },
    { n: 'FR', a: [F, 1, 2], b: [R, 1, 0] },
    { n: 'FL', a: [F, 1, 0], b: [L, 1, 2] },
    { n: 'BR', a: [B, 1, 0], b: [R, 1, 2] },
    { n: 'BL', a: [B, 1, 2], b: [L, 1, 0] }
  ];
  const CORNERS = [
    { n: 'UFR', p: [[U, 2, 2], [F, 0, 2], [R, 0, 0]] },
    { n: 'UFL', p: [[U, 2, 0], [L, 0, 2], [F, 0, 0]] },
    { n: 'UBL', p: [[U, 0, 0], [B, 0, 2], [L, 0, 0]] },
    { n: 'UBR', p: [[U, 0, 2], [R, 0, 2], [B, 0, 0]] },
    { n: 'DFR', p: [[D, 0, 2], [R, 2, 0], [F, 2, 2]] },
    { n: 'DFL', p: [[D, 0, 0], [F, 2, 0], [L, 2, 2]] },
    { n: 'DBL', p: [[D, 2, 0], [L, 2, 0], [B, 2, 2]] },
    { n: 'DBR', p: [[D, 2, 2], [B, 2, 0], [R, 2, 2]] }
  ];

  const at = (c, t) => c.s[t[0]][t[1]][t[2]];
  const centre = (c, f) => c.s[f][1][1];

  /* rotate an algorithm around the y axis (U/D fixed) */
  const YMAP = { R: 'B', B: 'L', L: 'F', F: 'R', U: 'U', D: 'D', x: 'x', y: 'y', z: 'z', M: 'M', E: 'E', S: 'S' };
  function rotY(alg, k) {
    let a = alg;
    for (let i = 0; i < ((k % 4) + 4) % 4; i++)
      a = a.map(m => ({ f: YMAP[m.f] || m.f, w: m.w, inner: m.inner, dir: m.dir }));
    return a;
  }
  const A = str => parseSeq(str, 3);

  /* ---- scoring predicates --------------------------------------- */
  function crossSolved(c) {
    const dc = centre(c, D); let k = 0;
    for (const e of ['DF', 'DR', 'DB', 'DL']) {
      const E = EDGES.find(x => x.n === e);
      if (at(c, E.a) === dc && at(c, E.b) === centre(c, E.b[0])) k++;
    }
    return k;
  }
  function f1Solved(c) {
    const dc = centre(c, D); let k = 0;
    for (const nm of ['DFR', 'DFL', 'DBL', 'DBR']) {
      const C = CORNERS.find(x => x.n === nm);
      if (at(c, C.p[0]) === dc && at(c, C.p[1]) === centre(c, C.p[1][0]) && at(c, C.p[2]) === centre(c, C.p[2][0])) k++;
    }
    return k;
  }
  function e2Solved(c) {
    let k = 0;
    for (const nm of ['FR', 'FL', 'BR', 'BL']) {
      const E = EDGES.find(x => x.n === nm);
      if (at(c, E.a) === centre(c, E.a[0]) && at(c, E.b) === centre(c, E.b[0])) k++;
    }
    return k;
  }
  function ollEdges(c) {
    const uc = centre(c, U); let k = 0;
    for (const nm of ['UF', 'UR', 'UB', 'UL']) {
      const E = EDGES.find(x => x.n === nm);
      if (at(c, E.a) === uc) k++;
    }
    return k;
  }
  function llEdgesPermuted(c) {
    let k = 0;
    for (const nm of ['UF', 'UR', 'UB', 'UL']) {
      const E = EDGES.find(x => x.n === nm);
      if (at(c, E.b) === centre(c, E.b[0])) k++;
    }
    return k;
  }
  function llCornersPlaced(c) {
    let k = 0;
    for (const nm of ['UFR', 'UFL', 'UBL', 'UBR']) {
      const C = CORNERS.find(x => x.n === nm);
      const cols = C.p.map(t => at(c, t)).sort().join(',');
      const want = C.p.map(t => centre(c, t[0])).sort().join(',');
      if (cols === want) k++;
    }
    return k;
  }
  function llCornersOriented(c) {
    const uc = centre(c, U); let k = 0;
    for (const nm of ['UFR', 'UFL', 'UBL', 'UBR']) {
      const C = CORNERS.find(x => x.n === nm);
      if (at(c, C.p[0]) === uc) k++;
    }
    return k;
  }

  /* ---- fast facelet representation for the cross search ---------- */
  const MOVE_NAMES = ['U', "U'", 'U2', 'D', "D'", 'D2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'F', "F'", 'F2', 'B', "B'", 'B2'];
  let PERM = null;
  function buildPerms() {
    if (PERM) return PERM;
    PERM = MOVE_NAMES.map(nm => {
      const c = new Cube(3);
      // paint each facelet with its index
      for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) c.s[f][r][col] = f * 9 + r * 3 + col;
      c.applyAll(parseSeq(nm, 3));
      const p = new Uint8Array(54);
      for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) p[f * 9 + r * 3 + col] = c.s[f][r][col];
      return p; // p[i] = index of the facelet that moves INTO i
    });
    return PERM;
  }
  const toFlat = c => { const a = new Uint8Array(54); for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) a[f * 9 + r * 3 + col] = c.s[f][r][col]; return a; };
  function applyFlat(a, p) { const o = new Uint8Array(54); for (let i = 0; i < 54; i++) o[i] = a[p[i]]; return o; }

  /* cross edge search: solve the D-edges one at a time */
  const FLAT = { DF: [[D, 0, 1], [F, 2, 1]], DR: [[D, 1, 2], [R, 2, 1]], DB: [[D, 2, 1], [B, 2, 1]], DL: [[D, 1, 0], [L, 2, 1]] };
  const idx = t => t[0] * 9 + t[1] * 3 + t[2];

  function crossSearch(flat, targets) {
    const P = buildPerms();
    const dc = flat[D * 9 + 4];
    const goals = targets.map(nm => ({ a: idx(FLAT[nm][0]), b: idx(FLAT[nm][1]), bc: flat[FLAT[nm][1][0] * 9 + 4] }));
    const ok = st => goals.every(g => st[g.a] === dc && st[g.b] === g.bc);
    if (ok(flat)) return [];
    const path = [];
    const axisOf = i => (i / 3) | 0; // 0:U 1:D 2:R 3:L 4:F 5:B
    function dfs(st, depth, lastAxis) {
      if (depth === 0) return ok(st);
      for (let i = 0; i < 18; i++) {
        const ax = axisOf(i);
        if (ax === lastAxis) continue;
        if (lastAxis >= 0 && (ax >> 1) === (lastAxis >> 1) && ax > lastAxis) continue; // fixed order on same axis pair
        const ns = applyFlat(st, P[i]);
        path.push(i);
        if (dfs(ns, depth - 1, ax)) return true;
        path.pop();
      }
      return false;
    }
    for (let d = 1; d <= 7; d++) {
      path.length = 0;
      if (dfs(flat, d, -1)) return path.map(i => MOVE_NAMES[i]);
    }
    return null;
  }

  /* ---- candidate driver ----------------------------------------- */
  function tryCandidates(cube, cands, score, guard) {
    const base = score(cube);
    for (const cd of cands) {
      const t = cube.clone();
      t.applyAll(cd.moves);
      if (guard && !guard(t)) continue;
      if (score(t) > base) { cube.copyFrom(t); return cd; }
    }
    return null;
  }
  function tryCandidatesEq(cube, cands, guard, accept) {
    for (const cd of cands) {
      const t = cube.clone();
      t.applyAll(cd.moves);
      if (guard && !guard(t)) continue;
      if (accept(t)) { cube.copyFrom(t); return cd; }
    }
    return null;
  }

  const Us = ['', 'U', 'U2', "U'"];

  /* ================================================================
     MAIN SOLVER
     ================================================================ */
  function solve3x3(startCube, opts) {
    opts = opts || {};
    const cube = startCube.clone();
    const steps = [];
    const push = (phase, title, moves, note) => {
      const mm = tidy(moves);
      if (!mm.length) return;
      steps.push({ phase, title, moves: mm, note: note || '' });
    };
    const colName = i => RT.COLORS[i].name;
    const dc = centre(cube, D), uc = centre(cube, U);

    /* ---------- 1. Cross ---------- */
    const order = ['DF', 'DR', 'DB', 'DL'];
    const solvedSoFar = [];
    for (const tgt of order) {
      solvedSoFar.push(tgt);
      const res = crossSearch(toFlat(cube), solvedSoFar);
      if (res === null) { return { ok: false, reason: 'cross search failed', steps }; }
      const mvs = res.flatMap(s => parseSeq(s, 3));
      cube.applyAll(mvs);
      const E = EDGES.find(x => x.n === tgt);
      push('cross', `Place the ${colName(dc)}–${colName(centre(cube, E.b[0]))} edge`, mvs,
        `Build the ${colName(dc)} cross one edge at a time. Each edge must also match the centre next to it.`);
    }
    if (crossSolved(cube) !== 4) return { ok: false, reason: 'cross incomplete', steps };

    /* ---------- 2. First layer corners ---------- */
    const DSLOTS = ["DFR", "DBR", "DBL", "DFL"];   /* index k == rotY frame k */
    const MSLOTS = ["FR", "BR", "BL", "FL"];
    const slotSolvedD = (c, k) => {
      const C = CORNERS.find(x => x.n === DSLOTS[k]);
      return at(c, C.p[0]) === centre(c, D) && at(c, C.p[1]) === centre(c, C.p[1][0]) && at(c, C.p[2]) === centre(c, C.p[2][0]);
    };
    const slotHasBottomCorner = (c, k) => {
      const C = CORNERS.find(x => x.n === DSLOTS[k]);
      return C.p.some(t => at(c, t) === centre(c, D));
    };
    const cornerAlgs = [
      { s: "R U R\x27", why: "its bottom colour is on the right, so one right-hand trigger drops it in" },
      { s: "F\x27 U\x27 F", why: "its bottom colour is on the front, so one left-hand trigger drops it in" },
      { s: "R U2 R\x27 U\x27 R U R\x27", why: "its bottom colour points straight up, so it needs the longer insert" },
      { s: "R U\x27 R\x27", why: "" }, { s: "R U2 R\x27", why: "" },
      { s: "F\x27 U F", why: "" }, { s: "F\x27 U2 F", why: "" },
      { s: "R U R\x27 U\x27 R U R\x27 U\x27 R U R\x27", why: "" }
    ];
    for (let guardCount = 0; guardCount < 16 && f1Solved(cube) < 4; guardCount++) {
      const before = f1Solved(cube);
      const cands = [];
      for (let k = 0; k < 4; k++) for (const u of Us) for (const alg of cornerAlgs)
        cands.push({ moves: [...A(u), ...rotY(A(alg.s), k)], why: alg.why });
      const guard = t => crossSolved(t) === 4;
      const got = tryCandidates(cube, cands, f1Solved, guard);
      if (got) {
        push("f1", `Insert bottom-layer corner ${before + 1} of 4`, got.moves,
          got.why ? `Hold the corner directly above its slot — ${got.why}.`
                  : "Hold the corner directly above its slot, then repeat the trigger until it drops in the right way up.");
        continue;
      }
      /* nothing could be inserted -> a bottom corner is stuck in the bottom layer: pop it out */
      let ejected = false;
      for (let k = 0; k < 4; k++) {
        if (slotSolvedD(cube, k) || !slotHasBottomCorner(cube, k)) continue;
        const mvs = rotY(A("R U R\x27 U\x27"), k);
        cube.applyAll(mvs);
        push("f1", "Free a trapped bottom corner", mvs,
          "This corner is in the bottom layer but facing the wrong way. Pop it up to the top, then put it back properly.");
        ejected = true; break;
      }
      if (!ejected) return { ok: false, reason: "stuck on first layer corners", steps };
    }
    if (f1Solved(cube) !== 4) return { ok: false, reason: "first layer incomplete", steps };

    /* ---------- 3. Middle layer edges ---------- */
    const RIGHT = "U R U\x27 R\x27 U\x27 F\x27 U F";
    const LEFT = "U\x27 L\x27 U L U F U\x27 F\x27";
    const midSolved = (c, k) => {
      const E = EDGES.find(x => x.n === MSLOTS[k]);
      return at(c, E.a) === centre(c, E.a[0]) && at(c, E.b) === centre(c, E.b[0]);
    };
    for (let guardCount = 0; guardCount < 16 && e2Solved(cube) < 4; guardCount++) {
      const before = e2Solved(cube);
      const cands = [];
      for (let k = 0; k < 4; k++) for (const u of Us) {
        cands.push({ moves: [...A(u), ...rotY(A(RIGHT), k)], dirn: "right" });
        cands.push({ moves: [...A(u), ...rotY(A(LEFT), k)], dirn: "left" });
      }
      const guard = t => crossSolved(t) === 4 && f1Solved(t) === 4;
      const got = tryCandidates(cube, cands, e2Solved, guard);
      if (got) {
        push("e2", `Insert middle-layer edge ${before + 1} of 4`, got.moves,
          got.dirn === "right"
            ? "Match the edge\x27s front colour to the front centre, then send it down to the RIGHT."
            : "Match the edge\x27s front colour to the front centre, then send it down to the LEFT.");
        continue;
      }
      /* every remaining edge is trapped in a middle slot: kick one out */
      let ejected = false;
      for (let k = 0; k < 4; k++) {
        if (midSolved(cube, k)) continue;
        const mvs = rotY(A(RIGHT), k);
        cube.applyAll(mvs);
        push("e2", "Kick out a misplaced middle edge", mvs,
          "The wrong edge is sitting in this slot. Run the insert to swap it up to the top, then bring it back in correctly.");
        ejected = true; break;
      }
      if (!ejected) return { ok: false, reason: "stuck on middle layer", steps };
    }
    if (e2Solved(cube) !== 4) return { ok: false, reason: "middle layer incomplete", steps };


    /* ---------- 4. Last-layer cross (edge orientation) ---------- */
    const LINE_ALG = "F R U R' U' F'";   /* two opposite edges already up   */
    const L_ALG    = "F U R U' R' F'";   /* two adjacent edges already up   */
    for (let g = 0; g < 8 && ollEdges(cube) < 4; g++) {
      const cands = [];
      for (let k = 0; k < 4; k++) for (const u of Us) {
        cands.push({ moves: [...A(u), ...rotY(A(L_ALG), k)], alg: "F U R U' R' F'" });
        cands.push({ moves: [...A(u), ...rotY(A(LINE_ALG), k)], alg: "F R U R' U' F'" });
      }
      const guard = t => crossSolved(t) === 4 && f1Solved(t) === 4 && e2Solved(t) === 4;
      let got = tryCandidates(cube, cands, ollEdges, guard);
      if (!got) got = tryCandidatesEq(cube, cands, guard, t => ollEdges(t) >= ollEdges(cube));
      if (!got) return { ok: false, reason: 'stuck on last-layer cross', steps };
      push('oll-edge', `Make the ${colName(uc)} cross`, got.moves,
        'Dot → line → L-shape → cross. Run F R U R\' U\' F\' from the right position and the cross appears.');
    }

    /* ---------- 5. Position last-layer corners --------------------
       Done BEFORE the edges: a bare U turn flips the parity of both the
       corner and the edge permutation, so whichever group we fix first
       can always be made even. Once the corners are home, the edges are
       forced to be an even permutation and 3-cycles alone finish them. */
    const APERM = "U R U' L' U R' U' L";        // 3-cycle of top corners
    const APERM_I = "L' U R U' L U R' U'";      // its inverse
    {
      const guard = t => crossSolved(t) === 4 && f1Solved(t) === 4 && e2Solved(t) === 4 && ollEdges(t) === 4;
      const cyc = [];
      for (let k = 0; k < 4; k++) { cyc.push(rotY(A(APERM), k)); cyc.push(rotY(A(APERM_I), k)); }
      const cands = [];
      for (const u of Us) {
        cands.push({ moves: A(u), n: 0 });
        for (const c1 of cyc) cands.push({ moves: [...A(u), ...c1], n: 1 });
        for (const c1 of cyc) for (const c2 of cyc) cands.push({ moves: [...A(u), ...c1, ...c2], n: 2 });
      }
      cands.sort((a, b) => a.moves.length - b.moves.length);
      const got = tryCandidatesEq(cube, cands, guard, t => llCornersPlaced(t) === 4);
      if (!got) return { ok: false, reason: 'stuck positioning last-layer corners', steps };
      if (got.moves.length) push('pll-corner', 'Send the top corners to their homes', got.moves,
        got.n >= 2
          ? 'Two corners are swapped diagonally, so the corner-cycle has to run twice.'
          : 'This cycles three top corners and leaves everything else alone. Ignore twists for now — only check that each corner is in the right CORNER.');
    }

    /* ---------- 6. Permute last-layer edges ---------- */
    const UPERM_A = "R U' R U R U R U' R' U' R2";
    const UPERM_B = "R2 U R U R' U' R' U' R' U R'";
    {
      const guard = t => crossSolved(t) === 4 && f1Solved(t) === 4 && e2Solved(t) === 4 &&
        ollEdges(t) === 4 && llCornersPlaced(t) === 4;
      const cyc = [];
      for (let k = 0; k < 4; k++) { cyc.push(rotY(A(UPERM_A), k)); cyc.push(rotY(A(UPERM_B), k)); }
      const cands = [{ moves: [], n: 0 }];
      for (const c1 of cyc) cands.push({ moves: c1, n: 1 });
      for (const c1 of cyc) for (const c2 of cyc) cands.push({ moves: [...c1, ...c2], n: 2 });
      cands.sort((a, b) => a.moves.length - b.moves.length);
      const got = tryCandidatesEq(cube, cands, guard, t => llEdgesPermuted(t) === 4);
      if (!got) return { ok: false, reason: 'stuck permuting last-layer edges', steps };
      if (got.moves.length) push('pll-edge', 'Move the top edges into place', got.moves,
        got.n >= 2
          ? 'The top edges need two cycles: run it once, look again, run it once more.'
          : 'This cycles three top edges without touching anything else. Keep the already-solved edge at the back.');
    }

    /* ---------- 7. Twist the last-layer corners ---------- */
    const TWIST = "R' D' R D";
    for (let corner = 0; corner < 4; corner++) {
      let reps = 0;
      while (at(cube, CORNERS.find(x => x.n === 'UFR').p[0]) !== uc && reps < 6) {
        cube.applyAll(A(TWIST)); reps++;
      }
      if (reps > 0) {
        const mvs = [];
        for (let i = 0; i < reps; i++) mvs.push(...A(TWIST));
        push('oll-corner', `Twist top corner ${corner + 1} of 4`, mvs,
          `Repeat R' D' R D ${reps} times, until this corner's ${colName(uc)} sticker faces up. ` +
          `The rest of the cube will look destroyed while you do it — keep going, it all comes back.`);
      }
      if (corner < 3) {
        cube.applyAll(A('U'));
        push('oll-corner', 'Turn only the top layer to the next corner', A('U'),
          'Turn the TOP face — never the whole cube — to bring the next unsolved corner to the front-right.');
      }
    }

    /* ---------- 8. Final alignment ---------- */
    for (let i = 0; i < 4 && !cube.isSolved(); i++) {
      cube.applyAll(A('U'));
      push('finish', 'Line up the top layer', A('U'), 'One last turn of the top face and the cube is finished.');
    }

    const all = steps.flatMap(s => s.moves);
    const check = startCube.clone(); check.applyAll(all);
    return { ok: check.isSolved(), steps, moves: tidy(all), verified: check.isSolved() };
  }

  RT.solve3x3 = solve3x3;
  RT._3x3 = { EDGES, CORNERS, crossSolved, f1Solved, e2Solved, ollEdges, llEdgesPermuted, llCornersPlaced, llCornersOriented, rotY, at, centre };
})(window.RT);
