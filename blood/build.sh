#!/usr/bin/env bash
# Run in Linux or WSL with the official Blood 0.0.29 toolchain, clang and
# wasm-ld on PATH. This step never installs or downloads dependencies.
set -euo pipefail
cd "$(dirname "$0")"
version="$(blood --version)"
case "$version" in
  "blood 0.0.29 "*) ;;
  *) printf 'Expected Blood 0.0.29, found %s\n' "$version" >&2; exit 1 ;;
esac
export BLOOD_JOBS=2 BLOOD_OFFLINE=1
mkdir -p web
(
  cd package
  blood check --offline
  blood test --offline
  blood build atlas.select --target wasm32-unknown-unknown --emit cdylib \
    --opt 3 --offline -o ../web/atlas.wasm
)
sha256sum web/atlas.wasm
# Packaging is a separate Node step so Windows users can build in WSL and
# validate the checked-in JS from Windows without a second Node installation.
