"""Prepare Pixel Detective crops from the public Planetary Computer Landsat catalog."""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import math
from pathlib import Path
import sys
from threading import Lock
from time import sleep
from urllib.parse import urlsplit

import numpy as np
from osgeo import gdal, osr
from PIL import Image
import requests
from scipy.ndimage import uniform_filter


DAY = Path(__file__).resolve().parents[1]
DATA = DAY / "data"
CATALOG = "https://planetarycomputer.microsoft.com/api/stac/v1"
SAS = "https://planetarycomputer.microsoft.com/api/sas/v1/token"
BANDS = ("blue", "green", "red", "nir08", "qa_pixel", "qa_radsat")
STEP = 8
PATCH = 12
HALF_WIDTH, HALF_HEIGHT = 49, 34
IMAGE_WIDTH, IMAGE_HEIGHT = 720, 480
SCALE, OFFSET = 0.0000275, -0.2
MIN_GAP = 0.15
QA_DISPLAY_FLAGS = (1 << 6) - 1  # Fill, dilated cloud, cirrus, cloud, cloud shadow, snow
QA_WATER = 1 << 7
RADSAT_SCORE_FLAGS = (1 << 11) | sum(1 << bit for bit in (1, 2, 3, 4))
TOKENS = {}
TOKEN_LOCK = Lock()


def spatial_reference(code):
    result = osr.SpatialReference()
    result.ImportFromEPSG(code)
    result.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return result


def search(session, longitude, latitude, months):
    response = session.get(f"{CATALOG}/search", params={
        "collections": "landsat-c2-l2",
        "bbox": f"{longitude - .005},{latitude - .005},{longitude + .005},{latitude + .005}",
        "datetime": "2024-01-01T00:00:00Z/2025-12-31T23:59:59Z",
        "limit": 100,
    }, timeout=35)
    response.raise_for_status()
    items = (x for x in response.json()["features"] if x["id"].endswith("_T1"))
    return sorted(items, key=lambda item: (
        int(item["properties"]["datetime"][5:7]) not in months,
        item["properties"].get("eo:cloud_cover", 100),
        item["id"],
    ))


def open_bands(session, item):
    hrefs = [item["assets"][name]["href"] for name in BANDS]
    parts = urlsplit(hrefs[0])
    account = parts.hostname.split(".")[0]
    container = parts.path.split("/")[1]
    key = account, container
    with TOKEN_LOCK:
        if key not in TOKENS:
            for attempt in range(3):
                response = session.get(f"{SAS}/{account}/{container}", timeout=20)
                if response.status_code not in (429, 502, 503, 504):
                    break
                sleep(3 * (attempt + 1))
            response.raise_for_status()
            TOKENS[key] = response.json()["token"].lstrip("?")
        token = TOKENS[key]
    return [f"/vsicurl/{href}?{token}" for href in hrefs]


