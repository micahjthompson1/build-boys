# AI TAKEOVER

A classic side-scrolling co-op brawler in the spirit of the arcade *Teenage Mutant Ninja Turtles* games.
Two black-and-white stick-figure kids with sabers fight waves of futuristic robots across three stages.
Runs entirely in the browser — vanilla JavaScript + HTML5 canvas + WebAudio, zero dependencies, no build step.

## How to run

Open `index.html` in any modern browser. That's it.

(Optionally serve it: `python3 -m http.server 4173` in this folder, then visit `http://localhost:4173`.)

## Modes

- **1 PLAYER — STORY**: pick your hero (Micah or Ferguson) on the character-select screen.
  In single player, *both* control schemes below drive your hero, so use whichever feels better.
- **2 PLAYERS — CO-OP**: local co-op on one keyboard. P1 is Micah, P2 is Ferguson.
  If one player runs out of lives, the other fights on — the fallen partner rejoins at the next stage.

## Heroes

Both heroes are drawn as black-and-white stick figures — distinguished by hairstyle and saber color, not skin tone.

| | Micah | Ferguson |
|---|---|---|
| Look | Short dreadlocs | Glasses |
| Weapon | Darksaber — red blade, black handle | Lightsaber — blue blade, grey handle |
| Style | Heavier slashes (+15% damage) | Faster movement (+12% speed) |

## Controls

| Action | P1 (Micah) | P2 (Ferguson) |
|---|---|---|
| Move | `W` `A` `S` `D` | Arrow keys |
| Attack | `F` | `,` |
| Jump | `G` | `.` |
| Special | `H` | `/` |
| Pause | `Esc` or `P` | same |
| Mute | `M` | same |
| Menus | `Enter` confirm, `Esc` back | same |

## Mechanics

- **3-hit combo** — mash attack; the third hit knocks robots down.
- **Jump attack** — press attack while airborne.
- **Deflect** — swing your saber at incoming plasma bolts to bat them back at the robots.
- **Special** — landing hits fills your meter; when it reads SPECIAL READY, unleash a spin
  attack that knocks down everything around you.
- **Energy cores** — green pickups dropped by destroyed robots restore 45 HP.
- **Scroll lock** — like the arcade classics, the screen locks when a wave spawns; clear
  every robot to see the GO arrow and move on.

## Stages

1. **Neon District** — downtown streets at night. Boss: **CRUSHER MK-II** (charges, ground-pound shockwave — jump it!).
2. **Robot Foundry** — the assembly line. Boss: **VOLT-9** (spread shots, dash slash — deflect its bolts!).
3. **Sky Fortress** — the Omega platform. Boss: **OMEGA PRIME** (all of the above, plus summons reinforcements).

## Robot bestiary

- **Grunt** — orange-eyed walker, basic puncher.
- **Scout** — fast cyan mono-wheel with blade arms.
- **Brute** — armored heavy; doesn't flinch, its smash knocks you down.
- **Gunner** — keeps its distance and fires plasma bolts (jump or deflect them).
