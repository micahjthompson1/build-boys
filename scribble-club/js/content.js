/* Every episode and lesson, as step-by-step line art on a 400 x 400 sheet.
   A step is [caption, ...parts]. A part is an SVG path using only M L Q C Z with
   absolute "x y" pairs. "path|#hex" also gives the finished picture that colour,
   and a leading "~" means colour only, with no line to draw. "<" is colour only too,
   but sits behind everything else: ground, sky and cast shadows.
   A caption that opens with a technique's name and a colon gets a technique label. */
const Content = (() => {
  const INK = '#26233a';
  const n = v => Math.round(v * 10) / 10;

  // Oval, optionally rotated by deg.
  const e = (x, y, rx, ry, deg = 0) => {
    const k = 0.5523, a = deg * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
    const p = (u, v) => `${n(x + u * rx * cos - v * ry * sin)} ${n(y + u * rx * sin + v * ry * cos)}`;
    return `M${p(0, -1)} C${p(k, -1)} ${p(1, -k)} ${p(1, 0)} C${p(1, k)} ${p(k, 1)} ${p(0, 1)} C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)} C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)} Z`;
  };
  const c = (x, y, r) => e(x, y, r, r);
  const dot = (x, y, r = 7) => c(x, y, r) + '|' + INK;
  const rect = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  // Top half of a circle.
  const arch = (x, y, r) => `M${x - r} ${y} C${n(x - r)} ${n(y - r * .5523)} ${n(x - r * .5523)} ${y - r} ${x} ${y - r} C${n(x + r * .5523)} ${y - r} ${x + r} ${n(y - r * .5523)} ${x + r} ${y}`;
  // The part plus its reflection across the middle of the sheet.
  const both = part => {
    const [d, fill] = part.split('|');
    const flipped = d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(400 - x)} ${y}`);
    return [part, flipped + (fill ? '|' + fill : '')];
  };
  // Closed wobbly ring, for icing.
  const wobble = (x, y, r, amp, bumps) => {
    let d = '';
    for (let i = 0; i <= bumps * 2; i++) {
      const a = i * Math.PI / bumps, q = a - Math.PI / bumps / 2;
      const at = (ang, rad) => `${n(x + Math.cos(ang) * rad)} ${n(y + Math.sin(ang) * rad)}`;
      d += i ? ` Q${at(q, r + (i % 2 ? amp : -amp))} ${at(a, r)}` : `M${at(0, r)}`;
    }
    return d + ' Z';
  };
  const petals = (x, y, count, dist, rx, ry, fill) => Array.from({ length: count }, (_, i) => {
    const deg = 90 + i * 360 / count, a = deg * Math.PI / 180;
    return e(x + Math.cos(a) * dist, y + Math.sin(a) * dist, rx, ry, deg) + '|' + fill;
  });

  // Short parallel strokes centred along the line from x1 y1 to x2 y2: the basis of all the shading.
  // If the row itself runs the same way as the strokes they would merge, so lean them the other way.
  const hatch = (x1, y1, x2, y2, count, len, deg = -45) => Array.from({ length: count }, (_, i) => {
    if (count > 1 && deg === -45 && Math.abs(Math.sin(Math.atan2(y2 - y1, x2 - x1) - deg * Math.PI / 180)) < .45) deg = 40;
    const t = count > 1 ? i / (count - 1) : 0, a = deg * Math.PI / 180, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    const u = Math.cos(a) * len / 2, v = Math.sin(a) * len / 2;
    return `M${n(x - u)} ${n(y - v)} L${n(x + u)} ${n(y + v)}`;
  });
  // Strokes pointing out from a centre, between two distances and two angles.
  const rays = (x, y, r1, r2, from, to, count) => Array.from({ length: count }, (_, i) => {
    const a = (from + (to - from) * i / Math.max(1, count - 1)) * Math.PI / 180;
    return `M${n(x + Math.cos(a) * r1)} ${n(y + Math.sin(a) * r1)} L${n(x + Math.cos(a) * r2)} ${n(y + Math.sin(a) * r2)}`;
  });
  const dots = (...xy) => xy.map(([x, y, r = 2.5]) => dot(x, y, r));
  const shadow = (x, y, rx, ry = 12) => '<' + e(x, y, rx, ry) + '|#cfcadf';
  const cloud = (x, y, fill = '#e6efff') => `M${x - 34} ${y} Q${x - 52} ${y - 2} ${x - 46} ${y - 16} Q${x - 40} ${y - 28} ${x - 24} ${y - 22} Q${x - 14} ${y - 44} ${x + 8} ${y - 36} Q${x + 24} ${y - 30} ${x + 24} ${y - 18} Q${x + 46} ${y - 22} ${x + 46} ${y - 6} Q${x + 44} ${y} ${x + 34} ${y} Z|${fill}`;
  const star = (x, y, r = 12, fill = '#ffd02e') => 'M' + Array.from({ length: 10 }, (_, i) => {
    const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .45 : r;
    return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`;
  }).join(' L') + ' Z|' + fill;
  const tuft = (x, y) => `M${x - 12} ${y - 14} L${x - 5} ${y} L${x} ${y - 20} L${x + 5} ${y} L${x + 13} ${y - 13}`;

  const lessons = [
    { id: 'lines', title: 'Straight lines', makes: 'a kite', steps: [
      ['Draw a tall diamond. Look at the corner you are heading for, not at your pencil.', 'M200 45 L290 145 L200 265 L110 145 Z|#ffd02e'],
      ['Join the corners with two crossing lines. Try each one in a single stroke.', 'M200 45 L200 265', 'M110 145 L290 145'],
      ['Colour is easier in sections, so notice the four triangles you just made.', '~M200 45 L290 145 L200 145 Z|#ff7f9f', '~M110 145 L200 145 L200 265 Z|#4b8bff', 'M155 95 L200 145', 'M245 205 L200 145'],
      ['Add a zigzag tail. Stop for a moment at every corner.', 'M200 265 L222 292 L182 316 L218 340 L192 368'],
      ['Finish with little bows made from two triangles each.', 'M222 292 L240 280 L244 302 Z|#ff7f9f', 'M182 316 L162 306 L162 328 Z|#4b8bff', 'M218 340 L238 330 L240 352 Z|#ffd02e']] },
    { id: 'curves', title: 'Smooth curves', makes: 'a rainbow', steps: [
      ['Draw one big arch. Move your whole arm, not just your fingers.', arch(200, 260, 150) + '|#ff5a4f'],
      ['Draw a second arch inside it. Keep the gap the same all the way round.', arch(200, 260, 122) + '|#ffd02e'],
      ['Two more arches, getting smaller.', arch(200, 260, 94) + '|#43b581', arch(200, 260, 66) + '|#4b8bff', '~' + arch(200, 260, 38) + '|#ffffff'],
      ['One last little arch in the middle.', arch(200, 260, 38)],
      ['Clouds are just bumpy curves. Put one at each end.', ...both('M38 300 Q14 296 20 272 Q26 250 48 256 Q58 230 86 236 Q108 234 114 256 Q142 250 146 274 Q148 300 122 300 Z|#e6efff')]] },
    { id: 'circles', title: 'Round circles', makes: 'a snowman', steps: [
      ['Hover and circle in the air first, then let the pencil touch down for the head.', c(200, 110, 42) + '|#f4f8ff'],
      ['A bigger circle sits right underneath.', c(200, 202, 50) + '|#f4f8ff'],
      ['The biggest one goes at the bottom.', c(200, 311, 59) + '|#f4f8ff'],
      ['Tiny circles for eyes and buttons, and a pointy carrot nose.', ...both(dot(185, 104, 5)), 'M200 112 L240 121 L200 126 Z|#ff8a3c', dot(200, 185, 5), dot(200, 208, 5), dot(200, 290, 5)],
      ['Give the snowman stick arms and a tall hat.', ...both('M151 190 L92 158'), ...both('M112 169 L106 144'), 'M150 74 L250 74', 'M170 74 L170 26 L230 26 L230 74|#26233a']] },
    { id: 'shapes', title: 'Building with shapes', makes: 'a cosy house', steps: [
      ['Almost everything starts as simple shapes. Begin with a wide rectangle.', rect(100, 190, 200, 150) + '|#ffd9a0'],
      ['Put a triangle on top for the roof.', 'M76 190 L200 85 L324 190 Z|#ff5a4f'],
      ['Add a tall rectangle for the door, with a circle for the handle.', rect(175, 255, 50, 85) + '|#4b8bff', dot(214, 300, 4)],
      ['Two square windows, each with a cross.', ...both(rect(118, 215, 40, 40) + '|#bfe6ff'), ...both('M138 215 L138 255'), ...both('M118 235 L158 235')],
      ['A chimney, a round window and a line for the ground.', 'M255 132 L255 90 L283 90 L283 155|#c94a3f', c(200, 148, 16) + '|#bfe6ff', 'M40 340 L100 340', 'M300 340 L360 340']] },
    { id: 'ovals', title: 'Ovals that lean', makes: 'a bumblebee', steps: [
      ['Draw a fat oval, like a circle that somebody sat on.', e(200, 230, 95, 65) + '|#ffd02e'],
      ['Now two ovals that lean outwards for the wings.', e(175, 122, 27, 48, -18) + '|#d6efff', e(236, 122, 27, 48, 18) + '|#d6efff'],
      ['Curve the stripes so the body looks round, not flat.', '~M180 166 Q202 230 180 294 L212 294 Q234 230 212 166 Z|#26233a', 'M180 167 Q202 230 180 293', 'M212 166 Q234 230 212 294', 'M246 173 Q266 230 246 287'],
      ['An eye, a smile and two curly feelers.', dot(135, 218, 8), 'M118 244 Q134 260 152 248', 'M135 183 Q124 140 98 146', 'M152 174 Q146 126 116 116'],
      ['A pointy stinger, and a loopy line to show where it has been.', 'M293 218 L322 230 L293 242|#26233a', 'M332 238 Q372 262 346 288 Q318 300 322 274 Q340 250 376 290']] },
    { id: 'symmetry', title: 'Matching sides', makes: 'a butterfly', steps: [
      ['Start in the middle with a long thin body.', e(200, 215, 13, 80) + '|#7a5cff'],
      ['Draw the top wings. Check the left against the right as you go.', ...both('M189 180 Q150 80 80 85 Q35 100 65 170 Q95 220 188 212|#ff7f9f')],
      ['The lower wings are smaller and rounder.', ...both('M188 218 Q110 215 90 270 Q88 325 135 320 Q180 300 190 250|#ffd02e')],
      ['Add matching circles inside each wing.', ...both(c(105, 140, 22) + '|#fff'), ...both(c(133, 272, 16) + '|#ff5a4f')],
      ['Finish with feelers and a small face.', ...both('M194 138 Q180 95 158 92'), ...both(dot(195, 158, 2.5)), 'M195 168 Q200 173 205 168']] },
    { id: 'faces', title: 'Faces with feelings', makes: 'three moods', steps: [
      ['Draw three circles, with plenty of space between them.', c(108, 125, 72) + '|#ffd02e', c(292, 125, 72) + '|#8fc4ff', c(200, 285, 72) + '|#ff8a6b'],
      ['Happy: curved-up mouth, lifted eyebrows.', dot(84, 114), dot(132, 114), 'M72 142 Q108 184 144 142 Z|#ffffff', 'M74 92 Q84 82 94 91', 'M122 91 Q132 82 142 92'],
      ['Sad: flip the mouth, and let the eyebrows slope up in the middle.', dot(268, 118), dot(316, 118), 'M264 162 Q292 136 320 162', 'M254 102 L278 90', 'M330 102 L306 90', 'M322 130 Q312 148 322 150 Q332 148 322 130 Z|#ffffff'],
      ['Grumpy: a flat mouth and eyebrows that point down.', dot(176, 282), dot(224, 282), 'M172 318 Q200 304 228 318', 'M158 254 L190 268', 'M242 254 L210 268']] },
    { id: 'cube', title: 'Boxes that pop out', makes: 'a gift box', steps: [
      ['Draw a square. This is the front of the box.', rect(85, 170, 165, 165) + '|#ff7f9f'],
      ['From three corners, draw slanted lines that all lean the same way.', 'M85 170 L145 115', 'M250 170 L310 115', 'M250 335 L310 280'],
      ['Join the ends up. Now it looks solid!', 'M145 115 L310 115 L310 280', '~M85 170 L145 115 L310 115 L250 170 Z|#ffb3c5', '~M250 170 L310 115 L310 280 L250 335 Z|#d9567a'],
      ['Wrap a ribbon round it. On the top, it slants like the sides do.', '~M152 170 L183 170 L243 115 L212 115 Z|#ffd02e', '~' + rect(152, 170, 31, 165) + '|#ffd02e', 'M152 335 L152 170 L212 115', 'M183 335 L183 170 L243 115'],
      ['Tie a bow on top.', 'M226 112 Q160 100 172 62 Q205 50 226 112|#ffd02e', 'M226 112 Q292 100 280 62 Q247 50 226 112|#ffd02e']] },
    { id: 'shading', title: 'Light and shadow', makes: 'a shiny ball', steps: [
      ['Draw a circle. Right now it is flat.', c(200, 180, 110) + '|#ff6a55'],
      ['The light comes from the top left. Mark a small oval there and keep it white.', e(158, 130, 24, 15, -40) + '|#ffffff'],
      ['Draw a curve on the side away from the light.', 'M296 126 Q290 250 158 281', '~M296 126 Q290 250 158 281 Q240 306 288 246 Q326 190 296 126 Z|#c93d33'],
      ['Fill that side with slanted lines. Closer lines look darker.', 'M288 180 L304 164', 'M279 211 L308 182', 'M262 240 L304 198', 'M236 262 L294 218', 'M206 276 L276 242', 'M196 288 L252 268'],
      ['Add a shadow on the ground, reaching away from the light.', 'M130 290 Q150 325 240 325 Q335 322 330 302 Q320 282 272 266', '~M130 290 Q150 325 240 325 Q335 322 330 302 Q320 282 272 266 Q200 312 130 290 Z|#b9b5cc', 'M170 312 L200 302', 'M205 318 L250 298', 'M245 318 L290 294']] },
    { id: 'depth', title: 'Near and far', makes: 'a mountain road', steps: [
      ['Draw a line across the page. This is the horizon, the farthest you can see.', 'M30 190 L370 190', '~' + rect(30, 60, 340, 130) + '|#bfe6ff', '~' + rect(30, 190, 340, 160) + '|#7ccf8a'],
      ['Mountains sit on the horizon. They are far away, so keep them simple.', 'M50 190 L120 95 L190 190|#8b86b8', 'M156 144 L215 75 L300 190', '~M156 144 L215 75 L300 190 L190 190 Z|#a5a0cf', '~M50 190 L120 95 L190 190 Z|#8b86b8'],
      ['The road is wide near you and shrinks to a point.', 'M100 350 L196 190|#5b5870', 'M300 350 L204 190', '~M100 350 L196 190 L204 190 L300 350 Z|#5b5870'],
      ['Dashes get shorter and closer together as they go away.', 'M200 340 L200 305', 'M200 285 L200 262', 'M200 248 L200 234', 'M200 224 L200 216'],
      ['A big tree nearby and a tiny one far off. That is the whole trick!', 'M334 330 L334 285', 'M300 285 L334 205 L368 285 Z|#2f9e5b', 'M262 212 L262 204', 'M254 204 L262 184 L270 204 Z|#2f9e5b', c(320, 100, 22) + '|#ffd02e']] },
  ];

  const episodes = [
    { id: 'cat', title: 'Curious cat', cat: 'Animals', price: 0, tags: 'kitten kitty pet face whiskers', steps: [
      ['Start with a wide oval for the head.', e(200, 215, 110, 95) + '|#ffab4a'],
      ['Two pointy ears, one on each side.', ...both('M108 163 L100 72 L165 125|#ffab4a')],
      ['Add a smaller triangle inside each ear.', ...both('M117 142 L113 97 L143 120 Z|#ffc9d3')],
      ['Tall oval eyes and a little triangle nose.', ...both(e(158, 203, 12, 18) + '|' + INK), 'M187 236 L213 236 L200 250 Z|#ff7f9f'],
      ['Draw the mouth like a wide letter W.', ...both('M200 250 Q198 276 170 268')],
      ['Whiskers! Flick your pencil outwards.', ...both('M128 240 L58 226'), ...both('M128 256 L58 264')],
      ['Three stripes on the forehead and you are done.', 'M200 121 L200 156', ...both('M176 124 L181 150')]] },
    { id: 'fish', title: 'Bubbly fish', cat: 'Animals', price: 0, tags: 'sea ocean goldfish water swim', steps: [
      ['Draw a leaf shape lying on its side.', 'M80 205 Q180 90 290 205 Q180 320 80 205 Z|#ff8a3c'],
      ['Add a tail that fans out.', 'M290 205 L355 145 Q335 205 355 265 L290 205|#ffd02e'],
      ['A fin on top and a small one underneath.', 'M160 149 Q195 92 250 118 Q240 140 246 164|#ffd02e', 'M175 262 Q190 302 226 298 Q222 270 228 252|#ffd02e'],
      ['A round eye, a dot inside, and a smile.', c(130, 193, 14) + '|#ffffff', dot(127, 194, 6), 'M92 215 Q108 228 122 216'],
      ['Curve a line behind the face.', 'M168 160 Q190 205 168 250'],
      ['Little scales, like sideways smiles.', 'M205 175 Q220 187 205 200', 'M205 210 Q220 222 205 235', 'M238 192 Q253 205 238 218'],
      ['Blow some bubbles.', c(62, 150, 9) + '|#d6efff', c(48, 112, 13) + '|#d6efff', c(76, 82, 7) + '|#d6efff']] },
    { id: 'ghost', title: 'Friendly ghost', cat: 'Make-believe', price: 0, tags: 'halloween spooky boo sheet', steps: [
      ['Draw a tall arch, like a doorway.', 'M110 300 L110 175 Q112 75 200 75 Q288 75 290 175 L290 300'],
      ['Join the bottom with a wavy line.', '~M110 300 L110 175 Q112 75 200 75 Q288 75 290 175 L290 300 Q275 332 260 300 Q245 270 230 300 Q215 332 200 300 Q185 270 170 300 Q155 332 140 300 Q125 270 110 300 Z|#e4e0ff', 'M110 300 Q125 270 140 300 Q155 332 170 300 Q185 270 200 300 Q215 332 230 300 Q245 270 260 300 Q275 332 290 300'],
      ['Two big oval eyes.', ...both(e(167, 160, 13, 21) + '|' + INK)],
      ['A wide open mouth. Boo!', e(200, 212, 17, 23) + '|#ff7f9f'],
      ['Rosy cheeks and two waving arms.', ...both(e(138, 198, 11, 7) + '|#ffb3c5'), ...both('M110 205 Q66 200 58 160 Q84 152 110 175|#e4e0ff')]] },
    { id: 'icecream', title: 'Ice cream cone', cat: 'Food', price: 0, tags: 'icecream dessert sweet summer cherry', steps: [
      ['Draw a big dome for the scoop.', 'M122 200 Q118 100 200 100 Q282 100 278 200', '~M122 200 Q118 100 200 100 Q282 100 278 200 Q260 228 240 204 Q222 232 200 206 Q180 232 160 204 Q140 228 122 200 Z|#ff9fb8'],
      ['Drip the bottom edge with a wavy line.', 'M122 200 Q140 228 160 204 Q180 232 200 206 Q222 232 240 204 Q260 228 278 200'],
      ['A long pointy V makes the cone.', 'M138 213 L200 360 L262 213', '~M136 209 L200 360 L264 209 Z|#f0b25e'],
      ['Criss-cross lines turn it into a waffle.', ...both('M150 241 L223 305'), ...both('M173 296 L207 343')],
      ['Pop a cherry on top.', c(200, 84, 17) + '|#ff3d4f', 'M200 67 Q204 40 228 34'],
      ['Shake on the sprinkles.', 'M155 150 L167 140', 'M190 130 L202 137', 'M232 132 L240 145', 'M170 178 L184 174', 'M215 172 L226 162', 'M250 175 L254 188']] },
    { id: 'donut', title: 'Sprinkle donut', cat: 'Food', price: 0, tags: 'doughnut dessert sweet snack icing', steps: [
      ['One big circle.', c(200, 200, 130) + '|#e6a65a'],
      ['A small circle right in the middle.', '~' + wobble(200, 200, 105, 13, 9) + '|#ff7fb0', c(200, 200, 38) + '|#ffffff'],
      ['Wobble a line around the edge for the icing.', wobble(200, 200, 105, 13, 9)],
      ['Scatter short sprinkles pointing every way.', ...[[140, 150, 40], [200, 122, 5], [255, 150, 120], [275, 205, 80], [245, 255, 20], [190, 278, 150], [138, 245, 70], [125, 198, 110], [225, 140, 60], [165, 128, 160]].map(([x, y, d]) => { const a = d * Math.PI / 180; return `M${x} ${y} L${n(x + 15 * Math.cos(a))} ${n(y + 15 * Math.sin(a))}`; })],
      ['Add a curved shine near the top.', 'M108 122 Q124 98 150 86']] },
    { id: 'flower', title: 'Happy flower', cat: 'Nature', price: 0, tags: 'daisy plant garden spring petals', steps: [
      ['Start with a circle for the middle.', c(200, 140, 30) + '|#ffd02e'],
      ['Fit six petals around it, like a clock.', ...petals(200, 140, 6, 62, 32, 27, '#ff7f9f')],
      ['A long, gently bending stem.', 'M200 234 Q214 300 200 368'],
      ['Two leaves reaching up.', 'M207 318 Q240 262 294 274 Q268 326 207 318 Z|#43b581', 'M206 340 Q172 288 118 302 Q146 348 206 340 Z|#43b581'],
      ['Give it a sleepy smile.', ...both('M182 136 Q188 143 194 136'), 'M188 150 Q200 163 212 150']] },
    { id: 'car', title: 'Speedy car', cat: 'Things that go', price: 0, tags: 'vehicle automobile drive road wheels', steps: [
      ['Two circles for the wheels, on the same level.', c(117, 262, 34) + '|#4a4760', c(286, 262, 34) + '|#4a4760'],
      ['Draw the bottom of the car between and beside them.', 'M85 255 L48 255', 'M151 255 L252 255', 'M320 255 L354 255', '~M48 255 L48 218 Q50 198 90 193 L120 190 L152 133 Q157 126 170 126 L245 126 Q256 126 264 135 L306 190 Q352 194 354 228 L354 255 Z|#ff5a4f'],
      ['Now the roof, in one long bumpy line.', 'M48 255 L48 218 Q50 198 90 193 L120 190 L152 133 Q157 126 170 126 L245 126 Q256 126 264 135 L306 190 Q352 194 354 228 L354 255'],
      ['Two windows with slanted sides.', 'M164 143 L200 143 L200 188 L138 188 Z|#bfe6ff', 'M213 143 L246 143 L282 188 L213 188 Z|#bfe6ff'],
      ['A door, a handle and a headlight.', 'M206 188 L206 255', 'M218 206 L236 206', e(338, 217, 9, 10) + '|#ffd02e'],
      ['Finish the wheels, and add lines for speed.', '~' + c(117, 262, 34) + '|#4a4760', '~' + c(286, 262, 34) + '|#4a4760', c(117, 262, 14) + '|#d9d7e6', c(286, 262, 14) + '|#d9d7e6', 'M12 190 L36 190', 'M6 215 L30 215', 'M12 240 L34 240']] },
    { id: 'cactus', title: 'Cactus in a pot', cat: 'Nature', price: 0, tags: 'plant desert succulent spiky', steps: [
      ['A long flat box for the rim of the pot.', rect(132, 268, 136, 24) + '|#ff8a6b'],
      ['Slanted sides underneath finish the pot.', 'M145 292 L160 362 L240 362 L255 292|#ff8a6b'],
      ['A tall rounded body.', 'M163 268 L163 118 Q163 72 200 72 Q237 72 237 118 L237 268|#43b581'],
      ['An arm on each side, bending up.', 'M163 222 L130 222 Q103 222 103 192 L103 160 Q103 146 117 146 Q131 146 131 160 L131 188 Q131 195 138 195 L163 195|#43b581', 'M237 200 L270 200 Q297 200 297 170 L297 134 Q297 120 283 120 Q269 120 269 134 L269 166 Q269 173 262 173 L237 173|#43b581'],
      ['A happy face.', ...both(dot(185, 150, 5)), 'M190 163 Q200 175 210 163'],
      ['Little spikes and a flower on its head.', 'M182 105 L188 112', 'M214 104 L208 112', 'M180 210 L187 217', 'M218 212 L211 219', 'M198 240 L204 247', ...petals(200, 60, 5, 13, 9, 7, '#ff7f9f')]] },

    { id: 'bunny', title: 'Bouncy bunny', cat: 'Animals', price: 40, tags: 'rabbit easter pet ears hare', steps: [
      ['A round head, low on the page.', e(200, 248, 90, 78) + '|#e9e2f2'],
      ['Two very long ears.', ...both('M160 178 Q112 40 154 32 Q196 36 190 170|#e9e2f2')],
      ['Copy the ear shape, smaller, inside.', ...both('M164 156 Q138 66 156 60 Q176 66 176 154|#ffb3c5')],
      ['Shiny eyes and a tiny nose.', ...both(dot(168, 236, 9)), 'M190 254 L210 254 L200 264 Z|#ff7f9f'],
      ['A mouth with two big teeth.', ...both('M200 264 Q198 282 178 277'), 'M190 279 L190 298 L210 298 L210 279|#ffffff', 'M200 270 L200 298'],
      ['Whiskers and soft cheeks.', ...both('M140 262 L82 254'), ...both('M140 274 L84 282'), ...both('~' + e(148, 266, 14, 9) + '|#ffc9d3')]] },
    { id: 'turtle', title: 'Slow turtle', cat: 'Animals', price: 40, tags: 'tortoise shell reptile', steps: [
      ['Draw a dome with a flat bottom.', 'M85 245 Q95 120 195 120 Q295 120 305 245 Z|#43b581'],
      ['A round head peeking out in front.', 'M299 208 Q306 160 344 164 Q384 172 375 212 Q364 245 305 245|#b7e08a'],
      ['Two sturdy legs and a tiny tail.', 'M115 245 L112 284 Q113 296 128 296 L148 296 Q160 294 158 245|#b7e08a', 'M235 245 L234 284 Q236 296 250 296 L271 296 Q282 294 280 245|#b7e08a', 'M87 232 L54 252 L85 245|#b7e08a'],
      ['A six-sided shape in the middle of the shell.', 'M160 162 L230 162 L254 198 L230 230 L160 230 L136 198 Z|#7ccf5a'],
      ['Join its corners to the edge.', 'M160 162 L148 134', 'M230 162 L243 134', 'M136 198 L95 200', 'M254 198 L296 200', 'M160 230 L154 245', 'M230 230 L236 245'],
      ['An eye and a gentle smile.', dot(346, 194, 6), 'M338 218 Q354 226 366 212']] },
    { id: 'pizza', title: 'Pizza slice', cat: 'Food', price: 40, tags: 'cheese pepperoni snack italian', steps: [
      ['A puffy curved crust across the top.', 'M75 118 Q200 52 325 118 Q340 142 316 152 Q200 98 84 152 Q60 142 75 118 Z|#d98f45'],
      ['Two long lines that meet in a point.', 'M88 151 L200 360 L312 151', '~M86 151 Q200 98 314 151 L200 360 Z|#ffd257'],
      ['Three circles of pepperoni.', c(160, 172, 22) + '|#e8483f', c(236, 186, 23) + '|#e8483f', c(196, 252, 21) + '|#e8483f'],
      ['Melty cheese drips from the sides.', 'M126 222 L126 250 Q133 264 140 250 L140 248|#ffd257', 'M255 257 L255 288 Q248 302 241 288 L241 283|#ffd257'],
      ['Small dots and flakes for flavour.', ...[[196, 150], [200, 212], [262, 158], [150, 208], [200, 300], [226, 232]].map(([x, y]) => dot(x, y, 3))]] },
    { id: 'sailboat', title: 'Little sailboat', cat: 'Things that go', price: 50, tags: 'boat ship sea sail water', steps: [
      ['A wide bowl shape for the hull.', 'M75 268 L325 268 Q305 332 255 332 L145 332 Q95 332 75 268 Z|#ff5a4f'],
      ['One tall straight mast.', 'M200 268 L200 62'],
      ['A big curved sail on the right.', 'M210 80 Q300 150 308 252 L210 252 Z|#fff3c9'],
      ['A smaller triangle on the left.', 'M190 112 L190 252 L104 252 Z|#8fc4ff'],
      ['A flag at the top and a stripe on the hull.', 'M200 62 L162 75 L200 90|#ffd02e', 'M88 295 L312 295'],
      ['Roll some waves underneath, and add the sun.', 'M30 348 Q55 328 80 348 Q105 368 130 348 Q155 328 180 348 Q205 368 230 348 Q255 328 280 348 Q305 368 330 348 Q350 330 370 346', c(72, 90, 28) + '|#ffd02e']] },
    { id: 'penguin', title: 'Waddling penguin', cat: 'Animals', price: 60, tags: 'bird ice snow antarctica winter', steps: [
      ['A tall egg shape.', e(200, 205, 92, 135) + '|#3b4270'],
      ['Draw the white front like an upside-down heart top joined to a bowl.', 'M200 142 Q152 98 138 165 Q124 292 200 325 Q276 292 262 165 Q248 98 200 142 Z|#ffffff'],
      ['Eyes and a wide little beak.', ...both(dot(172, 162, 7)), 'M182 178 Q200 168 218 178 L200 200 Z|#ff9a2e'],
      ['Flippers held out to the sides.', ...both('M114 166 Q64 214 70 272 Q96 262 112 242|#3b4270')],
      ['Two flat orange feet.', ...both('M188 339 Q146 332 132 360 Q164 370 194 360 Z|#ff9a2e')],
      ['Rosy cheeks to keep it warm.', ...both(e(158, 184, 10, 6) + '|#ffb3c5')]] },
    { id: 'cupcake', title: 'Party cupcake', cat: 'Food', price: 60, tags: 'cake birthday dessert sweet frosting', steps: [
      ['Slanted sides and a flat bottom for the paper case.', 'M124 238 L148 352 L252 352 L276 238|#4b8bff'],
      ['Pile the frosting up in three puffy layers.', 'M114 234 Q84 190 130 180 Q114 138 164 132 Q168 98 200 82 Q232 98 236 132 Q286 138 270 180 Q316 190 286 234 Q200 256 114 234 Z|#ff9fb8'],
      ['Curved lines show where each layer sits.', 'M130 180 Q200 208 270 180', 'M164 132 Q200 150 236 132'],
      ['Fold lines down the paper case.', 'M158 245 L171 352', 'M200 247 L200 352', 'M242 245 L229 352'],
      ['A cherry on the very top.', c(200, 66, 17) + '|#ff3d4f', 'M200 49 Q206 28 224 24'],
      ['Dots of sugar.', ...[[150, 208], [195, 218], [246, 210], [165, 162], [215, 168], [200, 118]].map(([x, y]) => c(x, y, 4) + '|#ffd02e')]] },
    { id: 'whale', title: 'Splashing whale', cat: 'Animals', price: 70, tags: 'ocean sea big blue water', steps: [
      ['One big sweeping curve for the back.', 'M50 232 Q50 130 165 130 Q268 132 308 206 Q324 196 320 168'],
      ['A tail shaped like a wide heart.', 'M320 168 Q288 154 280 120 Q318 116 333 146 Q350 116 386 122 Q380 158 344 170|#4b8bff'],
      ['Bring the line back round underneath.', 'M344 170 Q352 300 200 304 Q56 302 50 232', '~M50 232 Q50 130 165 130 Q268 132 308 206 Q324 196 320 168 L344 170 Q352 300 200 304 Q56 302 50 232 Z|#4b8bff'],
      ['A curve for the tummy, with stripes.', '~M52 246 Q150 276 262 292 Q230 304 200 304 Q66 302 52 246 Z|#dcecff', 'M52 246 Q150 276 262 292', 'M92 260 L98 280', 'M126 269 L132 294', 'M164 277 L168 302'],
      ['A small eye, a smile and a fin.', dot(104, 212, 7), 'M118 232 Q136 238 146 224', 'M196 232 Q190 270 226 284 Q246 262 230 232|#3570e0'],
      ['Whoosh! Water from the top.', 'M160 126 Q160 88 132 82 Q112 82 112 102', 'M168 126 Q168 88 196 82 Q216 82 216 102', 'M164 110 L164 66']] },
    { id: 'rocket', title: 'Moon rocket', cat: 'Things that go', price: 70, tags: 'space ship stars moon planet launch', steps: [
      ['A tall pointed body with a flat bottom.', 'M200 42 Q264 108 255 268 L145 268 Q136 108 200 42 Z|#eef0ff'],
      ['Curve a line across for the nose.', '~M200 42 Q232 74 246 116 Q200 134 154 116 Q168 74 200 42 Z|#ff5a4f', 'M154 116 Q200 134 246 116'],
      ['A round window with a ring.', c(200, 176, 30) + '|#ffd02e', c(200, 176, 19) + '|#8fc4ff'],
      ['Two swooping fins.', ...both('M143 200 Q90 232 88 316 L145 268|#ff5a4f')],
      ['A nozzle, then fire!', rect(166, 268, 68, 18) + '|#6b6786', 'M170 286 Q154 332 200 378 Q246 332 230 286|#ff9a2e', 'M186 286 Q178 318 200 344 Q222 318 214 286|#ffd02e'],
      ['Fill the sky with stars.', ...[[36, 140], [330, 70], [345, 200], [50, 190], [320, 340]].flatMap(([x, y]) => [`M${x} ${y - 11} L${x} ${y + 11}`, `M${x - 11} ${y} L${x + 11} ${y}`])]] },
    { id: 'owl', title: 'Night owl', cat: 'Animals', price: 80, tags: 'bird night wise forest feathers', steps: [
      ['A tall rounded body.', 'M112 195 Q112 90 200 90 Q288 90 288 195 L288 232 Q288 335 200 335 Q112 335 112 232 Z|#a9744f'],
      ['Pointy tufts for ears.', ...both('M127 133 L112 66 L166 96|#a9744f')],
      ['Two huge round eyes, nearly touching.', ...both(c(160, 168, 36) + '|#fff3c9')],
      ['Big pupils and a small beak.', ...both(dot(164, 168, 15)), 'M187 196 L213 196 L200 220 Z|#ff9a2e'],
      ['Fold a wing over each side.', ...both('M112 205 Q168 236 150 316 Q112 292 112 232 Z|#7e5236')],
      ['Rows of small curves make feathers.', 'M170 245 Q180 258 190 245', 'M190 245 Q200 258 210 245', 'M210 245 Q220 258 230 245', 'M180 270 Q190 283 200 270', 'M200 270 Q210 283 220 270', 'M190 295 Q200 308 210 295'],
      ['Sit your owl on a branch.', 'M40 346 Q200 334 360 346', 'M44 362 Q200 352 356 362', ...both('M172 332 L172 350'), ...both('M184 334 L184 350')]] },
    { id: 'dog', title: 'Loyal dog', cat: 'Animals', price: 80, tags: 'puppy pet face pup', steps: [
      ['A soft, rounded square for the head.', 'M130 118 Q200 78 270 118 Q302 200 272 270 Q200 340 128 270 Q98 200 130 118 Z|#f0c48a'],
      ['Floppy ears hanging down.', ...both('M130 118 Q66 104 54 190 Q50 256 86 258 Q116 246 112 196|#9a6238')],
      ['A wide oval muzzle.', e(200, 250, 54, 40) + '|#fff1dc'],
      ['Round eyes with eyebrows.', ...both(dot(160, 188, 10)), ...both('M146 162 Q158 152 170 160')],
      ['A big shiny nose and a smile.', e(200, 228, 19, 13) + '|' + INK, 'M200 241 L200 258', ...both('M200 258 Q188 274 168 262')],
      ['Tongue out!', 'M187 268 L187 290 Q188 306 200 306 Q212 306 213 290 L213 268|#ff7f9f', 'M200 270 L200 290']] },
    { id: 'robot', title: 'Helpful robot', cat: 'Make-believe', price: 90, tags: 'machine bot android metal space', steps: [
      ['A wide box for the head.', rect(128, 82, 144, 98) + '|#a9b8d8'],
      ['A bigger box below, joined by a short neck.', rect(140, 200, 120, 100) + '|#8397c4', ...both('M186 180 L186 200')],
      ['Round eyes and a grille for a mouth.', ...both(c(166, 122, 17) + '|#ffd02e'), ...both(dot(166, 122, 6)), rect(162, 152, 76, 15) + '|#ffffff', 'M181 152 L181 167', 'M200 152 L200 167', 'M219 152 L219 167'],
      ['Bendy arms with round hands.', ...both('M140 214 L96 214 L96 262'), ...both('M140 230 L112 230 L112 262'), ...both(c(104, 278, 17) + '|#ff5a4f'), ...both('~M140 214 L96 214 L96 262 L112 262 L112 230 L140 230 Z|#a9b8d8')],
      ['Legs and big flat boots.', ...both(rect(158, 300, 26, 34) + '|#a9b8d8'), ...both('M144 362 L144 348 Q146 334 164 334 L188 334 L188 362 Z|#ff5a4f')],
      ['An antenna, ears and some buttons.', 'M200 82 L200 54', c(200, 42, 12) + '|#ff5a4f', ...both(rect(114, 114, 14, 32) + '|#6b7fae'), rect(162, 218, 76, 30) + '|#d6efff', c(176, 274, 8) + '|#ff5a4f', c(200, 274, 8) + '|#ffd02e', c(224, 274, 8) + '|#43b581']] },
    { id: 'fox', title: 'Clever fox', cat: 'Animals', price: 100, tags: 'forest woodland orange face', steps: [
      ['Two tall ears with a dip between them.', 'M88 188 L80 72 L155 122 Q200 106 245 122 L320 72 L312 188'],
      ['Sweep both sides down to a pointy chin.', 'M88 188 Q108 282 200 322 Q292 282 312 188', '~M88 188 L80 72 L155 122 Q200 106 245 122 L320 72 L312 188 Q292 282 200 322 Q108 282 88 188 Z|#ff8a3c'],
      ['Triangles inside the ears.', ...both('M101 150 L96 102 L130 125 Z|#26233a')],
      ['Curve the white cheeks up from the nose.', ...both('M90 196 Q156 188 200 268'), '~M90 196 Q156 188 200 268 Q244 188 310 196 Q288 284 200 322 Q112 284 90 196 Z|#ffffff'],
      ['Smiling closed eyes.', ...both('M132 186 Q148 168 164 186')],
      ['A dark shiny nose, right at the tip.', 'M180 296 Q200 284 220 296 Q212 320 200 322 Q188 320 180 296 Z|#26233a'],
      ['Tufts of fur on the forehead and cheeks.', 'M192 128 L200 150 L208 128', ...both('M122 220 L136 228'), ...both('M130 238 L144 244')]] },
    { id: 'castle', title: 'Tall castle', cat: 'Make-believe', price: 110, tags: 'king queen princess knight tower palace', steps: [
      ['Two tall towers with space between.', rect(68, 160, 72, 185) + '|#c9c4e6', rect(260, 160, 72, 185) + '|#c9c4e6'],
      ['Join them with a wall that has teeth along the top.', 'M140 225 L140 205 L164 205 L164 225 L188 225 L188 205 L212 205 L212 225 L236 225 L236 205 L260 205 L260 225', 'M140 345 L260 345', '~M140 345 L140 205 L164 205 L164 225 L188 225 L188 205 L212 205 L212 225 L236 225 L236 205 L260 205 L260 345 Z|#ddd9f2'],
      ['Pointed roofs that stick out at the sides.', ...both('M56 160 L104 72 L152 160 Z|#7a5cff')],
      ['A big arched door with planks.', 'M168 345 L168 292 Q170 258 200 258 Q230 258 232 292 L232 345|#a9744f', 'M189 345 L189 262', 'M211 345 L211 262', dot(222, 306, 4)],
      ['Arched windows in the towers.', ...both('M92 232 L92 208 Q93 194 104 194 Q115 194 116 208 L116 232 Z|#ffd02e')],
      ['Flags, and a few bricks here and there.', ...both('M104 72 L104 36'), ...both('M104 36 L132 46 L104 57|#ff5a4f'), ...both('M78 262 L98 262'), ...both('M108 280 L128 280'), ...both('M80 316 L100 316'), 'M150 250 L164 250', 'M238 256 L252 256']] },
    { id: 'dinosaur', title: 'Long-neck dinosaur', cat: 'Make-believe', price: 120, tags: 'dino brontosaurus jurassic prehistoric reptile', steps: [
      ['A small head, then a long line down the neck and back to the tail.', 'M142 150 Q128 158 104 152 Q72 142 78 112 Q90 80 128 82 Q168 86 172 130 Q176 188 216 188 Q284 184 312 240 Q332 282 382 280'],
      ['Bring the tail back in, and draw the front of the neck.', 'M382 280 Q336 316 290 286', 'M142 150 Q142 200 136 238 Q132 264 142 284', '~M142 150 Q128 158 104 152 Q72 142 78 112 Q90 80 128 82 Q168 86 172 130 Q176 188 216 188 Q284 184 312 240 Q332 282 382 280 Q336 316 290 286 L286 336 L244 336 L244 296 Q214 306 184 296 L184 336 L142 336 L142 284 Q132 264 136 238 Q142 200 142 150 Z|#5cc08a'],
      ['Two thick legs with the tummy between.', 'M142 284 L142 336 L184 336 L184 296', 'M184 296 Q214 306 244 296', 'M244 296 L244 336 L286 336 L290 286'],
      ['An eye, a nostril and a grin.', dot(118, 110, 7), dot(88, 116, 2.5), 'M86 136 Q104 144 124 134'],
      ['Spots along the back.', c(220, 214, 12) + '|#2f9e6b', c(254, 220, 9) + '|#2f9e6b', c(280, 246, 11) + '|#2f9e6b', c(160, 170, 7) + '|#2f9e6b', c(238, 250, 7) + '|#2f9e6b'],
      ['Toes, and a leafy snack.', ...[150, 163, 176, 252, 265, 278].map(x => `M${x - 5} 336 Q${x} 324 ${x + 5} 336`), 'M40 336 Q46 270 34 222', 'M37 242 Q8 236 14 206 Q40 212 37 242 Z|#8fd45e', 'M42 262 Q70 256 68 226 Q42 232 42 262 Z|#8fd45e']] },
    { id: 'unicorn', title: 'Dreamy unicorn', cat: 'Make-believe', price: 140, tags: 'horse magic pony rainbow horn', steps: [
      ['A long face, wider at the bottom.', 'M140 140 Q142 98 200 98 Q258 98 260 140 L256 232 Q266 312 200 314 Q134 312 144 232 Z|#ffffff'],
      ['A tall horn with slanted stripes.', 'M182 99 L200 18 L218 99|#ffd02e', 'M187 78 L215 86', 'M191 56 L210 63'],
      ['Leafy ears on both sides.', ...both('M143 122 Q108 88 116 58 Q152 64 168 102|#ffffff')],
      ['Closed eyes with long lashes.', ...both('M152 196 Q168 214 184 196'), ...both('M154 200 L145 208'), ...both('M168 205 L168 216')],
      ['A soft muzzle with a smile.', '~M145 244 Q200 222 255 244 Q262 312 200 314 Q138 312 145 244 Z|#ffc9d3', 'M145 244 Q200 222 255 244', ...both(dot(180, 262, 4)), 'M182 284 Q200 298 218 284'],
      ['Let a wavy mane tumble down each side.', 'M140 128 Q88 134 102 182 Q70 214 98 250 Q78 296 118 324 Q148 292 144 240|#a78bff', 'M260 128 Q312 134 298 182 Q330 214 302 250 Q322 296 282 324 Q252 292 256 240|#ff9fc6'],
      ['A swoop of hair in the middle, and mane lines.', 'M200 99 Q164 118 180 158 Q206 150 214 100|#8fd8ff', 'M124 158 Q112 200 124 240 Q112 270 122 300', 'M276 158 Q288 200 276 240 Q288 270 278 300']] },
    { id: 'dragon', title: 'Baby dragon', cat: 'Make-believe', price: 160, tags: 'fire monster wings magic lizard', steps: [
      ['A wide oval head.', e(200, 125, 80, 60) + '|#5cc08a'],
      ['Curved horns on top.', ...both('M150 78 Q126 58 130 28 Q164 38 174 68|#ffe08a')],
      ['A pear-shaped body underneath.', 'M160 177 Q122 236 132 300 Q146 346 200 346 Q254 346 268 300 Q278 236 240 177|#5cc08a'],
      ['An oval tummy with curved stripes.', 'M200 200 Q158 214 158 272 Q160 326 200 328 Q240 326 242 272 Q242 214 200 200 Z|#ffe08a', 'M169 232 Q200 244 231 232', 'M159 262 Q200 276 241 262', 'M162 294 Q200 308 238 294'],
      ['Spread the wings, with points along the bottom.', ...both('M144 206 Q98 128 30 150 Q56 180 46 216 Q74 208 86 238 Q108 230 130 256|#ff8a6b')],
      ['Big eyes, nostrils and one cheeky tooth.', ...both(c(168, 112, 17) + '|#ffffff'), ...both(dot(171, 114, 8)), ...both(dot(191, 140, 2.5)), 'M158 156 Q200 178 242 156', 'M178 164 L184 176 L191 166|#ffffff'],
      ['Chunky feet and a curly tail with an arrow tip.', ...both(e(158, 348, 30, 15) + '|#4aa874'), 'M266 306 Q322 322 326 282 L312 284 L336 248 L358 284 L343 283 Q344 350 258 326|#5cc08a']] },
  ];

  const techniques = [
    { id: 'hatching', title: 'Hatching', makes: 'a warm mug', steps: [
      ['Start with a flat oval for the rim of the mug.', e(180, 130, 90, 24) + '|#8a5a3c'],
      ['Two straight sides and a curved bottom.', 'M90 130 L98 290 Q104 322 180 322 Q256 322 262 290 L270 130', '~M90 130 Q92 154 180 154 Q268 154 270 130 L262 290 Q256 322 180 322 Q104 322 98 290 Z|#6fa8ff'],
      ['Add a handle made from two curves.', 'M268 164 Q340 160 334 220 Q328 274 263 270', 'M267 188 Q312 184 308 220 Q304 252 264 248', '~M268 164 Q340 160 334 220 Q328 274 263 270 L264 248 Q304 252 308 220 Q312 184 267 188 Z|#6fa8ff'],
      ['Hatching: draw slanted lines side by side, all leaning the same way. Keep them light.', ...hatch(224, 178, 222, 300, 9, 26)],
      ['Hatching: go over the edge again with closer lines. Closer lines look darker.', ...hatch(251, 170, 244, 296, 14, 18)],
      ['Wavy steam, and a shadow on the table to the right.', 'M150 96 Q134 76 150 58 Q166 40 150 22', 'M200 96 Q184 76 200 58 Q216 40 200 22', '<M190 322 Q280 300 372 318 Q330 346 180 334 Z|#cfcadf', ...hatch(278, 318, 344, 320, 6, 20, -20)]] },
    { id: 'crosshatch', title: 'Cross-hatching', makes: 'stone blocks', steps: [
      ['Draw a box: a square front, a slanted top and a side. Leave a gap at the back for something to sit on.', rect(70, 190, 130, 130) + '|#d9d5e8', 'M70 190 L97 166', 'M218 150 L245 150 L200 190', '~M70 190 L115 150 L245 150 L200 190 Z|#f1eff8', 'M245 150 L245 280 L200 320', '~M200 190 L245 150 L245 280 L200 320 Z|#a9a3c4'],
      ['Balance a pointed pyramid on top.', 'M160 38 L98 166 L176 172 Z|#f1eff8', 'M160 38 L222 160 L176 172', '~M160 38 L222 160 L176 172 Z|#a9a3c4'],
      ['Decide where the light is. Here it comes from the left, so the tops and fronts stay pale.', c(44, 56, 22) + '|#ffd02e', ...rays(44, 56, 30, 40, 0, 315, 8)],
      ['Hatching: fill the sides that face away from the light.', ...hatch(222, 190, 222, 288, 8, 34), ...hatch(184, 104, 200, 156, 6, 20)],
      ['Cross-hatching: draw a second layer that crosses the first. It makes the darkest shade.', ...hatch(222, 196, 222, 284, 8, 34, 45), ...hatch(182, 110, 196, 150, 5, 18, 45)],
      ['Cast shadow: the blocks stop the light, so a dark shape falls on the ground.', 'M200 320 L336 320 L378 280 L245 280', '<M200 320 L336 320 L378 280 L245 280 Z|#bdb6d3', ...hatch(232, 306, 334, 306, 7, 26), ...hatch(236, 306, 330, 306, 6, 22, 45)]] },
    { id: 'stipple', title: 'Shading with dots', makes: 'a mushroom', steps: [
      ['A wide dome for the cap.', 'M70 190 Q76 70 200 70 Q324 70 330 190 Q200 226 70 190 Z|#ff6a55'],
      ['A thick stem that gets wider at the bottom.', 'M165 207 Q168 270 150 326 Q200 346 250 326 Q232 270 235 207|#fff3dc'],
      ['Spots, bigger in the middle and squashed near the edges.', c(190, 118, 23) + '|#ffffff', e(118, 156, 13, 18, 20) + '|#ffffff', e(272, 140, 16, 20, -20) + '|#ffffff', e(206, 178, 18, 10) + '|#ffffff'],
      ['Stippling: shade with dots. Tap, do not drag. Start wide apart.', ...dots([222, 230], [214, 250], [224, 262], [212, 282], [226, 290], [216, 310], [240, 164], [244, 184])],
      ['Stippling: add more dots near the edge. Lots of dots together look dark.', ...dots([230, 240], [232, 274], [236, 300], [230, 312], [242, 314], [230, 222], [232, 254], [262, 176], [280, 180], [296, 176], [310, 180], [300, 160], [314, 164], [270, 188], [290, 190])],
      ['Finish with grass and a soft shadow.', shadow(250, 334, 110), tuft(100, 338), tuft(318, 338), tuft(60, 338)]] },
    { id: 'cast', title: 'Long shadows', makes: 'a sunset tree', steps: [
      ['A low sun on the left, sitting on the horizon.', 'M20 230 L380 230', 'M36 230 Q36 178 84 178 Q132 178 132 230|#ff9a2e', '<' + rect(20, 40, 360, 190) + '|#ffd9a8', '<' + rect(20, 230, 360, 130) + '|#a8d88a'],
      ['A tree trunk with roots.', 'M206 248 Q218 200 212 150', 'M238 150 Q234 200 248 248 Q228 254 206 248', '~M206 248 Q218 200 212 150 L238 150 Q234 200 248 248 Q228 254 206 248 Z|#9a6238'],
      ['One big bumpy cloud of leaves.', 'M212 150 Q170 164 160 130 Q144 98 178 84 Q188 50 228 58 Q266 52 276 88 Q308 104 292 134 Q280 162 238 150 Q224 156 212 150 Z|#43b581'],
      ['Cast shadow: a shadow always points away from the light. Stretch it down and to the right.', 'M206 248 L290 312', 'M248 248 L312 298', 'M290 312 Q276 336 310 344 Q352 354 366 330 Q376 306 346 298 Q328 286 312 298', '<M206 248 L290 312 Q276 336 310 344 Q352 354 366 330 Q376 306 346 298 Q328 286 312 298 L248 248 Z|#6fa35c'],
      ['Hatching: fill the shadow with lines that all go the same way.', ...hatch(236, 262, 292, 302, 6, 20, 0), ...hatch(322, 306, 322, 338, 4, 48, 0)],
      ['Shade the side of the tree that the sun cannot reach.', ...hatch(270, 90, 276, 138, 6, 24), ...hatch(234, 170, 237, 236, 6, 10)]] },
    { id: 'shine', title: 'Shine and highlights', makes: 'two cherries', steps: [
      ['Two circles with a little dip at the top.', 'M130 210 Q100 186 76 212 Q46 252 78 294 Q126 338 172 296 Q206 256 178 212 Q156 188 130 210 Z|#f0384a', 'M278 230 Q250 206 226 232 Q200 270 230 308 Q276 346 318 308 Q350 272 324 232 Q302 208 278 230 Z|#f0384a'],
      ['Long stems that meet at the top, and a leaf.', 'M130 210 Q150 110 222 56', 'M278 230 Q274 120 222 56', 'M222 56 Q262 14 334 42 Q296 92 222 56 Z|#43b581', 'M222 56 Q276 42 334 42'],
      ['Highlight: leave a curved window of white where the light lands.', 'M84 232 Q90 218 106 218 Q96 232 92 252 Q80 248 84 232 Z|#ffffff', 'M234 250 Q240 236 256 236 Q246 250 242 270 Q230 266 234 250 Z|#ffffff'],
      ['Put the darkest shading on the opposite side.', ...hatch(176, 236, 132, 304, 8, 24), ...hatch(322, 254, 280, 318, 8, 24)],
      ['Highlight: add a thin curve of light inside the dark edge. That is light bouncing off the table.', 'M150 292 Q168 280 174 258', 'M298 308 Q314 296 320 276'],
      ['Shadows underneath, joined where the cherries are close.', shadow(150, 318, 92, 14), shadow(300, 330, 86, 14), ...hatch(190, 322, 214, 328, 3, 20, -20), ...hatch(334, 332, 366, 330, 4, 18, -20)]] },
    { id: 'texture', title: 'Fur and texture', makes: 'a hedgehog', steps: [
      ['A smooth curve for the face, ending in a pointed nose.', 'M150 180 Q110 196 82 238 Q62 250 50 252 Q56 280 100 288 L160 296|#f7dcb8', '~M150 180 Q178 236 160 296 Z|#f7dcb8', c(50, 254, 9) + '|' + INK],
      ['A big dome behind it, drawn with zigzags.', 'M150 180 L142 150 L170 162 L174 124 L202 146 L216 108 L238 140 L262 112 L274 150 L304 134 L306 172 L336 168 L328 204 L358 212 L338 238 L362 258 L336 270 L350 294 L160 296 Q178 236 150 180 Z|#a9744f'],
      ['An eye, an ear and a smile.', dot(106, 234, 7), 'M138 214 Q124 192 146 190 Q160 200 150 220|#f0b98a', 'M74 268 Q90 276 102 264'],
      ['Texture: use short flicks for prickles. Lift the pencil at the end of each one.', ...[[190, 180], [226, 168], [262, 178], [296, 200], [206, 212], [244, 204], [280, 222], [314, 234], [200, 248], [236, 240], [270, 256], [304, 266]].map(([x, y]) => `M${x - 8} ${y + 12} L${x + 6} ${y - 8}`)],
      ['Texture: pack more flicks underneath, where less light gets in.', ...[[196, 280], [212, 272], [228, 280], [246, 274], [262, 282], [280, 276], [298, 284], [316, 278], [330, 284]].map(([x, y]) => `M${x - 6} ${y + 9} L${x + 5} ${y - 6}`)],
      ['Four little feet, a shadow and some leaves.', 'M124 292 Q120 312 146 312 L150 295|#f0b98a', 'M184 296 L186 312 Q210 314 206 296|#f0b98a', 'M280 296 L282 312 Q306 314 302 296|#f0b98a', shadow(230, 314, 150), 'M40 330 Q60 306 92 322 Q70 344 40 330 L92 322|#ff8a3c']] },
  ];

  /* A second pass on every drawing: more detail, a little scenery, and shading. */
  // Shrink a head-only drawing to make room for a body underneath.
  const shrink = id => {
    const item = episodes.find(x => x.id === id);
    item.steps = item.steps.map(([cap, ...parts]) => [cap, ...parts.map(part => {
      const [d, fill] = part.split('|');
      return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(x * .6 + 80)} ${n(y * .6 + 10)}`) + (fill ? '|' + fill : '');
    })]);
  };
  ['cat', 'bunny', 'dog', 'fox'].forEach(shrink);
  const sit = (y, fill, bib) => [
    ['Now the body. Two long curves run down from the head and join at the bottom.', `~M174 ${y} Q138 236 138 326 Q138 350 160 350 L240 350 Q262 350 262 326 Q262 236 226 ${y} Q200 ${y + 14} 174 ${y} Z|${fill}`, ...both(`M174 ${y} Q138 236 138 326 Q138 350 160 350 L200 350`)],
    ['Front legs in the middle, and round back legs tucked in at the sides.', `~M184 ${y + 16} Q166 262 200 276 Q234 262 216 ${y + 16} Q200 ${y + 24} 184 ${y + 16} Z|${bib}`, ...both('M184 268 L182 350'), 'M200 288 L200 350', ...both('M140 300 Q170 284 176 318 Q178 338 170 350')],
    ['Two tiny lines on each paw for toes.', ...both('M188 350 L188 342'), ...both('M195 350 L195 342'), ...both('M150 350 L150 342'), ...both('M159 350 L159 342')]];
  const more = {
    lines: [['Clouds behind it make the kite look high up.', cloud(70, 250), cloud(330, 80)],
      ['Hatching: slanted lines on the right-hand sections make that side look darker.', ...hatch(214, 120, 262, 132, 5, 18), ...hatch(212, 214, 250, 172, 4, 16)]],
    curves: [['Short curves inside each cloud, then falling raindrops.', ...both('M56 276 Q66 264 78 272'), ...both('M92 284 Q104 272 114 280'), ...[[52, 322], [84, 336], [116, 322], [284, 322], [316, 336], [348, 322]].map(([x, y]) => `M${x} ${y} Q${x - 8} ${y + 14} ${x} ${y + 16} Q${x + 8} ${y + 14} ${x} ${y} Z|#8fc4ff`)],
      ['Hatching: a few lines under each cloud give it weight.', ...both('M50 296 L60 286'), ...both('M66 296 L76 286'), ...both('M82 296 L92 286'), ...both('M98 296 L108 286')]],
    circles: [['Add snow on the ground, a small tree and snowflakes.', 'M30 370 Q90 352 140 368', 'M262 366 Q320 350 372 368', 'M330 200 L300 250 L316 250 L292 296 L368 296 L344 250 L360 250 Z|#3fae78', 'M322 296 L322 318 L338 318 L338 296|#9a6238', ...dots([60, 70, 4], [40, 240, 4], [90, 310, 4], [310, 60, 4], [350, 120, 4], [80, 120, 4])],
      ['Hatching: curve the lines to follow each snowball, on the side away from the light.', 'M230 128 Q226 138 218 142', 'M236 118 Q234 126 230 128', 'M240 208 Q238 228 226 238', 'M230 210 Q228 222 218 230', 'M246 300 Q250 330 230 350', 'M234 306 Q236 328 220 342', 'M222 312 Q222 326 210 334', shadow(250, 368, 80, 10)]],
    shapes: [['Rows of roof tiles, drawn as little curves.', ...[[128, 178], [152, 178], [176, 178], [200, 178], [224, 178], [248, 178], [272, 178]].map(([x, y]) => `M${x - 11} ${y - 6} Q${x} ${y + 8} ${x + 11} ${y - 6}`)],
      ['A garden: a path, a tree and some grass.', 'M175 340 L160 374', 'M225 340 L244 374', 'M344 340 L344 290', c(344, 262, 30) + '|#43b581', tuft(60, 338), tuft(84, 338)],
      ['Cast shadow: shade the wall just below the roof, and the side of the tree.', ...hatch(112, 199, 288, 199, 15, 14), ...hatch(358, 250, 356, 276, 4, 16), ...hatch(290, 226, 290, 328, 8, 14)]],
    ovals: [['A flower for the bee to visit, and veins in the wings.', ...petals(70, 320, 5, 17, 11, 9, '#ff7f9f'), c(70, 320, 7) + '|#ffd02e', 'M74 346 Q80 366 74 384', 'M178 160 Q172 124 160 92', 'M232 160 Q238 124 250 92'],
      ['Texture: tiny flicks along the back make it fuzzy.', ...rays(200, 230, 100, 108, 300, 335, 1), ...[[116, 196], [122, 186], [260, 172], [270, 178], [280, 188]].map(([x, y]) => `M${x} ${y} L${x + (x < 200 ? -6 : 6)} ${y - 9}`)],
      ['Hatching: shade the tummy, where the light does not reach.', ...hatch(140, 270, 172, 282, 4, 14), ...hatch(258, 278, 276, 262, 3, 14)]],
    symmetry: [['Draw lines fanning out inside the wings, the same on both sides.', ...both('M176 190 Q140 170 124 154'), ...both('M176 200 Q120 200 90 182'), ...both('M156 158 Q136 120 122 106'), ...both('M178 236 Q160 240 146 256'), ...both('M176 262 Q164 280 150 284')],
      ['A border of small dots near the edges.', ...both(dot(82, 100, 4)), ...both(dot(72, 122, 4)), ...both(dot(74, 146, 4)), ...both(dot(104, 306, 4)), ...both(dot(124, 312, 4)), ...both(dot(146, 306, 4))],
      ['Hatching: shade the wings close to the body, where they tuck underneath.', ...both('M180 188 L172 178'), ...both('M172 184 L162 172'), ...both('M182 226 L172 236'), ...both('M184 238 L176 250'), 'M196 200 L206 192', 'M196 222 L206 214', 'M196 244 L206 236', 'M196 266 L206 258']],
    faces: [['Give each mood a prop: a party hat, a rain cloud and puffs of steam.', 'M84 57 L108 8 L132 57|#ff7f9f', 'M96 34 L122 36', c(108, 8, 6) + '|#4b8bff', cloud(292, 46), ...both('M122 262 Q96 262 98 240 Q80 236 86 218')],
      ['Rosy cheeks, teeth and worry lines.', ...both('~' + c(150, 306, 8) + '|#f0604a'), '~' + c(62, 134, 8) + '|#ffab4a', '~' + c(154, 134, 8) + '|#ffab4a', 'M78 149 L138 149', 'M194 246 L194 256', 'M206 246 L206 256'],
      ['Hatching: curved shading on the lower right turns each circle into a ball.', ...rays(108, 125, 56, 67, 5, 75, 7), ...rays(292, 125, 56, 67, 5, 75, 7), ...rays(200, 285, 56, 67, 5, 75, 7)]],
    cube: [['Decorate the front with spots, and add a gift tag.', ...[[110, 200], [128, 240], [108, 280], [130, 315], [205, 200], [228, 240], [204, 280], [228, 315]].map(([x, y]) => c(x, y, 7) + '|#ffffff'), 'M174 112 L196 118 L190 140 L168 134 Z|#ffffff'],
      ['Hatching: the side facing away from the light gets the most lines.', ...hatch(280, 164, 280, 292, 10, 36)],
      ['Cast shadow: a dark shape stretches out along the floor.', 'M250 335 L340 335 L388 292 L310 280', '<M250 335 L340 335 L388 292 L310 280 Z|#cfcadf', ...hatch(290, 320, 350, 310, 5, 24, -20)]],
    depth: [['Snow on the mountain tops, clouds and faraway birds.', 'M101 121 L112 128 L120 118 L130 128 L139 119', 'M197 101 L208 110 L216 100 L226 110 L233 99', '~M101 121 L112 128 L120 118 L130 128 L139 119 L120 95 Z|#ffffff', '~M197 101 L208 110 L216 100 L226 110 L233 99 L215 75 Z|#ffffff', 'M52 84 Q60 76 66 84 Q72 76 80 84', 'M272 78 Q278 72 283 78 Q288 72 294 78'],
      ['Fence posts shrink as they get farther away.', 'M50 330 L50 280', 'M94 290 L94 252', 'M128 260 L128 232', 'M152 238 L152 218', 'M50 292 L152 222', 'M50 312 L152 230'],
      ['Hatching: shade the right-hand side of the mountains and the tree.', ...hatch(140, 146, 164, 178, 4, 16), ...hatch(230, 122, 268, 176, 6, 18), ...hatch(339, 246, 346, 276, 4, 16)]],
    shading: [['Try it again: a small ball next to it, with the light in the same place.', c(52, 296, 26) + '|#4b8bff', e(43, 286, 6, 4, -40) + '|#ffffff', shadow(68, 324, 36, 7), ...hatch(66, 298, 54, 314, 4, 12)]],

    cat: [...sit(191, '#ffab4a', '#fff1dc'), ['A curly tail with stripes, and a bell on a collar.', 'M260 316 Q318 326 312 270 Q308 240 330 226 Q352 262 336 306 Q318 352 250 349|#ffab4a', 'M312 268 L342 272', 'M308 296 L336 306', 'M296 314 L310 338', 'M172 193 Q200 214 228 193', c(200, 214, 9) + '|#ffd02e'],
      ['Hatching: shade the right side of the body and under the chin.', shadow(222, 352, 120), ...hatch(247, 240, 252, 300, 6, 14), ...hatch(150, 256, 146, 286, 3, 12)]],
    bunny: [...sit(200, '#e9e2f2', '#ffffff'), ['A fluffy tail, and a carrot to nibble.', 'M260 312 Q276 296 288 310 Q304 316 294 332 Q290 348 268 342|#ffffff', 'M92 342 Q58 318 66 288 Q74 272 92 286 Q102 312 92 342 Z|#ff8a3c', 'M74 280 Q60 262 62 248', 'M80 278 Q80 258 88 246', 'M72 300 L84 298', 'M74 316 L86 314'],
      ['Texture: use short flicks for soft fur, with more on the shaded side.', shadow(214, 352, 130), ...[[250, 250], [244, 266], [254, 278], [248, 236], [240, 252], [154, 262], [150, 280], [200, 250], [192, 238], [208, 238]].map(([x, y]) => `M${x} ${y} L${x - 4} ${y + 10}`)]],
    dog: [...sit(186, '#f0c48a', '#fff1dc'), ['A wagging tail, a collar with a tag, and a bone.', 'M258 300 Q300 300 316 254 Q336 262 326 292 Q308 338 261 336|#f0c48a', 'M334 246 Q346 254 346 266', 'M173 190 Q200 222 227 190', c(200, 218, 9) + '|#ffd02e', 'M62 330 L98 330 Q104 316 114 324 Q122 332 112 337 Q122 344 114 350 Q104 358 98 344 L62 344 Q56 358 46 350 Q38 342 48 337 Q38 330 46 324 Q56 316 62 330 Z|#ffffff'],
      ['Hatching: shade under the ears, down the back and behind the legs.', shadow(214, 352, 140), ...hatch(246, 230, 252, 296, 7, 14), ...both('M120 152 L128 144'), ...both('M118 140 L128 130'), ...both('M118 128 L128 118')]],
    fox: [...sit(188, '#ff8a3c', '#ffffff'), ['A huge brush of a tail with a zigzag tip.', 'M260 312 Q300 320 306 270 Q306 220 344 190 Q384 250 358 306 Q330 354 252 349|#ff8a3c', 'M313 232 L328 240 L336 228 L348 240 L366 232', '~M313 232 L328 240 L336 228 L348 240 L366 232 Q360 210 344 190 Q320 210 313 232 Z|#ffffff'],
      ['Texture: flick fur along the tail and chest.', ...[[322, 262], [340, 258], [330, 284], [346, 290], [314, 300], [330, 312], [192, 226], [208, 226], [200, 242], [190, 252], [210, 252]].map(([x, y]) => `M${x} ${y} L${x - 5} ${y + 11}`)],
      ['Hatching: shade the right-hand side of the body.', shadow(240, 352, 140), ...hatch(247, 238, 252, 298, 7, 14)]],
    fish: [['Lines fanning along the fins and tail.', 'M340 170 L306 200', 'M344 205 L308 205', 'M340 242 L306 210', 'M190 122 L184 142', 'M212 114 L208 140', 'M234 118 L230 146', 'M194 292 L190 268', 'M212 294 L208 262'],
      ['Seaweed, sand and a starfish on the sea floor.', 'M20 362 Q110 340 200 360 Q290 378 380 354', 'M52 354 Q30 320 54 292 Q74 262 52 236', 'M70 352 Q96 322 76 294', star(310, 340, 20, '#ff7f9f'), ...dots([130, 370, 3], [230, 382, 3], [350, 380, 3])],
      ['Hatching: shade the belly. Light in the sea comes from above.', ...hatch(192, 246, 258, 224, 6, 14), ...hatch(110, 236, 146, 248, 4, 12)]],
    ghost: [['A bow tie and a glowing lantern.', 'M200 252 L172 240 L172 268 Z|#ff5a4f', 'M200 252 L228 240 L228 268 Z|#ff5a4f', 'M58 162 L58 182', 'M42 182 L74 182 L78 222 L38 222 Z|#ffd02e', 'M58 194 Q48 208 58 214 Q68 208 58 194 Z|#ff8a3c'],
      ['A night sky: a moon, stars and a bat.', 'M330 40 Q296 60 312 94 Q330 118 360 100 Q328 92 330 40 Z|#ffd02e', star(60, 60), star(92, 110, 8), star(356, 250, 10), 'M64 300 Q48 280 28 292 Q36 296 38 308 Q48 302 54 312 L64 306 L74 312 Q80 302 90 308 Q90 296 98 290 Q80 280 64 300 Z|#5b5870'],
      ['Hatching: shade one side to make the sheet look round. Add folds at the bottom.', ...hatch(274, 190, 274, 286, 8, 18), 'M170 290 L174 260', 'M230 290 L226 256', 'M140 290 L142 268', shadow(215, 366, 100)]],
    icecream: [['Add a wafer stick and a second waffle line.', 'M250 122 L290 46 L312 58 L272 144|#d98f45', 'M268 88 L290 100', 'M280 66 L302 78', ...both('M143 224 L244 254')],
      ['Melting drops and a few stars of sparkle.', 'M118 262 Q106 284 118 288 Q130 284 118 262 Z|#ff9fb8', 'M104 312 Q96 328 104 332 Q112 328 104 312 Z|#ff9fb8', star(70, 120, 13), star(330, 200, 13), star(66, 220, 8)],
      ['Highlight: a small curve of white on the scoop, then shade the other side.', 'M140 144 Q148 122 166 116', ...hatch(264, 150, 264, 190, 5, 14), ...hatch(240, 246, 212, 316, 6, 14)]],
    donut: [['Drizzle zigzags of chocolate over the icing.', 'M112 178 L140 170 L126 200', 'M160 112 L172 142 L186 112 L198 144', 'M236 118 L238 148 L258 128 L262 160', 'M282 176 L262 184 L288 196', 'M276 236 L252 234 L262 262'],
      ['Set it on a plate with a patterned rim.', c(200, 200, 168), '<' + c(200, 200, 168) + '|#dcecff', ...rays(200, 200, 144, 156, 0, 340, 18)],
      ['Hatching: shade the outside edge and just inside the hole, so it looks thick.', ...rays(200, 200, 119, 128, 0, 90, 14), ...rays(200, 200, 40, 50, 190, 280, 6)]],
    flower: [['A line down every petal and leaf.', ...rays(200, 140, 44, 74, 90, 390, 6), 'M212 316 Q250 292 280 280', 'M200 338 Q168 314 132 306'],
      ['A bee on its way, and grass at the bottom.', e(326, 110, 22, 15) + '|#ffd02e', e(320, 88, 8, 12, -20) + '|#d6efff', e(336, 88, 8, 12, 20) + '|#d6efff', 'M322 95 L322 125', 'M333 96 L333 124', dot(311, 106, 2.5), 'M352 116 Q376 130 366 150 Q350 158 354 140', tuft(120, 372), tuft(160, 372), tuft(250, 372), tuft(290, 372)],
      ['Hatching: petals are darkest close to the middle.', ...[30, 90, 150, 210, 270, 330].flatMap(a => rays(200, 140, 36, 48, a - 13, a + 13, 2)), ...hatch(238, 306, 262, 300, 3, 12), ...hatch(148, 330, 172, 334, 3, 12)]],
    car: [['Load up the roof: a rack, a suitcase and a rolled blanket.', 'M168 114 L250 114', 'M180 114 L180 126', 'M238 114 L238 126', rect(178, 78, 48, 36) + '|#a9744f', 'M194 78 L194 68 L210 68 L210 78', c(240, 102, 12) + '|#4b8bff', c(240, 102, 5)],
      ['Bumpers, a stripe and spokes in the wheels.', 'M62 222 L196 222', 'M216 228 L322 228', 'M44 238 L60 238', 'M340 240 L358 240', ...rays(117, 262, 18, 28, 0, 300, 6), ...rays(286, 262, 18, 28, 0, 300, 6)],
      ['A road, a tree and a cloud.', 'M14 298 L386 298', 'M50 330 L110 330', 'M160 330 L220 330', 'M270 330 L330 330', '<' + rect(14, 298, 372, 62) + '|#c5c1d4', 'M364 298 L364 160', c(364, 130, 26) + '|#43b581', cloud(80, 90)],
      ['Highlight the glass with slanted lines, and shade low on the doors.', 'M156 178 L176 152', 'M170 180 L190 154', 'M228 178 L244 156', ...hatch(164, 246, 196, 246, 4, 14), ...hatch(216, 246, 246, 246, 4, 14), shadow(210, 299, 170, 9)]],
    cactus: [['Decorate the pot with a zigzag and a line of dots.', 'M150 312 L166 328 L182 312 L200 328 L218 312 L234 328 L250 312', ...dots([172, 346, 3.5], [191, 346, 3.5], [210, 346, 3.5], [229, 346, 3.5]), 'M184 280 L216 280'],
      ['Add long ridges, a bow tie, and pebbles at the bottom.', 'M178 120 Q174 200 178 262', 'M222 120 Q226 200 222 262', 'M117 160 L117 192', 'M283 134 L283 170', 'M200 192 L186 185 L186 199 Z|#ff5a4f', 'M200 192 L214 185 L214 199 Z|#ff5a4f', 'M76 362 Q78 344 98 346 Q116 348 116 362 Z|#a9a5bd', 'M290 362 Q292 340 316 342 Q338 346 338 362 Z|#a9a5bd', 'M50 362 L350 362'],
      ['Hatching: shade the right side of the cactus, its arms and the pot.', ...hatch(230, 128, 230, 256, 10, 10), ...hatch(289, 140, 288, 184, 4, 10), ...hatch(124, 200, 156, 216, 3, 10), ...hatch(244, 304, 236, 352, 5, 12), shadow(230, 364, 90, 9)]],
    turtle: [['Curved lines round the shell rim, and toenails.', 'M98 226 L298 226', ...[120, 148, 176, 212, 240, 268].map(x => `M${x} 226 L${x - 4} 244`), ...[122, 134, 146, 244, 256, 268].map(x => `M${x} 295 Q${x + 3} 286 ${x + 6} 295`)],
      ['A sunny garden: a flower, some grass and a snail friend.', 'M20 298 L380 298', ...petals(48, 226, 5, 15, 10, 8, '#ff7f9f'), c(48, 226, 6) + '|#ffd02e', 'M48 250 L48 298', tuft(200, 296), tuft(330, 296), c(60, 74, 26) + '|#ffd02e', c(332, 104, 17) + '|#ff9a5a', 'M332 104 Q342 98 338 110 Q326 118 322 102', 'M316 118 Q340 128 358 120 Q374 116 370 100', 'M370 100 L366 90', 'M370 100 L378 92'],
      ['Hatching: shade the back of the shell and the tops of the legs.', shadow(230, 299, 150, 10), ...hatch(268, 216, 288, 188, 4, 14), ...hatch(120, 256, 152, 256, 4, 14), ...hatch(242, 256, 274, 256, 4, 14), ...hatch(172, 222, 224, 222, 5, 12)]],
    pizza: [['More toppings: mushroom slices, olives and a basil leaf.', 'M190 188 Q190 170 206 170 Q222 170 220 188 L210 188 L210 200 L200 200 L200 188 Z|#fff1dc', c(270, 170, 10) + '|#5b5870', c(270, 170, 4) + '|#ffd257', c(170, 222, 9) + '|#5b5870', c(170, 222, 3.5) + '|#ffd257', 'M196 330 Q180 310 192 290 Q212 306 196 330 Z|#43b581', 'M196 330 Q198 310 192 290'],
      ['Specks on the pepperoni, bubbles in the crust and rising steam.', ...dots([152, 166], [168, 178], [160, 184], [230, 180], [244, 192], [236, 198], [190, 246], [202, 258]), 'M120 114 Q134 100 148 106', 'M190 96 Q204 86 220 94', 'M262 104 Q276 102 284 114', 'M140 62 Q128 46 140 32 Q152 18 140 6', 'M200 56 Q188 40 200 26 Q212 14 200 4', 'M260 62 Q248 46 260 32 Q272 18 260 6'],
      ['Hatching: shade below the crust and along one side.', ...hatch(108, 154, 140, 142, 4, 14), ...hatch(290, 172, 226, 288, 9, 14)]],
    sailboat: [['Stripes on the big sail, portholes and a rope.', 'M210 130 L262 130', 'M210 180 L290 180', 'M210 220 L302 220', ...[150, 200, 250].map(x => c(x, 312, 8) + '|#bfe6ff'), 'M200 62 L322 268', 'M88 280 L312 280'],
      ['Clouds, seagulls and a jumping fish.', cloud(330, 70), 'M96 160 Q104 150 110 160 Q116 150 126 160', 'M52 190 Q60 180 66 190 Q72 180 80 190', 'M346 312 Q352 286 376 288 Q378 308 356 318 Z|#ff8a3c', 'M346 312 L334 310 L342 324 Z|#ff8a3c', dot(368, 296, 2.5)],
      ['Hatching: shade the back of each sail and the bottom of the hull.', ...hatch(276, 168, 298, 240, 6, 14), ...hatch(181, 150, 181, 240, 6, 12), ...hatch(140, 324, 292, 312, 9, 14)]],
    penguin: [['A bobble hat with ribbed knitting.', '~M150 92 Q172 70 200 70 Q228 70 250 92 Q200 112 150 92 Z|#ff5a4f', 'M150 92 Q200 114 250 92', 'M176 78 L172 98', 'M200 71 L200 102', 'M224 78 L228 98', c(200, 57, 13) + '|#ffffff'],
      ['A bow tie and a fish for dinner.', 'M200 218 L174 206 L174 232 Z|#ff5a4f', 'M200 218 L226 206 L226 232 Z|#ff5a4f', 'M300 330 Q328 300 360 326 Q328 352 300 330 L286 318 L288 342 Z|#8fc4ff', dot(346, 323, 3), 'M326 316 Q332 326 326 338'],
      ['Snowy ground and falling snow.', 'M20 362 Q70 346 126 362', 'M274 362 Q330 350 384 364', ...dots([50, 60, 4], [90, 130, 4], [40, 190, 4], [330, 70, 4], [360, 160, 4], [348, 236, 4], [100, 40, 4])],
      ['Hatching: shade the tummy edge and one flipper.', shadow(225, 362, 110, 10), ...hatch(242, 200, 236, 290, 7, 14), ...hatch(150, 296, 180, 312, 3, 12)]],
    cupcake: [['A stand to put it on, with a wavy edge.', 'M90 352 L310 352 L300 366 L100 366 Z|#fff3c9', 'M182 366 L174 390 L226 390 L218 366|#fff3c9', 'M100 366 Q112 380 124 366 Q136 380 148 366 Q160 380 172 366', 'M228 366 Q240 380 252 366 Q264 380 276 366 Q288 380 300 366'],
      ['Party bunting across the sky, and two striped candles.', 'M14 20 Q90 60 160 30', 'M386 20 Q310 60 240 30', ...both('M40 33 L56 62 L70 41 Z|#ffd02e'), ...both('M88 44 L106 70 L116 42 Z|#ff7f9f'), ...both(rect(144, 98, 10, 32) + '|#8fc4ff'), ...both('M144 118 L154 110'), ...both('M149 98 Q140 86 149 74 Q158 86 149 98 Z|#ff9a2e')],
      ['Highlight each puff with a small curve, then shade the right side.', 'M128 208 Q122 200 130 194', 'M152 164 Q146 156 154 148', ...hatch(286, 200, 276, 224, 3, 14), ...hatch(262, 256, 246, 340, 8, 14), ...hatch(262, 158, 256, 172, 2, 12)]],
    whale: [['Waves on the surface and bubbles by its mouth.', 'M10 330 Q34 310 58 330 Q82 350 106 330 Q130 310 154 330 Q178 350 202 330 Q226 310 250 330 Q274 350 298 330 Q322 310 346 330 Q366 346 388 330', 'M40 362 Q64 346 88 362 Q112 378 136 362', 'M230 366 Q254 350 278 366 Q302 382 326 366', c(28, 240, 7) + '|#d6efff', c(20, 212, 10) + '|#d6efff'],
      ['Spots on its back, lines on the tail and a seagull friend.', c(210, 168, 9) + '|#8fb8ff', c(236, 180, 6) + '|#8fb8ff', c(188, 156, 5) + '|#8fb8ff', 'M296 130 Q312 140 324 156', 'M370 132 Q354 140 344 156', 'M40 90 Q52 74 62 90 Q72 74 86 90'],
      ['Hatching: shade low on the body. Follow the curve as it turns away.', ...hatch(272, 272, 326, 214, 8, 18), ...hatch(210, 244, 226, 272, 3, 12)]],
    rocket: [['Panel lines and rivets on the body, and stripes on the fins.', 'M151 216 Q200 230 252 216', 'M148 244 Q200 256 254 244', ...dots([160, 232], [180, 236], [200, 237], [220, 236], [240, 232]), ...both('M112 256 L142 236'), ...both('M98 284 L143 254')],
      ['A ringed planet and a cratered moon.', c(66, 60, 26) + '|#ffab8a', 'M42 72 Q8 92 30 96 Q70 92 104 48 Q112 32 90 48', c(342, 268, 28) + '|#d9d5e8', c(334, 260, 7), c(352, 276, 5), c(338, 282, 4)],
      ['Billowing smoke at the bottom.', 'M150 384 Q110 390 108 362 Q80 360 84 336', 'M250 384 Q290 390 294 366', c(66, 372, 10) + '|#e6e3ef', c(330, 380, 9) + '|#e6e3ef'],
      ['Highlight the window, then shade the rocket all the way down one side.', 'M190 172 Q192 164 200 163', ...hatch(243, 136, 245, 256, 10, 14), ...hatch(286, 254, 302, 292, 4, 14), ...hatch(220, 84, 234, 106, 3, 12)]],
    owl: [['Feather lines round the eyes, and long feathers on the wings.', ...rays(160, 168, 24, 32, 110, 330, 8), ...rays(240, 168, 24, 32, 210, 430, 8), ...both('M122 232 Q136 246 148 242'), ...both('M120 256 Q134 270 150 264'), ...both('M128 282 Q138 290 150 284')],
      ['A big moon, stars, and leaves on the branch.', c(338, 74, 32) + '|#ffe9a0', c(330, 66, 6), c(350, 84, 5), star(50, 70, 13), star(84, 150, 9), star(340, 190, 9), 'M60 344 Q50 312 78 302 Q88 330 60 344 Z|#43b581', 'M330 342 Q326 312 352 306 Q360 332 330 342 Z|#43b581'],
      ['Highlight the eyes, and hatch the darkest parts of the wings and tufts.', c(159, 162, 4) + '|#ffffff', c(231, 162, 4) + '|#ffffff', ...hatch(268, 240, 262, 302, 6, 14), ...both('M122 98 L132 90'), ...both('M126 112 L140 98'), ...hatch(222, 312, 246, 304, 3, 12)]],
    robot: [['A dial, a bolt at each corner and stripes on the arms.', 'M172 240 Q178 224 200 224 Q222 224 228 240', 'M200 240 L212 230', ...both(dot(148, 208, 3)), ...both(dot(148, 292, 3)), ...both(dot(136, 90, 3)), ...both(dot(136, 172, 3)), ...both('M96 232 L112 232'), ...both('M96 246 L112 246')],
      ['Joints on the legs, a wind-up key and a robot pup.', ...both('M158 312 L184 312'), ...both('M158 323 L184 323'), 'M196 26 Q184 14 190 6', 'M204 26 Q216 14 210 6', rect(322, 322, 48, 28) + '|#a9b8d8', rect(308, 296, 30, 26) + '|#a9b8d8', dot(318, 308, 3), 'M330 350 L330 362', 'M362 350 L362 362', 'M370 324 L384 308', 'M330 296 L334 284'],
      ['Hatching: metal has sharp shading. Keep the lines straight and close.', shadow(220, 364, 150, 10), ...hatch(262, 102, 262, 162, 7, 14), ...hatch(251, 212, 251, 288, 9, 12), 'M136 104 L150 90', 'M136 116 L162 90']],
    castle: [['Roof tiles, and stone blocks round the door.', ...both('M80 118 Q92 126 104 118 Q116 126 128 118'), ...both('M68 140 Q80 148 92 140 Q104 148 116 140 Q128 148 140 140'), ...rays(200, 292, 42, 54, 200, 340, 6), ...both('M104 194 L104 232'), ...both('M92 214 L116 214')],
      ['A winding path, hills and trees.', 'M168 345 Q180 362 150 388', 'M232 345 Q250 362 224 388', 'M10 345 L68 345', 'M332 345 L390 345', 'M36 345 L36 330', 'M16 330 L36 282 L56 330 Z|#43b581', 'M364 345 L364 330', 'M344 330 L364 282 L384 330 Z|#43b581'],
      ['Clouds between the towers, and birds.', cloud(200, 110), 'M176 160 Q182 152 188 160 Q194 152 200 160', 'M210 176 Q215 170 220 176 Q225 170 230 176'],
      ['Cast shadow: the light comes from the left, so shade the right of each tower and roof.', ...hatch(130, 172, 130, 336, 12, 14), ...hatch(322, 172, 322, 336, 12, 14), ...hatch(113, 108, 126, 134, 3, 14), ...hatch(305, 108, 318, 134, 3, 14)]],
    dinosaur: [['Pointed plates all the way down its back.', 'M176 152 L196 144 L190 176|#ff9a2e', 'M196 183 L212 158 L224 187|#ff9a2e', 'M228 187 L248 160 L258 194|#ff9a2e', 'M262 196 L286 176 L290 210|#ff9a2e', 'M294 214 L320 204 L314 243|#ff9a2e', 'M320 252 L344 250 L338 270|#ff9a2e'],
      ['A smoking volcano and some ground.', 'M280 130 L314 66 L346 66 L384 130|#a5a0cf', 'M314 66 Q322 82 330 72 Q338 86 346 66|#ff5a4f', 'M330 52 Q312 44 322 30 Q318 14 338 16 Q356 18 350 34 Q350 50 330 52 Z|#e6e3ef', 'M14 337 L386 337', 'M264 130 L394 130'],
      ['An egg in a nest, with a crack in it.', e(340, 322, 13, 17) + '|#fff3c9', 'M329 316 L336 322 L342 314 L351 320', 'M314 337 Q318 350 340 350 Q362 350 366 337|#d98f45'],
      ['Hatching: shade the tummy, the backs of the legs and under the tail.', shadow(230, 338, 120, 9), ...hatch(196, 286, 300, 272, 9, 16), ...hatch(176, 304, 176, 326, 3, 12), ...hatch(278, 300, 278, 326, 4, 12), ...hatch(152, 196, 146, 262, 5, 12)]],
    unicorn: [['Flowers tucked in at the base of the horn.', ...petals(172, 98, 5, 11, 8, 6, '#ff7f9f'), c(172, 98, 5) + '|#ffd02e', ...petals(230, 96, 5, 11, 8, 6, '#a78bff'), c(230, 96, 5) + '|#ffd02e', ...both('M140 86 Q138 76 134 72')],
      ['Rosy cheeks, more curls in the mane, and stars all round.', ...both('~' + e(162, 226, 10, 6) + '|#ffb3c5'), 'M108 176 Q120 184 114 200', 'M104 252 Q118 260 112 280', 'M292 176 Q280 184 286 200', 'M296 252 Q282 260 288 280', star(60, 90, 14), star(340, 90, 14), star(44, 220, 9), star(356, 220, 9), star(70, 330, 11), star(330, 330, 11)],
      ['Rest it all on a bank of clouds.', cloud(110, 380), cloud(290, 380), cloud(200, 392)],
      ['Hatching: shade where the mane falls across the face, and under the chin.', ...hatch(251, 156, 249, 226, 6, 12), ...hatch(150, 160, 152, 182, 2, 10), ...hatch(224, 304, 246, 286, 4, 14)]],
    dragon: [['Bones in the wings, and spikes on top of the head.', ...both('M138 212 Q90 168 34 152'), ...both('M132 222 Q92 194 50 208'), ...both('M130 234 Q112 222 88 232'), 'M184 66 L190 50 L198 64|#ff8a6b', 'M202 64 L210 50 L216 66|#ff8a6b'],
      ['Little arms with claws, claws on the feet and rings on the horns.', ...both('M150 222 Q160 246 176 238 Q184 228 172 222|#5cc08a'), ...both('M144 352 L144 361'), ...both('M156 353 L156 362'), ...both('M168 352 L168 361'), ...both('M136 48 L152 42'), ...both('M144 62 L164 54')],
      ['A puff of flame and a speckled egg.', 'M282 122 Q306 100 330 108 Q322 116 356 112 Q338 124 350 136 Q316 134 282 122 Z|#ff9a2e', 'M298 121 Q314 112 326 120 Q314 128 298 121 Z|#ffd02e', e(60, 326, 26, 34) + '|#a78bff', ...dots([52, 312, 4], [68, 322, 4], [54, 336, 4], [70, 342, 3])],
      ['Hatching: shade beneath the head and down one side of the body.', shadow(200, 362, 170, 10), ...hatch(162, 190, 238, 190, 8, 14), ...hatch(258, 244, 256, 318, 7, 12), ...hatch(246, 152, 268, 134, 3, 14), ...hatch(70, 340, 78, 326, 2, 12)]],
  };
  for (const id in more) [...lessons, ...episodes].find(x => x.id === id).steps.push(...more[id]);

  // Skills first, then everything about light, shadow and surface.
  lessons.push(lessons.splice(lessons.findIndex(l => l.id === 'shading'), 1)[0], ...techniques);
  lessons.forEach((l, i) => { l.group = i < 9 ? 'Lines and shapes' : 'Shading techniques'; });
  const TECHNIQUES = /^(Hatching|Cross-hatching|Stippling|Cast shadow|Highlight|Texture): (.)/;
  // Split "Hatching: draw lines" into its label and a sentence.
  const caption = step => {
    const m = step[0].match(TECHNIQUES);
    return m ? { technique: m[1], text: m[2].toUpperCase() + step[0].slice(m[0].length) } : { technique: '', text: step[0] };
  };

  lessons.forEach(l => { l.kind = 'lesson'; l.price = 0; l.tags = l.makes + (l.group === 'Shading techniques' ? ' shading shadow shadows shadowing shade technique light' : ''); l.cat = 'Lessons'; });
  episodes.forEach(x => { x.kind = 'episode'; });
  const all = [...lessons, ...episodes];
  const byId = id => all.find(x => x.id === id);

  // Split a step's parts into lines to draw and colour fills.
  const parse = part => {
    const [raw, fill] = part.split('|');
    const behind = raw[0] === '<', colourOnly = behind || raw[0] === '~';
    return { d: colourOnly ? raw.slice(1) : raw, fill, behind, line: !colourOnly };
  };
  const linesOf = step => step.slice(1).map(parse).filter(p => p.line);

  /* Search. Understands "how to draw a ...", other names for things, and small typos. */
  const SKIP = new Set('how to do i you can draw drawing a an the of some me my please show learn'.split(' '));
  const words = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const near = (a, b) => {
    if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
    let i = 0, j = 0, miss = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++miss > 1) {
        return false;
      }
      if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; }
      else if (a.length > b.length) i++;
      else if (a.length < b.length) j++;
      else { i++; j++; }
    }
    return miss + (a.length - i) + (b.length - j) <= 1;
  };
  const score = (item, terms) => {
    const title = words(item.title), other = words(`${item.tags} ${item.cat} ${item.id}`);
    let total = 0;
    for (const t of terms) {
      const single = t.length > 3 ? t.replace(/s$/, '') : t;
      const rate = (list, exact, start, typo) => Math.max(0, ...list.map(w =>
        w === t || w === single ? exact : single.length > 1 && w.startsWith(single) ? start : near(single, w) ? typo : 0));
      const best = Math.max(rate(title, 10, 7, 4), rate(other, 6, 4, 3));
      if (!best) return 0;
      total += best;
    }
    return total;
  };
  const search = (query, cat) => {
    const terms = words(query).filter(w => !SKIP.has(w));
    const pool = all.filter(x => !cat || x.cat === cat);
    if (!terms.length) return pool.filter(x => cat || x.kind === 'episode');
    return pool.map(x => [score(x, terms), x]).filter(r => r[0]).sort((a, b) => b[0] - a[0]).map(r => r[1]);
  };

  return { INK, lessons, episodes, all, byId, parse, linesOf, caption, search, cats: [...new Set(episodes.map(x => x.cat))] };
})();
if (typeof module !== 'undefined') module.exports = Content;
