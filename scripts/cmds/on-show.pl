#!/usr/bin/perl
# scripts/cmds/on-show.pl — R0-1219-JP: ds … on 의 글을 보여 주는 곳 하나. cmds.sh 의 on_show 가 부른다.
#   <켜기 명령> | on-show.pl tty     줄마다 시각 + 맨 아랫줄에 스피너와 지난 시간
#   <켜기 명령> | on-show.pl plain   줄마다 시각만 (파이프 · 러너 로그)
# 스피너는 on-pulse.mjs 가 보낸 "움직였다" 신호로만 산다. 명령이 찍는 글은 신호로 치지 않는다 —
# "화면 굽는 중 · 3분 지남" 처럼 멈춰도 시계로 나오는 글이 있다.
# 시험용: SIM_ON_STALL_SEC (이만큼 신호가 없으면 멈춤 · 기본 60)
use strict; use warnings;
use POSIX qw(strftime);
use Time::HiRes qw(time);

my $tty = ($ARGV[0] // '') eq 'tty';
my $stall = $ENV{SIM_ON_STALL_SEC} || 60;
my @spin = qw(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏);
my ($t0, $moved, $sensed, $frame, $drawn, $buf) = (time, time, 0, 0, '', '');
$| = 1;

sub span { my $s = int $_[0]; my $m = int($s / 60); return $m ? $m . '분 ' . $s % 60 . '초' : "${s}초" }
sub wipe { print "\r\e[2K" if $drawn ne ''; $drawn = '' }
sub draw {
  my $now = time; my $quiet = $now - $moved; my $all = span($now - $t0);
  my $s = !$sensed ? "· 켜는 중 · $all (움직임은 아직 못 재고 있어요)"
    : $quiet >= $stall ? '■ 멈춤 · ' . int($quiet) . "초째 새 움직임 없음 · 켜기 시작한 지 $all"
    : $spin[$frame++ % @spin] . " 켜는 중 · $all";
  return if $s eq $drawn;
  print "\r\e[2K\e[?7l$s\e[?7h"; $drawn = $s;   # 좁은 창에서 줄이 넘어가면 지울 수 없어 줄바꿈을 잠깐 끈다
}
sub line {
  my ($l) = @_;
  if ($l =~ s/^\x1e//) { $moved = time if $l eq 'move' || !$sensed; $sensed = 1; return }
  wipe() if $tty;
  print $l eq '' ? "\n" : strftime('%H:%M:%S', localtime) . " $l\n";
}
$SIG{$_} = sub { wipe(); exit 130 } for qw(INT TERM HUP);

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
wipe();
