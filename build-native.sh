#!/bin/sh
# Builds the terminal program: dist/bloodhack for this system, or dist/bloodhack-TARGET for
# linux-x64, linux-arm64, macos-arm64 or windows-x64. Needs `blood` and Clang/LLD, and for another
# system its libraries as well.
set -e
cd "$(dirname "$0")"
mkdir -p dist
if [ -z "$1" ]; then
  blood build term -o dist/bloodhack
  ls -l dist/bloodhack
else
  end=; case "$1" in windows-*) end=.exe ;; esac
  blood build term --target "$1" -o "dist/bloodhack-$1$end"
  ls -l "dist/bloodhack-$1$end"
fi
