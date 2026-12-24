# Midnight Hoops

Browser basketball game in TypeScript with Vite. Adapted from `~/games/midnight-hockey` and `~/games/midnight-fc`, which must not be changed from here.

## Commands
- `npm run dev`: the game at http://127.0.0.1:5201
- `npm run typecheck`, `npm test`, `npm run e2e` (Playwright, uses installed Chrome). Run all three before a pull request.

## Layout
- `packages/sim/src`: the rules, with no browser code. Everything random goes through `rng.ts`, so the same seed gives the same result. No built-in trig. Numbers that shape the feel are in `tuning.ts`.
  - `play.ts` one possession; `shot.ts` the meter and chances; `court.ts` lines and hoop; `ai.ts` everyone off the ball; `bot.ts` computer possessions.
- `apps/client/src`: `main.ts` joins it together; `practice.ts` runs possessions; `render.ts` the court; `sprites.ts` players; `input.ts` gestures.

## Decisions
- Five on five. Every attack goes towards larger x.
- Left arrow shoots (hold, let go in the green), right arrow passes, up and down cross over, D drives, A steps back, T is a power drive or a rebound jump.
- How open a shooter is gets judged mostly when the shot starts, so the green zone does not move during it.
- Play carries on by itself between possessions. 3D scenes are for big moments only.
- Good timing must clearly beat bad timing, and nobody should score well by only driving or only shooting at once.
- Left out for now: fights, coins, packs, trades, photos, online play, sound.

## Next
Built: one possession. Then: full game, real NBA teams and players, 3D, playoffs, career. Keep the repo private once real names are in.
