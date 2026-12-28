#!/usr/bin/perl
# scripts/cmds/on-show.pl — R0-1219-JP: ds … on 의 글을 보여 주는 곳 하나. cmds.sh 의 on_show 가 부른다.
#   <켜기 명령> | on-show.pl tty     줄마다 [서버명] 시각 + 맨 아랫줄에 스피너 · 지난 시간 · 막대
#   <켜기 명령> | on-show.pl plain   줄마다 [서버명] 시각만 · 색 없음 (파이프 · 러너 로그)
# 스피너는 on-pulse.mjs 가 보낸 "움직였다" 신호로만 산다. 명령이 찍는 글은 신호로 치지 않는다 —
# "화면 굽는 중 · 3분 지남" 처럼 멈춰도 시계로 나오는 글이 있다.
# 막대(━ · 글자판이 UTF-8 이 아니면 =)도 그 신호가 올 때만 는다 — 신호가 이어지면 어림 5초에 하나, 끊기면 그 자리에 선다 (R0-1219-JY).
# 서버명은 켜지는 맥이 "host 이름" 신호로 알려 준다(cmds.sh 의 HOST_SIG). 그 전에 온 줄은 온 시각을 적어 두고 기다렸다가 이름을 붙여 낸다.
# 끝까지 이름이 안 오면(ssh 가 못 닿음) [?]. 색은 터미널에서만 · NO_COLOR 가 있으면 끈다.
# 시험용: SIM_ON_STALL_SEC (이만큼 신호가 없으면 멈춤 · 기본 60) · SIM_ON_BAR_SEC (막대 하나 · 기본 5)
use strict; use warnings;
use POSIX qw(strftime);
use Time::HiRes qw(time);

my $tty = ($ARGV[0] // '') eq 'tty';
my $stall = $ENV{SIM_ON_STALL_SEC} || 60;
my @spin = qw(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏);
my ($t0, $moved, $sensed, $frame, $drawn, $buf) = (time, time, 0, 0, '', '');
my $every = $ENV{SIM_ON_BAR_SEC} || 5;
my ($host, @held, $bars, $bar_at) = (undef); $bars = 0; $bar_at = $t0 + $every;
my $utf8 = (grep { ($_ // '') ne '' } @ENV{qw(LC_ALL LC_CTYPE LANG)})[0] // '';   # 셸과 같은 차례 — 앞의 것이 이긴다
my $rod = $utf8 =~ /utf-?8/i ? '━' : '=';
my $color = $tty && ($ENV{NO_COLOR} // '') eq '';
$| = 1;

sub span { my $s = int $_[0]; my $m = int($s / 60); return $m ? $m . '분 ' . $s % 60 . '초' : "${s}초" }
sub wipe { print "\r\e[2K" if $drawn ne ''; $drawn = '' }
sub paint { my ($c, $s) = @_; return $color && $s ne '' ? "\e[${c}m$s\e[0m" : $s }
sub width { my $s = shift; utf8::decode($s); my $wide = () = $s =~ /[\x{1100}-\x{115F}\x{2E80}-\x{A4CF}\x{AC00}-\x{D7A3}\x{F900}-\x{FAFF}\x{FF00}-\x{FF60}]/g; return length($s) + $wide }
sub cols { my $w = "\0" x 8; ioctl(STDOUT, $^O eq 'linux' ? 0x5413 : 0x40087468, $w) or return 80; return (unpack 'S4', $w)[1] || 80 }
sub bar { # 앞 글자의 너비 → 남은 자리에 들어가는 막대. 넘으면 왼쪽을 접는다
  my $room = cols() - 2 - $_[0];
  return $bars <= $room ? $rod x $bars : $room >= 2 ? '…' . $rod x ($room - 1) : '';
}
sub draw {
  my $now = time; my $quiet = $now - $moved; my $all = span($now - $t0);
  my $head = defined $host ? "[$host] " : '';
  my ($c, $mark, $text) = !$sensed ? ('', '·', " 켜는 중 · $all (움직임은 아직 못 재고 있어요)")
    : $quiet >= $stall ? (33, '■ 멈춤', ' · ' . int($quiet) . "초째 새 움직임 없음 · 켜기 시작한 지 $all")
    : (32, $spin[$frame++ % @spin], " 켜는 중 · $all");
  my $bar = bar(width("$head$mark$text"));
  my $s = $head . ($c ? paint($c, $mark) : $mark) . $text . ($bar eq '' ? '' : ' ' . ($c eq 32 ? paint(32, $bar) : $bar));
  return if $s eq $drawn;
  print "\r\e[2K\e[?7l$s\e[?7h"; $drawn = $s;   # 좁은 창에서 줄이 넘어가면 지울 수 없어 줄바꿈을 잠깐 끈다
}
sub show { my ($at, $l) = @_; print $l eq '' ? "\n" : '[' . ($host // '?') . '] ' . strftime('%H:%M:%S', localtime $at) . " $l\n" }
sub release { return if !@held; wipe(); show(@$_) for splice @held }
sub signal {
  my ($w) = @_; my $now = time;
  if ($w =~ /^host ?(.*)/) { ($host = $1) =~ s/[^\w.-]//g; $host = '?' if $host eq ''; return release() }
  $moved = $now if $w eq 'move' || !$sensed; $sensed = 1;
  return if $w ne 'move' || $now < $bar_at;
  $bars++; $bar_at += $every; $bar_at = $now + $every if $bar_at <= $now;   # 멈췄던 동안의 몫은 몰아 쌓지 않는다
}
sub line {
  my ($l) = @_;
  return signal($l) if $l =~ s/^\x1e//;
  if (!defined $host) { push @held, [time, $l]; return }
  wipe(); show(time, $l);
}
$SIG{$_} = sub { release(); wipe(); exit 130 } for qw(INT TERM HUP);

while (1) {
  draw() if $tty;
  my $r = ''; vec($r, 0, 1) = 1;
  my $n = select($r, undef, undef, $tty ? 0.2 : undef);
  next if $n <= 0;
  my $got = sysread STDIN, my $chunk, 65536;
  next if !defined $got && $!{EINTR};
  last if !$got;
  $buf .= $chunk;
  line($1) while $buf =~ s/^([^\n]*)\n//;
}
line($buf) if $buf ne '';
release(); wipe();
