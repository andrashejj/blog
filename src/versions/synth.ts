// A small two-operator FM synth, the same idea as the OPL2 chip on an AdLib
// card: one sine wave bends the pitch of another. Tunes are original.

type Patch = {
  ratio: number;
  depth: number;
  attack: number;
  decay: number;
  gain: number;
};

const patches = {
  lead: { ratio: 2, depth: 2.2, attack: 0.012, decay: 0.42, gain: 0.13 },
  pluck: { ratio: 3, depth: 3.4, attack: 0.002, decay: 0.2, gain: 0.07 },
  bass: { ratio: 1, depth: 2.8, attack: 0.004, decay: 0.26, gain: 0.16 },
  bell: { ratio: 3.5, depth: 4, attack: 0.002, decay: 0.9, gain: 0.1 },
} satisfies Record<string, Patch>;

export type Tune = {
  bpm: number;
  /** Sixteenth-note patterns. Numbers are MIDI notes, null is a rest. */
  lead: (number | null)[];
  arp: (number | null)[];
  bass: (number | null)[];
  /** k kick, s snare, h hat, and S for a snare on top of a kick. */
  drums: string;
};

const _ = null;

// D phrygian dominant, for the cellar.
export const cellar: Tune = {
  bpm: 104,
  lead: [
    74,
    _,
    _,
    75,
    _,
    78,
    _,
    _,
    79,
    _,
    78,
    _,
    75,
    _,
    74,
    _,
    _,
    _,
    72,
    _,
    74,
    _,
    _,
    _,
    _,
    _,
    _,
    _,
    69,
    _,
    72,
    _,
    74,
    _,
    _,
    75,
    _,
    78,
    _,
    _,
    81,
    _,
    82,
    _,
    81,
    _,
    79,
    _,
    78,
    _,
    75,
    _,
    78,
    _,
    75,
    _,
    74,
    _,
    _,
    _,
    _,
    _,
    _,
    _,
  ],
  arp: [
    50, 57, 62, 66, 62, 57, 50, 57, 51, 58, 63, 67, 63, 58, 51, 58, 48, 55, 60,
    63, 60, 55, 48, 55, 50, 57, 62, 66, 62, 57, 50, 57,
  ],
  bass: [
    38,
    _,
    _,
    38,
    _,
    _,
    38,
    _,
    39,
    _,
    _,
    39,
    _,
    _,
    39,
    _,
    36,
    _,
    _,
    36,
    _,
    _,
    36,
    _,
    38,
    _,
    _,
    38,
    _,
    45,
    _,
    44,
  ],
  drums: "k.hhS..hk.khS.hh",
};

// A minor and quick, for breaking things.
export const arcade: Tune = {
  bpm: 138,
  lead: [
    69,
    _,
    72,
    _,
    76,
    _,
    72,
    74,
    _,
    76,
    _,
    74,
    72,
    _,
    71,
    _,
    67,
    _,
    71,
    _,
    74,
    _,
    71,
    72,
    _,
    74,
    _,
    72,
    71,
    _,
    67,
    _,
    65,
    _,
    69,
    _,
    72,
    _,
    69,
    71,
    _,
    72,
    _,
    74,
    76,
    _,
    79,
    _,
    76,
    _,
    _,
    _,
    74,
    _,
    71,
    _,
    68,
    _,
    71,
    _,
    76,
    _,
    _,
    _,
  ],
  arp: [
    57, 60, 64, 69, 57, 60, 64, 69, 57, 60, 64, 69, 57, 60, 64, 69, 55, 59, 62,
    67, 55, 59, 62, 67, 55, 59, 62, 67, 55, 59, 62, 67, 53, 57, 60, 65, 53, 57,
    60, 65, 53, 57, 60, 65, 53, 57, 60, 65, 52, 56, 59, 64, 52, 56, 59, 64, 52,
    56, 59, 64, 52, 56, 59, 64,
  ],
  bass: [
    33,
    _,
    45,
    33,
    _,
    45,
    33,
    _,
    33,
    _,
    45,
    33,
    _,
    45,
    33,
    45,
    31,
    _,
    43,
    31,
    _,
    43,
    31,
    _,
    31,
    _,
    43,
    31,
    _,
    43,
    31,
    43,
    29,
    _,
    41,
    29,
    _,
    41,
    29,
    _,
    29,
    _,
    41,
    29,
    _,
    41,
    29,
    41,
    28,
    _,
    40,
    28,
    _,
    40,
    28,
    _,
    28,
    _,
    40,
    28,
    _,
    40,
    28,
    40,
  ],
  drums: "k.h.S.h.k.hkS.hh",
};

