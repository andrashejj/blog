import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const vitePath = require.resolve("vite", {
  paths: [dirname(require.resolve("astro/package.json"))],
});
const { createServer } = await import(vitePath);
// No project config, credentials or live storage are loaded by this suite.
const server = await createServer({
  configFile: false,
  envDir: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: "custom",
});
const load = (name) => server.ssrLoadModule(`/src/versions/game/${name}.ts`);
const { gestures } = await load("gestures");
const { createSurf } = await load("surf");
const { createRide } = await load("ride");
const { createGame } = await load("game");
const { ROOMS } = await load("chapters");
const { FIVES, SHORE, WIDTHS } = await load("meets");
const { islanders, duckies, mark, bron } = await load("figure");
const { createPidgy } = await load("pets");
const { Synth } = await load("../synth");
await server.close();

// Run the actual fixed-step physics without a browser or speakers.
const noop = () => {};
const synth = {
  jingle: noop,
  highFive: noop,
  sweep: noop,
  hiss: noop,
  wave: noop,
  finishWave: noop,
  score: noop,
};
const canvas = () => ({
  style: {},
  getContext: () =>
    new Proxy(
      {
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      },
      { get: (target, name) => target[name] ?? noop },
    ),
});
globalThis.document = { createElement: canvas };
const tick = 1 / 60;

test("drag, reverse, jump, second finger tap and cancellation", () => {
  const keys = new Set();
  let taps = 0;
  const g = gestures(
    (key, down) => (down ? keys.add(key) : keys.delete(key)),
    () => taps++,
  );
  const at = (x, y, id = 1) => ({ pointerId: id, clientX: x, clientY: y });
  g.start(at(50, 200));
  g.move(at(250, 198));
  assert.deepEqual([...keys], ["right"]);
  g.start(at(5, 70, 2));
  g.end(at(6, 71, 2));
  assert.equal(taps, 1);
  g.move(at(250, 150));
  assert.deepEqual([...keys], ["right", "up"]);
  g.move(at(200, 190));
  assert.deepEqual([...keys], ["left"]);
  g.end(at(0, 0), true);
  assert.equal(keys.size, 0);
  assert.equal(taps, 1);
  g.start(at(30, 30));
  g.move(at(2, 2));
  g.reset();
  g.end(at(0, 0));
  assert.equal(keys.size, 0);
  assert.equal(taps, 1);
});

test("each chapter starts at phone and desktop width, with fresh input", () => {
  let frame;
  globalThis.requestAnimationFrame = (fn) => {
    frame = fn;
  };
  const game = createGame({
    canvas: canvas(),
    synth,
    say: noop,
    button: () => "TAP",
    onRoom: noop,
    onWin: noop,
  });
  for (const view of [112, 384]) {
    game.resize(view);
    for (const { id } of ROOMS) {
      game.jump(id);
      game.resume();
      frame(performance.now() + 40);
      assert.equal(game.state.at, id);
      game.press("right", true);
      game.pause();
    }
    game.jump("surf");
    game.resume();
    frame(performance.now() + 40);
    assert.equal(game.state.surf.waiting, true);
    game.press("up", true);
    game.press("up", false);
    frame(performance.now() + 90);
    assert.equal(game.state.surf.waiting, false);
    game.pause();
  }
});

test("the wave waits for input, all three goals can be linked in a single ride, and replay resets", () => {
  const wave = createSurf(synth, noop);
  wave.begin();
  const idle = { up: false, left: false, right: false };
  for (let i = 0; i < 600; i++) wave.step(tick, idle);
  assert.equal(wave.state.t, 0);
  let done = false;
  for (let frame = 0; frame < 3000 && !done; frame++) {
    const { x, t, mode, tube, completed } = wave.state;
    const turn = t > 2.5 && t < 3.1;
    const barrel = t > 20 && t < 23 && !(completed & 2);
    const launch = t > 33 && t < 36 && mode === "ride" && !(completed & 4);
    done = wave.step(tick, {
      left: turn || (barrel && x > 137),
      right: mode === "ride" && !turn && (barrel ? tube > 0.62 : x < 244),
      up: frame === 0 || frame === 70 || launch,
    });
  }
  assert.equal(done, false);
  assert.equal(wave.state.set, 2);
  assert.equal(wave.state.completed, 7);
  wave.finish();
  assert.ok(wave.state.finishing);
  for (let frame = 0; frame < 360 && !done; frame++)
    done = wave.step(tick, idle);
  assert.equal(done, true);
  assert.equal(wave.state.falls, 0);
  wave.begin();
  assert.equal(wave.state.score, 0);
  assert.equal(wave.state.completed, 0);
  assert.equal(wave.state.waiting, true);
});

