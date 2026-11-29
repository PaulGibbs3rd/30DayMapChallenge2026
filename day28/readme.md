# A Seattle map you can read by touch

Day 28 · Touch · November 28, 2026

I built a 3D-printable map of the blocks around Seattle’s Washington Talking Book & Braille Library for the Day 28 Touch prompt. A star marks the library entrance near 9th Avenue and Lenora Street. The 250 mm square plate includes a raised title in print and uncontracted Braille, an arrow pointing to grid north, and a touch key on the same plate.

![Slicer view of a square Seattle tactile map. Raised print and Braille sit above the street network beside a north arrow. A white star marks the library near the center. Green walking features, white roads, and blue buildings correspond to the tactile key below.](assets/seattle-braille-library-slicer.png)

*Slicer preview of the Washington Talking Book & Braille Library plate. The upper band holds the title and north arrow. The lower band holds the touch key.*

The key repeats the map’s patterns in raised form, with a continuous rib for a road, spaced dots for a sidewalk, diagonal ribs for a building, and three raised bars for a marked crossing. A matching star is labeled **You are here** in print and Braille. The colors in the slicer preview distinguish the filament assignments. The raised patterns carry that information by touch.

[Download the 250 mm Seattle 3MF](print/seattle-braille-library-square.3mf) · [ArcGIS Pro add-in and source](https://github.com/PaulGibbs3rd/STL-Export-ArcGIS-Pro) · [Built-in Seattle recipe](https://github.com/PaulGibbs3rd/STL-Export-ArcGIS-Pro/blob/main/Tactile/Samples/Seattle-Braille-Library.json)

## What data you need

For a new location, load **at least one queryable vector feature layer** with a defined coordinate system into a 2D map or local scene in ArcGIS Pro. For a street map like this one, load roads, sidewalks, and buildings together with crossings. A web basemap can help locate the area. The add-in reads feature geometry from the layers you select and takes terrain heights from a separate elevation source.

| Layer | ArcGIS Pro input | Use |
| --- | --- | --- |
| Roads | Polyline centerlines | Use for the road network. Centerlines also help orient crossings that are supplied as points. |
| Sidewalks | Polylines | Use mapped pedestrian lines. Add both sides of a street when you want the print to show both. |
| Buildings | Footprint polygons | Use actual footprints. Print relief is configurable, so source building heights are optional. |
| Marked crossings | Polylines or points | Optional. Lines should follow the pedestrian travel direction. Points give locations. A crossed-street name such as `ONSTREET` and nearby roads help infer the direction. |
| Terrain | Single-band elevation raster or Scene Ground | Optional for a flat plate and needed for terrain relief. Use valid elevation values across the print area and set the source’s vertical units. |
| You are here | One reference point or manual placement | Optional. Use a point at the entrance or landmark inside the print area, or place the star on the 3D preview. |

Separate role-ready layers are the simplest setup. A file geodatabase or a queryable feature service works. For Overture, extract the local building footprints and transportation lines and load them into ArcGIS Pro as feature layers. If you use a shared transportation layer, expose the scalar `subtype`, `class`, and `subclass` fields for filtering, or use an explicit `tactile_role` field. Materialize sidewalk and crossing spans as their own geometries before loading them. Use known crossing or sidewalk inventories when coverage matters. [Overture transportation schema](https://docs.overturemaps.org/schema/reference/transportation/segment/)

## Build and export a tactile map

1. Install the [v1.3 ArcGIS Pro add-in](https://github.com/PaulGibbs3rd/STL-Export-ArcGIS-Pro/blob/main/STL%20Export%20Tool.esriAddinX) on Windows with ArcGIS Pro 3.7 and open **STL Export → Tactile Map**. Click **Braille Library** to try the embedded Day 28 recipe. The example includes its features and sampled terrain.
2. For your own map, add the local source layers, click **Refresh layers**, and assign each layer to its role. Select an elevation raster or **Scene Ground** and set the source elevation units if you want terrain. Enter a title and source credits.
3. Choose **Square** for a title, north arrow, and touch key on the same plate. Set the width to fit the printer. Click **Draw print area**, drag around the blocks you want, then click **Build from drawn area**. You can also build from the current extent. Start with a few blocks so the symbols stay far enough apart to follow by touch.
4. Assign a **Reference point layer** or use **Place star** and click the preview. Inspect the map in **Top**, **Side**, and **Isometric** views. Check crossing direction against the source and review any displacement notes. Set **Walking bearing (°)** for individual crossings if needed. Use the role settings to adjust feature widths, relief, and filament slots, then click **Apply plate and role edits**.
5. Check **I reviewed the current model** and choose **Export STL, 3MF and legend**. The export includes the map, a separate optional key, a saved recipe, and a print guide. Choose the multipart **3MF** for filament assignment. Open it in OrcaSlicer, select the Snapmaker U1 profile, match the four part slots to your loaded spools, and check the sliced layers. Use **STL** for a single-material mesh.

## Seattle data sources

- **Roads and buildings** came from Overture Maps release `2026-11-18.0`. © OpenStreetMap contributors and applicable Overture sources. ODbL applies to the Overture-derived data. [Overture attribution and licensing](https://docs.overturemaps.org/attribution/) · [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)
- **Sidewalks and active marked crossings** came from Seattle Department of Transportation. [Seattle sidewalk lines](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Sidewalks_CDL/FeatureServer/0) · [Seattle marked crossings](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Marked_Crosswalks_%28Active%29/FeatureServer/0)
- **Terrain** came from the USGS National Map 3D Elevation Program bare-earth elevation data in meters. [USGS 3DEP](https://www.usgs.gov/3d-elevation-program)
- **Library reference** used Seattle address and frontage context and the Washington Secretary of State’s directions. The star marks an estimated location at 9th Avenue and Lenora Street. [Library directions](https://www.sos.wa.gov/vi/node/13745)

## Print verification

I checked the exported mesh for closed surfaces and sliced the four-part model in OrcaSlicer using a Snapmaker U1 profile with a 0.4 mm nozzle and 0.12 mm layers. Physical print quality and tactile readability still need testing.

[Day 28 project page](https://paulgibbs3rd.github.io/30DayMapChallenge2026/day28/) · [All challenge days](../directory/)
