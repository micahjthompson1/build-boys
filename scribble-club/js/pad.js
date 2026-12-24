/* The sheet of paper: draws strokes with finger, mouse or stylus, on a 400 x 400 grid.
   Crayon and shading go on their own layer under the pencil, so they never hide the lines. */
const Pad = (() => {
  const RES = 1000; // canvas pixels per side

  const paint = (ctx, stroke, scale) => {
    const p = stroke.p, w = stroke.w;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = stroke.t === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = stroke.c;
    if (stroke.t === 'shade') ctx.globalAlpha = .22; // see-through, so layers build up darker
    ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    if (p.length < 4) { ctx.arc(p[0], p[1], w / 2, 0, 7); ctx.fill(); }
    else {
      ctx.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      ctx.lineTo(p[p.length - 2], p[p.length - 1]);
      ctx.stroke();
    }
    ctx.restore();
  };
  const on = (stroke, layer) => stroke.t === 'eraser' || (stroke.t !== 'pencil') === (layer === 'crayon');

  // Draw a finished picture into one canvas, for the sketchbook.
  const render = (canvas, strokes) => {
    const size = canvas.width, out = canvas.getContext('2d');
    for (const layer of ['crayon', 'pencil']) {
      const t = document.createElement('canvas'); t.width = t.height = size;
      const ctx = t.getContext('2d');
      strokes.filter(s => on(s, layer)).forEach(s => paint(ctx, s, size / 400));
      out.drawImage(t, 0, 0);
    }
  };

  const create = (crayon, pencil, strokes, tool, changed) => {
    const layers = { crayon, pencil }, ctx = {};
    for (const k in layers) { layers[k].width = layers[k].height = RES; ctx[k] = layers[k].getContext('2d'); }
    let live = null, pointer = null, frame = 0;
    const redraw = (only = Object.keys(ctx)) => {
      for (const k of only) { ctx[k].clearRect(0, 0, RES, RES); [...strokes, ...(live ? [live] : [])].forEach(s => on(s, k) && paint(ctx[k], s, RES / 400)); }
    };
    const at = ev => {
      const r = pencil.getBoundingClientRect(), f = v => Math.round(v * 10) / 10;
      return [f((ev.clientX - r.left) / r.width * 400), f((ev.clientY - r.top) / r.height * 400)];
    };
    const extend = ev => {
      const [x, y] = at(ev), p = live.p, l = p.length;
      if (Math.hypot(x - p[l - 2], y - p[l - 1]) < 1.5) return;
      p.push(x, y);
      // Shading is see-through, so overlapping pieces of one stroke would show. Repaint it whole.
      if (live.t === 'shade') { frame ||= requestAnimationFrame(() => { frame = 0; redraw(['crayon']); }); return; }
      const from = Math.max(0, l - 6);
      for (const k in ctx) if (on(live, k)) paint(ctx[k], { ...live, p: p.slice(from) }, RES / 400);
    };
    pencil.addEventListener('pointerdown', ev => {
      if (pointer !== null || ev.button) return;
      ev.preventDefault();
      pointer = ev.pointerId;
      try { pencil.setPointerCapture(pointer); } catch { /* the pointer has already gone */ }
      live = { ...tool(), p: at(ev) };
      for (const k in ctx) if (on(live, k)) paint(ctx[k], live, RES / 400);
    });
    pencil.addEventListener('pointermove', ev => {
      if (ev.pointerId !== pointer) return;
      const all = ev.getCoalescedEvents?.() || [];
      (all.length ? all : [ev]).forEach(extend);
    });
    const end = ev => {
      if (ev.pointerId !== pointer) return;
      strokes.push(live); live = pointer = null;
      redraw(); changed();
    };
    pencil.addEventListener('pointerup', end);
    pencil.addEventListener('pointercancel', end);
    redraw();

    return {
      undo() { if (live || !strokes.length) return; strokes.pop(); redraw(); changed(); },
      // Compare the pencil lines with points sampled along the guide.
      compare(points) {
        const N = 100, reach = 3; // each cell is 4 units, so "near" is about 12
        const t = document.createElement('canvas'); t.width = t.height = N;
        const c = t.getContext('2d', { willReadFrequently: true });
        c.drawImage(pencil, 0, 0, N, N);
        const px = c.getImageData(0, 0, N, N).data, near = new Uint8Array(N * N);
        let hit = 0, ink = 0, tidy = 0;
        for (const [x, y] of points) {
          const cx = Math.round(x / 4), cy = Math.round(y / 4); let found = false;
          for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
            const X = cx + i, Y = cy + j;
            if (X < 0 || Y < 0 || X >= N || Y >= N || i * i + j * j > reach * reach + 1) continue;
            near[Y * N + X] = 1;
            if (px[(Y * N + X) * 4 + 3] > 24) found = true;
          }
          if (found) hit++;
        }
        for (let i = 0; i < N * N; i++) if (px[i * 4 + 3] > 24) { ink++; tidy += near[i]; }
        return { cover: hit / points.length, tidy: ink ? tidy / ink : 0 };
      },
    };
  };
  return { create, render };
})();
