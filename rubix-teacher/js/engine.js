/* ============================================================
   Rubix Teacher — Cube Engine
   Supports NxN cubes for N = 1..21.

   Facelet model:  s[face][row][col],  face order U R F D L B
     U : row 0 = BACK  .. row n-1 = FRONT ,  col 0 = LEFT  .. n-1 = RIGHT
     D : row 0 = FRONT .. row n-1 = BACK  ,  col 0 = LEFT  .. n-1 = RIGHT
     F : row 0 = TOP   .. row n-1 = BOTTOM,  col 0 = LEFT  .. n-1 = RIGHT
     B : row 0 = TOP   .. row n-1 = BOTTOM,  col 0 = RIGHT .. n-1 = LEFT
     R : row 0 = TOP   .. row n-1 = BOTTOM,  col 0 = FRONT .. n-1 = BACK
     L : row 0 = TOP   .. row n-1 = BOTTOM,  col 0 = BACK  .. n-1 = FRONT
   ============================================================ */

const U = 0, R = 1, F = 2, D = 3, L = 4, B = 5;
const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'];
const FACE_IDX = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };
const OPPOSITE = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' };

/* Colour palette (index === default face it belongs to) */
const COLORS = [
  { id: 0, name: 'White',  hex: '#f8f8f8', face: 'U' },
  { id: 1, name: 'Red',    hex: '#d92b2b', face: 'R' },
  { id: 2, name: 'Green',  hex: '#1fa84a', face: 'F' },
  { id: 3, name: 'Yellow', hex: '#f5d020', face: 'D' },
  { id: 4, name: 'Orange', hex: '#f07818', face: 'L' },
  { id: 5, name: 'Blue',   hex: '#1a5fd0', face: 'B' }
];
const COLOR_PAIRS = [[0, 3], [1, 4], [2, 5]]; // opposite colours

/* ------------------------------------------------------------------ */
/* Cube                                                                */
/* ------------------------------------------------------------------ */
class Cube {
  constructor(n, state) {
    this.n = n;
    this.s = state || Cube.solvedState(n);
  }

  static solvedState(n) {
    const st = [];
    for (let f = 0; f < 6; f++) {
      const face = [];
      for (let r = 0; r < n; r++) face.push(new Array(n).fill(f));
      st.push(face);
    }
    return st;
  }

  clone() {
    const st = this.s.map(f => f.map(r => r.slice()));
    return new Cube(this.n, st);
  }

  copyFrom(other) {
    const n = this.n;
    for (let f = 0; f < 6; f++)
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) this.s[f][r][c] = other.s[f][r][c];
  }

  isSolved() {
    for (let f = 0; f < 6; f++) {
      const c0 = this.s[f][0][0];
      for (let r = 0; r < this.n; r++)
        for (let c = 0; c < this.n; c++) if (this.s[f][r][c] !== c0) return false;
    }
    return true;
  }

  /* --- face rotation in place ------------------------------------- */
  rotFace(f, cw) {
    const n = this.n, a = this.s[f];
    const t = a.map(r => r.slice());
    if (cw) {
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) a[r][c] = t[n - 1 - c][r];
    } else {
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) a[r][c] = t[c][n - 1 - r];
    }
  }

  /* --- one quarter turn of a single layer --------------------------
     axis 0 : "R" axis, layer k counted from the RIGHT face  (cw = R dir)
     axis 1 : "U" axis, layer k counted from the UP face     (cw = U dir)
     axis 2 : "F" axis, layer k counted from the FRONT face  (cw = F dir)
  ------------------------------------------------------------------ */
  quarter(axis, k, cw) {
    const n = this.n, s = this.s;
    if (!cw) { this.quarter(axis, k, true); this.quarter(axis, k, true); this.quarter(axis, k, true); return; }

    if (axis === 0) {
      const j = n - 1 - k, jb = n - 1 - j;
      const t = new Array(n);
      for (let i = 0; i < n; i++) t[i] = s[U][i][j];
      for (let i = 0; i < n; i++) s[U][i][j] = s[F][i][j];
      for (let i = 0; i < n; i++) s[F][i][j] = s[D][i][j];
      for (let i = 0; i < n; i++) s[D][i][j] = s[B][n - 1 - i][jb];
      for (let i = 0; i < n; i++) s[B][n - 1 - i][jb] = t[i];
      if (k === 0) this.rotFace(R, true);
      if (k === n - 1) this.rotFace(L, false);

    } else if (axis === 1) {
      const t = s[F][k].slice();
      for (let c = 0; c < n; c++) s[F][k][c] = s[R][k][c];
      for (let c = 0; c < n; c++) s[R][k][c] = s[B][k][c];
      for (let c = 0; c < n; c++) s[B][k][c] = s[L][k][c];
      for (let c = 0; c < n; c++) s[L][k][c] = t[c];
      if (k === 0) this.rotFace(U, true);
      if (k === n - 1) this.rotFace(D, false);

    } else {
      const ur = n - 1 - k, lc = n - 1 - k;
      const t = new Array(n);
      for (let c = 0; c < n; c++) t[c] = s[U][ur][c];                 // save U row
      for (let c = 0; c < n; c++) s[U][ur][c] = s[L][n - 1 - c][lc];  // L col -> U row
      for (let c = 0; c < n; c++) s[L][c][lc] = s[D][k][c];           // D row -> L col
      for (let c = 0; c < n; c++) s[D][k][c] = s[R][n - 1 - c][k];    // R col -> D row
      for (let c = 0; c < n; c++) s[R][c][k] = t[c];                  // U row -> R col
      if (k === 0) this.rotFace(F, true);
      if (k === n - 1) this.rotFace(B, false);
    }
  }

  applyMove(m) {
    const n = this.n;
    const spec = MOVE_AXIS[m.f];
    if (!spec) return this;
    const [axis, rev] = spec;
    const dir = m.dir; // 1,2,3
    let layers;
    if (m.f === 'x' || m.f === 'y' || m.f === 'z') {
      layers = [];
      for (let k = 0; k < n; k++) layers.push(k);
    } else if (m.inner) {
      layers = [m.w - 1];
    } else {
      layers = [];
      for (let k = 0; k < m.w; k++) layers.push(k);
    }
    for (const k0 of layers) {
      const k = rev ? n - 1 - k0 : k0;
      const cw = rev ? false : true;
      const times = dir;
      for (let t = 0; t < times; t++) this.quarter(axis, k, cw);
    }
    return this;
  }

  applyAll(moves) { for (const m of moves) this.applyMove(m); return this; }
}

