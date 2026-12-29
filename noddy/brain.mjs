/**
 * Noddy's brain: a small Double DQN in plain JavaScript, no dependencies.
 * Adapted from HIVEMIND. Differences: a seeded random generator so a day can be
 * replayed exactly, weights that can be saved, and loops that skip zero inputs
 * (most of what Noddy sees is empty grass).
 */

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toBase64 = (f32) => Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength).toString("base64");
const fromBase64 = (s) => {
  const b = Buffer.from(s, "base64");
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};

export class MLP {
  constructor(sizes, random) {
    this.sizes = sizes;
    this.layers = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const [nIn, nOut] = [sizes[l], sizes[l + 1]];
      const limit = Math.sqrt(6 / (nIn + nOut));
      const W = Float32Array.from({ length: nIn * nOut }, () => (random() * 2 - 1) * limit);
      const zeros = (n) => new Float32Array(n);
      this.layers.push({
        nIn, nOut, W, b: zeros(nOut),
        gW: zeros(W.length), gb: zeros(nOut),
        mW: zeros(W.length), vW: zeros(W.length), mb: zeros(nOut), vb: zeros(nOut),
      });
    }
    this.acts = sizes.map((n) => new Float32Array(n));
    this.deltas = sizes.map((n) => new Float32Array(n));
    this.t = 0;
  }

  forward(x) {
    this.acts[0].set(x);
    this.layers.forEach(({ nIn, nOut, W, b }, l) => {
      const input = this.acts[l], out = this.acts[l + 1];
      out.set(b);
      for (let i = 0; i < nIn; i++) {
        const v = input[i];
        if (v === 0) continue;
        const row = i * nOut;
        for (let o = 0; o < nOut; o++) out[o] += W[row + o] * v;
      }
      if (l < this.layers.length - 1) for (let o = 0; o < nOut; o++) if (out[o] < 0) out[o] = 0;
    });
    return this.acts[this.layers.length];
  }

  /** Backprop the loss gradient of one output for the sample last passed to forward(). */
  backward(action, grad) {
    const last = this.layers.length;
    this.deltas[last].fill(0);
    this.deltas[last][action] = grad;
    for (let l = last - 1; l >= 0; l--) {
      const { nIn, nOut, W, gW, gb } = this.layers[l];
      const input = this.acts[l], delta = this.deltas[l + 1], prev = this.deltas[l];
      for (let o = 0; o < nOut; o++) gb[o] += delta[o];
      for (let i = 0; i < nIn; i++) {
        const v = input[i];
        prev[i] = 0;
        if (v === 0) continue; // zero input, or a ReLU that did not fire
        const row = i * nOut;
        let sum = 0;
        for (let o = 0; o < nOut; o++) {
          gW[row + o] += delta[o] * v;
          sum += W[row + o] * delta[o];
        }
        prev[i] = sum;
      }
    }
  }

  adam(lr, batch) {
    this.t++;
    const c1 = 1 - 0.9 ** this.t, c2 = 1 - 0.999 ** this.t;
    const step = (p, g, m, v) => {
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] / batch;
        g[i] = 0;
        m[i] = 0.9 * m[i] + 0.1 * gi;
        v[i] = 0.999 * v[i] + 0.001 * gi * gi;
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
      }
    };
    for (const y of this.layers) {
      step(y.W, y.gW, y.mW, y.vW);
      step(y.b, y.gb, y.mb, y.vb);
    }
  }

  copyFrom(other) {
    this.layers.forEach((y, l) => { y.W.set(other.layers[l].W); y.b.set(other.layers[l].b); });
  }

  /** Drift a little towards another network. The result is a smoothed, steadier copy of it. */
  blendFrom(other, amount) {
    const mix = (p, q) => { for (let i = 0; i < p.length; i++) p[i] += amount * (q[i] - p[i]); };
    this.layers.forEach((y, l) => { mix(y.W, other.layers[l].W); mix(y.b, other.layers[l].b); });
  }

  save() { return this.layers.map(({ W, b }) => ({ W: toBase64(W), b: toBase64(b) })); }
  load(saved) { saved.forEach((s, l) => { this.layers[l].W.set(fromBase64(s.W)); this.layers[l].b.set(fromBase64(s.b)); }); }
}

export const argmax = (q) => {
  let best = 0;
  for (let a = 1; a < q.length; a++) if (q[a] > q[best]) best = a;
  return best;
};

/** Best guess most of the time, a random move now and then. Never retries a direction he just bumped. */
export function choose(q, bumped, epsilon, random) {
  const open = [...q.keys()].filter((a) => !bumped[a]);
  if (random() < epsilon) return open[(random() * open.length) | 0];
  return open.reduce((best, a) => (q[a] > q[best] ? a : best));
}

export class DQN {
  constructor(stateDim, nActions, random, opts = {}) {
    Object.assign(this, { gamma: 0.95, lr: 3e-4, batch: 32, blend: 0.01, capacity: 20000, hidden: [64, 32] }, opts);
    this.random = random;
    this.stateDim = stateDim;
    const sizes = [stateDim, ...this.hidden, nActions];
    this.online = new MLP(sizes, random);
    this.target = new MLP(sizes, random);
    this.target.copyFrom(this.online);
    this.S = new Float32Array(this.capacity * stateDim);
    this.S2 = new Float32Array(this.capacity * stateDim);
    this.A = new Uint8Array(this.capacity);
    this.R = new Float32Array(this.capacity);
    this.D = new Uint8Array(this.capacity);
    this.size = this.head = 0;
  }

  remember(s, a, r, s2, done) {
    const i = this.head;
    this.S.set(s, i * this.stateDim);
    this.S2.set(s2, i * this.stateDim);
    this.A[i] = a; this.R[i] = r; this.D[i] = done ? 1 : 0;
    this.head = (i + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }

  learn() {
    if (this.size < this.batch * 4) return;
    const n = this.stateDim;
    for (let k = 0; k < this.batch; k++) {
      const i = (this.random() * this.size) | 0;
      let target = this.R[i];
      if (!this.D[i]) {
        const s2 = this.S2.subarray(i * n, i * n + n);
        const next = argmax(this.online.forward(s2)); // online net picks the move
        target += this.gamma * this.target.forward(s2)[next]; // target net scores it
      }
      const q = this.online.forward(this.S.subarray(i * n, i * n + n))[this.A[i]];
      this.online.backward(this.A[i], Math.max(-1, Math.min(1, q - target))); // Huber
    }
    this.online.adam(this.lr, this.batch);
    this.target.blendFrom(this.online, this.blend);
  }
}
