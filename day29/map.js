const WHITE = "#fff8e5";
const INK = "#23332a";
const FOCUS = "#ffe19a";
const RIGHT = "#c9f29b";
const WRONG = "#ffc3a7";

function patchColor(label, selected, locked, answer) {
  if (locked) return label === answer ? RIGHT : label === selected ? WRONG : WHITE;
  return label === selected ? FOCUS : WHITE;
}

function canvasPoint([x, y], [xmin, ymin, xmax, ymax], width, height) {
  return [(x - xmin) / (xmax - xmin) * width, (ymax - y) / (ymax - ymin) * height];
}

function drawOutlines(canvas, round, selected, locked) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.font = "bold 30px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const label of ["A", "B"]) {
    const patch = round.patches[label];
    const color = patchColor(label, selected, locked, round.answer);
    const [cx, cy] = canvasPoint(patch.center, round.extent, width, height);
    ctx.beginPath();
    patch.ring.forEach((point, index) => {
      const [x, y] = canvasPoint(point, round.extent, width, height);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = selected === label ? 5 : 4;
    ctx.setLineDash(label === "B" ? [11, 6] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.strokeText(label, cx, cy);
    ctx.fillStyle = color;
    ctx.fillText(label, cx, cy);
  }
}

export function loadImage(path) {
  const image = new Image();
  image.src = new URL(path, document.baseURI).href;
  return image.decode().then(() => image);
}

export function createSurface({ stage, raster, canvas, sdkContainer, message, onPatch }) {
  let sdk;
  let sdkRequested = false;
  let active;
  let ticket = 0;

  stage.addEventListener("click", (event) => {
    if (!active || active.locked) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    for (const [label, patch] of Object.entries(active.round.patches)) {
      const points = patch.ring.map((point) => canvasPoint(point, active.round.extent, 1, 1));
      if (x >= Math.min(...points.map((p) => p[0])) && x <= Math.max(...points.map((p) => p[0]))
          && y >= Math.min(...points.map((p) => p[1])) && y <= Math.max(...points.map((p) => p[1]))) {
        onPatch(label);
        break;
      }
    }
  });

  function mountScene() {
    const expected = ++ticket;
    if (!active || !sdk) return;
    const { round, images } = active;
    sdk.scene(round, images).then(() => {
      if (ticket !== expected || !active) return;
      sdk.update(active);
      sdkContainer.classList.add("is-active");
    }).catch(() => {
      if (ticket === expected) sdkContainer.classList.remove("is-active");
    });
  }

  function update({ selected, locked, band }) {
    if (!active) return;
    Object.assign(active, { selected, locked, band });
    raster.src = active.images[band].src;
    drawOutlines(canvas, active.round, selected, locked);
    if (sdkContainer.classList.contains("is-active")) sdk.update(active);
  }

  function show(round, images, state) {
    sdkContainer.classList.remove("is-active");
    active = { round, images, ...state };
    update(state);
    raster.hidden = false;
    canvas.hidden = false;
    message.hidden = true;
    mountScene();
    if (!sdkRequested) {
      sdkRequested = true;
      createArcGIS(sdkContainer).then((renderer) => {
        sdk = renderer;
        mountScene();
      }).catch(() => {});
    }
  }

  function clear(copy) {
    ticket += 1;
    active = null;
    sdkContainer.classList.remove("is-active");
    raster.hidden = true;
    canvas.hidden = true;
    message.textContent = copy;
    message.hidden = false;
  }

  return { show, update, clear };
}

async function arcgisLoader() {
  if (globalThis.$arcgis?.import) return globalThis.$arcgis;
  const script = document.getElementById("arcgis-cdn");
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("ArcGIS CDN timed out")), 9000);
    script.addEventListener("load", () => {
      clearTimeout(timeout);
      if (globalThis.$arcgis?.import) resolve(globalThis.$arcgis);
      else reject(new Error("ArcGIS module loader is unavailable"));
    }, { once: true });
    script.addEventListener("error", () => {
      clearTimeout(timeout);
      reject(new Error("ArcGIS CDN is unavailable"));
    }, { once: true });
  });
}

async function createArcGIS(container) {
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) throw new Error("WebGL 2 is unavailable");
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  const loader = await arcgisLoader();
  const [ArcGISMap, MapView, MediaLayer, ImageElement, ExtentAndRotationGeoreference,
    Extent, GraphicsLayer, Graphic, reactiveUtils] = await loader.import([
    "@arcgis/core/Map.js", "@arcgis/core/views/MapView.js", "@arcgis/core/layers/MediaLayer.js",
    "@arcgis/core/layers/support/ImageElement.js", "@arcgis/core/layers/support/ExtentAndRotationGeoreference.js",
    "@arcgis/core/geometry/Extent.js", "@arcgis/core/layers/GraphicsLayer.js", "@arcgis/core/Graphic.js",
    "@arcgis/core/core/reactiveUtils.js",
  ]);
  const spatialReference = { wkid: 3857 };
  const media = new MediaLayer({ source: [], title: "Landsat imagery" });
  const graphics = new GraphicsLayer({ title: "Puzzle patches" });
  container.inert = true;
  const view = new MapView({
    container, map: new ArcGISMap({ layers: [media, graphics] }), spatialReference, popupEnabled: false,
    background: { color: "#222d27" }, ui: { components: [] },
    constraints: { snapToZoom: false, rotationEnabled: false },
  });
  await view.when();
  let infrared;

  async function scene(round, images) {
    const [xmin, ymin, xmax, ymax] = round.extent;
    const extent = new Extent({ xmin, ymin, xmax, ymax, spatialReference });
    const element = (image, opacity) => new ImageElement({
      image, opacity, georeference: new ExtentAndRotationGeoreference({ extent }),
    });
    const natural = element(images.natural, 1);
    infrared = element(images.infrared, 0);
    media.source.elements.removeAll();
    media.source.elements.addMany([natural, infrared]);
    await view.goTo(extent, { animate: false });
    const layerView = await view.whenLayerView(media);
    await reactiveUtils.whenOnce(() => !view.updating && !layerView.updating);
  }

  function update({ round, selected, locked, band }) {
    if (infrared) infrared.opacity = band === "infrared" ? 1 : 0;
    const marks = [];
    for (const label of ["A", "B"]) {
      const patch = round.patches[label];
      const color = patchColor(label, selected, locked, round.answer);
      const shape = { type: "polygon", rings: [patch.ring], spatialReference };
      for (const [stroke, width, style] of [[INK, 4, "solid"], [color, 2.3, label === "B" ? "dash" : "solid"]]) {
        marks.push(new Graphic({
          geometry: shape,
          symbol: { type: "simple-fill", style: "none", outline: { color: stroke, width, style } },
        }));
      }
      const [x, y] = patch.center;
      marks.push(new Graphic({
        geometry: { type: "point", x, y, spatialReference },
        symbol: { type: "text", text: label, color, haloColor: INK, haloSize: 1.5,
          horizontalAlignment: "center", verticalAlignment: "middle", font: { family: "Arial", size: 15, weight: "bold" } },
      }));
    }
    graphics.removeAll();
    graphics.addMany(marks);
  }

  return { scene, update };
}
