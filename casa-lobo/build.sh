#!/bin/bash
# Builds Casa Lobo without Gradle: resources -> classes -> dex -> signed APK.
# Needs an Android SDK with build-tools 34.0.0 and platforms/android-30, and a JDK 17.
#   ANDROID_SDK        path to the SDK (default: ../sdk next to this folder)
#   JAVA_HOME          a JDK 17 (a jdk-17* folder inside the SDK wins when present)
#   CASALOBO_KEYSTORE  signing keystore (default: ./casalobo.keystore; created on the first build)
#   CASALOBO_KS_PASS   the keystore password (required)
# Any of these can live in ../secrets/build.env, which is read when present and never committed.
set -e
cd "$(dirname "$0")"
[ -f ../secrets/build.env ] && . ../secrets/build.env
SDK=${ANDROID_SDK:-$(cd .. && pwd)/sdk}; BT=$SDK/build-tools/34.0.0; PLAT=$SDK/platforms/android-30/android.jar
[ -f "$PLAT" ] || { echo "No Android SDK at $SDK (set ANDROID_SDK)"; exit 1; }
J=$(ls -d "$SDK"/jdk-17*/Contents/Home 2>/dev/null | head -1); [ -n "$J" ] && export JAVA_HOME="$J"
[ -n "$JAVA_HOME" ] && export PATH="$JAVA_HOME/bin:$PATH"
KS=${CASALOBO_KEYSTORE:-casalobo.keystore}
: "${CASALOBO_KS_PASS:?set CASALOBO_KS_PASS to the keystore password (or put it in ../secrets/build.env)}"
export CASALOBO_KS_PASS
rm -rf out && mkdir -p out/res out/gen out/cls out/dex
$BT/aapt2 compile --dir res -o out/res/res.zip
$BT/aapt2 link -o out/base.apk -I $PLAT --manifest AndroidManifest.xml -A assets --java out/gen out/res/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath $PLAT -d out/cls $(find src out/gen -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^1 warning\|^[0-9]* warnings" || true
$BT/d8 --min-api 25 --lib $PLAT --output out/dex $(find out/cls -name '*.class')
cp out/base.apk out/unsigned.apk && (cd out/dex && zip -q -j ../unsigned.apk classes.dex)
$BT/zipalign -f 4 out/unsigned.apk out/aligned.apk
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass:env CASALOBO_KS_PASS -keypass:env CASALOBO_KS_PASS -alias casalobo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Casa Lobo" >/dev/null 2>&1
$BT/apksigner sign --ks "$KS" --ks-pass env:CASALOBO_KS_PASS --key-pass env:CASALOBO_KS_PASS --out casa-lobo.apk out/aligned.apk
$BT/apksigner verify casa-lobo.apk && ls -la casa-lobo.apk
