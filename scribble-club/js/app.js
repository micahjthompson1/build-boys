/* Screens and navigation. */
{
  const C = Content, P = Progress, KEY = 'scribble-club';
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const view = $('#view'), dlg = $('#dlg');
  const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- saved progress ---------- */
  let state = P.fresh(), warned = false;
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }; // storage is off or damaged
  const family = P.people(read(KEY + '-people'));
  const me = () => family.list.find(p => p.id === family.now);
  const keyFor = id => id === 'first' ? KEY : `${KEY}:${id}`;
  state = P.restore(read(keyFor(family.now)));
  const save = () => {
    try { localStorage.setItem(keyFor(family.now), JSON.stringify(state)); return true; }
    catch { if (!warned) { warned = true; toast('This browser is not saving your progress'); } return false; }
  };
  const today = () => { const d = new Date(), two = v => String(v).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

  /* ---------- small pieces ---------- */
  const ICON = {
    home: 'M4 11 L12 4 L20 11 M6 10 V20 H18 V10', learn: 'M4 20 L5 15 L16 4 L20 8 L9 19 Z M13 7 L17 11', search: 'M11 4 A7 7 0 1 0 11 18 A7 7 0 1 0 11 4 M16 16 L21 21',
    book: 'M6 3 H19 V21 H6 Z M3 7 H8 M3 12 H8 M3 17 H8', lock: 'M6 11 H18 V20 H6 Z M8.5 11 V8 A3.5 3.5 0 0 1 15.500 8 V11', back: 'M15 5 L8 12 L15 19', next: 'M9 5 L16 12 L9 19',
    play: 'M8 5 L19 12 L8 19 Z', pause: 'M8 5 V19 M16 5 V19', undo: 'M9 5 L4 10 L9 15 M4 10 H14 A5 5 0 0 1 14 20 H11', pencil: 'M4 20 L5 15 L16 4 L20 8 L9 19 Z',
    crayon: 'M9 21 V10 L12 3 L15 10 V21 Z M9 13 H15 M9 18 H15', shade: 'M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M12 21 L20.500 12 M8 20 L20 8 M4.500 16.500 L16.500 4.500', eraser: 'M4 15 L13 5 L20 11 L12 20 H8 Z M9 10 L16 16', eye: 'M2 12 Q12 2 22 12 Q12 22 2 12 M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9',
    voice: 'M4 10 H8 L13 5 V19 L8 14 H4 Z M16 9 Q18.500 12 16 15 M18.500 6 Q23 12 18.500 18', tick: 'M5 13 L10 18 L19 7', bin: 'M5 7 H19 M9 7 V4 H15 V7 M7 7 L8 20 H16 L17 7' };
  const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 16 L9 12.500 L14.500 7 L17 9.500 L11.500 15 Z"/></svg>';
  const starRow = k => `<span class="stars" role="img" aria-label="${k} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= k ? 'on' : ''}"><path d="M12 2.500 L15 9 L22 9.800 L16.800 14.500 L18.200 21.500 L12 18 L5.800 21.500 L7.200 14.500 L2 9.800 L9 9 Z"/></svg>`).join('')}</span>`;
  const picture = item => {
    const parts = item.steps.flatMap(s => s.slice(1).map(C.parse));
    return `<svg class="pic" viewBox="0 0 400 400" aria-hidden="true">${[...parts.filter(p => p.behind), ...parts.filter(p => p.fill && !p.behind)].map(p => `<path d="${p.d}" fill="${p.fill}"/>`).join('')}<g class="ln">${parts.filter(p => p.line).map(p => `<path d="${p.d}"/>`).join('')}</g></svg>`;
  };
  const card = item => {
    const open = P.isOpen(state, item, C.lessons), stars = state.stars[item.id];
    const note = !open ? (item.price ? `<span class="price">${icon('lock')}${coin}${item.price}</span>` : `<span class="price">${icon('lock')}Next in Lessons</span>`)
      : stars ? starRow(stars) : `<small>${item.steps.length} steps</small>`;
    return `<button class="card${open ? '' : ' shut'}" data-open="${item.id}"><span class="sheet">${picture(item)}</span><b>${item.title}</b>${note}</button>`;
  };
  let toastTimer;
  const toast = text => { const t = $('#toast'); t.textContent = text; t.className = 'show'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 2600); };
  const show = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); };
  const go = hash => { if (location.hash === '#' + hash) route(); else location.hash = hash; };

  const TABS = [['home', 'Home', 'home'], ['lessons', 'Lessons', 'learn'], ['search', 'Search', 'search'], ['sketchbook', 'Sketchbook', 'book']];
  const chrome = here => {
    $('#tabs').innerHTML = TABS.map(([h, t, i]) => `<a href="#${h}"${h === here ? ' aria-current="page"' : ''}>${icon(i)}<span>${t}</span></a>`).join('');
    const l = P.level(state.xp);
    $('#stats').innerHTML = `<button id="levelBtn" aria-label="Level ${l.n}, ${l.into} of ${l.need} XP"><span>Level ${l.n}</span><i><u style="width:${l.into / l.need * 100}%"></u></i></button><span class="purse" aria-label="${state.coins} coins">${coin}${state.coins}</span><button id="who" aria-label="${esc(me().name)}'s profile. Change who is drawing"><span class="face">${picture(C.byId(me().face))}</span></button>`;
  };

  /* ---------- family profiles ---------- */
  const saveFamily = () => { try { localStorage.setItem(KEY + '-people', JSON.stringify(family)); } catch { save(); } };
  const become = id => {
    leave(); save(); // put away the last person's work before opening the next
    family.now = id; saveFamily();
    state = P.restore(read(keyFor(id)));
    query = cat = '';
    delete dlg.dataset.exit; if (dlg.open) dlg.close();
    go('home'); toast(`Hi, ${me().name}!`);
  };
  const who = () => {
    show(`<h2 id="dlgTitle">Who is drawing?</h2><p class="hint">Everyone has their own coins, levels and sketchbook.</p>
      <ul class="people">${family.list.map(p => {
        const s = p.id === family.now ? state : P.restore(read(keyFor(p.id)));
        return `<li${p.id === family.now ? ' class="now"' : ''}><button data-be="${esc(p.id)}"><span class="face">${picture(C.byId(p.face))}</span><span><b>${esc(p.name)}</b><small>Level ${P.level(s.xp).n}, ${s.coins} coins</small></span></button><button class="ib" data-edit="${esc(p.id)}" aria-label="Edit ${esc(p.name)}">${icon('pencil')}</button></li>`;
      }).join('')}</ul>
      <div class="acts"><button class="plain" data-close>Close</button>${family.list.length < P.MOST ? '<button class="big" id="addWho">Add someone</button>' : ''}</div>`);
    $$('[data-be]', dlg).forEach(b => b.onclick = () => b.dataset.be === family.now ? dlg.close() : become(b.dataset.be));
    $$('[data-edit]', dlg).forEach(b => b.onclick = () => editWho(family.list.find(p => p.id === b.dataset.edit)));
    if ($('#addWho')) $('#addWho').onclick = () => editWho();
  };
  const editWho = person => {
    const taken = family.list.map(p => p.face), face = person?.face || P.FACES.find(f => !taken.includes(f)) || P.FACES[0];
    show(`<h2 id="dlgTitle">${person ? 'Edit profile' : 'Add someone'}</h2><form id="whoForm">
      <label for="whoName">Name</label><input id="whoName" maxlength="16" autocomplete="off" value="${esc(person?.name || '')}" aria-describedby="whoErr"><p id="whoErr" role="alert"></p>
      <fieldset><legend>Pick a picture</legend>${P.FACES.map(f => `<label><input type="radio" name="face" value="${f}"${f === face ? ' checked' : ''} aria-label="${f}"><span class="face">${picture(C.byId(f))}</span></label>`).join('')}</fieldset>
      <div class="acts"><button type="button" class="plain" id="whoBack">Back</button><button class="big">${person ? 'Save' : 'Start drawing'}</button></div>
      ${person && family.list.length > 1 ? `<button type="button" class="tear" id="whoGone">Remove this profile</button>` : ''}</form>`);
    $('#whoName').focus();
    $('#whoBack').onclick = who;
    $('#whoForm').onsubmit = ev => {
      ev.preventDefault();
      const { name, error } = P.cleanName($('#whoName').value, family.list, person?.id), pick = $('[name=face]:checked', dlg).value;
      if (error) { $('#whoErr').textContent = error; $('#whoName').focus(); return; }
      if (person) { person.name = name; person.face = pick; saveFamily(); refresh(); who(); return; }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      family.list.push({ id, name, face: pick });
      become(id);
    };
    if ($('#whoGone')) $('#whoGone').onclick = ev => {
      const b = ev.currentTarget;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Delete ${person.name}'s coins and drawings for good?`; return; }
      const wasMe = person.id === family.now;
      if (wasMe) become(family.list.find(p => p !== person).id);
      family.list.splice(family.list.indexOf(person), 1); saveFamily();
      try { localStorage.removeItem(keyFor(person.id)); } catch { /* storage is off */ }
      who();
    };
  };

  /* ---------- screens ---------- */
  const nextLesson = () => C.lessons.find(l => !state.stars[l.id]);
  const nextDrawing = () => (state.draft && C.byId(state.draft.id)) || C.episodes.find(x => P.isOpen(state, x) && !state.stars[x.id]) || nextLesson() || C.byId('cat');

  const home = () => {
    const pick = nextDrawing(), lesson = nextLesson(), run = P.streak(state, today());
    const resume = state.draft?.id === pick.id;
    view.innerHTML = `
    <section class="hero"><div class="wrap">
      <div class="ask"><h1>What do you want to draw?</h1>
        <form class="find" id="homeFind"><label class="sr" for="homeQ">Search how to draw something</label>${icon('search')}<input id="homeQ" type="search" placeholder="How to draw a…" autocomplete="off"><button>Search</button></form>
        <p>${run ? `<b>${run} ${run === 1 ? 'day' : 'days'} in a row.</b> ` : ''}${state.lastDay === today() ? 'You have drawn today. Keep going!' : 'Your first drawing today earns 10 extra coins.'}</p>
      </div>
      <button class="poster" data-open="${pick.id}"><span class="sheet">${picture(pick)}</span><span class="tag">${resume ? 'Keep drawing' : 'Draw next'}: <b>${pick.title}</b>${icon('next')}</span></button>
    </div></section>
    ${lesson ? `<section class="wrap"><button class="nextup" data-open="${lesson.id}"><span class="sheet">${picture(lesson)}</span><span><small>Lesson ${C.lessons.indexOf(lesson) + 1} of ${C.lessons.length}</small><b>${lesson.title}</b><span>Learn it by drawing ${lesson.makes}</span></span><em>Start lesson</em></button></section>` : ''}
    ${C.cats.map(k => `<section class="wrap shelf"><h2>${k}</h2><div class="row" tabindex="0" role="group" aria-label="${k}">${C.episodes.filter(x => x.cat === k).map(card).join('')}</div></section>`).join('')}`;
    $('#homeFind').onsubmit = ev => { ev.preventDefault(); query = $('#homeQ').value.trim(); cat = ''; go('search'); };
  };

  const lessons = () => {
    const l = P.level(state.xp), done = C.lessons.filter(x => state.stars[x.id]).length;
    view.innerHTML = `
    <section class="hero slim"><div class="wrap"><div class="ask"><h1>Lessons</h1><p>Each lesson teaches one drawing skill. Finish one to open the next.</p></div>
      <div class="rank"><b>Level ${l.n}: ${l.rank}</b><i><u style="width:${l.into / l.need * 100}%"></u></i><span>${l.need - l.into} XP to level ${l.n + 1} and 30 coins</span></div></div></section>
    <section class="wrap"><p class="count">${done} of ${C.lessons.length} finished</p>${[...new Set(C.lessons.map(x => x.group))].map(g => `<h2>${g}</h2><ol class="path">${C.lessons.map((x, i) => {
      if (x.group !== g) return '';
      const open = P.isOpen(state, x, C.lessons), st = state.stars[x.id];
      return `<li class="${st ? 'done' : open ? 'now' : 'shut'}"><button data-open="${x.id}"><span class="sheet">${picture(x)}</span><span><small>Lesson ${i + 1}</small><b>${x.title}</b><span>Draw ${x.makes}</span></span>${st ? starRow(st) : open ? '<em>Start</em>' : icon('lock')}</button></li>`;
    }).join('')}</ol>`).join('')}</section>`;
  };

  let query = '', cat = '';
  const search = () => {
    view.innerHTML = `
    <section class="hero slim"><div class="wrap"><div class="ask"><h1>Find something to draw</h1>
      <form class="find" id="findForm"><label class="sr" for="findQ">Search how to draw something</label>${icon('search')}<input id="findQ" type="search" placeholder="Try puppy, space or cake" autocomplete="off"></form></div></div></section>
    <section class="wrap"><div class="chips" role="group" aria-label="Category">${['', ...C.cats, 'Lessons'].map(k => `<button data-cat="${k}">${k || 'All'}</button>`).join('')}</div>
      <p class="count" id="found" role="status"></p><div class="grid" id="results"></div></section>`;
    const input = $('#findQ');
    const list = () => {
      const hits = C.search(query, cat);
      $$('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
      const free = C.episodes.filter(x => P.isOpen(state, x));
      $('#found').textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'drawing' : 'drawings'}${query ? ` for “${query}”` : ''}`
        : `There is no episode for “${query}”${cat ? ` in ${cat}` : ''} yet. Here are some you can draw now.`;
      $('#results').innerHTML = (hits.length ? hits : free).map(card).join('');
    };
    input.value = query;
    input.oninput = () => { query = input.value.trim(); list(); };
    $('#findForm').onsubmit = ev => { ev.preventDefault(); input.blur(); };
    $('.chips').onclick = ev => { const b = ev.target.closest('button'); if (b) { cat = b.dataset.cat; list(); } };
    list();
  };

  const sketchbook = () => {
    view.innerHTML = `<section class="hero slim"><div class="wrap"><div class="ask"><h1>${family.list.length > 1 ? `${esc(me().name)}'s sketchbook` : 'My sketchbook'}</h1><p>${state.book.length ? 'Tap a drawing to see it bigger.' : 'Drawings you finish on screen are kept here.'}</p></div></div></section>
    <section class="wrap">${state.book.length ? `<div class="grid">${state.book.map((b, i) => `<button class="card" data-page="${i}"><span class="sheet"><canvas width="360" height="360"></canvas></span><b>${esc(C.byId(b.id)?.title || 'Drawing')}</b>${starRow(b.stars)}</button>`).join('')}</div>`
      : `<div class="empty"><span class="sheet">${picture(nextDrawing())}</span><h2>The first page is empty</h2><button class="big" data-open="${nextDrawing().id}">Draw ${nextDrawing().title.toLowerCase()}</button></div>`}</section>`;
    $$('[data-page]').forEach(b => {
      const entry = state.book[b.dataset.page];
      Pad.render($('canvas', b), entry.strokes);
      b.onclick = () => {
        show(`<h2 id="dlgTitle">${esc(C.byId(entry.id)?.title || 'Drawing')}</h2><span class="sheet"><canvas width="800" height="800"></canvas></span>
          <div class="acts"><button class="plain" id="tear">${icon('bin')}Delete</button><button class="big" data-close>Close</button></div>`);
        Pad.render($('canvas', dlg), entry.strokes);
        $('#tear').onclick = ev => {
          const t = ev.currentTarget;
          if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Delete for good?'; return; }
          state.book.splice(state.book.indexOf(entry), 1); save(); dlg.close(); sketchbook();
        };
      };
    });
  };

  /* ---------- the drawing screen ---------- */
  const COLOURS = [['Ink', C.INK], ['Red', '#ff4b45'], ['Orange', '#ff943a'], ['Yellow', '#ffd02e'], ['Green', '#3fae78'], ['Blue', '#4b8bff'], ['Violet', '#7a5cff'], ['Pink', '#ff7fa3'], ['Brown', '#9a6238'], ['Grey', '#a9a5bd']];
  let leave = () => {};

  const draw = item => {
    if (state.draft?.id !== item.id) state.draft = { id: item.id, step: 0, strokes: [] };
    const draft = state.draft, last = item.steps.length - 1;
    draft.strokes = Array.isArray(draft.strokes) ? draft.strokes : [];
    draft.step = Math.min(Math.max(0, draft.step | 0), last);
    let tool = 'pencil', colour = C.INK, crayonColour = '#ff943a', shadeColour = C.INK, size = 1, guide = true, playing = false, timer = 0, saver = 0;

    view.innerHTML = `<section class="studio">
      <div class="bar"><a class="ib" href="#${item.kind === 'lesson' ? 'lessons' : 'home'}" aria-label="Leave drawing">${icon('back')}</a><h1>${item.title}</h1>
        <button class="ib" id="voice" aria-label="Read steps aloud">${icon('voice')}</button></div>
      <div class="tell"><div class="ticks" aria-hidden="true">${item.steps.map(() => '<i></i>').join('')}</div><p id="cap" aria-live="polite"></p></div>
      <div class="sheet paper"><svg id="guide" viewBox="0 0 400 400" aria-hidden="true"></svg><canvas id="cr"></canvas><canvas id="pn" role="img" aria-label="Drawing paper"></canvas></div>
      <div class="kit">
        <div class="seg" role="group" aria-label="Where are you drawing?"><button data-paper="0">On screen</button><button data-paper="1">On paper</button></div>
        <div class="tools" id="tools"><div role="group" aria-label="Tools">${['pencil', 'crayon', 'shade', 'eraser'].map(t => `<button class="ib" data-tool="${t}" aria-label="${t[0].toUpperCase() + t.slice(1)}" title="${t[0].toUpperCase() + t.slice(1)}">${icon(t)}</button>`).join('')}</div>
          <button class="ib" id="sizeBtn" title="Size"><i></i></button><button class="ib" id="guideBtn" aria-label="Show guide lines" title="Guide lines">${icon('eye')}</button><button class="ib" id="undo" aria-label="Undo" title="Undo">${icon('undo')}</button></div>
        <div class="paints" id="paints" role="group" aria-label="Colours">${COLOURS.map(([t, h]) => `<button data-colour="${h}" aria-label="${t}" title="${t}" style="--c:${h}"></button>`).join('')}</div>
        <p class="hint" id="paperHint">Grab real paper and copy each step. Press play to watch the whole episode.</p>
        <div class="steps"><button class="plain" id="prev">${icon('back')}Back</button><button class="ib play" id="play"></button><button class="big" id="next"></button></div>
      </div></section>`;

    const svg = $('#guide');
    const pad = Pad.create($('#cr'), $('#pn'), draft.strokes,
      () => ({ t: tool, c: tool === 'crayon' ? crayonColour : tool === 'shade' ? shadeColour : tool === 'eraser' ? '#000' : colour, w: { pencil: [2.5, 4, 8], crayon: [14, 24, 40], shade: [12, 22, 38], eraser: [12, 24, 44] }[tool][size] }),
      () => { $('#undo').disabled = !draft.strokes.length; clearTimeout(saver); saver = setTimeout(save, 400); });

    const speak = text => {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      if (state.voice && text) speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    };
    // Show the lines so far and animate the ones for this step. Returns how long that takes.
    const sketch = () => {
      let wait = 0;
      const old = item.steps.slice(0, draft.step).flatMap(C.linesOf).map(p => `<path d="${p.d}" class="was"/>`).join('');
      svg.innerHTML = old + C.linesOf(item.steps[draft.step]).map(p => `<path d="${p.d}" class="new"/>`).join('');
      if (!calm.matches) $$('.new', svg).forEach(p => {
        const len = p.getTotalLength(), ms = Math.min(1600, 250 + len * 2.4);
        p.style.strokeDasharray = len; 
        p.animate([{ strokeDashoffset: len, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: ms, delay: wait, fill: 'backwards', easing: 'ease-in-out' });
        wait += ms;
      });
      return wait;
    };
    const stop = () => { playing = false; clearTimeout(timer); $('#play').innerHTML = icon('play'); $('#play').setAttribute('aria-label', 'Play the episode from here'); };
    const step = () => {
      const { technique, text } = C.caption(item.steps[draft.step]);
      $('#cap').textContent = text;
      if (technique) { const tag = document.createElement('mark'); tag.textContent = technique; $('#cap').prepend(tag, ' '); }
      $$('.ticks i').forEach((t, i) => t.className = i < draft.step ? 'done' : i === draft.step ? 'now' : '');
      $('#prev').disabled = !draft.step;
      $('#next').innerHTML = draft.step === last ? `${icon('tick')}Finish` : `Next${icon('next')}`;
      const said = technique ? `${technique}. ${text}` : text;
      speak(said);
      const ms = sketch();
      if (playing) timer = setTimeout(() => { if (draft.step < last) { draft.step++; step(); } else stop(); }, ms + Math.max(2200, said.length * (state.voice ? 75 : 45)));
    };
    const move = by => { stop(); draft.step += by; save(); step(); };
    const kit = () => {
      $('.studio').classList.toggle('onpaper', state.paper);
      $$('[data-paper]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.paper === state.paper));
      $$('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
      const c = tool === 'crayon' ? crayonColour : tool === 'shade' ? shadeColour : colour;
      $$('[data-colour]').forEach(b => b.setAttribute('aria-pressed', tool !== 'eraser' && b.dataset.colour === c));
      $('#sizeBtn').className = 'ib s' + size;
      $('#sizeBtn').setAttribute('aria-label', `Size: ${['small', 'medium', 'large'][size]}`);
      $('#guideBtn').setAttribute('aria-pressed', guide);
      $('#voice').setAttribute('aria-pressed', state.voice);
      svg.classList.toggle('off', !guide && !state.paper);
      $('#undo').disabled = !draft.strokes.length;
    };

    const finish = () => {
      let stars = 2, local = null;
      const lesson = item.kind === 'lesson';
      if (!state.paper) {
        const points = [], bySteps = [], probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        item.steps.forEach(s => { const mine = []; C.linesOf(s).forEach(p => {
          probe.setAttribute('d', p.d);
          const len = probe.getTotalLength(), k = Math.max(2, Math.ceil(len / 8));
          for (let i = 0; i <= k; i++) { const q = probe.getPointAtLength(len * i / k); mine.push([q.x, q.y]); }
        }); points.push(...mine); bySteps.push({ text: C.caption(s).text, mine }); });
        const { cover, tidy } = pad.compare(points);
        stars = P.rate(cover, tidy);
        if (!stars) {
          show(`<h2 id="dlgTitle">There is more to draw</h2><p>Trace the guide lines with the pencil to finish and earn your coins. You can also switch to “On paper” and draw along there.</p><div class="acts"><button class="big" data-close>Keep drawing</button></div>`);
          return;
        }
        if (lesson) local = P.review(bySteps.map(b => ({ text: b.text, cover: pad.compare(b.mine).cover })), tidy);
      }
      if (lesson) teacher(item, state.paper ? null : Feedback.drawing(draft.strokes), stars, local, collect); else collect(stars);
    };
    const collect = stars => {
      if (state.draft !== draft) return; // already collected
      if (!state.paper) {
        state.book.unshift({ id: item.id, stars, strokes: draft.strokes });
        state.book.length = Math.min(state.book.length, 40);
      }
      const won = P.finish(state, item, stars, today());
      state.draft = null;
      while (!save() && state.book.length > 1) state.book.pop();
      clearTimeout(saver);
      reward(item, stars, won);
    };

    $('.kit').onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.paper) { state.paper = !!+b.dataset.paper; save(); sketch(); }
      else if (b.dataset.tool) tool = b.dataset.tool;
      else if (b.dataset.colour) { if (tool === 'eraser') tool = 'pencil'; if (tool === 'crayon') crayonColour = b.dataset.colour; else if (tool === 'shade') shadeColour = b.dataset.colour; else colour = b.dataset.colour; }
      else if (b.id === 'sizeBtn') size = (size + 1) % 3;
      else if (b.id === 'guideBtn') guide = !guide;
      else if (b.id === 'undo') pad.undo();
      else if (b.id === 'prev') move(-1);
      else if (b.id === 'next') { if (draft.step < last) move(1); else { stop(); finish(); } }
      else if (b.id === 'play') { if (playing) stop(); else { playing = true; b.innerHTML = icon('pause'); b.setAttribute('aria-label', 'Pause'); if (draft.step === last) draft.step = 0; step(); } }
      if (state.draft) kit();
    };
    $('#voice').onclick = () => { state.voice = !state.voice; save(); kit(); speak(C.caption(item.steps[draft.step]).text); toast(state.voice ? 'Reading steps aloud' : 'Voice off'); };
    leave = () => { stop(); speak(''); clearTimeout(saver); if (state.draft && !draft.strokes.length && !draft.step) state.draft = null; save(); leave = () => {}; };
    stop(); kit(); step();
  };

  /* The end of a lesson: a photo (or the drawing on screen), then feedback, then the coins.
     drawn is null when the drawing is on paper and still has to be photographed. */
  let asking = null;
  const teacher = (item, drawn, stars, local, collect) => {
    const snap = note => {
      show(`<h2 id="dlgTitle">Show your drawing</h2><span class="sheet small">${picture(item)}</span>
        <p>${note ? esc(note) : 'Take a photo of your finished drawing. Lay it flat in good light and fill the picture with it.'}</p>
        <div class="acts"><label class="big file">Take a photo<input type="file" id="cam" accept="image/*" capture="environment"></label><label class="plain file">Choose a photo<input type="file" id="pick" accept="image/*"></label></div>
        <button class="tear" id="noPhoto">I can't take a photo</button>`);
      $$('[type=file]', dlg).forEach(i => i.onchange = async () => {
        if (!i.files[0]) return;
        try { look(await Feedback.photo(i.files[0]), true); } catch { snap('That file would not open as a picture. Try another one.'); }
      });
      $('#noPhoto').onclick = () => selfCheck(null);
    };
    const frame = canvas => { const box = $('#mine'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Your drawing'); box.append(canvas); };
    const look = async (canvas, onPaper) => {
      show(`<h2 id="dlgTitle">Looking at your drawing</h2><div id="mine" class="mine"></div><p role="status">This can take up to a minute.</p><div class="wait"><i></i></div><div class="acts"><button class="plain" data-close>Stop</button></div>`);
      frame(canvas);
      const mine = asking = new AbortController();
      let reply = null, trouble = '';
      try { reply = await Feedback.ask(item, canvas, onPaper, mine.signal); }
      catch (err) {
        trouble = err?.code === 'rate_limited' ? 'Claude is busy or you have reached your usage limit, so it could not look this time.'
          : ['not_granted', 'sampling_disabled', 'images_unavailable'].includes(err?.code) ? 'Claude is not allowed to look at pictures here.' : 'Claude could not look at your drawing this time.';
      }
      if (mine.signal.aborted || !dlg.open) return;
      asking = null;
      if (reply && !reply.drawing && onPaper) snap(reply.improve || 'I could not see the drawing. Try another photo.');
      else if (reply?.drawing) tell(canvas, reply, onPaper ? reply.stars : stars, 'Feedback from Claude. It can make mistakes.');
      else if (onPaper) selfCheck(canvas, trouble);
      else tell(canvas, local, stars, `${trouble ? trouble + ' ' : ''}This feedback compares your lines with the guide.`);
    };
    const tell = (canvas, f, n, source) => {
      show(`<h2 id="dlgTitle">Your feedback</h2><div id="mine" class="mine"></div>${starRow(n)}
        <dl class="notes">${[['What works', f.good], ['Try this', f.improve], ['Practise', f.tip]].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
        <p class="hint">${esc(source)}</p>
        <div class="acts"><button class="plain" data-close>Keep working on it</button><button class="big" id="collect">Collect coins</button></div>`);
      frame(canvas);
      $('#collect').onclick = () => collect(n);
    };
    // No Claude here: compare the drawing with the lesson yourself.
    const selfCheck = (canvas, trouble = '') => {
      show(`<h2 id="dlgTitle">Compare them yourself</h2><div class="pair">${canvas ? '<div id="mine" class="mine"></div>' : ''}<span class="sheet">${picture(item)}</span></div>
        <p>${trouble ? esc(trouble) + ' ' : canvas && !window.claude ? 'Claude can only look at photos when you open Scribble Club in Claude. ' : ''}Tick what is true for your drawing.</p>
        <div class="ticksheet">${['All the main parts are there', 'The sizes look about right', `I used the skill: ${item.title.toLowerCase()}`].map((t, i) => `<label><input type="checkbox" id="tick${i}">${t}</label>`).join('')}</div>
        <div class="acts"><button class="plain" data-close>Keep working on it</button><button class="big" id="collect">Collect coins</button></div>`);
      if (canvas) frame(canvas);
      $('#collect').onclick = () => collect(Math.max(1, $$('.ticksheet input:checked').length));
    };
    if (drawn) look(drawn, false); else snap();
  };

  const reward = (item, stars, won) => {
    const after = item.kind === 'lesson' ? C.lessons[C.lessons.indexOf(item) + 1] : nextDrawing();
    const can = C.episodes.find(x => x.price && !state.unlocked.includes(x.id) && x.price <= state.coins);
    show(`${won.levelUp ? `<p class="lvl">Level ${won.levelUp.n}! You are now a ${won.levelUp.rank.toLowerCase()}.</p>` : ''}
      <div class="won">${picture(item)}</div>
      <h2 id="dlgTitle">${['', 'Nice start!', 'Great drawing!', 'Brilliant drawing!'][stars]}</h2>${starRow(stars)}
      ${stars < 3 ? `<p class="hint">${item.kind === 'lesson' && state.paper ? 'Do the lesson again to go for another star.' : state.paper ? 'Trace on screen to go for three stars.' : 'Follow the guide lines more closely for another star.'}</p>` : ''}
      <ul class="pay">${won.lines.map(l => `<li><span>${l.label}</span><b>+${l.coins} ${coin}</b></li>`).join('')}<li><span>Experience</span><b>+${won.xp} XP</b></li></ul>
      <div class="acts">${can ? `<button class="plain" data-open="${can.id}">Unlock ${can.title.toLowerCase()}</button>` : '<button class="plain" data-close>Home</button>'}
      ${after && after.id !== item.id ? `<button class="big" data-open="${after.id}">Next: ${after.title.toLowerCase()}</button>` : '<button class="big" data-close>Done</button>'}</div>`);
    dlg.dataset.exit = item.kind === 'lesson' ? 'lessons' : 'home';
    chrome();
  };

  /* ---------- opening and unlocking ---------- */
  const offer = item => {
    const short = item.price - state.coins, lesson = nextLesson();
    show(`<span class="sheet">${picture(item)}</span><h2 id="dlgTitle">${item.title}</h2>
      <p>${short > 0 ? `This episode costs ${item.price} coins. You need ${short} more.` : `Unlock this ${item.steps.length}-step episode for ${item.price} coins? You have ${state.coins}.`}</p>
      <div class="acts"><button class="plain" data-close>Not now</button>${short > 0
        ? `<button class="big" data-open="${(lesson || nextDrawing()).id}">${lesson ? 'Earn coins in a lesson' : 'Earn coins by drawing'}</button>`
        : `<button class="big" id="buy">${coin}Unlock for ${item.price}</button>`}</div>`);
    if (short <= 0) $('#buy').onclick = () => {
      if (!P.unlock(state, item)) return;
      save(); delete dlg.dataset.exit; dlg.close(); go('draw-' + item.id); toast(`${item.title} unlocked`);
    };
  };
  const open = id => {
    const item = C.byId(id); if (!item) return;
    if (!P.isOpen(state, item, C.lessons)) { if (item.price) offer(item); else toast('Finish the lesson before this one first'); return; }
    delete dlg.dataset.exit;
    if (dlg.open) dlg.close();
    go('draw-' + id);
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-open],[data-close],#levelBtn,#who'); if (!b) return;
    if (b.dataset.open) open(b.dataset.open);
    else if (b.id === 'levelBtn') go('lessons');
    else if (b.id === 'who') who();
    else dlg.close();
  });
  dlg.addEventListener('close', () => { asking?.abort(); asking = null; const to = dlg.dataset.exit; delete dlg.dataset.exit; if (to) go(to); });

  const refresh = () => { if (!document.body.classList.contains('drawing')) route(); };
  const route = () => {
    leave();
    const hash = location.hash.slice(1), item = hash.startsWith('draw-') && C.byId(hash.slice(5));
    const ok = item && P.isOpen(state, item, C.lessons);
    const screens = { home, lessons, search, sketchbook }, here = screens[hash] ? hash : 'home';
    document.body.classList.toggle('drawing', !!ok);
    chrome(ok ? '' : here);
    if (ok) draw(item); else { screens[here](); if (item) offer(item); }
    document.title = 'Scribble Club';
    scrollTo(0, 0);
  };
  addEventListener('hashchange', () => { if (dlg.open) { delete dlg.dataset.exit; dlg.close(); } route(); });
  addEventListener('pagehide', save);
  route();
}