def read_scene(session, item, longitude, latitude, radius):
    paths = open_bands(session, item)
    first = gdal.Open(paths[0])
    source_srs = first.GetSpatialRef()
    source_srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    transform = first.GetGeoTransform()
    to_source = osr.CoordinateTransformation(spatial_reference(4326), source_srs)
    east, north, _ = to_source.TransformPoint(longitude, latitude)
    col, row = gdal.ApplyGeoTransform(gdal.InvGeoTransform(transform), east, north)
    left = max(0, math.floor(col) - radius)
    top = max(0, math.floor(row) - radius)
    width = min(first.RasterXSize, math.floor(col) + radius) - left
    height = min(first.RasterYSize, math.floor(row) + radius) - top
    if width < 180 or height < 180:
        raise ValueError("location is outside the usable image bounds")

    arrays = []
    for index, path in enumerate(paths):
        band = first if index == 0 else gdal.Open(path)
        if band.GetGeoTransform() != transform or not band.GetSpatialRef().IsSame(source_srs):
            # On some GDAL installations the equivalent CRS has a different axis mapping.
            crs = band.GetSpatialRef()
            crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
            if band.GetGeoTransform() != transform or not crs.IsSame(source_srs):
                raise ValueError(f"{BANDS[index]} does not align with the scene grid")
        arrays.append(band.ReadAsArray(left, top, width, height))

    origin = gdal.ApplyGeoTransform(transform, left, top)
    grid = (origin[0], transform[1], transform[2], origin[1], transform[4], transform[5])
    values = np.stack(arrays[:4]).astype(np.float32) * SCALE + OFFSET
    quality, saturation = arrays[4:]
    display_valid = (quality & QA_DISPLAY_FLAGS) == 0
    denominator = values[3] + values[2]
    valid = (display_valid & ((quality & QA_WATER) == 0)
             & ((saturation & RADSAT_SCORE_FLAGS) == 0) & (denominator > 0.02)
             & (values[3] >= 0) & (values[2] >= 0))
    ndvi = np.divide(values[3] - values[2], denominator,
                     out=np.zeros_like(denominator), where=valid)
    return values, ndvi, display_valid, valid, grid, source_srs, (col - left, row - top)


def patch_slice(col, row):
    margin = PATCH // 2
    return np.s_[row - margin:row + margin, col - margin:col + margin]


def select_rounds(values, ndvi, display_valid, valid, center):
    height, width = valid.shape
    stretched = np.sqrt(np.clip(values / .42, 0, 1))
    infrared_red = stretched[3] - (stretched[2] + stretched[1]) / 2
    coverage = uniform_filter(valid.astype(np.float32), PATCH, mode="constant")
    clear_crop = uniform_filter(display_valid.astype(np.float32),
                               (HALF_HEIGHT * 2 + 8, HALF_WIDTH * 2 + 8), mode="constant")
    patches = {}
    for row in range(PATCH, height - PATCH, STEP):
        for col in range(PATCH, width - PATCH, STEP):
            if coverage[row, col] < 0.9:
                continue
            area = patch_slice(col, row)
            valid_area = valid[area]
            samples = ndvi[area][valid_area]
            if samples.size < max(25, math.ceil(PATCH * PATCH * .9)):
                continue
            rgbnir = np.median(values[:, area[0], area[1]][:, valid_area], axis=1)
            patches[col, row] = {
                "position": (col, row), "ndvi": float(np.median(samples)),
                "samples": int(samples.size), "bands": rgbnir,
                "display": np.sqrt(np.clip(rgbnir / .42, 0, 1)),
                "center_red": float(np.median(infrared_red[row - 2:row + 2, col - 2:col + 2])),
            }

    pairs = []
    # Horizontal separation keeps both patches readable in portrait and wide layouts.
    offsets = [(dx, dy) for dx in (24, 32, 40, 48, 56) for dy in (-16, -8, 0, 8, 16)]
    margin_x, margin_y = HALF_WIDTH + 8, HALF_HEIGHT + 8
    for (col, row), left in patches.items():
        for dx, dy in offsets:
            right = patches.get((col + dx, row + dy))
            if right is None:
                continue
            x, y = col + dx // 2, row + dy // 2
            if not (margin_x <= x < width - margin_x and margin_y <= y < height - margin_y):
                continue
            if clear_crop[y, x] < .985:
                continue
            low, high = sorted((left, right), key=lambda patch: patch["ndvi"])
            gap = high["ndvi"] - low["ndvi"]
            # The high-NDVI patch must also show a visibly stronger infrared red signal.
            # Match the square-root stretch used by the display assets so bright roofs
            # and saturated soil do not become misleading infrared examples.
            high_display, low_display = high["display"], low["display"]
            red_gap = (high_display[3] - (high_display[2] + high_display[1]) / 2
                       - low_display[3] + (low_display[2] + low_display[1]) / 2)
            if (gap < MIN_GAP or high["ndvi"] < .35 or red_gap < .09
                    or high["center_red"] - low["center_red"] < .075):
                continue
            distance = math.hypot((x - center[0]) / width, (y - center[1]) / height)
            visible = float(np.linalg.norm(high_display[:3] - low_display[:3]))
            pairs.append((x, y, left, right, gap, red_gap, visible, distance))

    selected = []
    for target, visible_weight in ((.48, .14), (.33, -.04), (.22, -.13)):
        best = max((pair for pair in pairs if all(
            abs(pair[0] - old[0]) >= HALF_WIDTH * 1.85
            or abs(pair[1] - old[1]) >= HALF_HEIGHT * 1.85 for old in selected
        )), key=lambda p: -abs(p[4] - target) + .22 * p[5] + visible_weight * p[6]
                        - .40 * p[7], default=None)
        if best is None:
            raise ValueError(f"only {len(selected)} suitable nonoverlapping comparisons")
        selected.append(best)
    return selected


