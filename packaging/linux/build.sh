#!/usr/bin/env bash
# Runs inside packaging/linux/Dockerfile: copy the read-only source, build deb + AppImage, run the e2e under Xvfb.
set -euo pipefail
# Build output, local app data, keys and generated site files stay on the host: the root .dockerignore
# lists them, in patterns rsync reads the same way Docker does.
rsync -a --delete --exclude-from=/src/.dockerignore /src/ /work/
cd /work
# Dependency install scripts never run while the whole checkout is mounted (as in release.yml).
pnpm install --frozen-lockfile --ignore-scripts
export APPIMAGE_EXTRACT_AND_RUN=1
# BUNDLES=deb skips AppImage (linuxdeploy does not run under x86_64 emulation on Apple Silicon).
bundles="${BUNDLES:-deb,appimage}"
bundle=src-tauri/target/release/bundle
rm -f "$bundle"/deb/*.deb "$bundle"/appimage/*.AppImage "$bundle"/appimage/*-SYSTEM-SOURCE-PACKAGES.txt
if [[ ",$bundles," == *,appimage,* ]]; then
  # The app is compiled once: its notices come from the executable both bundling passes package.
  pnpm exec tauri build --no-bundle
  node scripts/prepare-appimage-licenses.mjs \
    src-tauri/target/release/playpets src-tauri/target/appimage-license-docs
  pnpm exec tauri bundle --bundles "$bundles"
  images=("$bundle"/appimage/*.AppImage)
  node scripts/prepare-appimage-licenses.mjs --appimage \
    "${images[0]}" src-tauri/target/appimage-license-docs
  pnpm exec tauri bundle --bundles "$bundles"
  for image in "$bundle"/appimage/*.AppImage; do
    node scripts/appimage-license.mjs "$image" "${image%.AppImage}-SYSTEM-SOURCE-PACKAGES.txt"
  done
else
  pnpm exec tauri build --bundles "$bundles"
fi
arch=$(uname -m)
mkdir -p /out
cp packaging/licenses/THIRD-PARTY-NOTICES.txt /out/
# A deb-only build never exports an AppImage or notice manifest left in the cache.
rm -f /out/PlayPets_*.deb /out/PlayPets_*.AppImage /out/PlayPets_*-SYSTEM-SOURCE-PACKAGES.txt
cp "$bundle"/deb/*.deb /out/
if [[ ",$bundles," == *,appimage,* ]]; then
  cp "$bundle"/appimage/*.AppImage "$bundle"/appimage/*-SYSTEM-SOURCE-PACKAGES.txt /out/
fi
echo "== e2e ($arch, Xvfb)"
pnpm run test:e2e:linux | tee /out/e2e.log
grep -q "^PASS: tauri e2e" /out/e2e.log