test("riding into water costs a clean streak, a held jump clears it", () => {
  for (const jump of [false, true]) {
    const ride = createRide(synth, noop);
    ride.begin();
    let splashed = false;
    for (let i = 0; i < 3600; i++) {
      const { x, speed, next } = ride.state;
      const water = next?.kind === "water";
      const up =
        next && (!water || jump) && next.x - x < speed * (water ? 0.53 : 0.38);
      if (ride.step(tick, { up, left: false, right: false, act: false })) break;
      if (ride.state.note === "SPLASH!") splashed = true;
    }
    assert.ok(ride.state.over > 0);
    assert.equal(splashed, !jump);
  }
});

test("the first parcel attracts nearby coins once and the moving crab launches a rooftop shortcut", () => {
  let frame;
  globalThis.requestAnimationFrame = (fn) => {
    frame = fn;
  };
  const game = createGame({
    canvas: canvas(),
    synth,
    say: noop,
    button: () => "TAP",
    onRoom: noop,
    onWin: noop,
  });
  game.begin();
  game.resume();
  let time = performance.now();
  function run(frames) {
    for (let i = 0; i < frames; i++) {
      time += 1000 / 60;
      frame(time);
    }
  }
  function jump() {
    game.press("up", true);
    game.press("up", false);
  }
  run(2);
  game.warp("budapest", 111 / 32);
  jump();
  run(40);
  assert.equal(game.state.magnet, true);
  game.press("right", true);
  run(18);
  assert.ok(game.state.coins > 0);
  assert.ok(game.state.x < 155);
  jump();
  run(81);
  assert.equal(game.state.y, 58);
  assert.ok(game.state.x >= 256);
  game.press("right", false);
  game.warp("budapest", 111 / 32);
  run(360);
  assert.equal(game.state.magnet, false);
  jump();
  run(40);
  assert.equal(game.state.magnet, false);
  game.begin();
  assert.equal(game.state.coins, 0);
  game.pause();
});