def display_pixels(values):
    stretched = np.sqrt(np.clip(values / .42, 0, 1))
    return np.rint(stretched * 255).astype(np.uint8)


def render_source(values, grid, source_srs):
    pixels = display_pixels(values)
    source = gdal.GetDriverByName("MEM").Create("", pixels.shape[2], pixels.shape[1], 4,
                                               gdal.GDT_Byte)
    source.SetGeoTransform(grid)
    source.SetSpatialRef(source_srs)
    for index, band in enumerate(pixels, 1):
        source.GetRasterBand(index).WriteArray(band)
    return source


def projected_point(grid, project, col, row):
    x, y = gdal.ApplyGeoTransform(grid, col, row)
    east, north, _ = project.TransformPoint(x, y)
    return east, north


def visible_clue(patch, other):
    rgb = display_pixels(patch["bands"][:3]).astype(float)
    other_rgb = display_pixels(other["bands"][:3]).astype(float)
    difference = float(rgb.mean() - other_rgb.mean())
    tone = "lighter" if difference > 15 else "darker" if difference < -15 else "mid-tone"
    blue, green, red = rgb
    if green > red + 4 and green > blue + 8:
        hue = "green"
    elif red > green + 6 and green > blue + 3:
        hue = "warm, earthy"
    else:
        hue = "muted"
    return f"{tone.capitalize()}, {hue} tones in natural color."


def export_round(source, project, grid, pair, day_id, number, left_label, folder):
    x, y, left, right, *_ = pair
    center_x, center_y = projected_point(grid, project, x, y)
    edge_x, _ = projected_point(grid, project, x + HALF_WIDTH, y)
    _, edge_y = projected_point(grid, project, x, y - HALF_HEIGHT)
    half_height = max(abs(edge_y - center_y), abs(edge_x - center_x) * 2 / 3)
    half_width = half_height * 3 / 2
    extent = (center_x - half_width, center_y - half_height,
              center_x + half_width, center_y + half_height)
    image = gdal.Warp("", source, format="MEM", dstSRS="EPSG:3857", outputBounds=extent,
                      width=IMAGE_WIDTH, height=IMAGE_HEIGHT, resampleAlg="near")
    pixels = image.ReadAsArray()
    paths = {}
    for style, indices in (("natural", [2, 1, 0]), ("infrared", [3, 2, 1])):
        filename = f"{number}-{style}.jpg"
        Image.fromarray(np.moveaxis(pixels[indices], 0, 2)).save(folder / filename,
                                                               quality=91, subsampling=0, optimize=True)
        paths[style] = f"data/{day_id}/{filename}"

    patches = {}
    for label, patch, other in ((left_label, left, right),
                                ("B" if left_label == "A" else "A", right, left)):
        col, row = patch["position"]
        p = PATCH // 2
        ring = [projected_point(grid, project, px, py) for px, py in (
            (col - p, row - p), (col + p, row - p), (col + p, row + p),
            (col - p, row + p), (col - p, row - p),
        )]
        patches[label] = {
            "ring": [[round(px, 2), round(py, 2)] for px, py in ring],
            "center": [round(p, 2) for p in projected_point(grid, project, col, row)],
            "clue": visible_clue(patch, other),
            "ndvi": round(patch["ndvi"], 4),
            "pixels": patch["samples"],
        }
    answer = max(patches, key=lambda label: patches[label]["ndvi"])
    return {**paths, "extent": [round(v, 2) for v in extent], "patches": patches, "answer": answer}


