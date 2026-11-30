export const PUZZLE_COUNT = 30;
export const LAUNCH_DATE = "2026-11-29";
export const ROUNDS = 3;

const DAY_MS = 86_400_000;
const launch = Date.parse(`${LAUNCH_DATE}T00:00:00Z`);
const pacific = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});
const displayDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
});

export function puzzleId(number) {
  return String(number).padStart(3, "0");
}

export function dateLabel(isoDate) {
  return displayDate.format(new Date(`${isoDate}T00:00:00Z`));
}

export function unlockLabel(number) {
  return displayDate.format(new Date(launch + (number - 1) * DAY_MS));
}

export function dailySchedule(now = new Date()) {
  const parts = Object.fromEntries(pacific.formatToParts(now).map(({ type, value }) => [type, value]));
  const calendarDate = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const day = (calendarDate - launch) / DAY_MS + 1;
  return { day, released: Math.min(PUZZLE_COUNT, Math.max(0, day)), finished: day > PUZZLE_COUNT };
}

export function requestedPuzzle(url) {
  const value = url.searchParams.get("p");
  if (!/^\d{1,3}$/.test(value ?? "")) return null;
  const id = Number(value);
  return id >= 1 && id <= PUZZLE_COUNT ? id : null;
}

export function puzzleLink(number, baseUrl = location.href) {
  const url = new URL("./", baseUrl);
  url.searchParams.set("p", puzzleId(number));
  return url;
}

function storageKey(id) {
  return `pixel-detective:v1:${id}`;
}

export function restoredState(id, storage) {
  try {
    const data = JSON.parse(storage.getItem(storageKey(id)));
    if (Array.isArray(data?.guesses) && data.guesses.length <= ROUNDS
        && data.guesses.every((guess) => guess === "A" || guess === "B")
        && Number.isInteger(data.index) && data.index >= 0 && data.index < ROUNDS
        && (data.index === data.guesses.length || data.index === data.guesses.length - 1)) {
      return { index: data.index, guesses: data.guesses, complete: data.complete === true && data.guesses.length === ROUNDS };
    }
  } catch {
    // Play can continue when the browser blocks storage or saved data is invalid.
  }
  return { index: 0, guesses: [], complete: false };
}

export function saveState(id, state, storage) {
  try {
    storage.setItem(storageKey(id), JSON.stringify(state));
  } catch {
    // The open tab still holds the current game.
  }
}

export function results(puzzle, guesses) {
  const marks = guesses.map((guess, index) => guess === puzzle.rounds[index].answer);
  return { marks, score: marks.filter(Boolean).length };
}

export function shareResult(puzzle, guesses, baseUrl = location.href) {
  const { marks, score } = results(puzzle, guesses);
  const trail = marks.map((mark) => mark ? "🌱" : "🪨").join(" ");
  const url = puzzleLink(Number(puzzle.id), baseUrl).href;
  return [`🛰️ Pixel Detective Daily #${puzzle.id}`, `${trail} · ${score}/${ROUNDS}`, "🔎 Play the same puzzle", url].join("\n");
}
