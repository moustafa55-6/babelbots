// BabelBots core: a population of bots that invent a shared language by reinforcement only.
// A meaning is (fruit, place). A message is two syllables. No syllable has a meaning at birth.
export const FRUITS = ['apple', 'banana', 'grape', 'melon', 'cherry'];
export const PLACES = ['north', 'east', 'south', 'west', 'center'];
export const SYL = ['ba', 'ko', 'mi', 'zu', 'ta', 'ne', 'lo', 'ri'];
const NF = FRUITS.length, NP = PLACES.length, NS = SYL.length;
// Never used in training: the "words you have not heard" exam. Every fruit and place still appears elsewhere.
export const HELD_OUT = [[0, 1], [1, 3], [2, 0], [3, 4], [4, 2]];
export const isHeldOut = (f, p) => HELD_OUT.some(([a, b]) => a === f && b === p);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function softmax(l) { const m = Math.max(...l), e = l.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); }
function sample(p, r) { let x = r(), i = 0; while (i < p.length - 1 && (x -= p[i]) > 0) i++; return i; }
const argmax = a => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
const zeros = (n, m, r) => Array.from({ length: n }, () => Array.from({ length: m }, () => (r() - 0.5) * 0.02));

export class Bot {
  constructor(r) {
    // mouth: for each of the 2 syllable slots, what each fruit / place pushes towards
    this.sf = [zeros(NF, NS, r), zeros(NF, NS, r)];
    this.sp = [zeros(NP, NS, r), zeros(NP, NS, r)];
    // ear: what each syllable in each slot suggests about fruit / place
    this.lf = [zeros(NS, NF, r), zeros(NS, NF, r)];
    this.lp = [zeros(NS, NP, r), zeros(NS, NP, r)];
    this.base = 0.2;
  }
  mouth(f, p, k) { return softmax(this.sf[k][f].map((v, s) => v + this.sp[k][p][s])); }
  speak(f, p, r) { return [0, 1].map(k => { const q = this.mouth(f, p, k); return r ? sample(q, r) : argmax(q); }); }
  earFruit(m) { return softmax(this.lf[0][m[0]].map((v, i) => v + this.lf[1][m[1]][i])); }
  earPlace(m) { return softmax(this.lp[0][m[0]].map((v, i) => v + this.lp[1][m[1]][i])); }
  hear(m, r) { const a = this.earFruit(m), b = this.earPlace(m); return r ? [sample(a, r), sample(b, r)] : [argmax(a), argmax(b)]; }
}

export class Tribe {
  constructor(seed = 1, size = 4, opts = {}) {
    this.r = rng(seed); this.seed = seed;
    this.o = { lrS: 0.25, lrR: 2, decay: 0.003, entropy: 0.02, ...opts };
    this.bots = Array.from({ length: size }, () => new Bot(this.r));
    this.games = 0; this.bf = 0.2; this.born = size; this.history = [];
    this.train = [];
    for (let f = 0; f < NF; f++) for (let p = 0; p < NP; p++) if (!isHeldOut(f, p)) this.train.push([f, p]);
  }
  /** One game: speaker sees the food, says two syllables, listener walks somewhere and picks something. */
  play(speaker = null, listener = null, meaning = null) {
    const r = this.r, B = this.bots, { lrS, lrL, entropy, decay } = this.o;
    const i = speaker ?? (r() * B.length) | 0;
    let j = listener ?? (r() * (B.length - 1)) | 0; if (listener === null && j >= i) j++;
    const [f, p] = meaning ?? this.train[(r() * this.train.length) | 0];
    const S = B[i], L = B[j];
    const probs = [S.mouth(f, p, 0), S.mouth(f, p, 1)], msg = probs.map(q => sample(q, r));
    const qf = L.earFruit(msg), qp = L.earPlace(msg), gf = sample(qf, r), gp = sample(qp, r);
    const okF = gf === f, okP = gp === p, reward = (okF + okP) / 2;
    // speaker: REINFORCE on the shared reward
    const adv = reward - S.base; S.base += 0.02 * (reward - S.base);
    for (let k = 0; k < 2; k++) {
      const q = probs[k], H = q.reduce((a, v) => a - v * Math.log(v + 1e-9), 0);
      for (let s = 0; s < NS; s++) {
        const g = lrS * (adv * ((s === msg[k]) - q[s]) - entropy * q[s] * (Math.log(q[s] + 1e-9) + H));
        S.sf[k][f][s] += g - decay * S.sf[k][f][s]; S.sp[k][p][s] += g - decay * S.sp[k][p][s];
      }
    }
    // listener: is told only whether its fruit was right and whether its place was right
    for (let k = 0; k < 2; k++) {
      const rf = L.lf[k][msg[k]], rp = L.lp[k][msg[k]];
      for (let v = 0; v < NF; v++) rf[v] += this.o.lrR * (okF - this.bf) * ((v === gf) - qf[v]) - decay * rf[v];
      for (let v = 0; v < NP; v++) rp[v] += this.o.lrR * (okP - this.bf) * ((v === gp) - qp[v]) - decay * rp[v];
    }
    this.bf += 0.02 * (reward - this.bf); this.games++;
    return { speaker: i, listener: j, fruit: f, place: p, msg, guessFruit: gf, guessPlace: gp, ok: okF && okP };
  }
  run(n) { for (let i = 0; i < n; i++) this.play(); }
  /** Exam without luck: best guesses, every speaker with every other listener. */
  exam(pairs = this.train) {
    let ok = 0, n = 0;
    for (let i = 0; i < this.bots.length; i++) for (let j = 0; j < this.bots.length; j++) {
      if (i === j) continue;
      for (const [f, p] of pairs) { const [a, b] = this.bots[j].hear(this.bots[i].speak(f, p)); ok += a === f && b === p; n++; }
    }
    return ok / n;
  }
  /** The word most bots say for each of the 25 meanings, and how many agree. */
  dictionary() {
    const out = [];
    for (let f = 0; f < NF; f++) for (let p = 0; p < NP; p++) {
      const c = new Map();
      for (const b of this.bots) { const w = b.speak(f, p).join(','); c.set(w, (c.get(w) || 0) + 1); }
      const [w, n] = [...c].sort((a, b) => b[1] - a[1])[0];
      out.push({ fruit: f, place: p, msg: w.split(',').map(Number), agree: n / this.bots.length, heldOut: isHeldOut(f, p) });
    }
    return out;
  }
  /** Replace the oldest bot with a newborn that knows nothing and must learn from the others. */
  birth() { this.bots.shift(); this.bots.push(new Bot(this.r)); this.born++; }
}
export const word = m => m.map(s => SYL[s]).join('');

/** Has a grammar appeared? For each syllable slot, what does it name: the fruit or the place? */
export function grammar(dict) {
  const score = (k, key) => {
    let same = 0;
    for (let v = 0; v < 5; v++) {
      const c = {};
      for (const d of dict) if (d[key] === v) c[d.msg[k]] = (c[d.msg[k]] || 0) + 1;
      same += Math.max(...Object.values(c));
    }
    // five different syllables must be used, otherwise "always say ba" would count as a rule
    const distinct = new Set(dict.map(d => d.msg[k])).size;
    return (same / dict.length) * Math.min(1, distinct / 5);
  };
  return [0, 1].map(k => { const f = score(k, 'fruit'), p = score(k, 'place'); return { slot: k, names: f >= p ? 'fruit' : 'place', score: Math.max(f, p) }; });
}
