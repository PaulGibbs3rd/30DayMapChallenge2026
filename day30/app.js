import { chapters } from "./history.js";
import { createLiveMap, createOverview } from "./locator.js";
import { createScanReader } from "./reader.js";

const byId = (id) => document.getElementById(id);
const start = "agnese";
const places = chapters.flatMap((chapter, index) => {
  const context = { chapter: chapter.id, number: index + 1 };
  const primary = { ...context, key: chapter.id, point: chapter.point, place: chapter.place, relation: chapter.relation };
  return chapter.related ? [primary, { ...context, key: `${chapter.id}-related`, ...chapter.related }] : [primary];
});
let currentPlace;
let updateLiveMap;
const openScan = createScanReader();
const previous = byId("previous-chapter");
const next = byId("next-chapter");

const timelineButtons = chapters.map((chapter) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const date = document.createElement("span");
  const name = document.createElement("span");
  button.type = "button";
  button.setAttribute("aria-controls", "exhibit");
  date.className = "timeline-date";
  name.className = "timeline-name";
  date.textContent = chapter.date;
  name.textContent = chapter.short;
  button.append(date, name);
  button.addEventListener("click", () => showChapter(chapter.id));
  item.append(button);
  byId("timeline").append(item);
  return button;
});

function updateLinks(list, sources) {
  list.replaceChildren(...sources.map(([title, url]) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${title} ↗`;
    item.append(link);
    return item;
  }));
}

const overview = createOverview(places, (place) => showChapter(place.chapter, place));

function showChapter(id, place = places.find((entry) => entry.key === id), syncUrl = true) {
  const index = chapters.findIndex((chapter) => chapter.id === id);
  if (index < 0) return;
  const chapter = chapters[index];
  const chapterChanged = currentPlace?.chapter !== id;
  currentPlace = place;
  if (chapterChanged) {
    const text = {
      period: chapter.period, "object-title": chapter.title, "object-date": chapter.date,
      "folio-number": `${index + 1} of ${chapters.length}`,
      medium: chapter.medium, credit: chapter.credit, "map-history-title": chapter.mapTitle,
      "map-history": chapter.mapText, "tools-history-title": chapter.toolsTitle, "tools-history": chapter.toolsText,
    };
    for (const [elementId, value] of Object.entries(text)) byId(elementId).textContent = value;
    const image = byId("artifact-image");
    image.alt = chapter.alt;
    image.src = `assets/${chapter.image}`;
    byId("inspect-scan").setAttribute("aria-label", `Inspect scan of ${chapter.title}`);
    byId("archive-link").href = chapter.archive;
    previous.disabled = index === 0;
    next.disabled = index === chapters.length - 1;
    byId("previous-label").textContent = chapters[index - 1]?.short ?? "";
    byId("next-label").textContent = chapters[index + 1]?.short ?? "";
    updateLinks(byId("map-sources"), [chapter.mapSource]);
    updateLinks(byId("tools-sources"), chapter.toolSources);
    timelineButtons.forEach((button, buttonIndex) => button.setAttribute("aria-pressed", String(index === buttonIndex)));
    const button = timelineButtons[index];
    const scroller = byId("timeline");
    const bounds = button.getBoundingClientRect();
    const visible = scroller.getBoundingClientRect();
    if (bounds.left < visible.left) scroller.scrollLeft += bounds.left - visible.left;
    else if (bounds.right > visible.right) scroller.scrollLeft += bounds.right - visible.right;
    if (syncUrl && location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  }
  byId("place-number").textContent = place.number;
  byId("place-name").textContent = place.place;
  byId("place-relation").textContent = place.relation;
  byId("announcement").textContent = `${chapter.date}. ${chapter.title}. ${place.place}.`;
  overview.update(place);
  updateLiveMap?.(place);
}

function focusObject() {
  const heading = byId("object-title");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

function readChapter(index) {
  if (!chapters[index]) return;
  showChapter(chapters[index].id);
  focusObject();
}

byId("start-reading").addEventListener("click", () => readChapter(0));
byId("show-object").addEventListener("click", focusObject);
previous.addEventListener("click", () => readChapter(chapters.findIndex((chapter) => chapter.id === currentPlace.chapter) - 1));
next.addEventListener("click", () => readChapter(chapters.findIndex((chapter) => chapter.id === currentPlace.chapter) + 1));
byId("inspect-scan").addEventListener("click", () => {
  const chapter = chapters.find((entry) => entry.id === currentPlace.chapter);
  openScan(chapter, byId("inspect-scan"));
});

byId("timeline").addEventListener("keydown", (event) => {
  const index = timelineButtons.indexOf(event.target);
  if (index < 0) return;
  const offsets = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: timelineButtons.length - index - 1 };
  const offset = offsets[event.key];
  if (offset === undefined) return;
  event.preventDefault();
  const target = Math.max(0, Math.min(timelineButtons.length - 1, index + offset));
  timelineButtons[target].focus({ preventScroll: true });
  showChapter(chapters[target].id);
});

function showFromHash() {
  const id = location.hash.slice(1);
  showChapter(chapters.some((chapter) => chapter.id === id) ? id : start, undefined, false);
}

byId("exhibit").hidden = false;
byId("start-reading").hidden = false;
showFromHash();
window.addEventListener("hashchange", showFromHash);

createLiveMap(overview.useProjection).then((update) => {
  updateLiveMap = update;
  updateLiveMap(currentPlace);
}).catch((error) => console.warn("Using the overview map because the ArcGIS view did not initialize.", error));
