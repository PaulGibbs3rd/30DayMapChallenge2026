import {
  PUZZLE_COUNT, ROUNDS, dailySchedule, dateLabel, puzzleId, puzzleLink,
  requestedPuzzle, restoredState, results, saveState, shareResult, unlockLabel,
} from "./game.js";
import { createSurface, loadImage } from "./map.js";

const element = (id) => document.getElementById(id);
const choices = [...document.querySelectorAll("[data-patch]")];
const bands = { natural: element("natural-mode"), infrared: element("infrared-mode") };
const archive = element("archive");
const requested = requestedPuzzle(new URL(location.href));
const roundPanel = element("round-panel");
const resultPanel = element("result-panel");
const emptyPanel = element("empty-panel");
const action = element("round-action");
const surface = createSurface({
  stage: element("map-stage"), raster: element("raster"), canvas: element("outlines"),
  sdkContainer: element("map-sdk"), message: element("map-message"), onPatch: choose,
});

let storage;
try { storage = window.localStorage; } catch { /* Session play still works. */ }

let puzzle;
let state;
let screen = "loading";
let activeNumber = null;
let openRound = 0;
let selected = null;
let currentBand = "natural";
let schedule;
let imageReady = false;
let renderVersion = 0;
let retry;
const imagePairs = new Map();

function busy(value) {
  element("game").setAttribute("aria-busy", String(value));
}

function showPanel(panel) {
  for (const item of [roundPanel, resultPanel, emptyPanel]) item.hidden = item !== panel;
}

function empty(title, copy, options = {}) {
  screen = "empty";
  imageReady = false;
  busy(false);
  showPanel(emptyPanel);
  element("empty-heading").textContent = title;
  element("empty-copy").textContent = copy;
  element("retry").hidden = !options.retry;
  element("empty-today").hidden = !options.today;
  element("image-caption").textContent = "";
  retry = options.retry;
  surface.clear(options.mapMessage ?? title);
  refreshButtons();
}

function imagesFor(index) {
  if (imagePairs.has(index)) return imagePairs.get(index);
  const round = puzzle.rounds[index];
  const pending = Promise.all([loadImage(round.natural), loadImage(round.infrared)])
    .then(([natural, infrared]) => ({ natural, infrared }));
  imagePairs.set(index, pending);
  pending.catch(() => {
    if (imagePairs.get(index) === pending) imagePairs.delete(index);
  });
  return pending;
}

function lockedGuess() {
  return state?.guesses[openRound];
}

function refreshButtons() {
  const visible = imageReady && (screen === "round" || screen === "replay" || screen === "result");
  const locked = Boolean(lockedGuess());
  for (const [band, button] of Object.entries(bands)) {
    button.disabled = !visible || !locked;
    button.setAttribute("aria-pressed", String(currentBand === band));
  }
  for (const button of choices) {
    const label = button.dataset.patch;
    button.disabled = !visible || locked || screen !== "round";
    button.setAttribute("aria-pressed", String(selected === label));
    if (locked && label === puzzle.rounds[openRound].answer) button.dataset.result = "correct";
    else if (locked && label === selected) button.dataset.result = "miss";
    else delete button.dataset.result;
  }
  action.disabled = !visible || (!locked && !selected);
  action.textContent = screen === "replay" ? "Back to score"
    : !locked ? "Lock in guess"
    : openRound === ROUNDS - 1 ? "See my score" : "Next round";
}

function setBand(band) {
  currentBand = band;
  element("image-caption").textContent = band === "natural" ? "Natural color" : "Color infrared";
  element("map-stage").setAttribute("aria-label", `${element("image-caption").textContent} satellite image with patches A and B`);
  surface.update({ selected, locked: Boolean(lockedGuess()), band });
  refreshButtons();
}

function choose(label) {
  if (screen !== "round" || !imageReady || lockedGuess()) return;
  selected = label;
  setBand(currentBand);
}

function renderMarks(target, marks, current = -1) {
  const items = Array.from({ length: ROUNDS }, (_, index) => {
    const item = document.createElement("span");
    if (index < marks.length) {
      item.className = marks[index] ? "correct" : "miss";
      item.textContent = marks[index] ? "✓" : "×";
    }
    if (index === current) item.classList.add("current");
    item.setAttribute("aria-hidden", "true");
    return item;
  });
  target.setAttribute("aria-label", Array.from({ length: ROUNDS }, (_, index) =>
    `Round ${index + 1} ${index < marks.length ? (marks[index] ? "correct" : "missed") : "unanswered"}`).join(", "));
  target.replaceChildren(...items);
}