def prepare(index, site):
    location, country, region, lon, lat, radius, months, copy = site
    day_id = f"{index:03}"
    folder = DATA / day_id
    folder.mkdir(parents=True, exist_ok=True)
    with requests.Session() as session:
        items = search(session, lon, lat, months)
        errors = []
        for item in items[:12]:
            try:
                values, ndvi, clear, valid, grid, srs, center = read_scene(session, item, lon, lat, radius)
                chosen = select_rounds(values, ndvi, clear, valid, center)
                source = render_source(values, grid, srs)
                project = osr.CoordinateTransformation(srs, spatial_reference(3857))
                rounds = [export_round(source, project, grid, pair, day_id, number,
                                       "A" if ((index * 7 + number * 3) % 11) < 6 else "B", folder)
                          for number, pair in enumerate(chosen, 1)]
            except (ValueError, RuntimeError, OSError, requests.RequestException) as error:
                # The URLs reported by GDAL may include transient SAS tokens.
                if isinstance(error, ValueError):
                    detail = str(error)
                elif isinstance(error, requests.HTTPError):
                    detail = f"HTTP {error.response.status_code}"
                else:
                    detail = type(error).__name__
                errors.append(f"{item['id']} {detail}")
                continue
            record = {
                "id": day_id, "location": location, "country": country, "region": region,
                "context": copy, "acquired": item["properties"]["datetime"][:10],
                "scene": item["id"], "rounds": rounds,
            }
            (folder / "puzzle.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n",
                                               encoding="utf-8")
            return f"{day_id} {location} {item['id']} " + " ".join(r["answer"] for r in rounds)
        raise RuntimeError(f"{day_id} {location}: {len(items)} candidates. " + "; ".join(errors))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--day", nargs="+", type=int, help="only generate these puzzle numbers")
    parser.add_argument("--jobs", type=int, default=5)
    parser.add_argument("--replace", action="store_true", help="replace existing puzzle assets")
    args = parser.parse_args()
    sites = json.loads(Path(__file__).with_name("locations.json").read_text(encoding="utf-8"))
    indices = args.day or range(1, len(sites) + 1)
    if any(index < 1 or index > len(sites) for index in indices):
        parser.error("puzzle number is outside locations.json")
    gdal.UseExceptions()
    gdal.PushErrorHandler("CPLQuietErrorHandler")
    gdal.SetConfigOption("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    gdal.SetConfigOption("GDAL_HTTP_CONNECTTIMEOUT", "15")
    gdal.SetConfigOption("GDAL_HTTP_TIMEOUT", "25")
    gdal.SetConfigOption("GDAL_HTTP_MAX_RETRY", "1")
    gdal.SetConfigOption("CPL_VSIL_CURL_CHUNK_SIZE", "32768")
    gdal.SetConfigOption("CPL_VSIL_CURL_CACHE_SIZE", "16777216")
    failures = []
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        tasks = {pool.submit(prepare, index, sites[index - 1]): index for index in indices
                 if args.replace or not (DATA / f"{index:03}" / "puzzle.json").exists()}
        for task in as_completed(tasks):
            try:
                print(task.result(), flush=True)
            except (RuntimeError, ValueError, requests.RequestException) as error:
                failures.append(tasks[task])
                print(error, flush=True)
    if failures:
        raise SystemExit(f"Could not generate puzzles {sorted(failures)}")


if __name__ == "__main__":
    main()