/* face letter -> [axis, reversedDirection] */
const MOVE_AXIS = {
  R: [0, false], L: [0, true], x: [0, false],
  U: [1, false], D: [1, true], y: [1, false],
  F: [2, false], B: [2, true], z: [2, false]
};

/* ------------------------------------------------------------------ */
/* Moves                                                               */
/* ------------------------------------------------------------------ */
/* A move = { f:'R', w:1, inner:false, dir:1 }
   w      = number of layers (outer block) when inner === false
   inner  = true -> only the single layer at depth w (1-indexed)        */
function mv(f, dir = 1, w = 1, inner = false) { return { f, dir, w, inner }; }

function invMove(m) { return { f: m.f, w: m.w, inner: m.inner, dir: 4 - m.dir === 4 ? 2 : (m.dir === 2 ? 2 : 4 - m.dir) }; }
function invSeq(seq) { return seq.slice().reverse().map(invMove); }

function moveToString(m) {
  let base = m.f;
  let pre = '';
  if (m.f === 'x' || m.f === 'y' || m.f === 'z') {
    // whole cube
  } else if (m.inner) {
    pre = m.w > 1 ? String(m.w) : '';
  } else if (m.w === 2) {
    base = m.f + 'w';
  } else if (m.w > 2) {
    pre = String(m.w); base = m.f + 'w';
  }
  const suf = m.dir === 2 ? '2' : (m.dir === 3 ? "'" : '');
  return pre + base + suf;
}

function seqToString(seq) { return seq.map(moveToString).join(' '); }

/* Parse "R U R' 3Fw2 2L' x y'" */
function parseSeq(str, n) {
  const out = [];
  const re = /([0-9]*)([URFDLBurfdlbMESxyz])(w?)([2']?)/g;
  let mres;
  while ((mres = re.exec(str)) !== null) {
    const num = mres[1] ? parseInt(mres[1], 10) : 0;
    let letter = mres[2];
    const wide = mres[3] === 'w';
    const suf = mres[4];
    const dir = suf === '2' ? 2 : (suf === "'" ? 3 : 1);
    let f, w = 1, inner = false;
    if ('MES'.includes(letter)) {
      const mid = Math.floor((n - 1) / 2);
      if (letter === 'M') { out.push({ f: 'L', w: mid + 1, inner: true, dir }); }
      if (letter === 'E') { out.push({ f: 'D', w: mid + 1, inner: true, dir }); }
      if (letter === 'S') { out.push({ f: 'F', w: mid + 1, inner: true, dir }); }
      continue;
    }
    if ('xyz'.includes(letter)) { out.push({ f: letter, w: n, inner: false, dir }); continue; }
    if (letter === letter.toLowerCase()) { f = letter.toUpperCase(); w = 2; }
    else { f = letter; }
    if (wide) { w = num >= 2 ? num : 2; }
    else if (num >= 2) { w = num; inner = true; }
    out.push({ f, w, inner, dir });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Move helpers used by the solvers                                    */
/* ------------------------------------------------------------------ */
function seq(str, n) { return parseSeq(str, n); }

/* Compress: merge consecutive same-layer moves, drop no-ops */
function tidy(moves) {
  const out = [];
  for (const m of moves) {
    if (m.dir % 4 === 0) continue;
    const p = out[out.length - 1];
    if (p && p.f === m.f && p.w === m.w && !!p.inner === !!m.inner) {
      const d = (p.dir + m.dir) % 4;
      out.pop();
      if (d !== 0) out.push({ f: m.f, w: m.w, inner: m.inner, dir: d });
    } else out.push({ f: m.f, w: m.w, inner: m.inner, dir: m.dir });
  }
  return out;
}

/* random scramble */
function randomScramble(n, len) {
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const out = [];
  let last = '';
  const maxW = Math.max(1, Math.floor(n / 2));
  for (let i = 0; i < len; i++) {
    let f;
    do { f = faces[(Math.random() * 6) | 0]; } while (f === last || OPPOSITE[f] === last);
    last = f;
    const w = n <= 3 ? 1 : 1 + ((Math.random() * maxW) | 0);
    out.push({ f, w, inner: false, dir: 1 + ((Math.random() * 3) | 0) });
  }
  return out;
}

if (typeof window !== 'undefined') {
  window.RT = window.RT || {};
  Object.assign(window.RT, {
    Cube, mv, invMove, invSeq, moveToString, seqToString, parseSeq, seq, tidy,
    randomScramble, COLORS, COLOR_PAIRS, FACE_NAMES, FACE_IDX, OPPOSITE,
    U, R, F, D, L, B
  });
}
