/* ============================================================
   Rubix Teacher — Teaching mode content
   ============================================================ */
(function (RT) {
  const NOTATION_CUBE = [
    ['R  L  U  D  F  B', 'Turn that whole outer face a quarter turn <b>clockwise</b>, looking straight at it. R = right, L = left, U = up, D = down, F = front, B = back.'],
    ["R'", 'The apostrophe means anti-clockwise. Say it out loud as “R prime”.'],
    ['R2', 'Half turn — two quarter turns. Direction does not matter.'],
    ['Rw  or  r', 'Wide turn: the outer face <i>and</i> the layer just behind it, together. Only exists on 4×4 and bigger.'],
    ['3Rw', 'Wide turn three layers deep. The number says how many layers travel together.'],
    ['3R', 'A single inner layer — the 3rd slice counting in from the right. The outer face does not move.'],
    ['M  E  S', 'The middle slices of an odd cube. M follows L, E follows D, S follows F.'],
    ['x  y  z', 'Rotate the <i>whole puzzle</i> in your hands. Nothing is scrambled — you are just changing your view. x follows R, y follows U, z follows F.']
  ];
  const NOTATION_PYRA = [
    ['U  L  R  B', 'Turn the two layers at that corner clockwise, viewed from the corner itself.'],
    ["U'  L'  R'  B'", 'The same turn anti-clockwise.'],
    ['u  l  r  b', 'Lower case = the little tip only. Tips never affect anything else.']
  ];

  const L = {};

  L.n1 = {
    title: 'The 1×1×1',
    intro: 'A 1×1 has one piece and six stickers that can never move relative to each other. It is solved the moment it exists.',
    notation: [['x  y  z', 'Rotate the whole thing. That is the entire move set.']],
    steps: [{
      h: 'Hold it', tags: ['0 moves'],
      body: `<p>There is no algorithm, because there is nothing to permute. If the colours look wrong to you, you are looking at a cube with a non-standard colour scheme — not an unsolved puzzle.</p>
      <p>It is still worth knowing what it teaches: every twisty puzzle is a <i>permutation group</i>, and this one's group has exactly one element.</p>`
    }]
  };

  L.n2 = {
    title: 'The 2×2×2 (Pocket Cube)',
    intro: 'Eight corner pieces and nothing else. There are no centres, so no piece is fixed — you choose one corner to be your anchor and build everything around it.',
    notation: NOTATION_CUBE.slice(0, 3).concat([NOTATION_CUBE[7]]),
    steps: [
      {
        h: 'Pick an anchor and build one face', tags: ['intuitive', 'no algorithm'],
        body: `<p>Choose the back-bottom-left corner and never move it. Its three colours now define which face is which: whatever colour is on its bottom is your bottom colour, and so on.</p>
        <p>Now place the other three bottom corners around it, using only <b>U</b>, <b>R</b> and <b>F</b> — none of those three faces contains your anchor, so it stays put.</p>
        <p>The workhorse is the right-hand trigger. Hold the corner in the top layer directly above the slot it belongs in, then:</p>
        <div><span class="alg">R U R'</span> if the bottom colour faces right
        <span class="alg">F' U' F</span> if the bottom colour faces front</div>
        <p>If the bottom colour points straight up, run <span class="alg">R U2 R' U' R U R'</span>.</p>
        <p>If a corner is stuck in the bottom layer facing the wrong way, do <span class="alg">R U R' U'</span> to pop it into the top, then insert it properly.</p>`
      },
      {
        h: 'Turn every top sticker face-up (OLL)', tags: ['2 algorithms cover everything'],
        body: `<p>Now get all four top stickers showing the top colour. Ignore where the corners are — only which way they face.</p>
        <div><span class="alg">R U R' U R U2 R'</span> <span class="tag">Sune</span>
        <span class="alg">R U2 R' U' R U' R'</span> <span class="tag">Anti-Sune</span></div>
        <p>With one corner already correct, hold it at front-left and run Sune. Repeat and you will always land on a solved top face — worst case you need it three times.</p>
        <p>The bottom layer looks destroyed halfway through. It always comes back. Finish the algorithm before you judge it.</p>`
      },
      {
        h: 'Swap the top corners into place (PBL)', tags: ['2 cases'],
        body: `<p>Two cases only, once the top is oriented:</p>
        <div><span class="alg">R U R' U' R' F R2 U' R' U' R U R' F'</span> <span class="tag">two adjacent corners swap</span></div>
        <div><span class="alg">F R U' R' U' R U R' F' R U R' U' R' F R F'</span> <span class="tag">two diagonal corners swap</span></div>
        <p>If neither applies, the cube is done — just turn the top face until it lines up.</p>`
      }
    ]
  };

  L.n3 = {
    title: 'The 3×3×3',
    intro: 'The layer-by-layer method: bottom cross, bottom corners, middle edges, then the last layer in four steps. Around 120 moves — not fast, but you only need seven algorithms and you will never get stuck.',
    notation: NOTATION_CUBE.slice(0, 3).concat([NOTATION_CUBE[6], NOTATION_CUBE[7]]),
    steps: [
      {
        h: 'The bottom cross', tags: ['intuitive'],
        body: `<p>Pick a colour — white is traditional — and put it on the <b>bottom</b>. Beginners often build the cross on top; building it on the bottom saves you flipping the cube later.</p>
        <p>Find each white edge, bring it into the top layer, spin the top until the edge is directly above its slot, then drop it in:</p>
        <ul class="tight">
          <li>White facing <b>up</b>: turn that side face <span class="alg">F2</span> to bring it straight down.</li>
          <li>White facing <b>sideways</b>: it needs a flip — <span class="alg">U R' F R</span> style setups do it in three or four moves.</li>
        </ul>
        <p><b>The check that matters:</b> each edge must match the centre next to it, not just show white on the bottom. A cross that ignores the centres is not a cross.</p>`
      },
      {
        h: 'The bottom corners', tags: ['one trigger, repeated'],
        body: `<p>Find a corner with white in it, bring it to the top layer, and park it directly above the slot it belongs in. Then look at where the white sticker points:</p>
        <div><span class="alg">R U R'</span> <span class="tag">white on the right</span>
        <span class="alg">F' U' F</span> <span class="tag">white on the front</span>
        <span class="alg">R U2 R' U' R U R'</span> <span class="tag">white on top</span></div>
        <p>A corner trapped in the bottom layer the wrong way round comes out with <span class="alg">R U R' U'</span> — then insert it properly.</p>
        <p>You now have a solved first layer: cross, corners, and a clean band of matching colour all the way round.</p>`
      },
      {
        h: 'The middle-layer edges', tags: ['2 algorithms — mirrors of each other'],
        body: `<p>Look for a top-layer edge with <b>no yellow</b> in it (assuming yellow is your top colour). Turn the top until its front colour matches the front centre — it makes a little upside-down T. Now decide which way it has to travel:</p>
        <div><span class="alg">U R U' R' U' F' U F</span> <span class="tag">goes down-RIGHT</span></div>
        <div><span class="alg">U' L' U L U F U' F'</span> <span class="tag">goes down-LEFT</span></div>
        <p>They are the same algorithm mirrored. Learn one, flip it in your head for the other.</p>
        <p><b>Stuck?</b> If an edge is already in a middle slot but the wrong way round, run the right-hand version on that slot anyway. It kicks the bad edge up to the top where you can deal with it.</p>`
      },
      {
        h: 'The top cross', tags: ['2 algorithms'],
        body: `<p>Now only the top layer is left. First get a cross on top — ignore the side colours completely, only the top stickers matter.</p>
        <p>You will see a dot, an L-shape, or a line:</p>
        <div><span class="alg">F U R U' R' F'</span> <span class="tag">L-shape — hold it pointing back-and-left</span></div>
        <div><span class="alg">F R U R' U' F'</span> <span class="tag">line — hold it horizontal</span></div>
        <p>From a dot, run either one and you will get an L or a line, then finish with the matching algorithm. It is never more than two applications.</p>
        <p><b>This is the step people get wrong most often.</b> The two algorithms differ only in where <span class="kbd">U</span> and <span class="kbd">R</span> sit. Using the line algorithm on an L just gives you another L.</p>`
      },
      {
        h: 'Put the top corners in their homes', tags: ['1 algorithm'],
        body: `<p>Before touching the edges, get the corners into the right <i>corners</i> — ignore twists entirely. A corner is "home" if its three colours match the three faces it sits between, in any rotation.</p>
        <div><span class="alg">U R U' L' U R' U' L</span> <span class="tag">cycles three top corners</span></div>
        <p>Find a corner that is already home, hold it front-right, and run it. If none is home, run it once from anywhere and one will appear.</p>
        <p><b>Why corners first?</b> Doing corners before edges lets a single <span class="kbd">U</span> turn fix the parity for you. If you permute the edges first and the corners then need an odd swap, no three-cycle can ever fix it and you will loop forever. This ordering is the whole reason the beginner method never dead-ends.</p>`
      },
      {
        h: 'Put the top edges in their homes', tags: ['1 algorithm'],
        body: `<p>With the corners home, the edges can only need an even shuffle — so a three-cycle always finishes them.</p>
        <div><span class="alg">R U' R U R U R U' R' U' R2</span> <span class="tag">cycles three top edges</span></div>
        <p>Keep the already-correct edge at the <b>back</b> and run it. Sometimes you need it twice.</p>`
      },
      {
        h: 'Twist the last corners', tags: ['1 four-move trigger'],
        body: `<p>Every piece is home; some corners are just twisted. Hold the cube so an unsolved corner is at <b>front-right-top</b> and repeat:</p>
        <div><span class="alg">R' D' R D</span></div>
        <p>Two repeats or four repeats will turn that one corner the right way up. Then — and this is the part that scares people — <b>turn only the top face</b> to bring the next twisted corner to front-right, and repeat.</p>
        <p>The rest of the cube will look completely destroyed while you do this. Do not "fix" it. Keep going, keep the cube in the same orientation, and it rebuilds itself on the last corner.</p>`
      }
    ]
  };

  L.nxn = {
    title: 'Big cubes: 4×4 up to 21×21',
    intro: 'Every big cube is solved by <b>reduction</b>: turn it back into a 3×3, then solve the 3×3. Rebuild each face centre into one solid block, glue each edge back into a single bar, and what is left behaves exactly like a 3×3 — with two extra cases that can only happen on even cubes.',
    notation: NOTATION_CUBE,
    steps: [
      {
        h: 'Understand what changed', tags: ['read this first'],
        body: `<p>On a 3×3 the centres are fixed and tell you where every colour belongs. On a 5×5 each face has a 3×3 block of centre pieces that all move independently, and each edge is three separate pieces.</p>
        <ul class="tight">
          <li><b>Odd cubes</b> (5, 7, 9…) keep one true fixed centre per face, so the colour scheme is never ambiguous.</li>
          <li><b>Even cubes</b> (4, 6, 8…) have no fixed centre at all. You decide the scheme, exactly like a 2×2.</li>
        </ul>
        <p>The moves that matter are the <b>inner slices</b>: <span class="kbd">3R</span> turns only the third layer in from the right, and never touches the outer faces. Those are what move centre pieces between faces.</p>`
      },
      {
        h: 'Stage 1 — rebuild the centres', tags: ['the long part', 'intuitive'],
        body: `<p>Build each face's centre into one solid colour. Do the first two on opposite faces, then the remaining four around the band. The sixth centre solves itself — once five are done, the leftover pieces have nowhere else to be.</p>
        <p>The core trick is a three-move sandwich. With the centre you are building on top and a scratch face in front:</p>
        <div><span class="alg">3R U2 3R'</span></div>
        <p>The inner slice lifts a whole line off the front face into the top, the <span class="kbd">U2</span> parks it, and the reverse slice puts the displaced line back where it came from. <b>Only the top and front faces change</b> — every centre you already finished is untouched.</p>
        <p>So the loop is: assemble a complete correct line on the front face, then sandwich it into the top. Build the line on the front using outer <span class="kbd">F</span> turns and horizontal inner slices — neither of those touches the top face at all, so you can shuffle freely while you set up.</p>
        <p><b>The endgame catch:</b> the sandwich swaps a whole <i>line</i> at a time. Late in a centre you will have one piece left and no way to gather a full correct line, because nearly every matching piece is already placed. The fix is to deliberately swap a finished line back out to the scratch face, rebuild it with the missing piece included, and put it back. Beginners get stuck here because they refuse to undo work.</p>`
      },
      {
        h: 'Stage 2 — pair up the edges', tags: ['intuitive + 1 algorithm'],
        body: `<p>Each edge is now a row of <b>n−2</b> separate pieces that must be joined into one bar. Bring two matching pieces to the front-left and front-right edges, then use a wide slice to merge them.</p>
        <p>When a pair is joined but flipped the wrong way, this fixes it without breaking your centres:</p>
        <div><span class="alg">Rw U R U' R' F R' F' Rw'</span> <span class="tag">flip an edge in place</span></div>
        <p>Work the last few edges carefully: with only two edges left unpaired you can no longer "borrow" a free slot, so pair them using the front-left and front-right positions and slice them together directly.</p>`
      },
      {
        h: 'Stage 3 — solve it as a 3×3', tags: ['you already know this'],
        body: `<p>Every centre is one block, every edge is one bar. Treat each bar as a single edge and each centre block as a single centre, and run the whole 3×3 method from the lessons above — using only <b>outer</b> face turns from here on. An inner slice now would tear your reduction apart.</p>`
      },
      {
        h: 'Parity: the two cases a 3×3 cannot show you', tags: ['even cubes only'],
        body: `<p>On a 4×4, 6×6, 8×8… you can reach positions that are impossible on a real 3×3. They are not mistakes — they are a genuine consequence of the extra pieces. Odd cubes never show them.</p>
        <p><b>OLL parity</b> — a single edge looks flipped while everything else is fine, and no top-cross algorithm helps:</p>
        <div><span class="alg">Rw U2 Rw U2 Rw U2 Rw U2 Rw U2</span></div>
        <p><b>PLL parity</b> — two edges (or two corners) need swapping and no three-cycle can do it:</p>
        <div><span class="alg">Rw2 U2 Rw2 Uw2 Rw2 Uw2</span></div>
        <p>Run the fix, then carry on with the normal 3×3 steps. On a 6×6 or bigger, use the equivalent wide turn for that cube's inner slice depth.</p>`
      },
      {
        h: 'Scaling to 21×21', tags: ['nothing new to learn'],
        body: `<p>A 21×21 needs no algorithm a 5×5 does not. What changes is bookkeeping: each centre is a 19×19 block of 361 pieces and each edge is a bar of 19. That is 2166 centre pieces and 228 edge pieces.</p>
        <p>Practical advice that only matters at this size:</p>
        <ul class="tight">
          <li>Build centres in <b>lines</b>, never piece by piece — a full line per sandwich is 19 pieces at a time.</li>
          <li>Do the first two centres on <b>opposite</b> faces so the remaining four form a band you can rotate through.</li>
          <li>Pair edges in groups of three, and keep one edge slot free as scratch space until the very end.</li>
          <li>Expect tens of thousands of moves. The method is identical; only your patience scales.</li>
        </ul>`
      }
    ]
  };

  L.pyra = {
    title: 'The Pyraminx',
    intro: 'A tetrahedron with four corners, four little tips, and six edges. The tips do nothing and the corners cannot move — so the entire puzzle is really just six edges. Most scrambles fall in under 15 moves.',
    notation: NOTATION_PYRA,
    steps: [
      {
        h: 'Understand the pieces', tags: ['read this first'],
        body: `<p>Three kinds of piece, and two of them are almost free:</p>
        <ul class="tight">
          <li><b>Tips</b> (4) — the little end caps. They spin on their own and affect nothing. Always leave them for last.</li>
          <li><b>Corner / axis pieces</b> (4) — they rotate but can <i>never swap places</i>. Each one just needs turning the right way up.</li>
          <li><b>Edges</b> (6) — these actually move around. This is the whole puzzle.</li>
        </ul>
        <p>Because the corners never travel, the four axis pieces between them define the colour scheme permanently.</p>`
      },
      {
        h: 'Line up the four corners', tags: ['no algorithm'],
        body: `<p>Turn each big corner (not the tip) until its three colours match the three faces around it. Each corner is independent — you cannot get this wrong, and you cannot get stuck.</p>
        <p>After this the puzzle looks scrambled but every corner is done, permanently.</p>`
      },
      {
        h: 'Cycle the edges into place', tags: ['one four-move idea'],
        body: `<p>Everything left is edges, and one shape does all the work — a <b>commutator</b>: turn one corner, turn another, undo the first, undo the second.</p>
        <div><span class="alg">R U R' U'</span> <span class="tag">shuffles three edges, leaves the corners alone</span></div>
        <p>Why it works: the two turns overlap in exactly one edge slot. Doing and undoing them in that order leaves everything alone <i>except</i> the pieces in the overlap, which get cycled. Every corner ends up back where it started, so the work you did in step 2 survives.</p>
        <p>Pick any two corners, run the four moves, look at what changed, and repeat. With only six edges you will home in fast — and swapping which two corners you use changes which three edges cycle.</p>`
      },
      {
        h: 'Twist the tips', tags: ['4 moves, done'],
        body: `<p>Turn each tip to match the corner underneath it. Four turns, zero risk. The Pyraminx is solved.</p>
        <p>Speedsolvers do the tips <i>first</i> so they do not have to think about them later — but they cost the same either way.</p>`
      }
    ]
  };

  RT.LESSONS = L;
  RT.lessonFor = function (kind, n) {
    if (kind === 'pyraminx') return L.pyra;
    if (n === 1) return L.n1;
    if (n === 2) return L.n2;
    if (n === 3) return L.n3;
    return L.nxn;
  };
})(window.RT);
