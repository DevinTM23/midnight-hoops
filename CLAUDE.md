# Midnight Hoops

Browser basketball game in TypeScript with Vite. Adapted from `~/games/midnight-hockey` and `~/games/midnight-fc`, which must not be changed from here.

## Commands
- `npm run dev`: the game at http://127.0.0.1:5201
- `npm run typecheck`, `npm test`, `npm run e2e` (Playwright, uses installed Chrome). Run all three before a pull request.

## Layout
- `packages/sim/src`: the rules, with no browser code. Everything random goes through `rng.ts`, so the same seed gives the same result. No built-in trig. Numbers that shape the feel are in `tuning.ts`.
  - `play.ts` one possession; `shot.ts` the meter and chances; `court.ts` lines and hoop; `ai.ts` everyone off the ball; `bot.ts` computer possessions; `match.ts` quarters, clock, fouls, free throws, overtime and the box score.
- `apps/client/src`: `main.ts` joins it together; `game.ts` runs a game; `scoresheet.ts` the box score; `teams.ts` stand-in teams; `render.ts` the court; `sprites.ts` players; `input.ts` gestures.

## Decisions
- Five on five. In the rules every attack goes towards larger x; `render.ts` mirrors theirs, so your basket is always on the left.
- Left arrow shoots (hold, let go in the green), right arrow passes, up and down cross over, D drives, A steps back, T is a power drive or a rebound jump.
- On defense T jumps, left arrow steals, right arrow switches player, N skips their possession. Your defender moves by themselves. Well-timed jumps and steals must help; mashing either must not.
- Four quarters of 2:00 real time (1 to 3 minutes in settings), then half-length overtimes. More than four fouls in a quarter means free throws.
- How open a shooter is gets judged mostly when the shot starts, so the green zone does not move during it.
- Play carries on by itself between possessions. 3D scenes are for big moments only.
- Good timing must clearly beat bad timing, and nobody should score well by only driving or only shooting at once.
- Left out for now: fights, coins, packs, trades, photos, online play, sound.

## Next
Built: full games between stand-in teams. Then: real NBA teams and players, 3D, playoffs, career. Keep the repo private once real names are in.