test("the soundtrack follows rooms, waits for a paddle and plays the ending once", async (t) => {
  const starts = [];
  const stops = [];
  const levels = [];
  const node = () => ({ connect: (target) => target, disconnect: noop });
  const param = () => ({
    value: 0,
    setTargetAtTime: noop,
    cancelScheduledValues: noop,
  });
  const ctx = {
    currentTime: 10,
    sampleRate: 48000,
    resume: () => levels.push("on"),
    suspend: () => levels.push("off"),
    createGain: () => ({ ...node(), gain: param() }),
    createDynamicsCompressor: node,
    createBuffer: () => ({ getChannelData: () => [] }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: param() }),
    decodeAudioData: async (url) => ({ url, duration: 105.6 }),
    createBufferSource: () => ({
      ...node(),
      loop: false,
      start(_at, offset = 0) {
        starts.push([this.buffer.url, this.loop, offset]);
      },
      stop() {
        stops.push(this.buffer.url);
      },
    }),
  };
  t.mock.method(globalThis, "fetch", async (url) => ({
    ok: true,
    arrayBuffer: async () => url,
  }));
  const previous = globalThis.AudioContext;
  globalThis.AudioContext = class {
    constructor() {
      Object.assign(this, ctx);
    }
  };
  t.after(() => {
    globalThis.AudioContext = previous;
  });
  const music = new Synth();
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  music.start();
  await flush();
  music.stop();
  music.start();
  assert.deepEqual(levels, ["on", "off", "on"]);
  const path = (title) => `/audio/versions/${title}.mp3`;
  for (const room of ROOMS) {
    music.score(room.id);
    await flush();
  }
  const land = ["childhood", "dori", "bank", "work", "ride", "beach"];
  assert.deepEqual(
    starts,
    land.map((song) => [path(song), true, 0]),
  );
  music.score("surf");
  await flush();
  assert.equal(starts.length, land.length);
  assert.deepEqual(stops, land.map(path));
  music.wave(0.1, false);
  music.wave(1, true);
  music.wave(48.01, false);
  music.wave(96.01, false);
  assert.equal(starts.length, land.length + 1);
  assert.deepEqual(starts.at(-1), [path("surf"), true, 0.1]);
  music.finishWave();
  music.finishWave();
  await flush();
  assert.deepEqual(starts.at(-1), [path("finale"), false, 0]);
  assert.equal(stops.at(-1), path("surf"));
  music.score("surf");
  music.wave(0.3, false);
  await flush();
  assert.deepEqual(starts.at(-1), [path("surf"), true, 0.3]);
  // Finish before the network response. A late wave must not play over the finale.
  music.score("surf");
  music.finishWave();
  await flush();
  assert.deepEqual(starts.slice(land.length + 3), [[path("finale"), false, 0]]);
  music.score("hungary");
  await flush();
  assert.deepEqual(starts.at(-1), [path("dori"), true, 0]);
});

test("the eight Sunset Duckies can all be greeted before the family, and Mark stays ashore", () => {
  const roster = FIVES.filter((f) => f.room === "tamarin");
  assert.deepEqual(roster.map((f) => f.name).sort(), [
    "Arjon",
    "Bron",
    "Femke",
    "Mark",
    "Mats",
    "Maud",
    "Robyn",
    "Taylor",
  ]);
  assert.ok(roster.every((f) => f.x + 18 < SHORE));
  assert.ok(WIDTHS.tamarin * 32 > SHORE + 90);
  assert.equal(duckies.flat().includes(mark), false);
  assert.equal(duckies.flat().length, 7);
  for (const { name, look } of islanders) {
    if (["MATS", "MAUD", "ROBYN", "TAYLOR"].includes(name)) {
      assert.ok(look.scale < 0.75);
      assert.equal(!!look.long, name !== "MATS");
    }
  }
});

test("Pidgy comes home to Bron between visits, and leaves a head that goes away", () => {
  const ctx = canvas().getContext();
  const all = islanders.map(({ look }, i) => ({ look, x: i * 34, y: 80 }));
  const pidgy = createPidgy();
  const stops = [];
  let t = 0;
  const fly = (heads, seconds) => {
    for (const end = t + seconds; t < end; t += tick) {
      pidgy.draw(ctx, heads, t);
      if (pidgy.host && pidgy.host !== stops.at(-1)) stops.push(pidgy.host);
    }
  };
  fly(all, 40);
  assert.ok(stops.length > 6);
  stops.forEach((look, i) => assert.equal(look === bron, i % 2 === 0));
  assert.ok(new Set(stops).size > 3);
  fly(
    all.filter(({ look }) => look !== bron),
    6,
  );
  assert.notEqual(pidgy.host, bron);
  fly([all.at(-1)], 4);
  assert.equal(pidgy.host, mark.look);
});

