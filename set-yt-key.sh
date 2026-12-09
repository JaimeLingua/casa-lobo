#!/bin/bash
# Copy the YouTube Data API key in the Google Cloud console, then run this. It reads the clipboard,
# stores the key in secrets/config.json (never printed) and sends it to the TV.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
KEY="$(pbpaste | tr -d '[:space:]')"
if ! [[ "$KEY" =~ ^AIza[0-9A-Za-z_-]{35}$ ]]; then echo "The clipboard does not hold a Google API key (it starts with AIza and has 39 characters)."; exit 1; fi
KEY="$KEY" python3 - "$DIR/secrets/config.json" <<'PY'
import json,os,sys
p=sys.argv[1]; c=json.load(open(p)); c["ytKey"]=os.environ["KEY"]; json.dump(c,open(p,"w"))
PY
echo "key saved"; "$DIR/push-config.sh"
