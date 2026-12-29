type Row = { name: string; score: number };

const MINE = "andras-game-scores";
const NAME = "andras-game-name";
const SHOWN = 10;

const read = <T>(key: string, or: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return or;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

/** The table at the end. Everybody's scores if the server has them, or only
 *  the ones from this browser if it doesn't. */
export function createScoreboard(box: HTMLElement) {
  const $ = <T extends HTMLElement>(name: string) =>
    box.querySelector(`[data-score-${name}]`) as T;
  const form = $<HTMLFormElement>("form");
  const field = $<HTMLInputElement>("name");
  const button = form.querySelector("button") as HTMLButtonElement;
  let score = 0;
  /** Goes up with every game, so a late answer knows it's late. */
  let round = 0;

  const note = (line: string) => {
    $("note").textContent = line;
  };

  function show(rows: Row[], mine = -1) {
    const table = $("table");
    table.replaceChildren(
      ...rows.slice(0, SHOWN).map((row, i) => {
        const item = document.createElement("li");
        item.classList.toggle("mine", i === mine);
        for (const text of [
          String(i + 1),
          row.name,
          row.score.toLocaleString("en"),
        ]) {
          const cell = document.createElement("span");
          cell.textContent = text;
          item.append(cell);
        }
        return item;
      }),
    );
    $("empty").hidden = rows.length > 0;
  }

  async function ask(name?: string) {
    const answer = await fetch("/api/scores", {
      ...(name && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, score }),
      }),
      signal: AbortSignal.timeout(8000),
    });
    const body = (await answer.json()) as {
      scores?: Row[];
      rank?: number;
      error?: string;
    };
    return { status: answer.status, ...body };
  }

  function keep(name: string) {
    const row = { name: name.toUpperCase(), score };
    const rows = [...read<Row[]>(MINE, []), row]
      .sort((a, b) => b.score - a.score)
      .slice(0, SHOWN);
    write(MINE, rows);
    show(rows, rows.indexOf(row));
    note("Saved in this browser. The shared table isn't available right now.");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = field.value.trim();
    if (!name) {
      note("A name first.");
      field.focus();
      return;
    }
    const mine = round;
    button.disabled = true;
    note("Saving…");
    try {
      const { status, scores, rank = 0, error } = await ask(name);
      if (mine !== round) return;
      if (error === "name" || error === "limit") {
        note(
          error === "name"
            ? "Letters and numbers only, and keep it friendly."
            : "That's a lot of scores. Try again in an hour.",
        );
        button.disabled = false;
        return;
      }
      if (status !== 200 || !scores) throw new Error(error);
      show(scores, rank - 1);
      note(
        rank === 1
          ? "The best score so far!"
          : rank <= SHOWN
            ? `You're number ${rank}.`
            : `You're number ${rank}. The top ${SHOWN} is up there.`,
      );
    } catch {
      if (mine !== round) return;
      keep(name);
    }
    write(NAME, name);
    form.hidden = true;
  });

  return {
    /** `counts` is whether it can go on the table. */
    async open(points: number, counts = true) {
      score = points;
      const mine = ++round;
      $("points").textContent = points.toLocaleString("en");
      form.hidden = !counts;
      button.disabled = false;
      field.value = read(NAME, "");
      note(
        counts
          ? "Everybody can see the name you put in."
          : "Start from chapter 1 to get on the table.",
      );
      show(read<Row[]>(MINE, []));
      try {
        const { scores } = await ask();
        // Not if you were quicker than the answer.
        if (scores && mine === round && !(counts && form.hidden)) show(scores);
      } catch {}
    },
  };
}