function reveal(focus) {
  const round = puzzle.rounds[openRound];
  const correct = lockedGuess() === round.answer;
  const heading = element("reveal-heading");
  heading.textContent = correct ? "Correct" : `Patch ${round.answer} had the stronger signal`;
  const a = round.patches.A.ndvi.toFixed(2);
  const b = round.patches.B.ndvi.toFixed(2);
  element("reveal-copy").textContent = `Patch ${round.answer} takes on a stronger red tone in infrared. Median NDVI was ${a} for A and ${b} for B.`;
  element("reveal").dataset.result = correct ? "correct" : "miss";
  element("reveal").hidden = false;
  renderMarks(element("progress"), results(puzzle, state.guesses).marks, openRound);
  if (focus) heading.focus({ preventScroll: true });
  if (screen === "round" && openRound < ROUNDS - 1) imagesFor(openRound + 1).catch(() => {});
}

function drawRound(index, mode, focus) {
  const round = puzzle.rounds[index];
  showPanel(roundPanel);
  element("round-label").textContent = `Round ${index + 1} of ${ROUNDS}`;
  element("round-instructions").textContent = mode === "replay"
    ? `You chose Patch ${lockedGuess()}. Compare the two images with the band controls.`
    : "Choose A or B, then see what infrared reveals.";
  element("clues").open = false;
  element("clue-a").textContent = round.patches.A.clue;
  element("clue-b").textContent = round.patches.B.clue;
  element("clues").hidden = false;
  element("reveal").hidden = true;
  if (lockedGuess()) reveal(false);
  else renderMarks(element("progress"), results(puzzle, state.guesses).marks, index);
  if (focus) element("round-heading").focus({ preventScroll: true });
}

function drawResult(focus) {
  showPanel(resultPanel);
  const { marks, score } = results(puzzle, state.guesses);
  const heading = element("result-heading");
  heading.textContent = `${score} / ${ROUNDS}`;
  heading.setAttribute("aria-label", `${score} correct out of ${ROUNDS}`);
  renderMarks(element("result-marks"), marks);
  element("result-place").textContent = `${puzzle.location}, ${puzzle.country}`;
  element("result-context").textContent = puzzle.context;
  element("result-date").textContent = `Image taken ${dateLabel(puzzle.acquired)}`;
  element("share-status").textContent = "";
  element("share-text").hidden = true;
  const reviews = marks.map((mark, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `Round ${index + 1} ${mark ? "✓" : "×"}`;
    button.setAttribute("aria-label", `Review round ${index + 1}, ${mark ? "correct" : "missed"}`);
    button.addEventListener("click", () => display(index, "replay", true));
    return button;
  });
  element("replays").replaceChildren(...reviews);
  if (focus) heading.focus({ preventScroll: true });
}

async function display(index, mode, focus = false) {
  const version = ++renderVersion;
  const keepImage = imageReady && index === openRound;
  screen = mode;
  openRound = index;
  selected = lockedGuess() ?? null;
  currentBand = lockedGuess() ? "infrared" : "natural";
  if (mode === "result") drawResult(focus);
  else drawRound(index, mode, focus);

  if (keepImage) {
    setBand(currentBand);
    return;
  }

  for (const cached of imagePairs.keys()) {
    if (cached < index || cached > index + 1) imagePairs.delete(cached);
  }
  imageReady = false;
  busy(true);
  surface.clear("Loading satellite imagery…");
  refreshButtons();
  try {
    const images = await imagesFor(index);
    if (version !== renderVersion) return;
    imageReady = true;
    busy(false);
    surface.show(puzzle.rounds[index], images, { selected, locked: Boolean(lockedGuess()), band: currentBand });
    setBand(currentBand);
  } catch {
    if (version !== renderVersion) return;
    empty("The image couldn’t load", "Retry to resume the puzzle. Your locked guesses are saved in this tab.", {
      retry: () => display(index, mode, true), mapMessage: "Satellite image unavailable",
    });
  }
}

