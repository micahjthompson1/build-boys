/* ============================================================
   Rubix Teacher — Pyraminx
   Vertices  U L R B      Faces  F L R D
   A face holds 9 triangles:  row0 [tip]  row1 [edge,axis,edge]
                              row2 [tip,axis,edge,axis,tip]
   ============================================================ */
(function (RT) {
  const VP = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];      // U L R B
  const VN = ['U', 'L', 'R', 'B'];
  const FV = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];            // F L R D  (vertex triples)
  const FN = ['F', 'L', 'R', 'D'];
  /* drawing order per face: [apex, bottom-left, bottom-right] */
  const FACE_ORDER = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [3, 2, 1]];
  const PYRA_COLORS = [
    { id: 0, name: 'Green', hex: '#1fa84a' },
    { id: 1, name: 'Red', hex: '#d92b2b' },
    { id: 2, name: 'Blue', hex: '#1a5fd0' },
    { id: 3, name: 'Yellow', hex: '#f5d020' }
  ];

  /* ---- geometry: rotation about a vertex, clockwise seen from outside -- */
  function rot120(axis, deg) {
    const n = Math.hypot(...axis), a = axis.map(v => v / n);
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), C = 1 - c;
    const [x, y, z] = a;
    return [
      [c + x * x * C, x * y * C - z * s, x * z * C + y * s],
      [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
      [z * x * C - y * s, z * y * C + x * s, c + z * z * C]
    ];
  }
  const mul = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);

  /* vertexPerm[v] and facePerm[v] for a clockwise turn at vertex v */
  const VPERM = [], FPERM = [];
  for (let v = 0; v < 4; v++) {
    const M = rot120(VP[v], -120);
    const vp = [];
    for (let i = 0; i < 4; i++) {
      const p = mul(M, VP[i]);
      let best = 0, bd = 1e9;
      for (let j = 0; j < 4; j++) { const d = Math.hypot(p[0] - VP[j][0], p[1] - VP[j][1], p[2] - VP[j][2]); if (d < bd) { bd = d; best = j; } }
      vp[i] = best;                       // vertex i moves to position vp[i]
    }
    VPERM.push(vp);
    const fp = [];
    for (let f = 0; f < 4; f++) {
      const img = FV[f].map(x => vp[x]).slice().sort((a, b) => a - b).join();
      fp[f] = FV.findIndex(s => s.slice().sort((a, b) => a - b).join() === img);
    }
    FPERM.push(fp);                        // face f moves to position fp[f]
  }

  /* ---- slot table: which (face,slot) belongs to which piece ------------- */
  const EDGE_LIST = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const edgeId = (a, b) => EDGE_LIST.findIndex(e => (e[0] === Math.min(a, b) && e[1] === Math.max(a, b)));
  const SLOT = [];                          // SLOT[face][slot] = {kind,id,face}
  for (let f = 0; f < 4; f++) {
    const [t, bl, br] = FACE_ORDER[f];
    SLOT[f] = [
      { kind: 'tip', id: t }, { kind: 'edge', id: edgeId(t, bl) }, { kind: 'axis', id: t }, { kind: 'edge', id: edgeId(t, br) },
      { kind: 'tip', id: bl }, { kind: 'axis', id: bl }, { kind: 'edge', id: edgeId(bl, br) }, { kind: 'axis', id: br }, { kind: 'tip', id: br }
    ];
  }
  function findSlot(kind, id, face) {
    const i = SLOT[face].findIndex(s => s.kind === kind && s.id === id);
    return i;
  }

  /* ---- facelet permutation for a clockwise turn at vertex v ------------- */
  const MOVE_PERM = [], TIP_PERM = [];
  for (let v = 0; v < 4; v++) {
    for (const tipOnly of [false, true]) {
      const perm = [];                                  // perm[dst] = src   (index = face*9+slot)
      for (let i = 0; i < 36; i++) perm[i] = i;
      const vp = VPERM[v], fp = FPERM[v];
      const faces = [0, 1, 2, 3].filter(f => FV[f].includes(v));
      for (const f of faces) {
        const nf = fp[f];
        const put = (kind, id, nid) => {
          const s = findSlot(kind, id, f), d = findSlot(kind, nid, nf);
          if (s >= 0 && d >= 0) perm[nf * 9 + d] = f * 9 + s;
        };
        put('tip', v, v);
        if (!tipOnly) {
          put('axis', v, v);
          for (const [a, b] of EDGE_LIST) {
            if (a !== v && b !== v) continue;
            const other = a === v ? b : a;
            const eid = edgeId(a, b), nid = edgeId(v, vp[other]);
            const s = findSlot('edge', eid, f), d = findSlot('edge', nid, nf);
            if (s >= 0 && d >= 0) perm[nf * 9 + d] = f * 9 + s;
          }
        }
      }
      (tipOnly ? TIP_PERM : MOVE_PERM)[v] = perm;
    }
  }

  class Pyraminx {
    constructor(state) { this.s = state || Pyraminx.solved(); }
    static solved() { const a = []; for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) a.push(f); return a; }
    clone() { return new Pyraminx(this.s.slice()); }
    apply(v, dir, tipOnly) {
      const P = tipOnly ? TIP_PERM[v] : MOVE_PERM[v];
      for (let t = 0; t < ((dir % 3) + 3) % 3; t++) {
        const o = this.s.slice();
        for (let i = 0; i < 36; i++) this.s[i] = o[P[i]];
      }
      return this;
    }
    applyMoves(ms) { for (const m of ms) this.apply(m.v, m.dir, m.tip); return this; }
    isSolved() { for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) if (this.s[f * 9 + i] !== this.s[f * 9 + 4] && false) return false; 
      for (let f = 0; f < 4; f++) { const c = this.s[f * 9]; for (let i = 0; i < 9; i++) if (this.s[f * 9 + i] !== c) return false; } return true; }
  }
  const mvName = m => (m.tip ? VN[m.v].toLowerCase() : VN[m.v]) + (m.dir === 2 ? "'" : '');
  const seqName = ms => ms.map(mvName).join(' ');

  /* ---- solving ---------------------------------------------------------- */
  /* 1. work out the target colour of each face from the four axis pieces  */
  function faceColours(p) {
    const axis = [];
    for (let v = 0; v < 4; v++) {
      const fs = [0, 1, 2, 3].filter(f => FV[f].includes(v));
      axis.push(fs.map(f => ({ f, col: p.s[f * 9 + findSlot('axis', v, f)] })));
    }
    /* try every combination of axis rotations; keep the one where all four
       faces agree with themselves */
    for (let m = 0; m < 81; m++) {
      let q = m; const rot = []; for (let i = 0; i < 4; i++) { rot.push(q % 3); q = (q / 3) | 0; }
      const fc = [null, null, null, null]; let ok = true;
      for (let v = 0; v < 4 && ok; v++) {
        const a = axis[v];
        for (let i = 0; i < 3; i++) {
          const face = a[i].f, col = a[(i + rot[v]) % 3].col;
          if (fc[face] === null) fc[face] = col; else if (fc[face] !== col) { ok = false; break; }
        }
      }
      if (ok && fc.every(x => x !== null) && new Set(fc).size === 4) return { fc, rot };
    }
    return null;
  }

  /* 2. edge group BFS over corner-preserving commutators */
  let EDGE_BFS = null;
  const GENS = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    if (a === b) continue;
    GENS.push({ name: `[${VN[a]},${VN[b]}]`, moves: [{ v: a, dir: 1 }, { v: b, dir: 1 }, { v: a, dir: 2 }, { v: b, dir: 2 }] });
    GENS.push({ name: `[${VN[a]},${VN[b]}']`, moves: [{ v: a, dir: 1 }, { v: b, dir: 2 }, { v: a, dir: 2 }, { v: b, dir: 1 }] });
  }
  function edgeState(p, fc) {
    /* for each edge slot, which edge piece is in it and which way round */
    const perm = [], ori = [];
    for (let e = 0; e < 6; e++) {
      const [a, b] = EDGE_LIST[e];
      const faces = [0, 1, 2, 3].filter(f => FV[f].includes(a) && FV[f].includes(b));
      const cols = faces.map(f => p.s[f * 9 + findSlot('edge', e, f)]);
      const want = faces.map(f => fc[f]);
      let found = -1, o = 0;
      for (let g = 0; g < 6; g++) {
        const [c, d] = EDGE_LIST[g];
        const gf = [0, 1, 2, 3].filter(f => FV[f].includes(c) && FV[f].includes(d));
        const gw = gf.map(f => fc[f]);
        if (gw[0] === cols[0] && gw[1] === cols[1]) { found = g; o = 0; break; }
        if (gw[0] === cols[1] && gw[1] === cols[0]) { found = g; o = 1; break; }
      }
      perm[e] = found; ori[e] = o;
    }
    return { perm, ori };
  }
  const PERM_IDX = (() => { const all = []; const rec = (a, r) => { if (!r.length) { all.push(a.slice()); return; } for (let i = 0; i < r.length; i++) rec(a.concat(r[i]), r.filter((_, j) => j !== i)); }; rec([], [0, 1, 2, 3, 4, 5]); const m = new Map(); all.forEach((p, i) => m.set(p.join(), i)); return m; })();
  const encode = st => PERM_IDX.get(st.perm.join()) * 64 + st.ori.reduce((a, b, i) => a | (b << i), 0);

  function buildEdgeTable() {
    if (EDGE_BFS) return EDGE_BFS;
    const solved = new Pyraminx();
    const fc0 = [0, 1, 2, 3];
    const start = encode(edgeState(solved, fc0));
    const dist = new Map(); const from = new Map();
    dist.set(start, 0);
    let frontier = [{ code: start, p: solved }];
    while (frontier.length) {
      const next = [];
      for (const node of frontier) {
        for (let gi = 0; gi < GENS.length; gi++) {
          const q = node.p.clone(); q.applyMoves(GENS[gi].moves);
          const code = encode(edgeState(q, fc0));
          if (dist.has(code)) continue;
          dist.set(code, dist.get(node.code) + 1);
          from.set(code, { prev: node.code, gi });
          next.push({ code, p: q });
        }
      }
      frontier = next;
    }
    EDGE_BFS = { dist, from, start };
    return EDGE_BFS;
  }

  function solvePyraminx(p0) {
    const p = p0.clone();
    const steps = [];
    const push = (phase, title, moves, note) => { if (moves.length) steps.push({ phase, title, moves, notation: seqName(moves), note }); };

    const fcInfo = faceColours(p);
    if (!fcInfo) return { ok: false, reason: 'those colours do not make a solvable Pyraminx', steps };
    const { fc } = fcInfo;

    /* --- axis pieces (the "centres") --- */
    for (let v = 0; v < 4; v++) {
      const fs = [0, 1, 2, 3].filter(f => FV[f].includes(v));
      let need = 0;
      for (let d = 0; d < 3; d++) {
        const q = p.clone(); for (let i = 0; i < d; i++) q.apply(v, 1, false);
        if (fs.every(f => q.s[f * 9 + findSlot("axis", v, f)] === fc[f])) { need = d; break; }
      }
      if (!need) continue;
      const mvs = need === 1 ? [{ v, dir: 1 }] : [{ v, dir: 2 }];
      p.applyMoves(mvs);
      push("centres", `Turn the ${VN[v]} corner into place`, mvs,
        "Turn the big corner piece — not the little tip — until its three colours match the three faces meeting there. Each corner is independent, so you cannot go wrong.");
    }
    /* --- edges --- */
    buildEdgeTable();
    let guard = 0;
    while (guard++ < 40) {
      const code = encode(edgeState(p, fc));
      if (code === EDGE_BFS.start) break;
      if (!EDGE_BFS.from.has(code)) return { ok: false, reason: 'edge position not reachable', steps };
      const rec = EDGE_BFS.from.get(code);
      /* walk back toward solved: undo the generator that produced this state */
      const g = GENS[rec.gi];
      const inv = g.moves.slice().reverse().map(m => ({ v: m.v, dir: m.dir === 1 ? 2 : 1 }));
      p.applyMoves(inv);
      push('edges', 'Cycle the edges', inv,
        `A four-move commutator ${g.name}: turn one corner, turn another, undo the first, undo the second. It shuffles three edges and leaves everything else alone.`);
    }
    /* --- tips --- */
    for (let v = 0; v < 4; v++) {
      const fs = [0, 1, 2, 3].filter(f => FV[f].includes(v));
      let need = 0;
      for (let d = 0; d < 3; d++) {
        const q = p.clone(); for (let i = 0; i < d; i++) q.apply(v, 1, true);
        if (fs.every(f => q.s[f * 9 + findSlot("tip", v, f)] === fc[f])) { need = d; break; }
      }
      if (!need) continue;
      const mvs = need === 1 ? [{ v, dir: 1, tip: true }] : [{ v, dir: 2, tip: true }];
      p.applyMoves(mvs);
      push("tips", `Twist the ${VN[v]} tip`, mvs,
        "The four little tips spin on their own and affect nothing else — that is why they are always left until last.");
    }
    const check = p0.clone();
    for (const s of steps) check.applyMoves(s.moves);
    return { ok: check.isSolved(), steps, verified: check.isSolved(), faceColours: fc };
  }

  RT.Pyraminx = Pyraminx;
  RT.solvePyraminx = solvePyraminx;
  RT._pyra = { VN, FN, FV, FACE_ORDER, SLOT, VPERM, FPERM, EDGE_LIST, faceColours, PYRA_COLORS, mvName, seqName, findSlot, GENS };
})(window.RT);
