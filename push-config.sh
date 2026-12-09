#!/bin/bash
# Sends secrets/config.json to the Casa Lobo app on the TV (its private storage) and reloads the home screen.
# TV=<ip:port> is the TV's adb address, e.g. TV=192.168.1.40:5555 ./push-config.sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"; ADB="${ADB:-adb}"; S="${TV:?set TV to the TV adb address, e.g. 192.168.1.40:5555}"
"$ADB" connect "$S" >/dev/null
B64=$(base64 < "$DIR/secrets/config.json" | tr -d '\n')
"$ADB" -s "$S" shell "am broadcast -n io.casalobo.home/.ConfigReceiver --es b64 $B64" | grep -o "result=[0-9]*"
"$ADB" -s "$S" shell "am start -n io.casalobo.home/.MainActivity --ez reload true" >/dev/null
echo "config sent, home reloaded"
