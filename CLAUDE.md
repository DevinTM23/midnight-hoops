# Midnight Hoops

Browser basketball game in TypeScript with Vite. Adapted from `~/games/midnight-hockey` and `~/games/midnight-fc`, which must not be changed from here.

## Commands
- `npm run dev`: the game at http://127.0.0.1:5201
- `npm run typecheck`, `npm test`, `npm run e2e` (Playwright, uses installed Chrome). Run all three before a pull request.

## Layout
- `packages/sim/src`: the rules, with no browser code. Everything random goes through `rng.ts`, so the same seed gives the same result. No built-in trig. Numbers that shape the feel are in `tuning.ts`.
  - `play.ts` one possession; `shot.ts` the meter and chances; `court.ts` lines and hoop; `ai.ts` everyone off the ball; `bot.ts` computer possessions; `match.ts` quarters, clock, fouls, free throws, overtime and the box score; `teams.ts` teams, players, lineups and difficulty; `rosters.ts` is generated.
- `apps/client/src`: `main.ts` joins it together; `game.ts` runs a game; `scoresheet.ts` the box score; `teams.ts` colors and names for a game; `pick.ts` choosing a team, starting five, opponent and level; `render.ts` the court; `sprites.ts` players; `input.ts` gestures; `menu.ts` the main menu's picture.
  - `sound.ts` makes every sound in code, with no audio files; volume is in settings.
  - `seasonpage.ts` season pages; the rules are in `packages/sim/src/season.ts` (saved under `midnight-hoops.season.v1`; `parseSeason` checks it).
  - 3D: `trophy3d.ts` the championship ceremony, `intro3d.ts` the opening (`splash.ts` plays it, with a flat fallback), `body3d.ts` players, `arena3d.ts` the arena.

- `tools/`: `node tools/fetch-rosters.mjs out.json` reads English Wikipedia politely (generic client name, nothing about the owner; it waits when told to), then `node tools/build-rosters.mjs out.json` writes `rosters.ts`.

## Decisions
- Real NBA teams and players at the owner's request: names and colors as text only, no logos. Player photos are openly licensed ones from Wikimedia Commons, cropped only (`photos.json`, `public/players`), and every one must keep its credit on the Photo credits page. Keep the repo private while it uses them. Never reorder `TEAMS`: ids are saved.
- Ratings are our own estimates from published averages, never copied from another game. Fix a wrong one in `NUDGE` in `build-rosters.mjs`, not in `rosters.ts`.
- Every player's skin, hair, beard, headband, tattoos, face shape and weight are set by hand from real photos in `looks.ts` (the codes are explained there), and must match the real person; never pick them from the name. Add newcomers there (a test checks). `head3d.ts` sculpts the 3D face from them; the owner cares most about the faces.
- Every team plays on its own floor (`floors.ts`: colors and words, no logos). `paint` draws it for both the pixel court and the 3D arena. The comment there says which were checked against photos.
- Before a game: the city from the sky, the dressing room, the tunnel, the court (`entrance.ts`, `entrance3d.ts`). `arenas.ts` has the 30 arenas; each city must look like itself (`around` there, built by `around3d.ts` and `city3d.ts`). Any key skips it, and settings can turn it off.
- Rebounds are easier for the player only (`leapReach`, `leapOwn`): jumping as the ball comes down must work.
- My team (`club.ts` rules, `clubpage.ts` pages, saved under `midnight-hoops.club.v1`): coins are earned by playing (little for skipped games) and never sold; pack odds are shown and tested; spares must never pay for the pack. Cards are saved by player name.
- Awards (`awards.ts`): player of the game, season MVP after game 15, championship MVP. Other teams' games get made-up lines (`madeUpLines`) that add up to the score. Seasons saved before awards must still load (`fillIn`).
- A three by the player's team gets a small pixel celebration (`party` in `render.ts`); the three styles take turns.
- You wear your team's color; the computer's team is in white.
- Five on five. In the rules every attack goes towards larger x; `render.ts` mirrors theirs, so your basket is always on the left.
- Left arrow shoots (hold, let go in the green), right arrow passes, up and down cross over, W A S D is held to dribble anywhere (or to walk the defender), Shift bursts to the hoop, T is a power drive or a rebound jump.
- Q spins, F is a pump fake, E is the special ability of whoever is controlled. Abilities (`abilities.ts`) belong to named players, one each, once per possession; the computer may use them too, but rarely.
- On defense T jumps, left arrow steals, right arrow switches player, N skips their possession. Your defender moves by themselves. Well-timed jumps and steals must help; mashing either must not.
- The page opens with the intro (a full-court buzzer beater, the team celebrating, the trophy, "Made by Devin"; it must not resemble the hockey one), then the main menu. No game is on screen until one is picked.
- Stealing should be fairly easy when timed with a crossover or drive, at the owner's request.
- When the player steals the ball, play runs straight on from the same spot (`Match.carry`): no pause, no reset, at the owner's request.
- Pixel art, at the owner's request, and it must be sharp: `render.ts` draws on a small sheet in whole pixels (`pixels.ts`, no soft browser curves) and enlarges it by a whole number.
- Players move at an easy pace; the owner found the first version too fast.
- Four quarters of 2:00 real time (1 to 3 minutes in settings), then half-length overtimes. More than four fouls in a quarter means free throws.
- How open a shooter is gets judged mostly when the shot starts, so the green zone does not move during it.
- Play carries on by itself between possessions. 3D scenes are for big moments only.
- The player's shot always goes in, unblocked, when let go in the green or touching its edge (`inGreen`), at the owner's request. The computer's does not. From way out the green shrinks.
- Open threes are easier for the player only (`threeWide`, `threeHelp`), at the owner's request. Help like this must never reach the computer.
- Good timing must clearly beat bad timing, and nobody should score well by only driving or only shooting at once.
- The owner has asked for fights, coins, packs, trades, photos and online play. Coins are earned by playing and never bought with money.

## Next
Built: intro, menu, full games between real NBA teams, seasons with playoffs and a championship. Coins and packs are built. Agreed next, in order: being the manager (lineup and bench, style, trades and free agents under a salary limit, an owner's goal; play, coach or skip each game); more seasons with a draft and aging. Then fights, then online play. Spin, pump fake and special abilities are built. Also wanted: 3D moments, player career. Keep the repo private once real names are in.
