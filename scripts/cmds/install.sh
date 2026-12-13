#!/bin/bash
# scripts/cmds/install.sh — 단축 명령 설치 (M2-1213-AC · Kyu 가 기기마다 1번 · 다시 돌려도 됨)
#   curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
#   자리 = mbp | air | imac.  sudo 안 씀 · 러너 · 봇 · 서버 안 건드림.
# 하는 일: ~/.curiocity-cmds 에 파일을 받고, ~/.zshrc 에서 옛 이름 줄만 주석 처리한 뒤 표시 줄 사이에 PATH 한 줄을 넣는다.
# 시험용: CMDS_BASE (file://… 가능) · HOME
set -euo pipefail
PLACE="${1:-}"
case "$PLACE" in mbp|air|imac) ;; *) echo "어느 기기인지 적어 주세요: … | bash -s mbp   (또는 air · imac)"; exit 2 ;; esac
BASE="${CMDS_BASE:-https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts}"
D="${HOME:?}/.curiocity-cmds"; RC="$HOME/.zshrc"
FILES="cmds/cmds.sh cmds/commands.txt air-status.sh hubview.sh hubs-peek.sh"
OLD="airstat air-sleep air-awake mbp-sleep mbp-awake hubs hubview hv"   # 새 이름이 정해진 것만
BEGIN_MARK='# >>> curiocity cmds >>>'; END_MARK='# <<< curiocity cmds <<<'
TMP=$(mktemp -d "${TMPDIR:-/tmp}/cmds.XXXXXX"); trap 'rm -rf "${TMP:?}"' EXIT

# 1) 받기 → 목록과 함수가 맞는지 확인 → 그다음에만 바꿔 넣기
mkdir -p "$TMP/new/scripts/cmds" "$TMP/new/bin"
for f in $FILES; do curl -fsSL --retry 2 -m 30 "$BASE/$f" -o "$TMP/new/scripts/$f" || { echo "✗ 파일을 못 받았습니다: $f — 바꾼 것 없음"; exit 1; }; done
for f in $FILES; do case "$f" in *.sh) bash -n "$TMP/new/scripts/$f" ;; esac; done
CM="$TMP/new/scripts/cmds/cmds.sh"
bash "$CM" --check >/dev/null || { echo "✗ 받은 파일이 서로 안 맞습니다 — 5분 뒤 다시. 바꾼 것 없음"; exit 1; }
echo "$PLACE" > "$TMP/new/scripts/cmds/place"
for t in $(CMDS_PLACE="$PLACE" bash "$CM" --targets); do
  printf '#!/bin/bash\nexec bash "$HOME/.curiocity-cmds/scripts/cmds/cmds.sh" %s "$@"\n' "$t" > "$TMP/new/bin/$t"; chmod +x "$TMP/new/bin/$t"
done

# 2) ~/.zshrc 새 내용 만들기 (옛 이름 = 주석 · 우리 구역 = 새로)
touch "$RC"
b=$(grep -cxF "$BEGIN_MARK" "$RC" || true); e=$(grep -cxF "$END_MARK" "$RC" || true)
[[ "$b" == "$e" && "$b" -le 1 ]] || { echo "✗ ~/.zshrc 의 curiocity cmds 표시 줄이 짝이 안 맞습니다 — 바꾼 것 없음"; exit 1; }
OLD="$OLD" B="$BEGIN_MARK" E="$END_MARK" LOG="$TMP/log" perl -e '
  my %old = map { $_ => 1 } split / /, $ENV{OLD};
  open my $log, ">", $ENV{LOG}; my @l = <STDIN>; my @out; my $in = 0;
  for (my $i = 0; $i < @l; $i++) {
    my $s = $l[$i]; (my $c = $s) =~ s/\n\z//;
    if ($c eq $ENV{B}) { $in = 1; next } if ($c eq $ENV{E}) { $in = 0; next } next if $in;
    if ($s =~ /^\s*alias\s/) {
      my @n = $s =~ /(?:^|;|&&)\s*alias\s+(?:-g\s+)?([\w.-]+)=/g;
      my @o = grep { $old{$_} } @n;
      if (@o && @o == @n) { print $log "OLD $c\n"; push @out, "# [cmds 옛 이름] $s"; next }
      print $log "MIX $c\n" if @o;
    } elsif ($s =~ /^\s*(?:function\s+)?([\w.-]+)\s*(?:\(\)\s*)?\{/ && $old{$1}) {
      my $j = $i; if ($s !~ /\}\s*(?:#.*)?$/) { $j++ while $j < @l && $l[$j] !~ /^\}/; }
      if ($j < @l) { for ($i .. $j) { (my $x = $l[$_]) =~ s/\n\z//; print $log "OLD $x\n"; push @out, "# [cmds 옛 이름] $l[$_]" } $i = $j; next }
    }
    push @out, $s;
  }
  $out[-1] .= "\n" if @out && $out[-1] !~ /\n\z/;
  pop @out while @out && $out[-1] =~ /^\s*$/;
  print @out, (@out ? "\n" : ""), "$ENV{B}\n", "export PATH=\"\$HOME/.curiocity-cmds/bin:\$PATH\"\n", "$ENV{E}\n";
' < "$RC" > "$TMP/zshrc"
if command -v zsh >/dev/null && ! zsh -n "$TMP/zshrc" 2>"$TMP/zerr"; then echo "✗ 고친 ~/.zshrc 가 문법에 안 맞아 그만둡니다 — 바꾼 것 없음"; cat "$TMP/zerr"; exit 1; fi

# 3) 바꿔 넣기
if grep -q '^OLD ' "$TMP/log"; then echo "옛 이름 — 주석 처리합니다:"; sed -n 's/^OLD /  /p' "$TMP/log"; else echo "옛 이름: 없음"; fi
if grep -q '^MIX ' "$TMP/log"; then echo "⚠ 다른 명령과 한 줄에 섞여 있어 그대로 둔 줄:"; sed -n 's/^MIX /  /p' "$TMP/log"; fi
mkdir -p "$D"; rm -rf "${D:?}/scripts" "${D:?}/bin"; mv "$TMP/new/scripts" "$TMP/new/bin" "$D/"
if ! cmp -s "$TMP/zshrc" "$RC"; then
  BK="$RC.bak-cmds-$(date +%Y%m%d-%H%M%S)"; cp -p "$RC" "$BK"; cat "$TMP/zshrc" > "$RC"
  echo "원래 ~/.zshrc 는 여기 보관: $BK"
fi
for f in "$D"/bin/*; do
  t=$(basename "$f")
  if grep -qE "^[[:space:]]*(alias[[:space:]]+$t=|(function[[:space:]]+)?$t[[:space:]]*\(\))" "$RC"; then echo "참고: ~/.zshrc 에 원래 있던 '$t' 가 먼저 실행됩니다(그대로 둠)."; fi
done
KEPT=$(grep -oE '^[[:space:]]*(alias[[:space:]]+)?(hubview-live|hubs-live|hvl)(=|[[:space:]]*\(\))' "$RC" | grep -oE 'hubview-live|hubs-live|hvl' | sort -u | tr '\n' ' ' || true)
[[ -n "$KEPT" ]] && echo "끼어들기 명령은 새 이름이 아직 없어 그대로 뒀습니다: $KEPT"
echo "설치 끝. 새 터미널 창에서도 먹습니다."; echo
CMDS_PLACE="$PLACE" bash "$D/scripts/cmds/cmds.sh" cmds
