#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "$1" in
 setup)
  docker build --platform linux/amd64 -f Bloodshot.Dockerfile -t videoops-bloodshot:a08a238 . >&2
  ;;
 start)
  docker run -d --rm --network none --platform linux/amd64 --cpus 3 --memory 4g --pids-limit 256 --cap-drop ALL --security-opt no-new-privileges videoops-bloodshot:a08a238
  ;;
 *) echo 'Use setup or start' >&2; exit 2;;
esac