// G major with a flat seven, for the water.
export const surf: Tune = {
  bpm: 116,
  lead: [
    74,
    _,
    _,
    71,
    _,
    _,
    67,
    _,
    69,
    _,
    71,
    _,
    74,
    _,
    _,
    _,
    72,
    _,
    _,
    69,
    _,
    _,
    65,
    _,
    67,
    _,
    69,
    _,
    72,
    _,
    _,
    _,
    71,
    _,
    _,
    67,
    _,
    _,
    64,
    _,
    67,
    _,
    71,
    _,
    76,
    _,
    74,
    _,
    72,
    _,
    71,
    _,
    69,
    _,
    66,
    _,
    69,
    _,
    _,
    _,
    _,
    _,
    _,
    _,
  ],
  arp: [
    55, 62, 67, 71, 67, 62, 55, 62, 55, 62, 67, 71, 67, 62, 55, 62, 53, 60, 65,
    69, 65, 60, 53, 60, 53, 60, 65, 69, 65, 60, 53, 60, 52, 59, 64, 67, 64, 59,
    52, 59, 52, 59, 64, 67, 64, 59, 52, 59, 50, 57, 62, 66, 62, 57, 50, 57, 50,
    57, 62, 66, 62, 57, 50, 57,
  ],
  bass: [
    31,
    _,
    _,
    31,
    _,
    _,
    43,
    _,
    31,
    _,
    _,
    31,
    _,
    43,
    _,
    _,
    29,
    _,
    _,
    29,
    _,
    _,
    41,
    _,
    29,
    _,
    _,
    29,
    _,
    41,
    _,
    _,
    28,
    _,
    _,
    28,
    _,
    _,
    40,
    _,
    28,
    _,
    _,
    28,
    _,
    40,
    _,
    _,
    26,
    _,
    _,
    26,
    _,
    _,
    38,
    _,
    26,
    _,
    _,
    26,
    _,
    38,
    40,
    42,
  ],
  drums: "k.hhS.h.k.hhS.hh",
};

