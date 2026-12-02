/** Deterministic PRNG (mulberry32) so every scenario is reproducible from its seed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private f: () => number;
  constructor(seed: number) {
    this.f = mulberry32(seed * 2654435761);
  }
  next() {
    return this.f();
  }
  range(a: number, b: number) {
    return a + (b - a) * this.f();
  }
  int(a: number, b: number) {
    return Math.floor(this.range(a, b + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.f() * arr.length)];
  }
  gauss() {
    let u = 0;
    let v = 0;
    while (u === 0) u = this.f();
    while (v === 0) v = this.f();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  /** jitter a magnitude by ±pct */
  j(x: number, pct = 0.15) {
    return x * (1 - pct + 2 * pct * this.f());
  }
  shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const k = Math.floor(this.f() * (i + 1));
      [a[i], a[k]] = [a[k], a[i]];
    }
    return a;
  }
}

export function randomSeed() {
  return Math.floor(Math.random() * 1_000_000) + 1;
}
