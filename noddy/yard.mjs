/**
 * Noddy's yard: the last 26 weeks of the contribution graph. Every day with a
 * contribution holds one treat. Noddy has no map. He sees the squares close to
 * him, remembers roughly where he has just been, and smells which way treats are.
 */

export const WEEKS = 26;
export const DAYS = 7;
export const STEPS = 120; // length of one walk
export const SIGHT = 3; // squares he can see in each direction
export const MOVES = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up
export const KENNEL = [13, 6]; // where his daily walk starts
const SPAN = 2 * SIGHT + 1;
export const STATE_DIM = SPAN * SPAN * 3 + MOVES.length;

const at = (x, y) => y * WEEKS + x;

export class Yard {
  /** @param levels Uint8Array(WEEKS * DAYS) of contribution levels 0-4; 255 = day has not happened yet
   *  @param puddles list of [x, y] squares Noddy cannot enter */
  constructor(levels, puddles = []) {
    this.levels = levels;
    this.puddle = new Uint8Array(WEEKS * DAYS);
    for (const [x, y] of puddles) this.puddle[at(x, y)] = 1;
    this.total = levels.reduce((n, v, i) => n + (v > 0 && v < 255 && !this.puddle[i] ? 1 : 0), 0);
    this.state = new Float32Array(STATE_DIM);
    this.reset(0, 0);
  }

  blocked(x, y) {
    return x < 0 || y < 0 || x >= WEEKS || y >= DAYS || this.puddle[at(x, y)] === 1;
  }

  reset(x, y) {
    this.x = x; this.y = y;
    this.treat = Uint8Array.from(this.levels, (v, i) => (v > 0 && v < 255 && !this.puddle[i] ? 1 : 0));
    this.trail = new Float32Array(WEEKS * DAYS);
    this.found = this.t = this.bumps = 0;
    this.bumped = [false, false, false, false]; // directions that just failed from this square
    this.visit();
  }

  randomReset(random) {
    let x, y;
    do { x = (random() * WEEKS) | 0; y = (random() * DAYS) | 0; } while (this.blocked(x, y));
    this.reset(x, y);
  }

  visit() {
    for (let i = 0; i < this.trail.length; i++) this.trail[i] *= 0.93;
    const i = at(this.x, this.y);
    this.trail[i] = 1;
    if (!this.treat[i]) return 0;
    this.treat[i] = 0;
    this.found++;
    return 1;
  }

  observe() {
    const s = this.state;
    s.fill(0);
    let k = 0;
    for (let dy = -SIGHT; dy <= SIGHT; dy++) {
      for (let dx = -SIGHT; dx <= SIGHT; dx++, k += 3) {
        const x = this.x + dx, y = this.y + dy;
        if (this.blocked(x, y)) { s[k + 1] = 1; continue; }
        s[k] = this.treat[at(x, y)];
        const t = this.trail[at(x, y)];
        s[k + 2] = t > 0.05 ? t : 0;
      }
    }
    // smell: each treat pulls a little, and closer ones pull harder
    for (let y = 0; y < DAYS; y++) for (let x = 0; x < WEEKS; x++) {
      if (!this.treat[at(x, y)]) continue;
      const dx = x - this.x, dy = y - this.y, d2 = dx * dx + dy * dy;
      MOVES.forEach(([mx, my], m) => { s[k + m] += Math.max(0, (dx * mx + dy * my) / d2); });
    }
    for (let m = 0; m < MOVES.length; m++) s[k + m] = Math.min(1, s[k + m] / 2);
    return s;
  }

  step(action) {
    const [mx, my] = MOVES[action];
    this.t++;
    let reward = -0.02;
    if (this.blocked(this.x + mx, this.y + my)) {
      this.bumps++;
      this.bumped[action] = true;
      reward -= 0.2;
    } else {
      this.x += mx; this.y += my;
      this.bumped.fill(false);
      reward += this.visit();
    }
    return { reward, cleared: this.found === this.total, over: this.found === this.total || this.t >= STEPS };
  }
}

/** Walk the yard once. pick(yard) returns an action. Returns the path for drawing. */
export function walk(yard, pick) {
  const path = [];
  let over = yard.found === yard.total;
  while (!over) {
    const action = pick(yard);
    const before = [yard.x, yard.y], had = yard.found, bumps = yard.bumps;
    over = yard.step(action).over;
    path.push({ from: before, to: [yard.x, yard.y], action, ate: yard.found > had, bump: yard.bumps > bumps });
  }
  return path;
}

/** Levels for the 26 calendar weeks ending with `last` (YYYY-MM-DD), from [{date, level}]. */
export function levelsEnding(calendar, last) {
  const byDate = new Map(calendar.map((d) => [d.date, d.level]));
  const end = new Date(last + "T00:00:00Z");
  const levels = new Uint8Array(WEEKS * DAYS).fill(255);
  const sunday = new Date(end);
  sunday.setUTCDate(end.getUTCDate() - end.getUTCDay() - 7 * (WEEKS - 1));
  for (let i = 0; i < WEEKS * DAYS; i++) {
    const d = new Date(sunday);
    d.setUTCDate(sunday.getUTCDate() + i);
    if (d <= end) levels[at((i / 7) | 0, i % 7)] = byDate.get(d.toISOString().slice(0, 10)) ?? 0;
  }
  return { levels, start: sunday.toISOString().slice(0, 10) };
}
