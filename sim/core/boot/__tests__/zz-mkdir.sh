#!/usr/bin/env bash
# 임시(R0-1219-FX) — 둘이 같은 폴더를 동시에 만들 때 둘 다 "내가 만들었다" 고 하는 횟수
t=$(mktemp -d); n=${N:-2000}
count() { # 이름 명령함수
  local both=0 none=0 i a b; for ((i=0;i<n;i++)); do d="$t/$1.$i"
    ( "$2" "$d" && : > "$t/a" ) & ( "$2" "$d" && : > "$t/b" ) & wait
    [[ -e "$t/a" && -e "$t/b" ]] && both=$((both+1)); [[ ! -e "$t/a" && ! -e "$t/b" ]] && none=$((none+1)); rm -rf "$t/a" "$t/b" "$d"; done
  echo "$1: $n 번 중 둘 다 성공 $both · 아무도 못함 $none"; }
old() { mkdir "$1" 2>/dev/null; }
new() { mkdir "$1" 2>/dev/null && ( set -C; echo "$BASHPID" > "$1/who" ) 2>/dev/null; }
echo "$(uname -s) · $(type -p mkdir) · $(mkdir --version 2>&1 | head -1)"; count old old; count new new; rm -rf "$t"
