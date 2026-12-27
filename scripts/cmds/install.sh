#!/bin/bash
# scripts/cmds/install.sh — 단축 명령 설치 (M2-1213-AC · Kyu 가 기기마다 1번 · 다시 돌려도 됨)
#   설치 한 줄 = docs/cmds.md (로그인된 gh 로 받는다 · relay 가 비공개여도 됨 · M0-1219-GP)
#   자리 = mbp | air | imac.  sudo 안 씀 · 러너 · 봇 · 서버 안 건드림.
#   바뀔 줄만 먼저 보기(아무것도 안 바꿈): 자리 뒤에 --preview
# 하는 일: ~/.curiocity-cmds 에 파일을 받고, ~/.zshrc 에서 옛 이름 줄만 주석 처리한 뒤 표시 줄 사이에 PATH 한 줄을 넣는다.
# 시험용: CMDS_BASE (file://… · 있으면 gh 대신 여기서 받음) · HOME
set -euo pipefail
PLACE="${1:-}"
case "$PLACE" in mbp|air|imac) ;; *) echo "어느 기기인지 적어 주세요: mbp · air · imac 중 하나 (설치 한 줄 = docs/cmds.md)"; exit 2 ;; esac
PREVIEW=""
case "${2:-}" in "") ;; --preview) PREVIEW=1 ;; *) echo "모르는 옵션: $2 — 바꾼 것 없음 (쓸 수 있는 것: --preview)"; exit 2 ;; esac
BASE="${CMDS_BASE:-}"
if [[ -z "$BASE" ]]; then
  command -v gh >/dev/null 2>&1 || { echo "✗ gh 가 없습니다. 먼저 칠 것: brew install gh && gh auth login — 바꾼 것 없음"; exit 1; }
  gh auth token --hostname github.com >/dev/null 2>&1 || { echo "✗ GitHub 로그인이 안 됐습니다. 먼저 칠 것: gh auth login — 바꾼 것 없음"; exit 1; }
fi
fetch() { # $1 = scripts/ 아래 경로 · $2 = 둘 곳. gh 는 실패해도 오류 글을 내보내므로 종료 코드로만 판단한다
  if [[ -n "$BASE" ]]; then curl -fsSL --retry 2 -m 30 "$BASE/$1" -o "$2"; return; fi
  local n
  for n in 1 2 3; do
    gh api --hostname github.com -H 'Accept: application/vnd.github.raw' "repos/CuriocityDevAi/curiocity-relay/contents/scripts/$1?ref=main" > "$2" && return 0
    [[ $n == 3 ]] || sleep 1
  done
  return 1
}
D="${HOME:?}/.curiocity-cmds"; RC="$HOME/.zshrc"
FILES="cmds/cmds.sh cmds/on-show.pl cmds/commands.txt air-status.sh hubview.sh hubview-live.sh hubs-peek.sh"
OLD="airstat air-sleep air-awake mbp-sleep mbp-awake hubs hubview hv hubview-live"   # 새 이름이 정해진 것만
BEGIN_MARK='# >>> curiocity cmds >>>'; END_MARK='# <<< curiocity cmds <<<'
TMP=$(mktemp -d "${TMPDIR:-/tmp}/cmds.XXXXXX"); trap 'rm -rf "${TMP:?}"' EXIT

# 1) 받기 → 목록과 함수가 맞는지 확인 → 그다음에만 바꿔 넣기
mkdir -p "$TMP/new/scripts/cmds" "$TMP/new/bin"
for f in $FILES; do fetch "$f" "$TMP/new/scripts/$f" || { echo "✗ 파일을 못 받았습니다: $f — 바꾼 것 없음"; exit 1; }; done
for f in $FILES; do case "$f" in *.sh) bash -n "$TMP/new/scripts/$f" ;; esac; done
CM="$TMP/new/scripts/cmds/cmds.sh"
bash "$CM" --check >/dev/null || { echo "✗ 받은 파일이 서로 안 맞습니다 — 5분 뒤 다시. 바꾼 것 없음"; exit 1; }
echo "$PLACE" > "$TMP/new/scripts/cmds/place"
for t in $(CMDS_PLACE="$PLACE" bash "$CM" --targets); do
  printf '#!/bin/bash\nexec bash "$HOME/.curiocity-cmds/scripts/cmds/cmds.sh" %s "$@"\n' "$t" > "$TMP/new/bin/$t"; chmod +x "$TMP/new/bin/$t"
