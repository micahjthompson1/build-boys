# Rubix Teacher

A single-page app that solves twisty puzzles and teaches you how to solve them
yourself. No build step, no dependencies — open `RubixTeacher.html` in a browser.

## Two modes

**Solve** — pick your puzzle, paint the stickers to match the one in your hand,
and get a verified step-by-step walkthrough you can click through one step at a
time. Every solution is replayed against the cube engine before it is shown, so
a solution that appears on screen is guaranteed to work.

**Teach** — the method behind the solve for the puzzle you selected: notation,
each stage in order, the algorithms, and the reasoning behind why the steps are
ordered the way they are. Clicking any algorithm runs it on your puzzle.

## What works

| Puzzle | Solver | Verified on random scrambles |
|---|---|---|
| 1×1 | trivial | — |
| 2×2 | layer → OLL → PBL | 400 / 400 |
| 3×3 | beginner layer-by-layer | 1000 / 1000 (avg 123 moves) |
| Pyraminx | corners → edge commutators → tips | 300 / 300 (avg 22 moves) |
| 4×4 – 21×21 | **incomplete** — see below | — |

The cube engine itself is verified against the 20-move superflip (all 12 edges
flipped in place, all 8 corners solved), which is chirality-sensitive and so
catches mirrored or transposed face definitions. It also passes move-order
tests: `[F,R]` and `[R,U]` have order 6, `R U` has order 105, `F B` has order 4.

Sizes 1–21 and the Pyraminx are all fully supported for editing, scrambling,
3-D preview and playback. Only the automatic **solver** for 4×4+ is unfinished.

## Known gap: centres on 4×4 and larger

Big cubes are solved by *reduction*: rebuild each face centre into a solid
block, pair each edge into a bar, then solve the result as a 3×3. Stage one is
implemented but does not converge.

The primitive it uses is the three-move sandwich `3R U2 3R'`, which swaps a
whole line of the top face with a line of the scratch face and touches nothing
else. That is correct and verified — but it can only ever gain ground when the
scratch face already holds a *complete* correct line. Late in a centre, nearly
every matching piece is already placed, so no complete line can be assembled and
the search stalls one piece short of finished, every time.

The fix is to let the solver deliberately swap a *finished* line back out to the
scratch face, rebuild it with the missing piece included, and swap it back —
i.e. to score progress in completed lines rather than in correct pieces, so that
temporarily undoing work is not treated as a regression. Until that is done,
Solve mode reports the gap rather than showing a walkthrough that does not work.

Teaching mode covers 4×4–21×21 in full, including both even-cube parity cases.

## Layout

```
RubixTeacher.html    built single-file app — this is the thing you open
index.html           same app, loading the sources below (for development)
css/style.css
js/engine.js         NxN cube model, moves, notation parser
js/solver3x3.js      beginner layer-by-layer
js/solver2x2.js      pocket cube
js/solverNxN.js      reduction — centres stage, incomplete
js/pyraminx.js       geometry-derived move tables + edge-group BFS
js/lessons.js        teaching mode content
js/app.js            UI
build.sh             concatenates the above into RubixTeacher.html
mktest.sh, tests.js  test harness — build, then open selftest.html
```

`RubixTeacher.html` is generated. Edit the sources and re-run `./build.sh`.

## Tests

```
./mktest.sh && open selftest.html
```

Results are written to the page and to `window.__results`.
