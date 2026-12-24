/** Every number that shapes how the game feels. Metres, seconds, metres per second. Ratings run from 1 to 10. */
export const TICK = 1 / 60;
export const GRAVITY = 9.8;
export const TUNE = {
  shotClock: 24, secondClock: 14,
  /** A possession never lasts longer than this, however many rebounds there are. */
  hardStop: 70,

  // Moving
  run: 3.45, runPer: 0.085,
  /** A person's ball handler is this much quicker. */
  playerEdge: 1.05,
  drive: 4.8, drivePer: 0.1, driveTime: 1.45, driveCooldown: 0.9,
  /** Speed kept while driving straight into a set defender. */
  walled: 0.3, wallReach: 1.25,
  crossSpeed: 5, crossTime: 0.38, crossCooldown: 0.9,
  /** Chance that a crossover leaves the defender behind, and for how long. */
  crossWin: 0.5, crossPer: 0.05, crossStun: 0.95,
  stepSpeed: 4.3, stepTime: 0.4,
  /** Where the ball handler waits: this far from the hoop. */
  holdAt: 8.1,
  mate: 3.6, matePer: 0.07,
  defender: 3.5, defenderPer: 0.085,
  glide: 7,

  // Power drive
  powerSpeed: 4.6, powerTime: 1.15, powerCooldown: 3, powerReach: 1,
  powerWin: 0.62, powerPer: 0.05, powerStun: 1.1, charge: 0.18,

  // Spin move: chance to leave the defender behind. Pump fake: chance they jump at it
  spinWin: 0.44, spinPer: 0.05, spinStun: 0.95, spinTime: 0.46, spinCooldown: 2.4, spinRun: 4.9, spinSide: 2.7,
  fakeWin: 0.42, fakePer: 0.045, fakeStun: 0.95, fakeTime: 0.36, fakeCooldown: 2.6,

  // Special abilities: how far out each works, and what it is worth
  deepFar: 12.5, deepGreen: 0.055, deepChance: 0.1, fadeFar: 8.6, fadeGreen: 0.02, fadeChance: 0.1, hookFar: 5.4, hookGreen: 0.03, hookChance: 0.18,
  posterFar: 5.4, posterChance: 0.94, posterTime: 0.72, posterStun: 1.5, euroFar: 5.2, euroChance: 0.9, euroTime: 0.72, euroSwing: 1.15,
  anklesReach: 2.8, anklesStun: 1.6, dimeStun: 1, clampsAt: 2.1, clampsWin: 0.62, wallAt: 2.7, wallWin: 0.72,

  // Losing the ball
  stealReach: 0.95, stealRate: 0.02, stealPer: 0.005,
  pickReach: 0.65, pickBase: 0.02, pickPer: 0.013,

  // Passing
  assistMax: 2.5, passMin: 1.5, passRange: 14, passSpeed: 10.5, passSpeedRange: 6, catchReach: 1, firstTouch: 0.25, minKick: 0.03,

  // The shot meter: time to fill, middle of the green, and half its width
  meterTime: 0.95, green: 0.76,
  greenBase: 0.042, greenPer: 0.006, greenOpen: 0.045, greenFar: 0.006,
  /** How open a shooter is: fully contested inside `tight`, free outside `loose`. */
  tight: 0.8, loose: 2.7,
  three: 0.215, threePer: 0.013, middle: 0.33, middlePer: 0.014, contest: 0.27,
  /** Added for a perfect release. */
  perfect: 0.36,
  /** A person's shot let go in the green always goes in. Touching its edge counts, and it shrinks for shots from way out. */
  greenEdge: 0.02, deepFrom: 9, deepShrink: 0.012, deepLeast: 0.01,
  /** Threes by a person: wider green, and better odds, but only when there is some space. */
  threeWide: 0.018, threeHelp: 0.07,
  layup: 0.66, layupPer: 0.018, layupContest: 0.37, dunk: 0.93, dunkContest: 0.3,
  finishAt: 2.7, finishRun: 3.7, dunkAt: 3, finishTime: 0.5,
  blockReach: 1.15, block: 0.02, blockPer: 0.013,

  // Fouls: on a shot at the rim, on a jump shot, and per second of leaning on the ball handler
  foulFinish: 0.17, foulJumper: 0.03, foulReach: 0.007,
  /** Free throws: chance in the green, and at best outside it. */
  free: 0.94, freeRough: 0.72, freeLine: 4.57,

  // A person on defense
  stealAt: 1.7, stealTry: 0.13, stealTryPer: 0.02, stealFoul: 0.16, stealStun: 1.15, fooled: 0.95, stealRest: 1,
  jumpBlock: 0.24, jumpBlockPer: 0.025, jumpAt: 1.7, /** A late or early jump is the one that fouls. */
  jumpFoul: 0.12, jumpFoulGood: 0.03, jumpContest: 0.16, slide: 4.8,

  // Rebounds
  reach: 2.45, grab: 0.95, jumpReach: 0.65, grabChance: 0.6, jumpBonus: 0.3,
  /** Defenders have the inside position on a miss. */
  boxedOut: 1.1,
  /** When a person jumps for a rebound: how much farther and higher that player reaches, and how much faster a person's team chases its own miss. */
  leapReach: 0.6, leapHigh: 0.45, crash: 0.9,
  /** The share of that help on the person's own misses, where the defense is closer to the hoop. */
  leapOwn: 0.5,
} as const;
