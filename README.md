# Leonida · GTA VI field guide

**[Read in English](https://kevincusnir.com/leonida)**  ·  **[Leer en español](https://kevincusnir.com/leonida/es)**  ·  [Explore the map](https://liriothteltanion.github.io/LeonidaGuide/#3d)  ·  [Sources and credits](docs/CREDITS.md)

**[Save mission progress across devices](https://leonida-guide.kevincusnir.chatgpt.site/#copia)** · [Guardar misiones en mi cuenta](https://leonida-guide.kevincusnir.chatgpt.site/es.html#copia)

Pick up where you left off. Leonida pairs a mission journal with an interactive map. Mark one objective, switch languages, and the guide opens the same mission with your checkmark intact.

[![Jason and Lucia overlooking the Keys, with the next objective and map controls](images/cover.jpg)](https://liriothteltanion.github.io/LeonidaGuide/)

> **Spoilers ahead.** An independent fan project. Mission details and pin locations come from community research and can change. The artwork illustrates the guide. It is not gameplay footage.

## 🎮 Try it in a minute

<img align="right" width="195" src="images/lucia.jpg" alt="Mobile mission reader with the language switch, checklist, and spoiler summary">

1. Open the [first mission](https://liriothteltanion.github.io/LeonidaGuide/#m1). Check the first task under **View objectives**.
2. Select **Español** in the reader. The mission ID stays in the address bar and the checked step carries over.
3. Open the [map](https://liriothteltanion.github.io/LeonidaGuide/#3d). Filter by a collection, zoom in, then track a visit separately from a pickup.
4. Open **Backup** before changing browsers. Export the JSON file and keep it private. It can include your own text.

The Pages edition ([English](https://liriothteltanion.github.io/LeonidaGuide/) · [Español](https://liriothteltanion.github.io/LeonidaGuide/es.html)) runs without sign-in. Progress is stored for this browser and site. Clearing browser data also clears the local journal. The guide never reads or modifies console saves. Optional **Online photos** requests images from external publishers.

On the [hosted guide](https://leonida-guide.kevincusnir.chatgpt.site/), open **Backup** and select **Check my backup**. Sign in to save or restore mission checkmarks. Notes, map pins and decisions stay on your device. Each website has separate browser storage. To switch from Pages, export a JSON backup there and import it on the hosted guide.

### Inside the guide

| Section | Contents |
| --- | --- |
| [Mission gallery](https://liriothteltanion.github.io/LeonidaGuide/#fotos) | 150 story and 50 side missions, with 1,007 individual objectives |
| [Decisions](https://liriothteltanion.github.io/LeonidaGuide/#decisiones) | 39 choices across 35 missions |
| [Atlas](https://liriothteltanion.github.io/LeonidaGuide/#atlas8) | 10,777 locations across 109 categories, including 224 mission links |
| [Journal](https://liriothteltanion.github.io/LeonidaGuide/#partida) | Progress, notes and routes across 2,182 guide entries |

[![The Leonida map with buildings, street labels, collection markers and a matching location list](images/1440-3d.jpg)](https://liriothteltanion.github.io/LeonidaGuide/#3d)

### From a city block to a video chapter

<p>
  <a href="https://kevincusnir.com/leonida#3d"><img src="images/atlas-street.jpg" width="72%" alt="Three cars on a sunlit street between towers, seen from above in the illustrative map" /></a>
  <a href="https://kevincusnir.com/leonida/es#paseos"><img src="images/tours-es.jpg" width="21%" alt="Spanish area selector with timed links to videos from Vice City to Ambrosia" /></a>
</p>

The 3D view zooms to 420× for a closer look at façades, roofs, shadows and passing vehicles. The flat view stops at 140×. Traffic is illustrative and can be switched off. Building details and vehicle positions are approximations. The map falls back to Canvas if WebGL is lost.

[Area videos](https://kevincusnir.com/leonida#paseos) · [Vídeos por zona](https://kevincusnir.com/leonida/es#paseos) opens a bilingual index of 47 long-form videos. The 86 areas have different coverage. Some have a dedicated walk and others share a chapter, a flight or a mission. Times come from public video listings. Opening a video takes you to YouTube.

## How the guide works

- **One reader, two editions.** Each HTML entry point loads its own stories and records. Both use the same IDs for progress. English labels never serve as database keys.
- **Map layers.** Canvas handles markers and the flat map. The [WebGL renderer](renderer/motor3d.js) uses Three.js and [custom shaders](renderer/shaders.js) to draw the city. Heights are illustrative. Choose the flat view on a slower device.
- **Reproducible checks.** Node checks structural parity, sources, step counts, mission artwork and pin references. These checks cannot verify the accuracy of a walkthrough or availability of every external site.

### Filtering 10,777 locations

The [Blood kernel](blood/package/atlas.blood) compiles to a 5,416-byte WebAssembly module. It selects up to five nearby stops in one pass and scans a compact index for structured filters and falls back to JavaScript when needed. The reader defers 33.7 MB of uncompressed map data until needed. [Architecture and benchmarks](server/integration.md) · [Optional account checkpoints](server/README.md)

[Lucia’s prologue](images/lucia.jpg) · [Jason at the marina](images/jason.jpg) · [Previous cover](images/1440-home.jpg)

With Playwright and Chromium available, run `node tests/atlas.browser.mjs` to check map zoom, keyboard focus, selection, language switching and context loss. Run it again with `--disable-webgl` to check the Canvas path directly.

### Run locally

Use a local HTTP server for consistent browser storage and asset loading. No API key or package installation is needed for the Pages edition.

```sh
git clone https://github.com/LiriothTeltanion/LeonidaGuide.git
cd LeonidaGuide
node --test tests/*.test.mjs
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the English guide](http://127.0.0.1:8080/) or [la guía en español](http://127.0.0.1:8080/es.html). Use Node.js 24 for the checks.

## Help improve a location

Open an issue with the mission number or map category, what you saw, game version and a public source if available. Avoid private saves, account information and spoilers in issue titles. Please review the [source-specific reuse terms](docs/CREDITS.md) before contributing media.

[Kevin Cusnir](https://github.com/LiriothTeltanion) · [More projects and music](https://linktr.ee/kevincusnir)

Built with AI-assisted tooling; I reviewed, tested and can explain every change.
