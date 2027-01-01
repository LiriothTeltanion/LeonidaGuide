# Atlas and checkpoints

The [Blood 0.0.29 kernel](../blood/package/atlas.blood) compiles to a 4,741-byte WebAssembly module. It scans a compact index for structured filters. JavaScript handles text, sorting and drawing, and takes over if WebAssembly fails. The [parity harness](../blood/tests/parity.mjs) compares the two implementations. See the [build notes](../blood/README.md) for reproducible steps.

The first page defers both map layers. Their separate scripts total 33.7 MB before compression. The [checkpoint service](README.md) adds account-based backups on the hosted site. GitHub Pages remains fully local.
