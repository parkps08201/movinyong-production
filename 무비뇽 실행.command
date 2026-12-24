#!/bin/zsh
cd "${0:A:h}" || exit 1
url=http://127.0.0.1:4291
if curl -fs "$url/api/status" | grep -Eq '^(true|false)$'; then
 open "$url"
 exit
fi
nodebin=$(command -v node || echo /usr/local/bin/node)
[[ -x "$nodebin" ]] || nodebin="$HOME/.nvm/versions/node/v26.15.1/bin/node"
(sleep 1; open "$url") &
"$nodebin" server.mjs
