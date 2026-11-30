import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  PUZZLE_COUNT, ROUNDS, dailySchedule, puzzleId, requestedPuzzle,
  restoredState, results, saveState, shareResult, unlockLabel,
} from "../game.js";

const day = resolve(import.meta.dirname, process.argv.includes("--site") ? "../../_site/day29" : "..");
const regions = new Map();
const locations = new Set();
const images = new Set();
const answerCounts = { A: 0, B: 0 };
let opener;

for (let number = 1; number <= PUZZLE_COUNT; number += 1) {
  const id = puzzleId(number);
  const puzzle = JSON.parse(await readFile(resolve(day, `data/${id}/puzzle.json`), "utf8"));
  assert.equal(puzzle.id, id);
  assert(puzzle.location && puzzle.country && puzzle.region && puzzle.context, `Location metadata missing for ${id}`);
  assert(!locations.has(`${puzzle.location}, ${puzzle.country}`), `Location repeated for ${id}`);
  locations.add(`${puzzle.location}, ${puzzle.country}`);
  regions.set(puzzle.region, (regions.get(puzzle.region) ?? 0) + 1);
  assert.match(puzzle.scene, /^LC0[89]_L2S[PR]_\d{6}_\d{8}_02_T1$/);
  assert.equal(puzzle.acquired.replaceAll("-", ""), puzzle.scene.split("_")[3]);
  assert.equal(puzzle.rounds.length, ROUNDS);

  for (const [index, round] of puzzle.rounds.entries()) {
    const name = `${id} round ${index + 1}`;
    const [xmin, ymin, xmax, ymax] = round.extent;
    assert(xmax > xmin && ymax > ymin && Math.abs((xmax - xmin) / (ymax - ymin) - 1.5) < .0001, `Bad frame for ${name}`);
    assert.deepEqual(Object.keys(round.patches).sort(), ["A", "B"]);
    for (const patch of Object.values(round.patches)) {
      assert(patch.pixels >= 130 && patch.pixels <= 144, `Low sample coverage in ${name}`);
      assert(patch.ndvi >= -1 && patch.ndvi <= 1 && patch.clue, `Bad patch values in ${name}`);
      assert.equal(patch.ring.length, 5);
      assert.deepEqual(patch.ring[0], patch.ring.at(-1));
      for (const [x, y] of [...patch.ring, patch.center]) {
        assert(x > xmin && x < xmax && y > ymin && y < ymax, `Patch outside the frame in ${name}`);
      }
    }
    const gap = round.patches.A.ndvi - round.patches.B.ndvi;
    assert(Math.abs(gap) >= 0.1499, `Weak NDVI separation in ${name}`);
    assert.equal(round.answer, gap > 0 ? "A" : "B", `Incorrect answer in ${name}`);
    answerCounts[round.answer] += 1;
    for (const band of ["natural", "infrared"]) {
      assert.equal(round[band], `data/${id}/${index + 1}-${band}.jpg`);
      assert(!images.has(round[band]), `Image repeated for ${name}`);
      images.add(round[band]);
      const bytes = await readFile(resolve(day, round[band]));
      assert(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.length > 5000, `Invalid JPEG for ${name}`);
    }
  }
  if (number === 1) opener = puzzle;
}

assert.equal(locations.size, PUZZLE_COUNT);
assert.deepEqual([...regions.values()], [5, 5, 5, 5, 5, 5]);
assert.equal(images.size, PUZZLE_COUNT * ROUNDS * 2);
assert(Math.abs(answerCounts.A - answerCounts.B) <= 20, "Answer labels should be mixed across the month");

const schedule = (date) => dailySchedule(new Date(date));
assert.deepEqual(schedule("2026-11-29T07:59:59Z"), { day: 0, released: 0, finished: false });
assert.deepEqual(schedule("2026-11-29T08:00:00Z"), { day: 1, released: 1, finished: false });
assert.equal(schedule("2026-11-30T07:59:59Z").released, 1);
assert.equal(schedule("2026-11-30T08:00:00Z").released, 2);
assert.deepEqual(schedule("2026-12-28T23:59:59Z"), { day: 30, released: 30, finished: false });
assert.deepEqual(schedule("2026-12-29T08:00:00Z"), { day: 31, released: 30, finished: true });
assert.equal(schedule("2027-03-15T07:00:00Z").day, schedule("2027-03-15T06:59:59Z").day + 1);
assert.equal(unlockLabel(30), "Dec 28, 2026");

const url = new URL("https://example.org/30DayMapChallenge2026/day29/index.html?p=001");
assert.equal(requestedPuzzle(url), 1);
assert.equal(requestedPuzzle(new URL("?p=031", url)), null);
const guesses = opener.rounds.map(({ answer }, index) => index === 0 ? (answer === "A" ? "B" : "A") : answer);
assert.deepEqual(results(opener, guesses), { score: 2, marks: [false, true, true] });
const share = shareResult(opener, guesses, url);
assert.deepEqual(share.split("\n"), [
  "🛰️ Pixel Detective Daily #001", "🪨 🌱 🌱 · 2/3", "🔎 Play the same puzzle",
  "https://example.org/30DayMapChallenge2026/day29/?p=001",
]);

const cache = new Map();
const storage = { getItem: (key) => cache.get(key), setItem: (key, value) => cache.set(key, value) };
const playing = { index: 1, guesses: guesses.slice(0, 1), complete: false };
saveState(opener.id, playing, storage);
assert.deepEqual(restoredState(opener.id, storage), playing);
assert.deepEqual(restoredState("002", storage), { index: 0, guesses: [], complete: false });
const completed = { index: 2, guesses, complete: true };
saveState(opener.id, completed, storage);
assert.deepEqual(restoredState(opener.id, storage), completed);
assert.deepEqual(restoredState(opener.id), { index: 0, guesses: [], complete: false });

console.log(`PASS: ${locations.size} locations in ${regions.size} regions, ${images.size} images, 90 measured rounds, Pacific rollover, saves, and spoiler-free sharing.`);