// The name changed with the music: whoever muted the old tune gets to hear this.
const KEY = "andras-film-sound";
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class Synth {
  private ctx?: AudioContext;
  private out?: GainNode;
  /** Everything that ducks when the kick comes, which is what makes it pump. */
  private bed?: GainNode;
  /** The bass line's last note, for the beats it leaves open. */
  private root = 38;
  private noise?: AudioBuffer;
  private timer = 0;
  private step = 0;
  private next = 0;
  on = true;
  /** 1 is normal speed. The game turns it up with the revs. */
  tempo = 1;

  constructor(private tune: Tune) {
    try {
      this.on = localStorage.getItem(KEY) !== "off";
    } catch {}
  }

  /** Call from a click or key press, or the browser keeps it silent. */
  start() {
    if (!this.on) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const squash = this.ctx.createDynamicsCompressor();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(squash).connect(this.ctx.destination);
      this.bed = this.ctx.createGain();
      this.bed.connect(this.out);
      this.noise = this.ctx.createBuffer(1, 8000, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
    if (!this.timer) {
      this.next = this.ctx.currentTime + 0.08;
      this.timer = window.setInterval(() => this.schedule(), 40);
    }
  }

  stop() {
    clearInterval(this.timer);
    this.timer = 0;
    void this.ctx?.suspend();
  }

  play(tune: Tune) {
    if (tune === this.tune) return;
    this.tune = tune;
    this.step = tune.lead.length;
  }

  /** Sound is on until somebody turns it off, and stays the way they left it. */
  remember(on: boolean) {
    this.on = on;
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {}
  }

  toggle() {
    this.remember(!this.on);
    if (this.on) this.start();
    else this.stop();
    return this.on;
  }

  private schedule() {
    if (!this.ctx) return;
    const length = 60 / (this.tune.bpm * this.tempo) / 4;
    // A throttled tab falls behind; skip ahead and don't replay the backlog.
    if (this.next < this.ctx.currentTime - 0.3) {
      this.next = this.ctx.currentTime + 0.05;
    }
    while (this.next < this.ctx.currentTime + 0.14) {
      const { lead, arp, bass, drums } = this.tune;
      const s = this.step;
      const at = this.next;
      const l = lead[s % lead.length];
      const a = arp[s % arp.length];
      const b = bass[s % bass.length];
      // The lead waits for the second time round.
      if (l !== null && s % (lead.length * 2) >= lead.length) {
        this.note("lead", hz(l), at, this.bed);
      }
      if (a !== null) this.note("pluck", hz(a), at, this.bed);
      if (b !== null) {
        this.root = b;
        this.note("bass", hz(b), at, this.bed);
      }
      // It rolls on between the kicks, quieter where the line has a rest.
      if (b !== null || s % 4) this.low(this.root, at, length, b === null);
      const drum = drums[s % drums.length];
      if (drum === "k" || drum === "S") this.kick(at);
      if (drum === "s" || drum === "S") this.hiss(0.13, 0.13, 1600, at);
      if (drum === "h") this.hiss(0.035, 0.05, 7000, at);
      this.step++;
      this.next += length;
    }
  }

  private kick(at: number) {
    this.sweep(170, 44, 0.2, 0.62, at);
    this.hiss(0.012, 0.1, 3000, at);
    const bed = (this.bed as GainNode).gain;
    bed.setValueAtTime(0.4, at);
    bed.linearRampToValueAtTime(1, at + 0.17);
  }

  /** The bottom end: a sine you feel, and a filtered saw an octave up for
   *  speakers too small to play it. */
  private low(note: number, at: number, length: number, soft: boolean) {
    const ctx = this.ctx as AudioContext;
    // Below E1 there's nothing left to hear.
    const freq = hz(note < 28 ? note + 12 : note);
    const end = at + length * 0.95;
    const loud = ctx.createGain();
    const peak = soft ? 0.2 : 0.34;
    loud.gain.setValueAtTime(0.0001, at);
    loud.gain.linearRampToValueAtTime(peak, at + 0.006);
    loud.gain.setValueAtTime(peak, at + length * 0.6);
    loud.gain.linearRampToValueAtTime(0.0001, end);
    loud.connect(this.bed as GainNode);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(soft ? 520 : 900, at);
    filter.frequency.exponentialRampToValueAtTime(170, end);
    filter.connect(loud);
    for (const [type, pitch] of [
      ["sine", freq],
      ["sawtooth", freq * 2],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = pitch;
      if (type === "sine") osc.connect(loud);
      else osc.connect(filter);
      osc.start(at);
      osc.stop(end + 0.02);
    }
  }

  private envelope(
    peak: number,
    attack: number,
    decay: number,
    at: number,
    to = this.out,
  ) {
    const gain = (this.ctx as AudioContext).createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    gain.connect(to as GainNode);
    return gain;
  }

  note(name: keyof typeof patches, freq: number, when?: number, to = this.out) {
    if (!this.ctx || !this.on) return;
    const at = when ?? this.ctx.currentTime;
    const p = patches[name];
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const bend = this.ctx.createGain();
    carrier.frequency.value = freq;
    mod.frequency.value = freq * p.ratio;
    bend.gain.setValueAtTime(freq * p.depth, at);
    bend.gain.exponentialRampToValueAtTime(freq * 0.2, at + p.decay);
    mod.connect(bend).connect(carrier.frequency);
    carrier.connect(this.envelope(p.gain, p.attack, p.decay, at, to));
    const end = at + p.attack + p.decay + 0.05;
    for (const osc of [carrier, mod]) {
      osc.start(at);
      osc.stop(end);
    }
  }

  sweep(from: number, to: number, length: number, gain: number, when?: number) {
    if (!this.ctx || !this.on) return;
    const at = when ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(this.envelope(gain, 0.002, length, at));
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  hiss(length: number, gain: number, cutoff: number, when?: number) {
    if (!this.ctx || !this.on || !this.noise) return;
    const at = when ?? this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = "highpass";
    filter.frequency.value = cutoff;
    source.connect(filter).connect(this.envelope(gain, 0.002, length, at));
    source.start(at);
    source.stop(at + length + 0.05);
  }

  jingle(notes: number[], gap = 0.09) {
    if (!this.ctx || !this.on) return;
    const at = this.ctx.currentTime;
    notes.forEach((n, i) => this.note("bell", hz(n), at + i * gap));
  }
}
