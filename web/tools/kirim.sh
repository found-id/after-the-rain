#!/bin/sh
# Bangun lalu kirim ke VPS: sh tools/kirim.sh   (batal: ssh mygeminiku 'cd /srv/projects/rain && mv dist dist.batal && mv dist.lama dist')
set -e
cd "$(dirname "$0")/.."
node tools/build.mjs
tar -C dist --exclude='*.br' --exclude='index.html.gz' -czf - . | ssh -o BatchMode=yes mygeminiku 'set -e; mkdir -p /srv/projects/rain; cd /srv/projects/rain; rm -rf dist.baru; mkdir dist.baru; tar --no-same-owner -xzf - -C dist.baru; chmod -R u=rwX,go=rX dist.baru; test -s dist.baru/index.html; rm -rf dist.lama; [ -d dist ] && mv dist dist.lama; mv dist.baru dist; du -sh dist'
