#!/bin/bash
# Builds the cast's GLBs with Bob and compresses them (meshopt). Usage: build.sh <out dir> name.pipe...
set -e
OUT=$1; shift
mkdir -p "$OUT" /tmp/castraw
for f in "$@"; do
  n=$(basename "$f" .pipe)
  if grep -q '^rig = skeleton' "$f"; then /home/claude/tools/bob/bob eval -q "$f" --out /tmp/castraw/$n.glb; else /home/claude/tools/bob/bob eval -q "$f" --scene --out /tmp/castraw/$n.glb; fi
  /tmp/gt/node_modules/.bin/gltf-transform optimize /tmp/castraw/$n.glb "$OUT/$n.glb" --compress meshopt --texture-compress false --simplify false --join false --instance false --flatten false --palette false >/dev/null
  echo "$n: $(stat -c %s "$OUT/$n.glb") bytes"
done