done

# 2) ~/.zshrc 새 내용 만들기. 원칙: 문장 전체가 옛 이름 정의뿐인 줄만 주석 처리하고, 조금이라도 애매하면 그대로 두고 알려 준다.
stop() { echo "✗ $1 — 바꾼 것 없음"; exit 1; }
[[ -L "$RC" && ! -e "$RC" ]] && stop "~/.zshrc 가 없는 파일을 가리키는 링크입니다"
if [[ -e "$RC" ]]; then
  [[ -f "$RC" && -r "$RC" && -w "$RC" ]] || stop "~/.zshrc 를 고칠 수 없습니다(읽기 전용)"
  cat "$RC" > "$TMP/orig"
else : > "$TMP/orig"; fi
marks=$(tr -d '\r' < "$TMP/orig" | grep -xF -e "$BEGIN_MARK" -e "$END_MARK" || true)
[[ -z "$marks" || "$marks" == "$BEGIN_MARK"$'\n'"$END_MARK" ]] || stop "~/.zshrc 의 curiocity cmds 표시 줄이 짝이 안 맞습니다"
make_rc() { # $1 = 주석 처리할 옛 이름들을 건드릴지 (1|0) → $TMP/zshrc · $TMP/log
  OLD="$OLD" TOUCH="$1" B="$BEGIN_MARK" E="$END_MARK" LOG="$TMP/log" perl -e '
  my %old = map { $_ => 1 } split / /, $ENV{OLD}; my $names = join "|", map { quotemeta } keys %old;
  open my $log, ">", $ENV{LOG} or die; my @l = <STDIN>;

  # 훑기: 따옴표 안 = Q, 주석 = 없앰 → @m.  @in = 앞줄의 따옴표 · heredoc · 줄잇기 안에서 시작한 줄.  @open = 다음 줄로 이어지는 줄
  my (@m, @in, @open, @hd); my ($st, $cont, $zone) = ("", 0, 0);
  for my $raw (@l) {
    (my $s = $raw) =~ s/\r?\n\z//; my $o = "";
    if ($s eq $ENV{B} && $st eq "" && !@hd) { $zone = 1 }
    if ($zone) { $zone = 0 if $s eq $ENV{E}; push @m, ""; push @in, 0; push @open, 0; $cont = 0; next }
    push @in, ($st ne "" || @hd || $cont) ? 1 : 0; $cont = 0;
    if (@hd && $st eq "") { (my $x = $s) =~ s/^\t+// if $hd[0][1]; $x = $s unless $hd[0][1]; shift @hd if $x eq $hd[0][0]; push @m, ""; push @open, 0; next }
    while (length $s) {
      if ($st ne "") {
        if ($st eq "\x27") { $s =~ s/^[^\x27]*// } elsif ($st eq "\"") { $s =~ s/^(?:[^"\\]|\\.|\\\z)*// } else { $s =~ s/^(?:[^\x27\\]|\\.|\\\z)*// }
        if ($s =~ s/^["\x27]//) { $st = ""; $o .= "Q" }
        next;
      }
      if ($s =~ s/^\\\z//) { $cont = 1; $o .= "\\" }
      elsif ($s =~ s/^\\.//) { $o .= "Q" }
      elsif ($s =~ s/^\$\x27//) { $st = "\$" }
      elsif ($s =~ s/^(["\x27])//) { $st = $1 }
      elsif ($s =~ s/^\$(\{(?:[^{}]|(?1))*\})//) { $o .= "Q" }
      elsif ($s =~ s/^\$?\(\(.*?\)\)//) { $o .= "Q" }
      elsif ($s =~ /^#/ && $o =~ /(?:^|[\s;&|(])\z/) { $s = "" }
      elsif ($s =~ s/^<<<//) { $o .= "<" }
      elsif ($s =~ s/^<<(-?)\s*(["\x27\\]?)([A-Za-z_][\w.-]*)["\x27]?//) { push @hd, [$3, $1]; $o .= "<" }
      else { $s =~ s/^(.)//; $o .= $1 }
    }
    push @m, $o; push @open, ($st ne "" || $cont) ? 1 : 0;
  }
  my $bad = ($st ne "" || @hd || $cont || !$ENV{TOUCH});   # 끝까지 짝이 안 맞으면 읽은 것을 믿지 않는다

  my $A = qr/alias\s+(?:-g\s+)?[\w.-]+=[^\s;&|<>(){}`]*(?:\s+[\w.-]+=[^\s;&|<>(){}`]*)*/;
  my $F = qr/^\s*(?:function\s+[\w.-]+|[\w.-]+\s*\(\s*\))/;
  # $i 줄에서 시작하는 "옛 이름 정의뿐인 문장" 의 마지막 줄 번호 (아니면 -1)
  my $end_of = sub { my ($i) = @_; my $s = $m[$i];
    return -1 if $bad || $in[$i];
    for (my $p = $i - 1; $p >= 0; $p--) { next if $m[$p] =~ /^\s*$/; return -1 if $m[$p] =~ /(?:&&|\|)\s*$/; last }
    if ($s =~ /^\s*$A(?:\s*(?:;|&&)\s*$A)*\s*;?\s*$/) {
      return -1 if $open[$i]; for ($s =~ /\s([\w.-]+)=/g) { return -1 unless $old{$_} } return $i }
    return -1 unless $s =~ /^(\s*)(?:function\s+([\w.-]+)\s*(?:\(\s*\)\s*)?|([\w.-]+)\s*\(\s*\)\s*)(\{.*)$/;
    my ($ind, $t) = ($1, $4); return -1 unless $old{defined $2 ? $2 : $3};
    my $d = 0;
    for (my $j = $i; $j < @m; $j++) {
      if ($j > $i) { $t = $m[$j]; return -1 if !$in[$j] && $t =~ $F }
      my $shut = $j > $i && $t =~ /^\Q$ind\E\}/;          # 괄호 세기와 들여쓰기가 같은 줄을 가리킬 때만
      while ($t =~ /([{}])/g) { $d += $1 eq "{" ? 1 : -1; next if $d;
        return (($j == $i || $shut) && !$open[$j] && substr($t, pos $t) =~ /^\s*;?\s*$/) ? $j : -1 }
      return -1 if $shut;
    }
    return -1 };

  my (@out, $seen, @rest); my @new = ("$ENV{B}\n", "export PATH=\"\$HOME/.curiocity-cmds/bin:\$PATH\"\n", "$ENV{E}\n");
  my $say = sub { my ($k, $n) = @_; (my $c = $l[$n]) =~ s/\r?\n\z//; print $log "$k ", $n + 1, "줄: $c\n" };
  for (my $i = 0; $i < @l; $i++) {
    (my $c = $l[$i]) =~ s/\r?\n\z//;
    if ($c eq $ENV{B}) { $i++ while $l[$i] !~ /^\Q$ENV{E}\E\r?$/; push @out, @new; $seen = 1; next }   # 다시 설치 = 있던 자리 그대로
    my $j = $end_of->($i);
    if ($j >= 0) { for ($i .. $j) { $say->("OLD", $_); push @out, "# [cmds 옛 이름] $l[$_]" } $i = $j; next }
    my $t = $m[$i] ne "" ? $m[$i] : $in[$i] ? $c : "";
    if ($t =~ /\balias\s(?:.*\s)?(?:$names)=/ || $t =~ /(?:^|[\s;&|{])(?:$names)\s*\(\s*\)/ || $t =~ /\bfunction\s+(?:[\w.-]+\s+)*(?:$names)(?![\w.-])/
        || ($in[$i] && $t =~ /^\s*(?:.*\s)?(?:$names)=/)) { $say->("MIX", $i) }
    elsif ($c !~ /^\s*#/ && $t ne "" && $c =~ /(?<![\w.\/-])(?:$names)(?![\w.=\/-])/) { push @rest, $i }
    push @out, $l[$i];
  }
  $say->("USE", $_) for @rest;
  if (!$seen) { $out[-1] .= "\n" if @out && $out[-1] !~ /\n\z/; push @out, (@out ? "\n" : ()), @new }
  print @out;
' < "$TMP/orig" > "$TMP/zshrc"; }
make_rc 1
if command -v zsh >/dev/null && ! zsh -n "$TMP/zshrc" 2>/dev/null; then
  zsh -n "$TMP/orig" 2>"$TMP/zerr" || { cat "$TMP/zerr"; stop "~/.zshrc 가 원래부터 문법에 안 맞습니다"; }
  make_rc 0   # 주석 처리가 문법을 깨면 옛 이름은 하나도 안 건드리고 우리 구역만
  zsh -n "$TMP/zshrc" 2>"$TMP/zerr" || { cat "$TMP/zerr"; stop "고친 ~/.zshrc 가 문법에 안 맞습니다"; }
fi

# 3) 미리 보기 → 바꿔 넣기
list() { sed -n "s/^$1 /  /p" "$TMP/log"; }
echo "── ~/.zshrc 에서 바뀔 줄 ──"
if grep -q '^OLD ' "$TMP/log"; then echo "옛 이름 — 앞에 # 을 붙여 끕니다:"; list OLD; else echo "옛 이름: 끌 줄 없음"; fi
if [[ -n "$marks" ]]; then echo "우리 구역: 이미 있음 (그 자리에 그대로)"; else echo "더할 것: 맨 끝에 curiocity cmds 구역 3줄"; fi
if grep -q '^MIX ' "$TMP/log"; then echo "⚠ 건드리지 않은 줄 — 직접 확인하세요 (여기 있는 옛 이름은 계속 먹습니다):"; list MIX; fi
if grep -q '^USE ' "$TMP/log"; then echo "참고: 옛 이름을 부르는 줄 (건드리지 않음 · 위에서 끈 이름이면 새 이름으로 바꿔 주세요):"; list USE; fi
echo "나머지 줄은 한 글자도 안 바꿉니다."
if [[ -n "$PREVIEW" ]]; then echo; echo "미리 보기 끝 — 아무것도 안 바꿨습니다. 설치하려면 --preview 를 빼고 다시 치세요."; exit 0; fi
echo
mkdir -p "$D"
if ! cmp -s "$TMP/zshrc" "$TMP/orig"; then
  BK="$RC.bak-cmds-$(date +%Y%m%d-%H%M%S)"; [[ -e "$BK" ]] && BK="$BK-$$"
  if [[ -e "$RC" ]]; then cp -p "$RC" "$BK"; else cp "$TMP/orig" "$BK"; fi
  cmp -s "$TMP/orig" "$BK" || stop "원본을 보관하지 못했습니다"
  { cat "$TMP/zshrc" > "$RC"; } && cmp -s "$TMP/zshrc" "$RC" || { cat "$BK" > "$RC"; stop "~/.zshrc 를 쓰지 못해 원본으로 되돌렸습니다"; }
  echo "원래 ~/.zshrc 는 여기 보관: $BK"
  echo "되돌리기: cp '$BK' ~/.zshrc && exec zsh"
else echo "~/.zshrc 는 이미 설치된 상태라 바꾼 것 없음"; fi
rm -rf "${D:?}/scripts" "${D:?}/bin"; mv "$TMP/new/scripts" "$TMP/new/bin" "$D/"
for f in "$D"/bin/*; do
  t=$(basename "$f")
  if grep -qE "^[[:space:]]*(alias[[:space:]]+$t=|(function[[:space:]]+)?$t[[:space:]]*\(\))" "$RC"; then echo "참고: ~/.zshrc 에 원래 있던 '$t' 가 먼저 실행됩니다(그대로 둠)."; fi
done
KEPT=$(grep -oE '^[[:space:]]*(alias[[:space:]]+)?(hubs-live|hvl)(=|[[:space:]]*\(\))' "$RC" | grep -oE 'hubs-live|hvl' | sort -u | tr '\n' ' ' || true)
[[ -n "$KEPT" ]] && echo "옛 끼어들기 명령은 그대로 뒀습니다(새 이름: hub live m1): $KEPT"
echo "설치 끝. 새 터미널 창에서도 먹습니다."; echo
CMDS_PLACE="$PLACE" bash "$D/scripts/cmds/cmds.sh" cmds
