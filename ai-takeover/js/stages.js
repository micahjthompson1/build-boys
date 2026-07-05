"use strict";
// ============================== stage definitions
// waves: trigger = camera x that locks scroll and spawns the wave
// spawns: [type, side(-1 left / 1 right)] — extra `coop` entries added in 2P

const STAGES = [
  {
    name: 'NEON DISTRICT', sub: 'DOWNTOWN — 9:42 PM', theme: 'city', length: 3600,
    waves: [
      { trigger: 230,  spawns: [['grunt', 1], ['grunt', 1], ['grunt', -1]],                                    coop: [['grunt', 1]] },
      { trigger: 880,  spawns: [['grunt', 1], ['scout', 1], ['scout', -1], ['grunt', -1]],                     coop: [['scout', 1]] },
      { trigger: 1650, spawns: [['gunner', 1], ['grunt', 1], ['grunt', -1], ['scout', 1]],                     coop: [['grunt', -1], ['gunner', -1]] },
      { trigger: 2350, spawns: [['gunner', 1], ['gunner', -1], ['scout', 1], ['scout', -1], ['grunt', 1]],     coop: [['scout', 1]] },
      { trigger: 2620, spawns: [['crusher', 1]],                                                               coop: [['grunt', -1]] },
    ]
  },
  {
    name: 'ROBOT FOUNDRY', sub: 'ASSEMBLY LINE 7', theme: 'factory', length: 3800,
    waves: [
      { trigger: 230,  spawns: [['scout', 1], ['scout', -1], ['grunt', 1], ['grunt', 1]],                      coop: [['grunt', -1]] },
      { trigger: 900,  spawns: [['brute', 1], ['grunt', -1], ['grunt', 1]],                                    coop: [['scout', -1]] },
      { trigger: 1700, spawns: [['gunner', 1], ['gunner', -1], ['scout', 1], ['scout', 1]],                    coop: [['grunt', 1]] },
      { trigger: 2450, spawns: [['brute', -1], ['gunner', 1], ['scout', 1], ['scout', -1]],                    coop: [['grunt', 1], ['grunt', -1]] },
      { trigger: 2820, spawns: [['volt9', 1]],                                                                 coop: [['scout', -1]] },
    ]
  },
  {
    name: 'SKY FORTRESS', sub: 'OMEGA PLATFORM', theme: 'sky', length: 4200,
    waves: [
      { trigger: 230,  spawns: [['grunt', 1], ['grunt', -1], ['grunt', 1], ['gunner', 1]],                     coop: [['scout', 1]] },
      { trigger: 950,  spawns: [['brute', 1], ['brute', -1], ['scout', 1]],                                    coop: [['gunner', -1]] },
      { trigger: 1750, spawns: [['gunner', 1], ['gunner', -1], ['scout', 1], ['scout', -1], ['grunt', 1]],     coop: [['grunt', -1]] },
      { trigger: 2500, spawns: [['brute', 1], ['gunner', -1], ['gunner', 1], ['scout', 1], ['scout', -1]],     coop: [['brute', -1]] },
      { trigger: 3240, spawns: [['omega', 1]],                                                                 coop: [['gunner', -1]] },
    ]
  },
];
