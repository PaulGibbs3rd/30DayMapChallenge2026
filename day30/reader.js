export function createScanReader() {
  const dialog = document.querySelector("#scan-reader");
  const viewport = document.querySelector("#scan-viewport");
  const image = document.querySelector("#scan-image");
  const fit = document.querySelector("#scan-fit");
  const actual = document.querySelector("#scan-actual");
  const credit = document.querySelector("#scan-credit");
  let openedBy;
  let showActual = false;

  function sizeImage() {
    if (!dialog.open || !image.naturalWidth) return;
    const inset = 24;
    const scale = Math.min(1, (viewport.clientWidth - inset) / image.naturalWidth, (viewport.clientHeight - inset) / image.naturalHeight);
    actual.disabled = scale >= 1;
    if (actual.disabled) showActual = false;
    fit.setAttribute("aria-pressed", String(!showActual));
    actual.setAttribute("aria-pressed", String(showActual));
    const width = Math.max(1, Math.floor(image.naturalWidth * (showActual ? 1 : scale)));
    image.style.width = `${width}px`;
    viewport.scrollTo({
      left: (viewport.scrollWidth - viewport.clientWidth) / 2,
      top: (viewport.scrollHeight - viewport.clientHeight) / 2,
    });
  }

  function changeSize(fullSize) {
    showActual = fullSize;
    sizeImage();
  }

  fit.addEventListener("click", () => changeSize(false));
  actual.addEventListener("click", () => changeSize(true));
  image.addEventListener("load", sizeImage);
  image.addEventListener("error", () => {
    actual.disabled = true;
    credit.textContent = "The scan could not load. You can still open the archive record.";
  });
  new ResizeObserver(() => {
    if (!showActual) sizeImage();
  }).observe(viewport);
  dialog.addEventListener("close", () => openedBy?.focus({ preventScroll: true }));

  return (chapter, trigger) => {
    openedBy = trigger;
    document.querySelector("#scan-title").textContent = chapter.title;
    document.querySelector("#scan-source").href = chapter.archive;
    credit.textContent = chapter.credit;
    image.alt = chapter.alt;
    image.style.removeProperty("width");
    actual.disabled = true;
    image.src = `assets/${chapter.image}`;
    dialog.showModal();
    changeSize(false);
  };
}
