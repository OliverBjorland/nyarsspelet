#!/bin/sh
# Kör innan du publicerar en ändring: ger alla filer ett nytt versionsnummer
# så att webbläsarna hämtar den nya koden direkt (GitHub Pages cachar annars i 10 minuter).
cd "$(dirname "$0")"
v=$(date +%Y%m%d%H%M%S)
printf '{ "v": "%s" }\n' "$v" > version.json
sed -i '' -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$v'#" js/*.js
echo "Version $v"
