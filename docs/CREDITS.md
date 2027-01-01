# Sources and reuse

Leonida is an independent fan reference. Grand Theft Auto and its marks belong to their respective owners. Rockstar Games and Take-Two are not affiliated with this project. Plot details and map locations are community research. They can differ by game version.

## Maps

- The street network and footprint layer is a separate derived database, © [OpenGTAMap contributors](https://opengtamap.org/db/), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Download the complete [encoded database](data/open-map.js) and read the decoder in the streets83 function in [guide.js](guide.js). The guide selects and quantizes features, groups line segments and extrudes 9,896 building outlines. Heights and textures are illustrative. [Scene buffers](mundo/mundo.js) derived from this data are available under the same terms.
- The alternative raster map uses [YANIS v18 tiles](https://github.com/rolux/gtadb.org/tree/2e9e194b497d7a1a7da4f2288c1065dc0b913e80/maps/tiles/6/yanis%2C18) by Yanis and contributors. GTA VI Map Tiles and GTA VI Landmarks Data © 2025–2026 GTADB.ORG and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The guide packages and scales tiles for local viewing and adds interactive markers.
- Map markers and categories draw on [GTA6Help data and credits](https://gta6help.com/map/data/), [GTADB](https://map.gtadb.org/) and [Open GTA 6 Map](https://github.com/fbritoferreira/gta6/tree/79416f554b6412a4438cdbde24302a6b7cd28945/public/data) © 2026 fbritoferreira and contributors. Their CC BY 4.0 data is selected, deduplicated, translated and aligned to a north-up coordinate system. Individual source identifiers and accuracy flags remain in [the index](data/geography.js). The GTA6Help credits describe additional permissions for GTAVIMap by jeanropke. Check the source-specific permissions before redistributing third-party material.
- Building names, enterable places and real-life counterparts come from GTA VI Landmarks Data © GTADB.ORG and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The guide [selects, merges and corrects areas](data/landmarks.js), and translates names into Spanish. Entries marked as leaks and source captures are left out.
- Safe codes come from [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Players reported them and the guide has not tested each one.
- The reference geography includes Florida names and simplified boundaries from the U.S. Census Bureau [2024 Cartographic Boundary Files](https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.2024.html) and [Gazetteer Files](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html).

## Art, editorial sources and software

The drawings of shops, vehicles, products and buildings are fan illustrations made for this guide. They follow how each place looks in the game, including its invented brand names, which belong to Rockstar Games and Take-Two. They are not official assets and no game files are included. Rights holders can request changes through an [issue](https://github.com/LiriothTeltanion/LeonidaGuide/issues).

One-time finds, secrets and encounters are described in our own words from [Conquest Capped](https://conquestcapped.com/guides/gta-6/missables/), [GTA6 Missables Tracker](https://github.com/ThEPaSh87/GTA6-Missables-Tracker), [Gamertag Mythras](https://gamertagmythras.com/blog/gta-6/gta-6-easter-eggs-secrets), [GTABase](https://www.gtabase.com/gta-6/map/?feature=random-event), [GTA 6 Wiki](https://thegameswiki.com/gta6/wiki/unique-weapons), [GTA 6 safe codes checklist](https://github.com/599259501/gta6-safe-codes-checklist) and [GTA6Help](https://gta6help.com/map/). The guide notes when a single source reports something. The gallery links to official screenshots hosted by [GTA BOOM](https://www.gtaboom.com/) and stores no copies.

The [area video index](data/tours.js) credits each channel and links to the original YouTube page. Titles in the guide describe the route in each language. Times were checked against public listings and chapter markers on 1 January 2027. A route that begins at a landmark has no known local duration unless a chapter marks its end. The filter excludes these untimed stops, shared chapters, flights, collectibles and story sequences. Video and audio stay on YouTube.

The mission cards use illustrations from this project. The images in the README are browser captures of the guide. The illustrations do not document actual gameplay. The optional photo viewer requests images from third-party publishers. The guide links to their original material and does not grant rights to it.

Open **Sources** in the guide to inspect individual citations, including [PowerPyx](https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/), [GTA BOOM](https://www.gtaboom.com/) and [Vandal](https://vandal.elespanol.com/). Linked pages may be in a different language or contain spoilers. References can change or disappear.

The renderer bundles [Three.js](https://threejs.org/) under its [MIT license](THREE-LICENSE.txt). The readable [renderer and shader sources](../renderer/) accompany the compiled module.

The structured atlas filter is compiled with [Blood](https://github.com/anomalyco/blood/releases/tag/v0.0.29). Its [license](../blood/LICENSE-Blood.txt) accompanies the WebAssembly module. The [classic tile data](data/classic.js) is served separately from the searchable marker index.
