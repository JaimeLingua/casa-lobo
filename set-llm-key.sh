#!/bin/bash
# Create an API key at https://platform.claude.com/settings/keys (name it "casa-lobo-tv"), press Copy, then run this.
# It reads the clipboard, stores the key in secrets/config.json (never printed) and sends it to the TV.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
KEY="$(pbpaste | tr -d '[:space:]')"
if ! [[ "$KEY" =~ ^sk-ant-[0-9A-Za-z_-]{40,}$ ]]; then echo "The clipboard does not hold an Anthropic API key (it starts with sk-ant-)."; exit 1; fi
KEY="$KEY" python3 - "$DIR/secrets/config.json" <<'PY'
import json,os,sys
p=sys.argv[1]; c=json.load(open(p)); c["llmKey"]=os.environ["KEY"]; json.dump(c,open(p,"w"))
PY
echo "key saved"; "$DIR/push-config.sh"
