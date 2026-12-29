import loader from "../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url";
import binary from "../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url";
import type { Key } from "./game";

// Steering with one hand in front of the camera. Everything runs in the
// browser and is served from here: no picture leaves the machine. The library
// is pinned, because later versions report usage to Google.

type Point = { x: number; y: number };
export type HandState = "loading" | "looking" | "steering";

export const canSeeHands = () =>
  !!navigator.mediaDevices?.getUserMedia && "WebAssembly" in window;

/** How far from the middle the hand has to be to run, and to stop again. */
const RUN = 0.13;
const REST = 0.08;
/** How high it has to be to jump, and how low before the next one. */
const HIGH = 0.36;
const LOW = 0.44;
/** A hand that's gone for longer than this lets go of everything. */
const GRACE = 250;

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const TIPS = [8, 12, 16, 20];
const BONES = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [0, 17],
];

export function createHands(
  picture: HTMLCanvasElement,
  press: (key: Key, down: boolean) => void,
  onState: (state: HandState) => void,
) {
  const ctx = picture.getContext("2d") as CanvasRenderingContext2D;
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const down: Record<Key, boolean> = {
    left: false,
    right: false,
    up: false,
    act: false,
  };
  let stream: MediaStream | undefined;
  let tracker: import("@mediapipe/tasks-vision").HandLandmarker | undefined;
  /** Goes up with every start and stop, so a late answer knows it's late. */
  let round = 0;
  let seen = 0;
  let frame = -1;
  let fist = false;
  let pushed = 0;
  let sizes: { at: number; size: number }[] = [];
  let state: HandState | undefined;

  const tell = (next: HandState) => {
    if (next !== state) onState(next);
    state = next;
  };
  const hold = (key: Key, on: boolean) => {
    if (down[key] === on) return;
    down[key] = on;
    press(key, on);
  };
  const letGo = () => {
    for (const key of Object.keys(down) as Key[]) hold(key, false);
    fist = false;
    sizes = [];
  };

  function steer(hand: Point[], now: number) {
    // The middle of the palm, mirrored, so your right is his right.
    const palm = [0, 5, 9, 13, 17].map((i) => hand[i]);
    const x = 1 - palm.reduce((sum, { x }) => sum + x, 0) / 5;
    const y = palm.reduce((sum, { y }) => sum + y, 0) / 5;
    const off = x - 0.5;
    hold("right", off > (down.right ? REST : RUN));
    hold("left", off < -(down.left ? REST : RUN));
    hold("up", y < (down.up ? LOW : HIGH));

    // A fist: the fingertips come in closer than the knuckles in the middle.
    const curled = TIPS.filter(
      (tip) => gap(hand[tip], hand[0]) < gap(hand[tip - 2], hand[0]) * 1.05,
    ).length;
    fist = fist ? curled > 2 : curled > 3;
    // A high five: an open hand that suddenly comes a lot closer.
    const size = gap(hand[0], hand[9]);
    sizes = sizes.filter(({ at }) => now - at < 300);
    const before = Math.min(...sizes.map((s) => s.size), size);
    sizes.push({ at: now, size });
    if (!fist && size > before * 1.3 && now - pushed > 600) pushed = now;
    hold("act", fist || now - pushed < 120);
  }

  function paint(hand: Point[] | undefined) {
    const { width: w, height: h } = picture;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
    ctx.fillStyle = "rgba(28, 15, 90, 0.55)";
    ctx.fillRect(0, 0, w, h);
    // Where his keys are. The one you're holding lights up.
    const zone = (on: boolean, ...area: [number, number, number, number]) => {
      ctx.fillStyle = on ? "rgba(255, 210, 63, 0.5)" : "rgba(255,255,255,0.09)";
      ctx.fillRect(...area);
    };
    const side = Math.round((0.5 - RUN) * w);
    const top = Math.round(HIGH * h);
    zone(down.left, 0, top + 1, side, h);
    zone(down.right, w - side, top + 1, side, h);
    zone(down.up, 0, 0, w, top);
    if (!hand) return;
    ctx.fillStyle = down.act ? "#ff4f7b" : "#fff6e0";
    for (const bone of BONES)
      for (let i = 1; i < bone.length; i++) {
        const [a, b] = [hand[bone[i - 1]], hand[bone[i]]];
        const steps = Math.ceil(Math.max(1, gap(a, b) * w));
        for (let j = 0; j <= steps; j++)
          ctx.fillRect(
            Math.round((1 - a.x - ((b.x - a.x) * j) / steps) * w) - 1,
            Math.round((a.y + ((b.y - a.y) * j) / steps) * h) - 1,
            2,
            2,
          );
      }
  }

  function look(mine: number) {
    if (mine !== round || !tracker) return;
    if (video.currentTime !== frame && video.readyState > 1) {
      frame = video.currentTime;
      const now = performance.now();
      const hand = tracker.detectForVideo(video, now).landmarks[0];
      if (hand) {
        seen = now;
        steer(hand, now);
        tell("steering");
      } else if (now - seen > GRACE) {
        letGo();
        tell("looking");
      }
      paint(hand);
    }
    requestAnimationFrame(() => look(mine));
  }

  function stop() {
    round++;
    for (const track of stream?.getTracks() ?? []) track.stop();
    stream = undefined;
    video.srcObject = null;
    state = undefined;
    letGo();
  }

  return {
    stop,
    /** False if there's no camera, or no permission to use it. */
    async start() {
      stop();
      const mine = round;
      tell("loading");
      try {
        const asked = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
        });
        if (mine !== round) {
          for (const track of asked.getTracks()) track.stop();
          return true;
        }
        stream = asked;
        // Unplugged, or permission taken back.
        asked.getVideoTracks()[0].addEventListener("ended", letGo);
        video.srcObject = asked;
        await video.play();
        if (!tracker) {
          const { HandLandmarker } = await import("@mediapipe/tasks-vision");
          tracker = await HandLandmarker.createFromOptions(
            { wasmLoaderPath: loader, wasmBinaryPath: binary },
            {
              baseOptions: {
                modelAssetPath: "/models/hand_landmarker.task",
                delegate: "GPU",
              },
              runningMode: "VIDEO",
              numHands: 1,
            },
          );
        }
        if (mine !== round) return true;
        seen = 0;
        look(mine);
        return true;
      } catch {
        if (mine === round) stop();
        return false;
      }
    },
  };
}
