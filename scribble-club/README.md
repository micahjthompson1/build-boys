# Scribble Club

A learn-to-draw app for phones and computers. Search for something, then follow its episode step by step.
Plain JavaScript, no build step: open `index.html` in a browser.

- **Episodes:** 24 drawings, each with 8 to 13 animated steps ending in shading. Eight are free, the rest cost coins.
- **Lessons:** 16 in order. Nine cover lines and shapes; seven cover shading (light and shadow, hatching,
  cross-hatching, dots, long shadows, shine, texture).
- **Drawing:** trace on screen with pencil, crayon, shading tool and eraser, or switch to "On paper" and copy along.
- **Feedback:** every lesson ends with a look at the drawing. On paper, take a photo; on screen, the drawing is used.
  Claude gives the feedback when the app is opened as a Claude artifact. Anywhere else there is no Claude to ask, so
  the app compares traced lines with the guide, or shows a self-check for paper.
- **Family profiles:** up to 8 people on one device, each with their own coins, levels and sketchbook. No passwords.
- **Rewards:** stars for following the guide, XP for levels, coins for unlocking episodes, a bonus for drawing each day.

Progress is saved in the browser it was made in (localStorage). It does not follow you to another device.

| File | What is in it |
|---|---|
| `js/content.js` | All drawings and lessons, plus search. Add an episode here. |
| `js/progress.js` | Coins, XP, stars, streaks and unlocking |
| `js/pad.js` | The drawing sheet and how closely a drawing follows the guide |
| `js/feedback.js` | Lesson photos and asking Claude about them |
| `js/app.js` | Screens and navigation |

Tests: `node --test test/*.test.js`
