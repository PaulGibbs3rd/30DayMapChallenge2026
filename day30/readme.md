# Day 30 · Pen, Paper & the Map

November 30, 2026 · 30 Day Map Challenge

[Open the exhibit](index.html) · [All challenge days](../directory/index.html) · [Official theme](https://30daymapchallenge.com/2026/)

The interactive timeline pairs seven archival objects with changes in writing surfaces and tools. Select an era or a pin to read the two histories together, or choose **Read from the beginning** and follow **Next** through the seven folios. On the timeline, the arrow keys move one entry and Home or End jumps to the first or last entry. Each entry has a direct link in the address bar.

Choose **Inspect scan** to open the plate in the exhibit. **Fit to view** shows the whole plate and **Actual size** shows the locally served image at its native pixel dimensions. Scroll the scan to move around it, use Escape to close the reader, or open the archive record for the original catalogue and available higher-resolution images.

## The objects

| Date | Object | Archive and image credit |
| --- | --- | --- |
| Second century BCE | Mawangdui topographic map. Ink on silk. | Hunan Museum. [Public-domain reproduction via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Western_Han_Mawangdui_Silk_Map.JPG). |
| 1320–1350 | Mediterranean portolan. Pen and ink on vellum. | [Library of Congress, Geography and Map Division](https://www.loc.gov/item/2003630429/). |
| 1544 | Battista Agnese’s oval world map. Pen, ink and watercolor on vellum. | [Library of Congress, Geography and Map Division](https://www.loc.gov/item/98687206/). [Public-domain scan via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:1544_Battista_Agnese_Worldmap.jpg). |
| c. 1777 | Manuscript of the lands the Cherokee were forced to cede at the Treaty of DeWitt’s Corner. Pen, ink and watercolor. | [Library of Congress, Geography and Map Division](https://www.loc.gov/item/73691572/). |
| 1810 | William Clark’s manuscript of western North America. Ink on paper. | [Library of Congress, World Digital Library](https://www.loc.gov/resource/gdcwdl.wdl_03057/). |
| 1862 | Jedediah Hotchkiss’s manuscript of the Shenandoah Valley. | [Library of Congress, Geography and Map Division](https://www.loc.gov/item/99446754/). |
| 1931–1945 | Harry Beck’s Underground diagram and László József Bíró’s ballpoint mechanism. The exhibit shows the first sheet of Bíró’s 1945 patent drawings. | [London Transport Museum](https://library.ltmuseum.co.uk/portal/Default/en-GB/RecordView/Index/106) and [U.S. Patent 2,390,636](https://patents.google.com/patent/US2390636A/en). |

The exhibit links to the object records and the history sources alongside each entry. JPEGs in `assets/` are web-size copies of those archival photographs, scans and patent drawings. The maps and illustrations are archival material. The locator land geometry is from [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) under the [public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/).

The heading uses a detail of the same [Mediterranean portolan](https://www.loc.gov/item/2003630429/) featured in the timeline. The colour treatment in the heading leaves the archival plate in the exhibit in its original colours.

## Reading the locator

The map uses modern coastlines. A pin identifies a place connected to an object, such as Genoa for the portolan’s probable production site or Changsha for the silk map’s excavation. Its caption explains the connection. The chapter on diagrams and ballpoints has two pins for London and Buenos Aires. The geographic display is an index to the stories and the archival scans retain their original orientations.

## Local preview

Run `npm run dev` in the repository root and open the `/30DayMapChallenge2026/day30/` route on the local server. The [ArcGIS Maps SDK for JavaScript](https://developers.arcgis.com/javascript/latest/references/map-components/components/arcgis-map/) and Calcite enhance the locator with map navigation. The timeline and a clickable overview still run when the SDK cannot load. Archival images and land geometry are served from the project.
