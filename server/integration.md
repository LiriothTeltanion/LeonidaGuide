# Atlas and checkpoints

The [Blood 0.0.29 kernel](../blood/package/atlas.blood) compiles to a 5,416-byte WebAssembly module. It selects up to five nearby stops in one pass and scans a compact index for structured filters. JavaScript handles text, sorting and drawing, and takes over if WebAssembly fails. The [parity harness](../blood/tests/parity.mjs) compares the two implementations. See the [build notes](../blood/README.md) for reproducible steps.

The first page defers both map layers. Their separate scripts total 33.7 MB before compression. The [checkpoint service](README.md) adds account-based backups on the hosted site. GitHub Pages remains fully local.

## Nearby places

Three independent runs in Chromium 159 on Windows used 13 timing rounds each. For 10,777 map points with 177 synthetic progress marks, the median query took 4.846 ms for a full sort, 0.408 ms for the one-pass Blood adapter and 0.415 ms for the equivalent JavaScript algorithm. These are query timings, excluding map rendering. The improvement comes primarily from changing the algorithm. The original JavaScript sort remains available when WebAssembly is unavailable. [Parity and failure cases](../blood/tests/nearest.mjs) exercise tied distances, changed flags, ordering and fallback.
