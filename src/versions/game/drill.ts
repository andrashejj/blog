import type { Synth } from "../synth";
import * as pose from "./figure";
import type { Key, Move } from "./game";
import type { HandState } from "./hands";
import { rect } from "./pixels";

// The warm-up before you play with your hands. Each move once, in the order you
// need them, with a small me next to your picture who does what you do.

type Try = "left" | "right" | "five" | "punch" | "jump";
const STEPS: { move: Try; say: string; done: string }[] = [
  {
    move: "left",
    say: "One hand steers. Move it to the left, and I go left.",
    done: "That's it.",
  },
  { move: "right", say: "Now over to the right.", done: "Got it." },
  {
    move: "five",
    say: "Open hand, and push it towards the camera. High five!",
    done: "High five!",
  },
  {
    move: "punch",
    say: "Now close it to a fist and punch at the camera.",
    done: "Ouch. Good one.",
  },
  {
    move: "jump",
    say: "Both hands up in the air, and I jump.",
    done: "You're ready. Here we go.",
  },
];
/** Time to see that it worked before the next one. */
const PAUSE = 900;

export function createDrill({
  box,
  camera,
  synth,
  done,
}: {
  box: HTMLElement;
  /** The small picture in the corner, which this one shows larger. */
  camera: HTMLCanvasElement;
  synth: Synth;
  done: () => void;
}) {
  const $ = <T extends HTMLElement>(name: string) =>
    box.querySelector(`[data-drill-${name}]`) as T;
  const big = $<HTMLCanvasElement>("cam").getContext(
    "2d",
  ) as CanvasRenderingContext2D;
  const small = $<HTMLCanvasElement>("me").getContext(
    "2d",
  ) as CanvasRenderingContext2D;
  const list = [...$("steps").children];
  let at = 0;
  let running = false;
  let busy = false;
  let timer = 0;
  let seen: HandState = "loading";
  let way = 0;
  let x = 48;
  let dir: 1 | -1 = 1;
  let act: { kind: Move | "jump"; from: number } | undefined;

  const say = (line: string) => {
    $("say").textContent = line;
  };
  const show = () => {
    list.forEach((item, i) => {
      item.classList.toggle("done", i < at);
      item.classList.toggle("now", i === at);
    });
    if (seen === "loading") say("Starting the camera…");
    else if (seen === "looking") say("Show me your hand, about an arm away.");
    else if (STEPS[at]) say(STEPS[at].say);
  };

  function tried(what: Try) {
    if (!running || busy) return;
    const step = STEPS[at];
    if (step?.move !== what) {
      // The two that are easy to mix up.
      if (step?.move === "punch" && what === "five")
        say("That was a high five. Close your hand first.");
      if (step?.move === "five" && what === "punch")
        say("That was a punch. Open your hand first.");
      return;
    }
    at++;
    busy = true;
    show();
    say(step.done);
    synth.start();
    synth.jingle([69 + at * 2, 76 + at * 2], 0.06);
    timer = window.setTimeout(
      () => {
        busy = false;
        if (at === STEPS.length) done();
        else show();
      },
      at === STEPS.length ? PAUSE * 1.6 : PAUSE,
    );
  }

  function draw(now: number) {
    if (!running) return;
    big.imageSmoothingEnabled = false;
    big.drawImage(camera, 0, 0, 192, 144);
    const t = now / 1000;
    x = Math.max(26, Math.min(70, x + way * 1.1));
    if (way) dir = way > 0 ? 1 : -1;
    const age = act ? t - act.from : 9;
    rect(small, "#2a1a6e", 0, 0, 96, 72);
    rect(small, "#5b3a9c", 0, 40, 96, 22);
    rect(small, "#ffd23f", 0, 62, 96, 1);
    rect(small, "#6b4a2f", 0, 63, 96, 9);
    const hop = act?.kind === "jump" && age < 0.6 ? age / 0.6 : 0;
    const base = way ? pose.run(t * 1.9) : pose.idle(t);
    const stance = hop
      ? pose.leap
      : age < 0.4 && act?.kind === "punch"
        ? pose.lunge
        : age < 0.5 && act?.kind === "five"
          ? pose.five(base)
          : base;
    const y = 62 - Math.round(Math.sin(hop * Math.PI) * 16);
    pose.figure(small, pose.andras, stance, Math.round(x), y, dir);
    requestAnimationFrame(draw);
  }

  const drill = {
    start() {
      at = 0;
      busy = false;
      seen = "loading";
      way = 0;
      x = 48;
      act = undefined;
      box.hidden = false;
      show();
      $("skip").focus({ preventScroll: true });
      if (running) return;
      running = true;
      requestAnimationFrame(draw);
    },
    stop() {
      running = false;
      clearTimeout(timer);
      box.hidden = true;
    },
    finish() {
      if (running) done();
    },
    see(state: HandState) {
      seen = state;
      if (running && !busy) show();
    },
    press(key: Key, down: boolean) {
      if (key === "left" || key === "right") {
        const side = key === "left" ? -1 : 1;
        if (down) {
          way = side;
          tried(key);
        } else if (way === side) way = 0;
      } else if (key === "up" && down) {
        act = { kind: "jump", from: performance.now() / 1000 };
        tried("jump");
      }
    },
    move(kind: Move) {
      act = { kind, from: performance.now() / 1000 };
      tried(kind);
    },
  };
  return drill;
}