async function open(number) {
  const version = ++renderVersion;
  activeNumber = number;
  puzzle = undefined;
  state = undefined;
  imageReady = false;
  currentBand = "natural";
  selected = null;
  imagePairs.clear();
  const id = number ? puzzleId(number) : null;
  element("puzzle-label").textContent = id ? `Puzzle #${id}` : "Daily puzzle";
  if (!number || number > schedule.released) {
    const date = unlockLabel(number ?? 1);
    empty(id ? `Puzzle #${id} is coming` : "The first puzzle is coming", `Unlocks ${date} at midnight Pacific.`, {
      today: schedule.released > 0, mapMessage: `Available ${date}`,
    });
    return;
  }

  screen = "loading";
  showPanel(null);
  surface.clear("Loading today’s image…");
  busy(true);
  refreshButtons();
  try {
    const response = await fetch(`data/${id}/puzzle.json`);
    if (!response.ok) throw new Error("Puzzle file is unavailable");
    const data = await response.json();
    if (version !== renderVersion) return;
    puzzle = data;
    state = restoredState(puzzle.id, storage);
    display(state.complete ? ROUNDS - 1 : state.index, state.complete ? "result" : "round");
  } catch {
    if (version !== renderVersion) return;
    empty("The puzzle couldn’t load", "Retry to open the puzzle.", { retry: () => open(number) });
  }
}

function advance() {
  if (!imageReady) return;
  if (screen === "replay") {
    display(ROUNDS - 1, "result", true);
    return;
  }
  if (screen !== "round") return;
  if (!lockedGuess()) {
    if (!selected || state.guesses.length !== openRound) return;
    state.guesses.push(selected);
    saveState(puzzle.id, state, storage);
    setBand("infrared");
    reveal(true);
    return;
  }
  if (openRound === ROUNDS - 1) {
    state.complete = true;
    saveState(puzzle.id, state, storage);
    display(ROUNDS - 1, "result", true);
  } else {
    state.index += 1;
    saveState(puzzle.id, state, storage);
    display(state.index, "round", true);
  }
}

function updateSchedule() {
  const previous = schedule;
  schedule = dailySchedule();
  element("archive-open").disabled = schedule.released === 0;
  const notice = element("notice");
  notice.hidden = !schedule.finished;
  notice.textContent = schedule.finished ? `The first ${PUZZLE_COUNT} puzzles are now in the archive.` : "";
  if (!previous || (screen === "empty" && !retry && schedule.released > previous.released
      && (!requested || requested <= schedule.released))) {
    const next = requested ?? (schedule.released || null);
    open(next);
    element("today-link").hidden = schedule.released === 0 || next === schedule.released;
  } else {
    element("today-link").hidden = schedule.released === 0 || activeNumber === schedule.released;
  }
  if (archive.open && previous?.released !== schedule.released) renderArchive();
}

function renderArchive() {
  element("archive-note").textContent = schedule.finished
    ? `All ${PUZZLE_COUNT} launch puzzles are available.` : "A new puzzle unlocks at midnight Pacific.";
  const entries = [];
  for (let number = schedule.released; number > 0; number -= 1) {
    const id = puzzleId(number);
    const item = document.createElement("li");
    const link = document.createElement("a");
    const title = document.createElement("span");
    const date = document.createElement("span");
    const completed = restoredState(id, storage).complete;
    title.textContent = `Puzzle #${id}${completed ? " · Played" : ""}`;
    date.textContent = unlockLabel(number);
    link.href = puzzleLink(number);
    if (activeNumber === number) link.setAttribute("aria-current", "page");
    link.append(title, date);
    item.append(link);
    entries.push(item);
  }
  element("archive-list").replaceChildren(...entries);
}

async function copyScorecard() {
  const scorecard = shareResult(puzzle, state.guesses);
  const field = element("share-text");
  try {
    await navigator.clipboard.writeText(scorecard);
    field.hidden = true;
    element("share-status").textContent = "Scorecard copied.";
  } catch {
    field.value = scorecard;
    field.hidden = false;
    field.focus();
    field.select();
    element("share-status").textContent = "Copy the selected scorecard below.";
  }
}

for (const button of choices) button.addEventListener("click", () => choose(button.dataset.patch));
for (const [band, button] of Object.entries(bands)) button.addEventListener("click", () => setBand(band));
action.addEventListener("click", advance);
element("retry").addEventListener("click", () => retry?.());
element("archive-open").addEventListener("click", () => {
  renderArchive();
  archive.showModal();
});
element("share").addEventListener("click", copyScorecard);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateSchedule();
});
setInterval(updateSchedule, 30_000);
updateSchedule();
