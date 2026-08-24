/* ============================================================
   Rubix Teacher — application shell
   ============================================================ */
(function (RT) {
  const { Cube, Pyraminx, COLORS, seqToString, randomScramble, parseSeq } = RT;
  const P = RT._pyra;
  const $ = s => document.querySelector(s);
  const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const S = {
    kind: 'cube', n: 3, mode: 'solve',
    cube: new Cube(3), pyra: new Pyraminx(),
    paint: 0, solution: null, stepIx: -1, display: null, painting: false
  };

  /* ---------------------------------------------------------------- */
  /* geometry helpers                                                  */
  /* ---------------------------------------------------------------- */
  const NET_POS = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [3, 1]];   // U R F D L B
  function cellSize() { const n = S.n; return Math.max(6, Math.min(34, Math.floor(720 / (4 * n)))); }

  function drawNet(canvas, cube) {
    const n = cube.n, cs = cellSize(), gap = Math.max(3, Math.round(cs * .35));
    const fw = n * cs;
    const top = cs >= 14 ? 13 : 2;
    const W = 4 * fw + 3 * gap + 2, H = 3 * fw + 2 * gap + 2 + top;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const line = cs >= 12 ? 1 : 0;
    for (let f = 0; f < 6; f++) {
      const [px, py] = NET_POS[f];
      const ox = px * (fw + gap) + 1, oy = py * (fw + gap) + 1 + top;
      g.fillStyle = '#0b0e13'; g.fillRect(ox - 2, oy - 2, fw + 4, fw + 4);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        g.fillStyle = COLORS[cube.s[f][r][c]].hex;
        g.fillRect(ox + c * cs + line, oy + r * cs + line, cs - line * 2, cs - line * 2);
      }
      if (cs >= 14) {
        g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 10px ui-sans-serif,system-ui';
        g.fillText(RT.FACE_NAMES[f], ox + 2, oy - 4);
      }
    }
    canvas._geo = { cs, gap, fw, n, top };
  }
  function netHit(canvas, x, y) {
    const geo = canvas._geo; if (!geo) return null;
    const { cs, gap, fw, n, top } = geo;
    for (let f = 0; f < 6; f++) {
      const [px, py] = NET_POS[f];
      const ox = px * (fw + gap) + 1, oy = py * (fw + gap) + 1 + top;
      if (x >= ox && x < ox + fw && y >= oy && y < oy + fw) {
        return { f, r: Math.min(n - 1, Math.floor((y - oy) / cs)), c: Math.min(n - 1, Math.floor((x - ox) / cs)) };
      }
    }
    return null;
  }

  /* isometric preview of U / F / R */
  function drawIso(canvas, cube) {
    const n = cube.n;
    const size = 300, s = Math.min(11, (size * 0.62) / n);
    const w = s * 0.866, h2 = s * 0.5, dn = s;
    const dpr = window.devicePixelRatio || 1;
    const W = size, H = size;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const ax = W / 2, ay = H / 2 - n * (s * 0.5 + s * 0.5) / 2 - 6;
    const u = [w, h2], v = [-w, h2], d = [0, dn];
    const add = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k];
    const quad = (pts, col) => {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < 4; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath(); g.fillStyle = col; g.fill();
      if (s >= 7) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke(); }
    };
    const shade = (hex, k) => {
      const m = /^#(\w\w)(\w\w)(\w\w)$/.exec(hex); if (!m) return hex;
      const c = [1, 2, 3].map(i => Math.round(parseInt(m[i], 16) * k));
      return 'rgb(' + c.join(',') + ')';
    };
    const apex = [ax, ay];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {   // U
      const A = add(add(apex, u, c), v, r);
      quad([A, add(A, u, 1), add(add(A, u, 1), v, 1), add(A, v, 1)], shade(COLORS[cube.s[0][r][c]].hex, 1));
    }
    const fO = add(apex, v, n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {   // F
      const A = add(add(fO, u, c), d, r);
      quad([A, add(A, u, 1), add(add(A, u, 1), d, 1), add(A, d, 1)], shade(COLORS[cube.s[2][r][c]].hex, .78));
    }
    const rO = add(apex, u, n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {   // R  (col 0 = front)
      const A = add(add(rO, v, n - c), d, r);
      quad([A, add(A, v, -1), add(add(A, v, -1), d, 1), add(A, d, 1)], shade(COLORS[cube.s[1][r][c]].hex, .58));
    }
  }

  /* ---------------- pyraminx drawing ---------------- */
  const PY_LAYOUT = [{ x: 0, y: 0, n: 'F' }, { x: 1, y: 0, n: 'L' }, { x: 0, y: 1, n: 'R' }, { x: 1, y: 1, n: 'D' }];
  function pyTris(cx, y0, Wd, Ht) {
    const out = [];
    for (let i = 0; i < 3; i++) {
      const ty = y0 + i * Ht / 3, by = y0 + (i + 1) * Ht / 3;
      const tl = cx - Wd * i / 6, bl = cx - Wd * (i + 1) / 6, cw = Wd / 3;
      for (let j = 0; j <= i; j++) {
        out.push([[tl + j * cw, ty], [bl + j * cw, by], [bl + (j + 1) * cw, by]]);       // up
        if (j < i) out.push([[tl + j * cw, ty], [tl + (j + 1) * cw, ty], [bl + (j + 1) * cw, by]]); // down
      }
    }
    /* reorder to  up0,down0,up1,down1,up2  per row */
    const rows = [[0], [], []]; const res = [];
    let k = 0;
    for (let i = 0; i < 3; i++) {
      const ups = [], downs = [];
      for (let j = 0; j <= i; j++) { ups.push(out[k++]); if (j < i) downs.push(out[k++]); }
      for (let j = 0; j <= i; j++) { res.push(ups[j]); if (j < i) res.push(downs[j]); }
    }
    return res;
  }
  function drawPyra(canvas, py) {
    const Wd = 210, Ht = 182, pad = 16;
    const W = 2 * Wd + 3 * pad, H = 2 * Ht + 3 * pad + 22;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const geo = [];
    PY_LAYOUT.forEach((L, f) => {
      const cx = pad + L.x * (Wd + pad) + Wd / 2;
      const y0 = pad + 16 + L.y * (Ht + pad + 16);
      const tris = pyTris(cx, y0, Wd, Ht);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '600 11px ui-sans-serif,system-ui';
      g.fillText(P.FN[f] + ' face', cx - Wd / 2, y0 - 5);
      tris.forEach((t, i) => {
        g.beginPath(); g.moveTo(t[0][0], t[0][1]); g.lineTo(t[1][0], t[1][1]); g.lineTo(t[2][0], t[2][1]); g.closePath();
        g.fillStyle = P.PYRA_COLORS[py.s[f * 9 + i]].hex; g.fill();
        g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.2; g.stroke();
      });
      geo.push(tris);
    });
    canvas._pyGeo = geo;
  }
  function pyHit(canvas, x, y) {
    const geo = canvas._pyGeo; if (!geo) return null;
    const sign = (a, b, c) => (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) {
      const t = geo[f][i], p = [x, y];
      const d1 = sign(p, t[0], t[1]), d2 = sign(p, t[1], t[2]), d3 = sign(p, t[2], t[0]);
      const neg = (d1 < 0) || (d2 < 0) || (d3 < 0), pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      if (!(neg && pos)) return { f, i };
    }
    return null;
  }

  /* ---------------------------------------------------------------- */
  /* rendering                                                         */
  /* ---------------------------------------------------------------- */
  function paletteColors() { return S.kind === 'pyraminx' ? P.PYRA_COLORS : COLORS; }

  function renderPalette() {
    const box = $('#palette'); box.innerHTML = '';
    paletteColors().forEach(c => {
      const b = el('div', 'swatch' + (S.paint === c.id ? ' on' : ''));
      b.style.background = c.hex; b.title = c.name;
      b.appendChild(el('small', '', c.name));
      b.onclick = () => { S.paint = c.id; renderPalette(); };
      box.appendChild(b);
    });
  }

  function currentDisplay() {
    if (S.display) return S.display;
    return S.kind === 'pyraminx' ? S.pyra : S.cube;
  }

  function drawTeachMini() {
    const t = document.getElementById("netT");
    if (!t || S.mode !== "teach") return;
    t.style.display = "";
    if (S.kind === "pyraminx") drawPyra(t, currentDisplay()); else drawNet(t, currentDisplay());
  }

  function renderPuzzle() {
    drawTeachMini();
    const net = $('#net'), iso = $('#iso');
    const isoCard = document.getElementById("isoCard");
    if (S.kind === "pyraminx") {
      net.style.display = ""; if (isoCard) isoCard.style.display = "none";
      drawPyra(net, currentDisplay());
    } else {
      net.style.display = ""; if (isoCard) isoCard.style.display = "";
      drawNet(net, currentDisplay());
      drawIso(iso, currentDisplay());
    }
  }

  function renderSizes() {
    const box = $('#sizes'); box.innerHTML = '';
    for (let i = 1; i <= 21; i++) {
      const b = el('button', 'sz' + (S.kind === 'cube' && S.n === i ? ' on' : ''), i + '×' + i);
      b.onclick = () => setPuzzle('cube', i);
      box.appendChild(b);
    }
    const p = el('button', 'sz pyra' + (S.kind === 'pyraminx' ? ' on' : ''), '▲ Pyraminx');
    p.onclick = () => setPuzzle('pyraminx', 0);
    box.appendChild(p);
  }

  function setPuzzle(kind, n) {
    S.kind = kind; if (kind === 'cube') S.n = n;
    S.cube = new Cube(S.n); S.pyra = new Pyraminx();
    S.solution = null; S.stepIx = -1; S.display = null; S.paint = 0;
    renderSizes(); renderPalette(); renderPuzzle(); renderStatus(null); renderSteps();
    document.getElementById("puzzleName").textContent = kind === "pyraminx" ? "Pyraminx" : S.n + "\u00d7" + S.n + "\u00d7" + S.n;
    document.getElementById("paintHint").innerHTML = kind === "pyraminx"
      ? "Click a colour, then click the small triangles to match your Pyraminx. Each of the four faces is drawn as a triangle: the corner tips are the outermost triangles, and the middle of each side is an edge piece."
      : "Click a colour, then click stickers to paint the puzzle exactly as it looks in your hand. Drag to paint several at once. F is the front face, U is up, D is down, B is the back \u2014 B is drawn as if you rotated the cube to the right to look at it.";
    if (S.mode === 'teach') renderTeach();
  }

  function renderStatus(msg, cls) {
    const b = $('#status');
    if (!msg) { b.style.display = 'none'; return; }
    b.style.display = ''; b.className = 'status ' + (cls || 'info'); b.innerHTML = msg;
  }

  function renderSteps() {
    const box = $('#steps'); box.innerHTML = '';
    const sol = S.solution;
    if (!sol || !sol.steps || !sol.steps.length) {
      box.appendChild(el('p', 'hint', sol ? '' : 'Paint your puzzle, then press <b>Solve</b>. The steps appear here — click any step to jump to it.'));
      $('#playbar').style.display = 'none';
      return;
    }
    $('#playbar').style.display = '';
    sol.steps.forEach((st, i) => {
      const d = el('div', 'step' + (i === S.stepIx ? ' on' : ''));
      const notation = st.notation || seqToString(st.moves);
      d.appendChild(el('div', 't', `<div><span class="phase-pill">${i + 1}</span>${st.title}</div><span>${st.moves.length} move${st.moves.length === 1 ? '' : 's'}</span>`));
      d.appendChild(el('div', 'mv', notation));
      if (st.note) d.appendChild(el('div', 'no', st.note));
      d.onclick = () => gotoStep(i);
      box.appendChild(d);
    });
    const on = box.children[S.stepIx];
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }

  function gotoStep(i) {
    const sol = S.solution; if (!sol) return;
    S.stepIx = Math.max(-1, Math.min(sol.steps.length - 1, i));
    const base = S.kind === 'pyraminx' ? S.pyra.clone() : S.cube.clone();
    for (let k = 0; k <= S.stepIx; k++) {
      if (S.kind === 'pyraminx') base.applyMoves(sol.steps[k].moves);
      else base.applyAll(sol.steps[k].moves);
    }
    S.display = base;
    renderPuzzle(); renderSteps();
    $('#stepLabel').textContent = S.stepIx < 0 ? 'Start' : `Step ${S.stepIx + 1} of ${sol.steps.length}`;
  }

  /* ---------------------------------------------------------------- */
  /* actions                                                           */
  /* ---------------------------------------------------------------- */
  function doScramble() {
    S.solution = null; S.stepIx = -1; S.display = null;
    if (S.kind === 'pyraminx') {
      S.pyra = new Pyraminx();
      for (let i = 0; i < 25; i++) S.pyra.apply((Math.random() * 4) | 0, 1 + ((Math.random() * 2) | 0), Math.random() < .25);
    } else {
      S.cube = new Cube(S.n);
      S.cube.applyAll(randomScramble(S.n, S.n <= 3 ? 25 : 20 * S.n));
    }
    renderPuzzle(); renderSteps(); renderStatus('Scrambled. Press <b>Solve</b> to get the walkthrough.', 'info');
  }
  function doReset() {
    S.solution = null; S.stepIx = -1; S.display = null;
    if (S.kind === 'pyraminx') S.pyra = new Pyraminx(); else S.cube = new Cube(S.n);
    renderPuzzle(); renderSteps(); renderStatus(null);
  }
  function doFillFace() {
    if (S.kind === 'pyraminx') return;
    renderStatus('Click any sticker to paint it with the selected colour. Drag to paint several.', 'info');
  }

  function validate() {
    if (S.kind === 'pyraminx') {
      const fc = P.faceColours(S.pyra);
      if (!fc) return 'The four corner pieces do not agree on a colour scheme. Check the three stickers around each corner.';
      const cnt = new Array(4).fill(0); S.pyra.s.forEach(c => cnt[c]++);
      for (let i = 0; i < 4; i++) if (cnt[i] !== 9) return `You have ${cnt[i]} ${P.PYRA_COLORS[i].name.toLowerCase()} stickers — every colour needs exactly 9.`;
      return null;
    }
    const n = S.n, need = n * n, cnt = new Array(6).fill(0);
    for (let f = 0; f < 6; f++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cnt[S.cube.s[f][r][c]]++;
    for (let i = 0; i < 6; i++) if (cnt[i] !== need) return `You have ${cnt[i]} ${COLORS[i].name.toLowerCase()} stickers but every colour needs exactly ${need}. Fix the counts and try again.`;
    return null;
  }

  function doSolve() {
    const bad = validate();
    if (bad) { renderStatus('⚠ ' + bad, 'err'); return; }
    renderStatus('Working…', 'info');
    setTimeout(() => {
      let res;
      try {
        if (S.kind === 'pyraminx') res = RT.solvePyraminx(S.pyra);
        else if (S.n === 1) res = { ok: true, steps: [], trivial: true };
        else if (S.n === 2) res = RT.solve2x2(S.cube);
        else if (S.n === 3) res = RT.solve3x3(S.cube);
        else res = { ok: false, unsupported: true };
      } catch (e) { res = { ok: false, reason: e.message }; }

      if (res.unsupported) {
        S.solution = null; S.stepIx = -1; S.display = null; renderSteps();
        renderStatus(
          `<b>The automatic solver does not yet cover ${S.n}×${S.n}.</b><br>` +
          `1×1, 2×2, 3×3 and the Pyraminx all solve completely and are verified move-by-move. ` +
          `For ${S.n}×${S.n} the centre-building stage is still incomplete, and I would rather show you nothing than show you a walkthrough that does not work.<br><br>` +
          `<b>Teaching mode does cover this cube fully</b> — the reduction method, the centre and edge-pairing algorithms, and both parity cases. Switch to <b>Teach</b> above.`, 'warn');
        return;
      }
      if (!res.ok) {
        S.solution = null; renderSteps();
        renderStatus('⚠ Could not solve this state' + (res.reason ? ': ' + res.reason : '') +
          '. That usually means the colours do not describe a real, reachable puzzle — for example two pieces painted identically, or one corner twisted in a way a physical cube cannot reach.', 'err');
        return;
      }
      S.solution = res; S.stepIx = -1; S.display = null;
      if (res.trivial || !res.steps.length) {
        renderSteps();
        renderStatus(S.n === 1 ? '✔ A 1×1 is always solved. There is genuinely nothing to do.' : '✔ Already solved — no moves needed.', 'ok');
        return;
      }
      const total = res.steps.reduce((a, s) => a + s.moves.length, 0);
      renderStatus(`✔ Solved and verified: <b>${res.steps.length} steps, ${total} moves.</b> Click a step to jump to it, or use the arrows to walk through.`, 'ok');
      renderSteps(); gotoStep(-1);
    }, 20);
  }

  /* ---------------------------------------------------------------- */
  /* teaching mode                                                     */
  /* ---------------------------------------------------------------- */
  function renderTeach() {
    const L = RT.lessonFor(S.kind, S.n);
    const box = $('#teachBody'); box.innerHTML = '';
    box.appendChild(el('h3', '', L.title));
    box.appendChild(el('p', '', L.intro));

    const nd = el('details', 'lesson');
    nd.appendChild(el('summary', '', '<span class="num">?</span> How to read the notation'));
    const nb = el('div', 'body');
    const tb = el('table', 'notation');
    L.notation.forEach(([k, v]) => { tb.innerHTML += `<tr><td>${k}</td><td>${v}</td></tr>`; });
    nb.appendChild(tb); nd.appendChild(nb); box.appendChild(nd);

    L.steps.forEach((st, i) => {
      const d = el('details', 'lesson');
      if (i === 0) d.open = true;
      const tags = (st.tags || []).map(t => `<span class="tag">${t}</span>`).join('');
      d.appendChild(el('summary', '', `<span class="num">${i + 1}</span><span>${st.h}</span><span style="margin-left:auto">${tags}</span>`));
      d.appendChild(el('div', 'body', st.body));
      box.appendChild(d);
    });

    box.querySelectorAll('.alg').forEach(a => {
      a.title = 'Click to run this on the puzzle above';
      a.onclick = () => runAlg(a.textContent.trim());
    });
  }

  function runAlg(text) {
    if (S.kind === 'pyraminx') {
      const map = { U: 0, L: 1, R: 2, B: 3 };
      const ms = [];
      text.replace(/([ULRBulrb])('?)/g, (_, c, p) => {
        ms.push({ v: map[c.toUpperCase()], dir: p ? 2 : 1, tip: c === c.toLowerCase() }); return '';
      });
      S.pyra.applyMoves(ms);
    } else {
      S.cube.applyAll(parseSeq(text, S.n));
    }
    S.solution = null; S.stepIx = -1; S.display = null;
    renderPuzzle();
    drawTeachMini();
    renderStatus(`Ran <b>${text}</b> — watch what moved.`, 'info');
  }

  function setMode(m) {
    S.mode = m;
    $('#tabSolve').classList.toggle('on', m === 'solve');
    $('#tabTeach').classList.toggle('on', m === 'teach');
    $('#solvePane').style.display = m === 'solve' ? '' : 'none';
    $('#teachPane').style.display = m === 'teach' ? '' : 'none';
    if (m === "teach") { renderTeach(); drawTeachMini(); }
  }

  /* ---------------------------------------------------------------- */
  /* wiring                                                            */
  /* ---------------------------------------------------------------- */
  function paintAt(ev) {
    const cv = $('#net'), rect = cv.getBoundingClientRect();
    const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
    if (S.kind === 'pyraminx') {
      const h = pyHit(cv, x, y); if (!h) return;
      S.pyra.s[h.f * 9 + h.i] = S.paint;
    } else {
      const h = netHit(cv, x, y); if (!h) return;
      S.cube.s[h.f][h.r][h.c] = S.paint;
    }
    S.solution = null; S.stepIx = -1; S.display = null;
    renderPuzzle();
  }

  function boot() {
    renderSizes(); renderPalette(); renderPuzzle(); renderSteps();
    $('#puzzleName').textContent = '3×3×3';

    const cv = $('#net');
    cv.addEventListener('mousedown', e => { S.painting = true; paintAt(e); });
    window.addEventListener('mouseup', () => { S.painting = false; });
    cv.addEventListener('mousemove', e => { if (S.painting) paintAt(e); });
    cv.addEventListener('touchstart', e => { e.preventDefault(); paintAt(e.touches[0]); }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); paintAt(e.touches[0]); }, { passive: false });

    $('#btnSolve').onclick = doSolve;
    $('#btnScramble').onclick = doScramble;
    $('#btnReset').onclick = doReset;
    $('#btnHelp').onclick = doFillFace;
    const apply = () => {
      const box = document.getElementById("movesIn");
      const txt = (box.value || "").trim();
      if (!txt) return;
      try { runAlg(txt); } catch (err) { renderStatus("Could not read those moves. Try something like R U R\u0027 U\u0027", "err"); }
      box.value = "";
    };
    document.getElementById("btnApply").onclick = apply;
    document.getElementById("movesIn").addEventListener("keydown", e => { if (e.key === "Enter") apply(); });
    document.getElementById("btnTeachReset").onclick = () => { doReset(); drawTeachMini(); };
    $('#tabSolve').onclick = () => setMode('solve');
    $('#tabTeach').onclick = () => setMode('teach');
    $('#prev').onclick = () => gotoStep(S.stepIx - 1);
    $('#next').onclick = () => gotoStep(S.stepIx + 1);
    $('#first').onclick = () => gotoStep(-1);
    $('#last').onclick = () => gotoStep(S.solution ? S.solution.steps.length - 1 : -1);
    window.addEventListener('keydown', e => {
      if (S.mode !== 'solve' || !S.solution) return;
      if (e.key === 'ArrowRight') { gotoStep(S.stepIx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { gotoStep(S.stepIx - 1); e.preventDefault(); }
    });
  }
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window.RT);
