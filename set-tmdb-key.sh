#!/bin/bash
# Copy the "API Key" on https://www.themoviedb.org/settings/api, then run this. It reads the clipboard,
# stores the key in secrets/config.json (never printed) and sends it to the TV.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
KEY="$(pbpaste | tr -d '[:space:]')"
if ! [[ "$KEY" =~ ^[a-f0-9]{32}$ ]]; then echo "The clipboard does not hold a TMDB API key (32 letters and digits). Copy the short 'API Key', not the long token."; exit 1; fi
KEY="$KEY" python3 - "$DIR/secrets/config.json" <<'PY'
import json,os,sys
p=sys.argv[1]; c=json.load(open(p)); c["tmdbKey"]=os.environ["KEY"]; json.dump(c,open(p,"w"))
PY
echo "key saved"; "$DIR/push-config.sh"
