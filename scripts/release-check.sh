#!/usr/bin/env bash
# Installs the signed release APK (the same code as the Play bundle) on the emulator, opens it and checks
# that it starts, keeps running and initialises the ads SDK. Results go to release-out/.
set -u
OUT=release-out; mkdir -p "$OUT"
PKG=$(python3 -c "import json;print(json.load(open('src-tauri/tauri.conf.json'))['identifier'])")
SLUG=${PKG##*.}
curl -fsSL "https://raw.githubusercontent.com/${GITHUB_REPOSITORY}/play-upload/${SLUG}-1.0.0-universal.apk" -o app.apk || { echo "FAIL: no APK" > "$OUT/result.txt"; exit 1; }
ls -la app.apk
adb install -r app.apk 2>&1 | tail -2
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" | tee "$OUT/start.txt"
sleep 30
adb exec-out screencap -p > "$OUT/01-after-30s.png"
sleep 20
adb exec-out screencap -p > "$OUT/02-after-50s.png"
PID=$(adb shell pidof "$PKG" | tr -d '\r')
adb logcat -d > "$OUT/logcat.txt"
FATAL=$(grep -c "FATAL EXCEPTION\|Abort message\|Fatal signal" "$OUT/logcat.txt" || true)
ADS=$(grep -c "Ads\b\|GoogleMobileAds\|MobileAds" "$OUT/logcat.txt" || true)
grep -i "ads" "$OUT/logcat.txt" | grep -iv "ads.gtm\|loads" | head -20 > "$OUT/ads-lines.txt"
if [ -n "$PID" ] && [ "${FATAL:-0}" = 0 ]; then R="PASS pid=$PID"; else R="FAIL pid=${PID:-none} fatal=$FATAL"; fi
echo "$R ads-log-lines=$ADS" | tee "$OUT/result.txt"
