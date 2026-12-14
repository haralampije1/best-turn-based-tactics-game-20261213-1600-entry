// Seeded random number generator for deterministic gameplay

export class SeededRandom {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0;
  }

  // xorshift32
  next() {
    this.seed ^= this.seed << 13;
    this.seed ^= this.seed >>> 17;
    this.seed ^= this.seed << 5;
    return (this.seed >>> 0) / 0x100000000;
  }

  // Random integer in [min, max]
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  // Random float in [min, max)
  float(min, max) {
    return min + this.next() * (max - min);
  }

  // Random element from array
  choice(arr) {
    return arr[this.int(0, arr.length - 1)];
  }

  // Shuffle array in place (Fisher-Yates)
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Weighted random choice
  weightedChoice(items, weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.float(0, total);
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // Get/set state for save/load
  getState() { return this.seed; }
  setState(seed) { this.seed = seed >>> 0; }
}

// Global instance
export const rng = new SeededRandom();