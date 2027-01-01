# Atlas filters and nearby places in Blood

Leonida can run the map's structured filters and the five-nearest selection in [Blood 0.0.29](https://github.com/anomalyco/blood/releases/tag/v0.0.29), compiled to freestanding WebAssembly. The page needs no Blood installation, server-side runtime or extra request for a binary. It keeps the existing JavaScript path for text search, loading, blocked WebAssembly and errors.

## Where the boundary sits

- [atlas.blood](package/atlas.blood) intersects category, group, required flags and forbidden flags. It returns ascending positions in the source array. [Native tests](package/tests.blood) cover intersections, malformed rows and short output buffers.
- [adapter.js](src/adapter.js) builds an index for each immutable data set and reads current progress on demand. Replace the array, category table or featured set when editing static metadata. Ordinary progress edits, reset and undo do not require a new index.
- Each four-byte row holds category, group, flags and a reserved byte. Zero means any category or group. Flags represent visited, obtained, note present, saved, on route, photo, game file and featured, in low-to-high bit order. The filter receives numeric flags and codes. Names, notes, coordinates and stored records stay in JavaScript.
- The filter reserves eight bytes per place for input and output. The ABI supports up to 255 distinct category codes, 255 groups and one million rows. The adapter validates returned counts and strictly ascending indices, then returns the original point objects. It yields `null` for unsupported inputs. An empty array means a valid query found no matches.
- The guide retains localized text matching, time ordering for routes, map painting and storage. After a trap the adapter remains disabled for the rest of the page load.

## Five nearest pending places

Opening a place offers the next uncollected stop and up to five nearby places from the current results. The guide supplies its own progress lookup and `Math.hypot` distance function. Each eligible distance is calculated once. The adapter writes distances or a negative skip marker to a scratch buffer, so coordinates and notes stay in JavaScript. It reuses space for eight bytes per candidate plus twenty bytes for the five output indices, allocated on demand.

`nearest_pending` scans the candidates once and keeps the best five indices. Equal distances retain the order of the active results, including a time-sorted route. The adapter verifies the expected count, eligibility, bounds, distance order and ties before returning the original point objects. It re-reads progress every time a place opens. An empty result is valid. The guide retains the original JavaScript sort when the module is absent, still loading or blocked, or a check fails.

The main saving comes from avoiding a full sort. A bounded JavaScript selection can achieve comparable timings. The [nearby parity test](tests/nearest.mjs) compares results with a stable full sort across real places, changed flags, reordered routes, ties, empty lists and simulated module failures.

## Browser integration

Use `<script defer src="atlas-blood.js"></script>` before the guide script. Add `'wasm-unsafe-eval'` to the existing `script-src` only. The embedded binary works under `connect-src 'none'`. Sites that prohibit WebAssembly can leave the directive out and continue using the original filter.

```js
const selected = window.LeonidaBlood?.select(
  A8.points, cat, featured83, highlights83, key, group, mode.value, memory.extras8, term,
);
```

Apply `selected ?? originalFilter()` before the existing route sort. `await window.LeonidaBlood.ready` resolves to a boolean. `window.LeonidaBlood.state` is `loading`, `ready` or `fallback`. The app need not delay rendering for initialization.

## Rebuild and verify

Start at the repository root. Ordinary site builds can use the checked-in script. To change the kernel, use the official pinned Blood release with Clang and wasm-ld on Linux or WSL. The reference build used Ubuntu Clang and LLD 22.1.8. Blood is [pre-alpha](https://github.com/anomalyco/blood/blob/v0.0.29/.github/SECURITY.md). Review compiler upgrades, pin the release digest and retest the ABI.

```sh
# Only when changing the Blood source
bash blood/build.sh

# Only when regenerating the distributable
LEONIDA_BUNDLE=docs/atlas-blood.js node blood/pack.mjs

# Checks against the exact script loaded by the guide
LEONIDA_BUNDLE=docs/atlas-blood.js node blood/pack.mjs --check
node blood/tests/parity.mjs docs docs/atlas-blood.js
node blood/tests/nearest.mjs docs docs/atlas-blood.js

# Optional browser smoke with an existing Playwright + Chromium install
node blood/tests/csp.mjs docs/atlas-blood.js
```

On PowerShell set `$env:LEONIDA_BUNDLE = 'docs/atlas-blood.js'` before running the Node commands. The packer rejects host imports and checks the exported symbols. The [Blood license](LICENSE-Blood.txt) accompanies the runtime.

The parity test reads actual public points and featured categories, generates synthetic progress and compares every match by reference and order. It covers all eleven modes, category and family choices, featured-only filtering, edits, resets, repeated reindexing and failure paths. The optional timings compare the complete warmed adapter against the original no-text filter in the same Node process. They exclude rendering, route ordering, storage and navigation. The first index build is timed separately. To skip timing, append `--no-benchmark` to the parity command.

To roll back, remove the optional script from the entry pages while preserving the original JS fallback. The filter does not migrate or modify persisted data.
