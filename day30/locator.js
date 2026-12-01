const landUrl = new URL("./assets/land.geojson", import.meta.url).href;
const mapColors = { land: "#f1e3bc", coast: "#a3936e", water: "#dde2d1", grid: "#c6ccba" };
const pinRadius = 13;
const pinOffsets = [[0, 0], [0, -30], [30, 0], [0, 30], [-30, 0], [23, -23], [23, 23], [-23, 23], [-23, -23], [0, -58], [58, 0], [0, 58], [-58, 0]];

function overviewPoint([longitude, latitude]) {
  return [(longitude + 180) / 360, (84 - latitude) / 150];
}

export function createOverview(places, selectPlace) {
  const canvas = document.querySelector("#overview-land");
  const pinLayer = document.querySelector("#map-pins");
  const markers = places.map((entry) => {
    const leader = document.createElement("span");
    leader.className = "pin-leader";
    leader.setAttribute("aria-hidden", "true");
    const button = document.createElement("button");
    button.className = "pin";
    button.type = "button";
    button.textContent = entry.number;
    button.setAttribute("aria-label", entry.place);
    button.title = entry.place;
    button.addEventListener("click", () => selectPlace(entry));
    pinLayer.append(leader, button);
    return { entry, button, leader };
  });

  let project = (point, width, height) => {
    const [x, y] = overviewPoint(point);
    return { x: x * width, y: y * height };
  };

  function layoutPins() {
    const { clientWidth: width, clientHeight: height } = pinLayer;
    const placed = [];
    for (const { entry, button, leader } of markers) {
      const origin = project(entry.point, width, height);
      const visible = origin && origin.x >= 0 && origin.y >= 0 && origin.x <= width && origin.y <= height;
      button.hidden = !visible;
      leader.hidden = true;
      if (!visible) continue;
      const candidates = pinOffsets.map(([dx, dy]) => ({ x: origin.x + dx, y: origin.y + dy }));
      const point = candidates.find(({ x, y }) => x >= pinRadius && x <= width - pinRadius && y >= pinRadius && y <= height - pinRadius &&
        placed.every((other) => Math.hypot(x - other.x, y - other.y) >= 2 * pinRadius + 2)) ?? origin;
      placed.push(point);
      button.style.left = `${point.x}px`;
      button.style.top = `${point.y}px`;
      const dx = point.x - origin.x;
      const dy = point.y - origin.y;
      if (dx || dy) {
        leader.style.left = `${origin.x}px`;
        leader.style.top = `${origin.y}px`;
        leader.style.width = `${Math.hypot(dx, dy)}px`;
        leader.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        leader.hidden = false;
      }
    }
  }
  new ResizeObserver(layoutPins).observe(pinLayer);

  fetch(landUrl).then((response) => {
    if (!response.ok) throw new Error(`Land data returned ${response.status}`);
    return response.json();
  }).then(({ features }) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.strokeStyle = mapColors.grid;
    for (let longitude = -150; longitude <= 150; longitude += 30) {
      const [x] = overviewPoint([longitude, 0]);
      ctx.beginPath();
      ctx.moveTo(x * width, 0);
      ctx.lineTo(x * width, height);
      ctx.stroke();
    }
    for (let latitude = -60; latitude <= 60; latitude += 30) {
      const [, y] = overviewPoint([0, latitude]);
      ctx.beginPath();
      ctx.moveTo(0, y * height);
      ctx.lineTo(width, y * height);
      ctx.stroke();
    }
    ctx.fillStyle = mapColors.land;
    ctx.strokeStyle = mapColors.coast;
    for (const { geometry } of features) {
      const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
      ctx.beginPath();
      for (const polygon of polygons) {
        for (const ring of polygon) {
          ring.forEach((coordinate, index) => {
            const [x, y] = overviewPoint(coordinate);
            if (index === 0) ctx.moveTo(x * width, y * height);
            else ctx.lineTo(x * width, y * height);
          });
          ctx.closePath();
        }
      }
      ctx.fill("evenodd");
      ctx.stroke();
    }
  }).catch((error) => console.warn("The locator coastlines could not be drawn.", error));

  return {
    update(selected) {
      for (const { entry, button } of markers) button.setAttribute("aria-pressed", String(entry.key === selected.key));
    },
    useProjection(nextProject) {
      project = nextProject;
      layoutPins();
      return layoutPins;
    },
  };
}

export async function createLiveMap(useProjection) {
  const element = document.querySelector("#map");
  await customElements.whenDefined("arcgis-map");
  const [ArcGISMap, GeoJSONLayer, Extent, Point, reactiveUtils] = await window.$arcgis.import([
    "@arcgis/core/Map.js", "@arcgis/core/layers/GeoJSONLayer.js", "@arcgis/core/geometry/Extent.js",
    "@arcgis/core/geometry/Point.js", "@arcgis/core/core/reactiveUtils.js",
  ]);
  const land = new GeoJSONLayer({
    url: landUrl, title: "Natural Earth land", popupEnabled: false,
    renderer: { type: "simple", symbol: { type: "simple-fill", color: mapColors.land, outline: { color: mapColors.coast, width: .6 } } },
  });
  const world = new Extent({ xmin: -167, ymin: -53, xmax: 158, ymax: 75, spatialReference: { wkid: 4326 } });
  element.map = new ArcGISMap({ layers: [land] });
  element.extent = world;
  await Promise.all([element.viewOnReady(), land.load()]);
  await element.whenLayerView(land);
  element.view.background = { color: mapColors.water };
  element.view.constraints.rotationEnabled = false;
  element.view.constraints.snapToZoom = false;
  element.view.navigation.mouseWheelZoomEnabled = false;
  const points = new Map();
  function asPoint(coordinates) {
    if (!points.has(coordinates)) {
      const [longitude, latitude] = coordinates;
      points.set(coordinates, new Point({ longitude, latitude }));
    }
    return points.get(coordinates);
  }
  const layout = useProjection((coordinates) => element.toScreen(asPoint(coordinates)));
  reactiveUtils.watch(() => element.view.extent, layout);

  let focused = false;
  let selectedPlace;

  function navigate(target) {
    element.goTo(target, { animate: false }).catch((error) => {
      if (error.name !== "AbortError") console.warn("The map could not change extent.", error);
    });
  }

  function locate(entry) {
    navigate({ target: asPoint(entry.point), scale: 12_000_000 });
  }

  function update(entry) {
    selectedPlace = entry;
    if (focused) locate(entry);
  }
  document.querySelector("#world-view").addEventListener("click", () => {
    focused = false;
    navigate(world);
  });
  document.querySelector("#locate").addEventListener("click", () => {
    focused = true;
    if (selectedPlace) locate(selectedPlace);
  });

  element.inert = false;
  document.querySelector("#map-frame").classList.add("live");
  document.querySelector("#overview").hidden = true;
  document.querySelector("#map-actions").hidden = false;
  return update;
}