test("touch switches to Lara and her high-five starts a five-second party with double trick points", () => {
  let cheers = 0;
  const wave = createSurf({ ...synth, highFive: () => cheers++ }, noop);
  wave.begin();
  const ride = (frames, left = false) => {
    for (let i = 0; i < frames; i++)
      wave.step(tick, { left, right: !left, up: false });
  };
  ride(155);
  const tap = (name) => {
    const point = wave.state.boards.find((b) => b.name === name);
    const target = wave.other(point.x, point.y);
    assert.ok(target);
    wave.interact(target);
  };
  tap("Lara");
  assert.equal(wave.state.name, "Lara");
  ride(140);
  assert.equal(wave.state.canFive, true);
  const { hand } = wave.state;
  wave.interact(wave.other(hand.x, hand.y));
  wave.interact();
  assert.equal(wave.state.name, "Lara");
  assert.equal(wave.state.highFives, 1);
  assert.equal(cheers, 1);
  assert.equal(wave.state.party, true);
  ride(38, true);
  ride(2);
  assert.match(wave.state.note, /CUTBACK \+2400/);
  ride(262);
  assert.equal(wave.state.party, false);
  wave.begin();
  assert.equal(wave.state.highFives, 0);
  assert.equal(wave.state.name, "Coach");
});

const partners = [
  "Noah",
  "Mats",
  "Maud",
  "Lara",
  "Arjon",
  "Femke",
  "Noah",
  "Taylor",
  "Robyn",
  "Lara",
  "Bron",
];

for (const input of ["keyboard", "tap"]) {
  test(`${input} high-fives reach all seven Duckies plus Noah and Lara, once per turn`, () => {
    const messages = [];
    let cheers = 0;
    const wave = createSurf({ ...synth, highFive: () => cheers++ }, (msg) =>
      messages.push(msg),
    );
    wave.begin();
    const met = [];
    for (let frame = 0; frame < 46 * 60; frame++) {
      wave.step(tick, { left: false, right: true, up: false });
      const { partner, canFive, hand, guests, score } = wave.state;
      if (!canFive) continue;
      met.push(partner);
      if (!["Noah", "Lara"].includes(partner)) {
        const guest = guests.find((g) => g.name === partner.toUpperCase());
        assert.equal(guest?.mode, "ride");
      }
      assert.ok(hand);
      const target = wave.other(hand.x, hand.y);
      assert.equal(target, "five");
      wave.interact(input === "tap" ? target : undefined);
      wave.interact(target);
      assert.equal(wave.state.name, "Coach");
      assert.equal(wave.state.score, score + 500);
      assert.equal(wave.state.highFives, met.length);
      assert.equal(wave.state.canFive, false);
      assert.equal(wave.state.party, true);
      assert.equal(
        messages.at(-1),
        `Party wave with ${partner}! Double points for tricks.`,
      );
    }
    assert.deepEqual(met, partners);
    assert.equal(cheers, partners.length);
    wave.begin();
    assert.equal(wave.state.highFives, 0);
    assert.equal(wave.state.hand, undefined);
  });
}

test("Lara can take over Mats’s board even while he offers a high-five", () => {
  const wave = createSurf(synth, noop);
  wave.begin();
  const ride = (frames) => {
    for (let i = 0; i < frames; i++)
      wave.step(tick, { left: false, right: true, up: false });
  };
  ride(155);
  const lara = wave.state.boards.find((b) => b.name === "Lara");
  wave.interact(wave.other(lara.x, lara.y));
  ride(265);
  const { name, partner, hand, y, x } = wave.state;
  assert.equal(name, "Lara");
  assert.equal(partner, "Mats");
  assert.ok(hand);
  const tap = wave.other(x + Math.sign(hand.x - x) * 21, y);
  assert.equal(tap.rider.name, "Mats");
  wave.interact(tap);
  assert.equal(wave.state.highFives, 0);
  assert.equal(wave.state.name, "Mats");
  ride(300);
  assert.equal(wave.state.name, "Mats");
  assert.equal(wave.state.falls, 0);
  assert.equal(
    wave.state.guests.some((g) => g.name === "MATS"),
    false,
  );
});

