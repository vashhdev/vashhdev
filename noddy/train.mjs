/** One day of Noddy's life: wake up, practise in the yard, sleep on it, go for a walk. */
import { DQN, choose, rng } from "./brain.mjs";
import { KENNEL, STATE_DIM, MOVES, Yard, walk } from "./yard.mjs";

export const PLAN = {
  practice: 600, // practice steps per day, about five walks. Small on purpose, so learning takes weeks
  lessons: 120, // learning updates per day, replaying the diary
  lr: 1.5e-4,
  curious: 12000, // lifetime steps until he mostly trusts what he learned
  finalEpsilon: 0.05,
  diaryDays: 14, // days of practice walks he remembers
};

const brainFor = (seed, plan) => new DQN(STATE_DIM, MOVES.length, rng(seed), { lr: plan.lr });

export function newborn(seed, plan = PLAN) {
  return { day: 0, steps: 0, seed, brain: brainFor(seed, plan).online.save(), diary: [], history: [] };
}

const epsilonAt = (steps, plan) => Math.max(plan.finalEpsilon, 1 - (1 - plan.finalEpsilon) * (steps / plan.curious));

/** Re-lives one practice walk and stores every step in replay memory. */
function relive(dqn, yard, { x, y, moves }) {
  yard.reset(x, y);
  let before = yard.observe().slice();
  for (const move of moves) {
    const { reward, cleared, over } = yard.step(+move);
    const after = yard.observe().slice();
    dqn.remember(before, +move, reward, after, cleared); // running out of time is not an ending
    before = after;
    if (over) break;
  }
}

function practise(dqn, yard, lived, plan) {
  const walks = [];
  let i = 0;
  while (i < plan.practice) {
    yard.randomReset(dqn.random);
    const start = { x: yard.x, y: yard.y };
    let moves = "", over = false;
    while (!over && i < plan.practice) {
      const move = choose(dqn.online.forward(yard.observe()), yard.bumped, epsilonAt(lived + i, plan), dqn.random);
      over = yard.step(move).over;
      moves += move;
      i++;
    }
    walks.push({ ...start, moves });
  }
  return walks;
}

/** What he does on a walk: his best guess, with the same bit of curiosity he ends up with in practice. */
const onWalk = (net, random, plan) => (yard) =>
  choose(net.forward(yard.observe()), yard.bumped, plan.finalEpsilon, random);

/** Mean share of treats found over walks from fixed starting squares. */
export function average(net, levels, puddles, plan = PLAN, n = 24) {
  const random = rng(7), yard = new Yard(levels, puddles);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    yard.randomReset(random);
    walk(yard, onWalk(net, random, plan));
    sum += yard.found / yard.total;
  }
  return sum / n;
}

/** Share of treats an untrained dog finds by wandering at random, for comparison. */
export function luck(levels, puddles, n = 200) {
  const random = rng(7), yard = new Yard(levels, puddles);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    yard.randomReset(random);
    walk(yard, () => (random() * MOVES.length) | 0);
    sum += yard.found / yard.total;
  }
  return sum / n;
}

/**
 * Trains one day and returns the new state plus today's walk from the kennel.
 * levelsFor(date) gives the yard as it looked on that date, so old diary entries
 * can be replayed instead of storing everything he saw.
 */
export function liveOneDay(state, date, levelsFor, { puddles = [], plan = PLAN } = {}) {
  const day = state.day + 1;
  if (new Yard(levelsFor(date), puddles).total === 0) { // nothing to find, so he naps and keeps what he knows
    const result = { day, date, found: 0, total: 0, bumps: 0, puddles: puddles.length, average: null };
    return { state: { ...state, day, history: [...state.history, result] }, path: [], result };
  }
  const dqn = brainFor(state.seed * 1000 + day, plan);
  dqn.online.load(state.brain);
  dqn.target.copyFrom(dqn.online);

  const levels = levelsFor(date);
  const today = { date, puddles, walks: practise(dqn, new Yard(levels, puddles), state.steps, plan) };
  const diary = [...state.diary, today].slice(-plan.diaryDays);
  for (const entry of diary) {
    const yard = new Yard(levelsFor(entry.date), entry.puddles);
    for (const w of entry.walks) relive(dqn, yard, w);
  }
  for (let i = 0; i < plan.lessons; i++) dqn.learn();

  // The smoothed network is what he keeps. It is far steadier from day to day.
  const brain = dqn.target;
  const yard = new Yard(levels, puddles);
  yard.reset(...KENNEL);
  const path = walk(yard, onWalk(brain, rng(state.seed * 7919 + day), plan));
  const result = {
    day, date, found: yard.found, total: yard.total, bumps: yard.bumps, puddles: puddles.length,
    average: +average(brain, levels, puddles, plan).toFixed(3),
  };
  return {
    state: { ...state, day, steps: state.steps + plan.practice, brain: brain.save(), diary, history: [...state.history, result] },
    path, result,
  };
}
