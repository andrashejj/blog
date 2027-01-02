import type { RoomId } from "./game/chapters";

// Keep a song going across related chapters, including retries.
const soundtrack = {
  budapest: "childhood",
  germany: "childhood",
  zug: "childhood",
  people: "childhood",
  eth: "childhood",
  hungary: "dori",
  brandis: "bank",
  creditsuisse: "bank",
  avaloq: "bank",
  nbk: "work",
  pythagoras: "work",
  mco: "work",
  motif: "work",
  baubiber: "work",
  wondr: "work",
  paddock: "ride",
  tamarin: "beach",
  surf: "surf",
} as const satisfies Record<RoomId | "surf", string>;
type Track = (typeof soundtrack)[keyof typeof soundtrack] | "finale";

const BAND_LEVEL = 1.35;
const KEY = "andras-film-sound";
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class Synth {
  private ctx?: AudioContext;
  private out?: GainNode;
  private noise?: AudioBuffer;
  private active = false;
  private cheer?: AudioBuffer;
  private crowd?: AudioBufferSourceNode;
  on = true;

  private track: Track = "childhood";
  private finale?: Promise<AudioBuffer | undefined>;
  private recording?: AudioBufferSourceNode;
  private mix?: GainNode;
  private filter?: BiquadFilterNode;
  private pending?: AbortController;
  private waveTime = 0;
  private playingWave = false;
  private submerged = false;

  constructor() {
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
      this.noise = this.ctx.createBuffer(1, 8000, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
    this.active = true;
    this.loadTrack();
  }

  stop() {
    this.active = false;
    void this.ctx?.suspend();
  }

  score(room: RoomId | "surf") {
    const next = soundtrack[room];
    if (this.track === next && next !== "surf") return;
    this.crowd?.stop();
    this.crowd = undefined;
    this.waveTime = 0;
    this.change(next);
  }

  private change(next: Track) {
    this.pending?.abort();
    this.pending = undefined;
    this.fadeOut();
    this.track = next;
    this.submerged = false;
    if (this.active) void this.loadTrack();
  }

  private fadeOut() {
    if (!this.ctx || !this.recording || !this.mix) return;
    const now = this.ctx.currentTime;
    this.mix.gain.cancelScheduledValues(now);
    this.mix.gain.setTargetAtTime(0, now, 0.13);
    if (this.track !== "surf" || this.playingWave)
      this.recording.stop(now + 0.75);
    else this.recording.disconnect();
    this.recording = undefined;
    this.mix = undefined;
    this.filter = undefined;
    this.playingWave = false;
  }

  // Wait for the first paddle. The song runs independently of the 48s sets.
  wave(seconds: number, submerged: boolean) {
    if (this.track !== "surf") return;
    this.waveTime = seconds;
    const changed = this.submerged !== submerged;
    this.submerged = submerged;
    if (!this.ctx || !this.recording) return;
    if (!this.playingWave && seconds > 0) {
      this.recording.start(0, seconds % (this.recording.buffer?.duration || 1));
      this.playingWave = true;
    }
    const frequency = submerged ? 820 : 18000;
    if (this.filter && changed)
      this.filter.frequency.setTargetAtTime(
        frequency,
        this.ctx.currentTime,
        0.09,
      );
  }

  finishWave() {
    if (this.track === "surf") this.change("finale");
  }

  /** The smack is right on the hands. Leave room for the whoops behind it. */
  highFive() {
    const ctx = this.ctx;
    if (
      !this.active ||
      !this.on ||
      !ctx ||
      (this.track !== "surf" && this.track !== "finale")
    )
      return;
    if (!this.cheer || !this.out) {
      this.hiss(0.06, 0.26, 1900);
      return;
    }
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.cheer;
    const level = ctx.createGain();
    level.gain.value = 1.65;
    source.connect(level).connect(this.out);
    this.mix?.gain.cancelScheduledValues(now);
    this.mix?.gain.setTargetAtTime(0.93, now, 0.05);
    this.mix?.gain.setTargetAtTime(BAND_LEVEL, now + 1.24, 0.12);
    this.crowd = source;
    source.start();
  }

  private async decode(
    ctx: AudioContext,
    name: Track | "high-five",
    signal?: AbortSignal,
  ) {
    try {
      const response = await fetch(`/audio/versions/${name}.mp3`, { signal });
      if (response.ok)
        return await ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Keep effects playable offline. A later resume can retry the track.
    }
  }

  private async loadTrack() {
    const ctx = this.ctx;
    if (!ctx || this.pending || this.recording) return;
    const request = new AbortController();
    this.pending = request;
    const track = this.track;
    if (track === "surf") {
      // Finish can be pressed at any time, including before paddling.
      this.finale ??= this.decode(ctx, "finale");
      if (!this.cheer)
        void this.decode(ctx, "high-five").then((cheer) => {
          this.cheer = cheer;
        });
    }
    try {
      let buffer = track === "finale" ? await this.finale : undefined;
      if (!buffer && !request.signal.aborted)
        buffer = await this.decode(ctx, track, request.signal);
      if (!buffer || request.signal.aborted) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = track !== "finale";
      const mix = ctx.createGain();
      mix.gain.value = 0;
      mix.gain.setTargetAtTime(BAND_LEVEL, ctx.currentTime, 0.1);
      if (track === "surf") {
        this.filter = ctx.createBiquadFilter();
        this.filter.frequency.value = this.submerged ? 820 : 18000;
        this.filter.Q.value = -4;
        source.connect(this.filter).connect(mix);
      } else source.connect(mix);
      mix.connect(this.out as GainNode);
      this.mix = mix;
      this.recording = source;
      if (track === "surf") this.wave(this.waveTime, this.submerged);
      else source.start();
    } finally {
      if (this.pending === request) this.pending = undefined;
    }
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

  private envelope(peak: number, attack: number, decay: number, at: number) {
    const gain = (this.ctx as AudioContext).createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    gain.connect(this.out as GainNode);
    return gain;
  }

  private bell(freq: number, at: number) {
    if (!this.ctx || !this.on) return;
    const p = { ratio: 2, depth: 1.2, attack: 0.006, decay: 0.42, gain: 0.018 };
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const bend = this.ctx.createGain();
    carrier.frequency.value = freq;
    mod.frequency.value = freq * p.ratio;
    bend.gain.setValueAtTime(freq * p.depth, at);
    bend.gain.exponentialRampToValueAtTime(freq * 0.2, at + p.decay);
    mod.connect(bend).connect(carrier.frequency);
    carrier.connect(this.envelope(p.gain, p.attack, p.decay, at));
    const end = at + p.attack + p.decay + 0.05;
    for (const osc of [carrier, mod]) {
      osc.start(at);
      osc.stop(end);
    }
  }

  sweep(from: number, to: number, length: number, gain: number, when?: number) {
    if (!this.ctx || !this.on || this.track === "surf") return;
    const at = when ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(this.envelope(gain * 0.16, 0.004, length, at));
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
    source
      .connect(filter)
      .connect(this.envelope(gain * 0.16, 0.004, length, at));
    source.start(at);
    source.stop(at + length + 0.05);
  }

  jingle(notes: number[], gap = 0.09) {
    if (!this.ctx || !this.on) return;
    const at = this.ctx.currentTime;
    notes.forEach((n, i) => this.bell(hz(n), at + i * gap));
  }
}