test("missing every high-five still gives each Duckie a long ride, a fall and a slow handover", () => {
  let caption = "";
  const wave = createSurf(synth, (text) => {
    caption = text;
  });
  wave.begin();
  const lanes = [[], []];
  for (let frame = 0; frame < 46 * 60; frame++) {
    wave.step(tick, { left: false, right: true, up: false });
    const { guests, canFive } = wave.state;
    assert.equal(caption.includes("Space to high-five."), canFive);
    assert.equal(guests.length, 2);
    assert.ok(guests.some((g) => g.mode !== "wipeout"));
    for (const [lane, { name, mode }] of guests.entries()) {
      const history = lanes[lane];
      const last = history.at(-1);
      if (last?.name === name && last.mode === mode) last.frames++;
      else history.push({ name, mode, frames: 1 });
    }
  }
  for (const [lane, names] of [
    ["MATS", "ARJON", "TAYLOR", "BRON"],
    ["MAUD", "FEMKE", "ROBYN"],
  ].entries()) {
    const history = lanes[lane];
    assert.deepEqual(
      history.map(({ name, mode }) => [name, mode]),
      names.flatMap((name, i) => {
        const modes = ["paddle", "stand", "ride"];
        if (i < names.length - 1) modes.push("wipeout");
        return modes.map((mode) => [name, mode]);
      }),
    );
    for (const [i, { mode, frames }] of history.entries()) {
      if (mode === "paddle" && i > 0) assert.ok(frames >= 3 * 60);
      if (mode === "ride") assert.ok(frames >= 6 * 60);
      if (mode === "wipeout") assert.ok(frames >= 1.5 * 60);
    }
  }
  assert.equal(wave.state.highFives, 0);
});

test("every standing Duckie can lead, carve and keep riding across sets without a double", () => {
  const keys = { right: true, left: false, up: false };
  for (const [name, seconds] of Object.entries({
    Mats: 3.4,
    Maud: 5,
    Arjon: 17,
    Femke: 21,
    Taylor: 29,
    Robyn: 33,
    Bron: 41,
  })) {
    const wave = createSurf(synth, noop);
    wave.begin();
    for (let i = 0; i < seconds * 60; i++) wave.step(tick, keys);
    const board = wave.state.boards.find((b) => b.name === name);
    assert.ok(board, name);
    const target = wave.other(board.x, board.y);
    assert.equal(target?.rider?.name, name);
    wave.interact(target);
    assert.equal(wave.state.name, name);
    assert.equal(wave.state.who, "duckie");
    assert.ok(Math.abs(wave.state.x - board.x) < 1);
    for (let i = 0; i < 75; i++) wave.step(tick, keys);
    for (let i = 0; i < 38; i++)
      wave.step(tick, { left: true, right: false, up: false });
    wave.step(tick, keys);
    assert.match(wave.state.note, /CUTBACK/, name);
    for (let i = 0; i < 48 * 60; i++) {
      assert.equal(wave.step(tick, keys), false);
      if (i % 15) continue;
      const state = wave.state;
      assert.equal(state.name, name);
      assert.equal(state.boards.filter((b) => b.name === name).length, 1);
      assert.ok(!state.guests.some((g) => g.name === name.toUpperCase()));
      if (state.canFive) assert.notEqual(state.partner, name);
    }
    wave.begin();
    assert.equal(wave.state.name, "Coach");
    assert.equal(wave.state.set, 1);
  }
});

test("repeated sets keep the crew rotating and the score growing until Finish", () => {
  const wave = createSurf(synth, noop);
  wave.begin();
  const keys = { right: true, left: false, up: false };
  const met = [];
  for (let i = 0; i < 48 * 60 * 4; i++) {
    assert.equal(wave.step(tick, keys), false);
    const { canFive, partner, guests } = wave.state;
    assert.equal(guests.length, 2, JSON.stringify([wave.state.t, guests]));
    if (canFive) {
      met.push(partner);
      wave.interact();
    }
  }
  assert.deepEqual(met, Array(4).fill(partners).flat());
  const { score, best } = wave.state;
  assert.ok(score > 3 * best && best > 0);
  wave.finish();
  for (let i = 0; i < 270; i++) {
    wave.finish();
    assert.equal(wave.step(tick, keys), false);
  }
  assert.equal(wave.state.score, score);
  let done = false;
  for (let i = 0; i < 100 && !done; i++) done = wave.step(tick, keys);
  assert.ok(done);
});
