# Pixel Detective Daily

Day 29 · Raster · 30DayMapChallenge 2026

Play three rounds from one Landsat acquisition. Choose which of two marked patches shows more vegetation, then flip to color infrared to see the answer. The first 30 puzzles visit 30 locations in 26 countries, starting in California’s Imperial Valley and finishing in western Fiji. See the [game spec](spec.md) for the original scouting calendar.

## Play and share

The launch schedule runs from November 29 through December 28, 2026, with a new puzzle at midnight Pacific. The archive retains every unlocked puzzle. **Share result** copies a scorecard with a sprout for each correct guess, a rock for each miss, and a link to the exact puzzle. Progress lives in the player’s browser.

Serve the site from the repository root with `npm run dev` and open `/30DayMapChallenge2026/day29/` on the URL printed by the server. The game uses ArcGIS Maps SDK for JavaScript 5.2 with a `MediaLayer` and locally bundled imagery. A static image and canvas outlines keep the same game playable when WebGL or the SDK is unavailable. [ArcGIS MediaLayer](https://developers.arcgis.com/javascript/latest/references/core/layers/MediaLayer/)

## Imagery and scoring

The display images come from USGS Landsat 8–9 Collection 2 Level-2 Tier 1 surface reflectance, sourced through Microsoft’s Planetary Computer. Each puzzle’s JSON records the scene ID, acquisition date, projected crop and patch geometries, valid pixel counts, median NDVI, and the winning patch. Every daily puzzle uses a single acquisition. The imagery was acquired in 2024 or 2025. [USGS Landsat data](https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products) · [Planetary Computer Landsat catalog](https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2)

Natural color uses bands 4, 3, and 2. The color infrared view uses bands 5, 4, and 3, which assigns near-infrared reflectance to the red display channel. Both modes use the same geographic bounds and a fixed square-root display stretch. North-up Web Mercator JPEGs preserve the appearance of the source pixel grid at display scale. [NASA’s false-color image guide](https://science.nasa.gov/earth/earth-observatory/how-to-interpret-a-false-color-satellite-image/)

The answer uses the area’s median NDVI computed on the native 30 m grid. The prep script excludes flagged pixels and compares two 12-by-12-pixel patches per crop. Each patch has at least 130 valid pixels and each accepted pair has a median NDVI gap of at least 0.15 before rounding. It also checks for a visible infrared color difference and selects three spatially distinct crops per scene. The final patch pairs come from the imagery and can differ from the feature pairings proposed in the scouting calendar. [USGS NDVI](https://www.usgs.gov/landsat-missions/landsat-normalized-difference-vegetation-index) · [USGS quality-assessment bands](https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands)

## Maintain the content

`scripts/locations.json` holds the locations, search coordinates, radii, and preferred seasons. Run `python -B day29/scripts/prepare.py` from an environment with GDAL, NumPy, SciPy, Pillow, and Requests. The script searches the catalog, reads ranges from the source bands, ranks candidate pairs, and writes the JPEGs and puzzle JSON. The ArcGIS Pro Python environment on the development machine supplies these dependencies. Use `--day 1` for a single puzzle. Existing puzzles are skipped by default to preserve released answer keys and share links.

`game.js` holds the launch date and number of puzzles. To extend the calendar, append entries to the location list, generate those records, update the puzzle count, and run the checks. Preserve the IDs and answers for puzzles that have been released.

## Verify the build

- `node day29/scripts/check.mjs` validates the 30 locations, all 90 measured comparisons and 180 images, release boundaries, save restoration, and share-link format.
- `npm run check` verifies the static site and its links. `node day29/scripts/check.mjs --site` checks that the built Pages artifact includes the game’s imagery and metadata.
