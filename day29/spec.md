# Pixel Detective Daily

Day 29 · Raster · 30DayMapChallenge 2026 · Draft for review

## Game

Pixel Detective Daily is a public, one-minute satellite imagery game. It opens in California’s Imperial Valley and visits a different part of the world each day. Each puzzle brings one Landsat scene and three close-ups from it. In each close-up, players choose which of two marked patches shows a stronger vegetation signal. The map starts in natural color and switches to color infrared once the player commits. Vegetation often appears red in this band combination, turning the raster itself into the answer reveal. [NASA’s guide to false-color imagery](https://science.nasa.gov/earth/earth-observatory/how-to-interpret-a-false-color-satellite-image/) · [NASA’s Imperial Valley imagery](https://svs.gsfc.nasa.gov/15018/)

The launch includes **30 consecutive daily puzzles and 90 scored comparisons**. All players get the same crops and A/B labels. The first player experience should fit on a phone and work as a public GitHub Pages app without a sign-in.

### A round from start to finish

1. Open on the puzzle number, “Round 1 of 3,” and a natural-color crop. The map outlines patches **A** and **B**. The prompt is “Which patch shows more vegetation?”
2. Select **Patch A** or **Patch B** and press **Lock in guess**. The reveal switches the same view to color infrared, outlines the correct patch, and shows an explanation grounded in the image. For example, “Patch B had the stronger vegetation signal. Its field interior shows up red in infrared.” The result stays visible while the player toggles between natural color and infrared.
3. Continue to a new crop of the same Landsat acquisition. Every round starts in natural color. Crop the reveal to the current view so it gives away as little as possible about later rounds.
4. After the third reveal, show the score out of three, the scene’s location and acquisition date, and a **Share result** button. Allow players to revisit all three reveals from the summary.

Use an image-first layout with the prompt and answer buttons immediately below the map. Name the patches and the correct answer in text and give the outlines distinct patterns. Provide brief descriptions of the visible natural-color clues for each patch and keep the buttons keyboard-operable. Announce the reveal and score for screen readers. Preserve the viewport during a band switch and use a direct image change so the round works without animation.

## Daily schedule and sharing

- **One puzzle per Pacific calendar date.** Set the Day 1 date when publication is scheduled. The default page uses `America/Los_Angeles` to open the same puzzle worldwide at midnight Pacific. Calculate calendar-day differences so the schedule holds across daylight-saving changes. Keep an in-progress puzzle on its original date and make the next unlocked puzzle available through **Today’s puzzle**.
- **Progress stays in the browser.** Save each locked guess immediately against the puzzle ID. A reload restores completed guesses and the current round. A completed puzzle opens on its score. If browser storage is unavailable, play and sharing still work for the open session.
- **Every score links to its puzzle.** Use stable links such as `/day29/?p=007`. The link opens the unsolved puzzle for a new player and restores a returning player’s own progress. **Share result** copies a spoiler-free scorecard to the clipboard with a sprout for each correct guess and a rock for each miss. If copying is unavailable, show the selected text for manual copying. [Clipboard API](https://www.w3.org/TR/clipboard-apis/)
- **The first month has an ending.** An archive lists unlocked puzzles, including those the player missed. A link to a future puzzle shows its unlock date. After Day 30, the home page points players to the archive and the most recent puzzle. A future batch can extend the dated schedule while preserving earlier puzzle IDs and share links.

Example shared result

```text
🛰️ Pixel Detective Daily #007
🌱 🪨 🌱 · 2/3
🔎 Play the same puzzle
https://thisismyproject.site/day29/?p=007
```

## The first 30 puzzles

The calendar visits **30 locations**, with five each in North America, Europe, Africa, Asia, South America, and Oceania. It moves between cropland, city parks, wetlands, savannas, forest, tundra, and volcanic terrain so the same question asks players to read different patterns. Each row proposes three scouting targets for one clear acquisition. Select the A/B polygons, acquisition date, and answer key using the imagery checks below. Start with a strong visual clue and build to subtler comparisons where suitable patches are available. [USGS global Landsat archive](https://www.usgs.gov/landsat-missions/landsat-data-access)

| Day | Scene focus | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- | --- |
| 01 | Brawley, California, United States | Leafy block / bare parcel | Two adjacent field interiors | Two green-looking blocks |
| 02 | Oulu outskirts, Finland | Boreal forest / clearing | Closed canopy / open woodland | Two wooded patches at a peatland edge |
| 03 | Okavango Delta, Botswana | Green floodplain / exposed sand | Two grassy floodplain patches | Island woodland / seasonally flooded grassland |
| 04 | Tokachi Plain, Hokkaido, Japan | Crop block / worked soil | Two fields with similar row patterns | Forest block / field interior |
| 05 | Cerrado of western Bahia, Brazil | Green field / harvested ground | Two large fields | Native savanna patch / adjacent crop block |
| 06 | Murray River near Mildura, Australia | Orchard block / dry open ground | Two orchard blocks | River red gum woodland / nearby crop block |
| 07 | Bow River corridor, Calgary, Canada | Riverside park / built-up block | Wooded river terrace / open grass | Two park meadows |
| 08 | Richmond Park, London, United Kingdom | Woodland canopy / dry grassland | Two meadow interiors | Bracken patch / open woodland |
| 09 | Western Nile Delta, Egypt | Cultivated block / desert ground | Two fields on the desert margin | Dense crop / mixed farm block |
| 10 | Mekong Delta near Cần Thơ, Vietnam | Leafy paddy / dry harvested parcel | Two rice blocks at different growth stages | Fruit-growing block / green rice block |
| 11 | Pampas near Pergamino, Argentina | Green crop / exposed soil | Two similarly colored fields | Pasture / closed row-crop canopy |
| 12 | Rakaia River and Canterbury Plains, New Zealand | Green paddock / gravel bar | Two irrigated grass paddocks | Grass on a river terrace / nearby farm pasture |
| 13 | Mérida outskirts, Yucatán, Mexico | Woodland / urban block | Low scrub / closed tree canopy | Two patches at the urban edge |
| 14 | Serra da Estrela, Portugal | Forested slope / granite outcrop | Shrubland / mountain grassland | Two stands below the high plateau |
| 15 | Maasai Mara, Kenya | Riverine canopy / dry open savanna | Tall-grass patch / short-grass patch | Two savanna patches with different woody cover |
| 16 | Delhi Ridge and Yamuna floodplain, India | Ridge woodland / dense development | Two wooded patches on the ridge | Floodplain crop / grass-covered floodplain |
| 17 | Ica Valley, Peru | Cultivated valley floor / desert sand | Two field blocks near Ica | Patchy orchard / closed crop canopy |
| 18 | Tasmanian Midlands near Campbell Town, Australia | Woodland remnant / dry pasture | Two pasture patches | Open woodland / dense tree stand |
| 19 | Jamaica Bay, New York City, United States | Salt marsh / paved apron | Two vegetated marsh interiors | Upland grassland / coastal meadow |
| 20 | Ebro Delta, Spain | Leafy rice block / harvested dry parcel | Two paddy blocks | Emergent marsh vegetation / green rice block |
| 21 | Orange River near Aussenkehr, Namibia | Vineyard block / bare desert | Two vineyard blocks | Broad riverbank vegetation / cultivated block |
| 22 | Bromo–Tengger, Java, Indonesia | Vegetated caldera rim / volcanic sand | Two sunlit slopes | Scrub-covered slope / forested slope |
| 23 | Cerro San Cristóbal, Santiago, Chile | Wooded park hillside / built-up blocks | Two sunlit hillsides | Dense canopy / open shrub on a comparable slope |
| 24 | South Alligator River floodplain, Kakadu, Australia | Green sedge cover / exposed floodplain soil | Two floodplain grass patches | Paperbark woodland / grass-and-sedge cover |
| 25 | Denali foothills, Alaska, United States | Boreal forest / exposed river gravel | Two sunlit tundra patches | Treeline woodland / shrub tundra |
| 26 | Flevoland, Netherlands | Planted polder field / bare soil | Two adjacent cropland blocks | Grassland / crop block of similar visible color |
| 27 | Souss Valley near Taroudant, Morocco | Orchard block / dry open ground | Two orchard blocks | Cultivated block / foothill scrub |
| 28 | Ili River Delta, Kazakhstan | Green reed bed / desert sand | Two broad reedy areas | Floodplain meadow / reed bed |
| 29 | Llanos near Puerto López, Colombia | Gallery forest / open savanna | Two broad savanna patches | River terrace grass / floodplain grass |
| 30 | Western Viti Levu near Nadi, Fiji | Forested slope / dry grassland | Two cane blocks | Upland tree cover / lowland crop canopy |

Use published scene examples to shortlist crop areas and local habitat descriptions to verify the reveal copy. [NASA’s Okavango Delta imagery](https://science.nasa.gov/earth/earth-observatory/kalahari-and-okavango-delta-38367/) · [NASA’s western Bahia farmland](https://science.nasa.gov/earth/earth-observatory/a-slice-of-iowa-in-brazil-87033/) · [Parks Australia’s Kakadu landscapes](https://kakadu.gov.au/discover/nature/landscapes/) · [National Park Service’s Denali ecology overview](https://www.nps.gov/articles/aps-v5-i1-c2.htm) · [NASA’s Ili River Delta imagery](https://science.nasa.gov/earth/earth-observatory/a-delta-oasis-in-southeastern-kazakhstan-146552/) · [ACIAR’s western Fiji land-use report](https://www.aciar.gov.au/sites/default/files/2023-06/fst-2016-147-final-report.pdf)

## Imagery and answer keys

1. **Select one clear acquisition per location.** Batch-search historical USGS Landsat 8–9 Collection 2 Level-2 surface reflectance, starting with 2024–2025 as a practical search window. Choose dates for local growing seasons and include a backup acquisition when cloud cover, standing water, or terrain shadows obscure the candidate patches. All three rounds for a day use the selected scene. If the footprint lacks three playable comparisons, move to a nearby site with the same landscape type and keep the region in the schedule. Record the product ID, capture date, source, and credit for each puzzle. The unlock date is independent of the imagery date. [USGS Landsat Level-2 products](https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products) · [USGS data access and scene search](https://www.usgs.gov/landsat-missions/landsat-data-access)
2. **Measure the marked land patches.** Select polygons whose interiors cover enough 30 m Landsat pixels for a fair comparison. Use the Collection 2 scale and offset and compute the normalized difference vegetation index (NDVI) from bands 5 and 4 on the native grid. Mask fill, clouds, cirrus, cloud shadows, snow, water, relevant saturation, and invalid NDVI inputs. Keep water visible as geographic context. Use the median valid NDVI within each patch to determine the winner. Start screening at 25 valid interior pixels per patch, 90% valid coverage, and a median NDVI gap of at least 0.15. These are proposed game thresholds to verify in the pilot. [USGS scaling factors](https://www.usgs.gov/faqs/how-do-i-use-a-scale-factor-landsat-level-2-science-products) · [USGS NDVI formula](https://www.usgs.gov/landsat-missions/landsat-normalized-difference-vegetation-index) · [USGS quality flags](https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands)
3. **Check that the reveal is fair.** Keep A and B similarly sized in comparable settings, with outlines inside the valid display area. Reject patches with a misleading visible clue, heavy haze, a cloud edge, poorly resolved vegetation, or an infrared reveal that contradicts the measured answer. Replace an unsuitable pair within the same scene when possible. Balance winning A and B locations across the month. Keep explanations tied to the acquisition and use the median values in the review data to verify every answer.
4. **Export paired imagery.** Render natural color (RGB bands 4, 3, 2) and color infrared (5, 4, 3) for each crop from the same acquisition, with a consistent stretch within each scene and the same extent, projection, and pixel alignment for both exports. Batch the crops. One pair per round yields 180 small display assets for the full month. Load only the selected puzzle’s imagery and prepare the current reveal before the guess is locked. [NASA’s false-color band combinations](https://science.nasa.gov/earth/earth-observatory/how-to-interpret-a-false-color-satellite-image/) · [USGS Landsat band designations](https://www.usgs.gov/faqs/what-are-band-designations-landsat-satellites)

## Implementation

Use a pinned ArcGIS Maps SDK for JavaScript release and one 2D map in `day29/`. Serve the processed crops with the app. Put both images for a round in georeferenced `ImageElement`s on a `MediaLayer`. Give the pair the same north-up Web Mercator bounds and reveal the infrared image by changing element opacity. Draw the two patch polygons in a graphics layer and fit each crop to the available map space. Keep basemap labels out of the puzzle view so the raster and patches stay readable. [ArcGIS MediaLayer](https://developers.arcgis.com/javascript/latest/references/core/layers/MediaLayer/) · [ArcGIS ImageElement](https://developers.arcgis.com/javascript/latest/references/core/layers/support/ImageElement/)

- **Puzzle manifest.** Store each stable puzzle ID, unlock date, display location, Landsat reference, and three ordered rounds. A round carries its two asset paths, projected bounds, A/B geometries, accessible clue text, answer, and reveal copy. Keep per-patch sample counts and medians in the content audit so the published results can be reproduced.
- **Player state.** Store locked choices by puzzle ID. Restore the current position from the ordered guesses. Derive the score and share text from those guesses and the answer key. Keep the date resolver, image-loading state, and scoring logic independent of the map view.
- **Loading and failure.** Keep round controls unavailable until both aligned views are ready. On an asset error, offer **Retry** and preserve all locked guesses. Load the next pair while the current reveal is on screen when practical. Check that initial play fetches the current pair, with at most one upcoming pair prefetched, rather than downloading the month.
- **Adding content.** Use the repeatable export workflow to make the assets and add dated records after the last published puzzle. Validate asset paths, answer keys, and the schedule before publishing each batch. The app selects the dated puzzle from files already served by GitHub Pages.

## Ready for launch

- **Pilot.** Build the Brawley opener end to end. Test the same scoring and export workflow on Okavango floodplain and Denali foothill crops before producing the full set. Check crop alignment, distinguishability of patches on a phone, the median NDVI rule, and the readability of the reveal in all three environments. Confirm the export size and the copy/share flow.
- **Content.** Validate 30 unique IDs and locations, five locations per world region, 30 consecutive Pacific dates, exactly three distinct rounds per puzzle, and all 90 answer keys and image pairs. Visually inspect each natural/infrared pair and verify source date and attribution. Review the full month for landscape variety and obvious A/B patterns.
- **Schedule and scores.** Test both sides of midnight Pacific from browsers in different time zones, daylight-saving boundaries, an in-progress game at rollover, reloads during all rounds, direct links to released and future puzzles, and the archive after Day 30. Check scores from 0/3 through 3/3 and confirm another player opening a share link sees their own game state.
- **Public preview.** Test a signed-out GitHub Pages preview on phone and desktop. Check keyboard play, screen-reader announcements, image failure and retry, and direct clipboard copying with a manual fallback. Run the repository’s `npm run check` before publication.

## Review decisions

- **Geography.** Open in Brawley, rotate across six world regions, and close on western Viti Levu. Give each day a different location and vary the landscape types throughout the month.
- **Schedule.** Use midnight Pacific and 30 consecutive dates starting on the first public play date. Keep every unlocked puzzle available afterward.
- **Game format.** Use three vegetation comparisons per day, with immediate infrared reveals and a score players can share without spoilers. The scene, outlines, and measurement determine each answer during production.
