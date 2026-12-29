#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
: "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK containing platform 35 and build tools}"
: "${ANDROID_KEYSTORE:?Set ANDROID_KEYSTORE to the app signing keystore}"
: "${ANDROID_KEY_ALIAS:?Set ANDROID_KEY_ALIAS to the app signing key alias}"
: "${ANDROID_KEY_PASSWORD_FILE:?Set ANDROID_KEY_PASSWORD_FILE to the signing password file}"
TOOLS=${ANDROID_BUILD_TOOLS:-"$ANDROID_HOME/build-tools/35.0.0"}
PLATFORM=${ANDROID_PLATFORM_JAR:-"$ANDROID_HOME/platforms/android-35/android.jar"}
RESOURCES=${ANDROID_RESOURCES_JAR:-"$PLATFORM"}
AAPT=${AAPT:-"$TOOLS/aapt"}
D8=${D8:-"$TOOLS/d8"}
ZIPALIGN=${ZIPALIGN:-"$TOOLS/zipalign"}
APKSIGNER=${APKSIGNER:-"$TOOLS/apksigner"}
mkdir -p "$ROOT/android/build"
BUILD=$(mktemp -d "$ROOT/android/build/run.XXXXXXXX")
mkdir -p "$BUILD/assets/www" "$BUILD/res/drawable-nodpi" "$BUILD/classes" "$BUILD/dex"
cp -R "$ROOT/android/res/." "$BUILD/res/"
cp "$ROOT"/*.js "$ROOT"/*.css "$ROOT"/*.html "$ROOT"/*.png "$ROOT"/*.svg "$ROOT/manifest.webmanifest" "$BUILD/assets/www/"
cp "$ROOT/android/android-start.html" "$BUILD/assets/www/"
cp "$ROOT/android/bridge.js" "$BUILD/assets/android-bridge.js"
cp "$ROOT/icon-192.png" "$BUILD/res/drawable-nodpi/icon.png"
"$AAPT" package -f -M "$ROOT/android/AndroidManifest.xml" -S "$BUILD/res" -A "$BUILD/assets" -I "$RESOURCES" -F "$BUILD/unsigned.apk"
javac --release 8 -classpath "$PLATFORM" -d "$BUILD/classes" "$ROOT/android/src/com/bagamoyo/farmmanager/MainActivity.java"
if [ -n "${D8_JAR:-}" ]; then
    java -cp "$D8_JAR" com.android.tools.r8.D8 --min-api 26 --lib "$PLATFORM" --output "$BUILD/dex" "$BUILD"/classes/com/bagamoyo/farmmanager/*.class
else
    "$D8" --min-api 26 --lib "$PLATFORM" --output "$BUILD/dex" "$BUILD"/classes/com/bagamoyo/farmmanager/*.class
fi
(cd "$BUILD/dex" && zip -q "$BUILD/unsigned.apk" classes.dex)
"$ZIPALIGN" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
if [ -n "${APKSIGNER_JAR:-}" ]; then
    java -jar "$APKSIGNER_JAR" sign --ks "$ANDROID_KEYSTORE" --ks-key-alias "$ANDROID_KEY_ALIAS" \
        --ks-pass "file:$ANDROID_KEY_PASSWORD_FILE" \
        --out "$ROOT/android/build/farm-manager.apk" "$BUILD/aligned.apk"
    java -jar "$APKSIGNER_JAR" verify "$ROOT/android/build/farm-manager.apk"
else
    "$APKSIGNER" sign --ks "$ANDROID_KEYSTORE" --ks-key-alias "$ANDROID_KEY_ALIAS" \
        --ks-pass "file:$ANDROID_KEY_PASSWORD_FILE" \
        --out "$ROOT/android/build/farm-manager.apk" "$BUILD/aligned.apk"
    "$APKSIGNER" verify "$ROOT/android/build/farm-manager.apk"
fi
printf 'Built %s\n' "$ROOT/android/build/farm-manager.apk"
