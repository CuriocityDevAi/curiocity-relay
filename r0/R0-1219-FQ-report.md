R0-1219-FQ · 임시 폴더 68개 1.2GB · 상담 기록 0줄 지움 (Wing 이 켜져 있어 미룸)

**쉬운 말 결론**
1. 임시 폴더 68개(1.2GB)는 다 지웠다. 지우는 동안 켜져 있던 Wing 은 그대로 떠 있다.
2. 상담 기록 171줄은 아직 남아 있다. 일을 시작한 직후인 07:18 에 Wing 이 켜져서, 정한 대로 손대지 않았다.
3. Wing 이 꺼진 뒤 이 일을 한 번 더 돌리면 된다. 새로 쌓이는 상담 글은 없다(켜진 뒤 새 상담 주소 줄 5개, 모두 본문 없음).

**막힌 것**: 상담 기록 지우기. 푸는 법 = Wing 이 꺼진 뒤(1시간 안 쓰면 저절로 꺼짐) 다시 발부. 설계심은 끄지 않았다.

## 임시 폴더
- 07:17 에 센 `/private/tmp/careagent-*` = 68개. FO 가 센 수와 같고, 만든 시각이 모두 12-25 06:43 이전(가장 늦은 것 02:46)이다.
- 지우기 직전 검사: 진짜 폴더 · 주인 이 사용자 68/68 · 그 폴더를 연 파일 0 · 명령줄이나 환경 변수에 쓰는 프로세스 0 · `postmaster.pid` 0. 같은 `lsof` 검사가 쓰는 중인 새 폴더는 34건 잡았으므로 검사는 제대로 돈다.
- 속: 30개는 시험용 Postgres 자료와 로그, 38개는 빈 폴더였다.
- 지운 법: 절대 경로를 글자 그대로 적은 `rm -rf` 68줄. 별표 0 · 변수 0. 결과 ok 68 · 실패 0 · 목록에서 남은 것 0.
- 일하는 사이 다른 시험이 만든 새 폴더는 목록에 넣지 않았다. 지운 직후(07:26:30) 3개 있었다.

## 상담 기록
- 자리: `~/.hub-runner/sim-up/wing/inbox/observer/http-proxy.jsonl`. 이 파일에는 읽기만 했다.
- 07:17 에는 Wing 이 꺼져 있었고 이 파일을 연 프로세스도 0이었다. 확인하는 사이 07:18:14 에 켜졌고, 07:25 에 파일이 늘고 있는 것을 보고 멈췄다.
- 다음에 지울 줄: `path` 가 `/api/ask` 이고 `reqBody` 나 `respBody` 가 든 줄. 정확히 171줄이고 모두 POST 다. 같은 주소의 본문 없는 줄은 남긴다.
- 🔴 켜져 있는 동안 새로 붙은 줄에는 `reqBody` 칸이 아예 없는 것이 있다. 다음 스크립트는 칸이 없어도 멈추지 않게 짜야 한다.

### 다른 자리의 사본 (개수만 · 안 지움)
| 자리 | 171줄과 똑같은 줄 | 상담 본문이 든 다른 줄 |
| --- | --- | --- |
| `~/.hub-runner` · `~/curiocity-live` | 0 | 0 |
| `/private/tmp` (다른 세션의 작업 폴더 기록 3개) | 0 | 12 (2 + 5 + 5) |
| 맥 임시 폴더(`/var/folders`) · relay 워크트리 | 본 파일에서는 0 | 본 파일에서는 0 · **다 못 봄(시간 초과)** |
| Time Machine 외장 디스크(T7) | **미검증** · 지금 안 꽂혀 있음 | 미검증 |

- 파일 이름에 `http-proxy` 나 `observer` 가 든 기록만 찾았다. 줄 전체가 같은지로 비교했으므로, 글만 따로 옮겨 적은 사본은 못 잡는다.
- 12줄이 진짜 상담인지 시험 글인지는 내용을 열어 보지 않아 모른다.

## 전후
| | 전 | 후 |
| --- | --- | --- |
| 디스크 빈 자리(지우기 직전 → 직후) | 6,867,176 KB | 8,094,316 KB (+1.17 GiB) |
| 목록의 폴더 | 68 | 0 |
| 기록 파일 줄 수 | 15,041 (07:17) | 15,129 (Wing 이 쓰는 중이라 늘어남) |
| 상담 본문 줄 | 171 | 171 |
| Wing | 켜짐(pid 88634) | 켜짐 · 같은 pid · 8095 응답 200 |
| Wing 의 Postgres | pid 89794 | 같은 pid 로 떠 있음 |
| 이 맥 상시 Postgres 의 DB 목록 | - | 지우기 직전과 같음 |

Wing 가게 DB 의 속 내용은 견주지 않았다(접속 권한 없음). 프로세스와 응답만 확인했다.

## 내기 전에
- **Kyu 가 켜 둔 Wing 의 폴더나 기록을 지움**: 안 지움. Wing 의 DB 는 `~/.hub-runner/sim-boot` 아래라 지운 목록과 겹치지 않고, 기록 파일은 읽기만 했다.
- **목록에 없는 것을 지움**: 안 지움. 실행한 68줄은 목록과 같은 것에서 만들었다. 직전에 있던 새 폴더 2개는 목록 밖이다. 그 2개 중 하나는 직후에 없었는데, 내 명령에 없는 이름이라 만든 시험이 치운 것으로 본다(추정).

## 범용 5항
코드 0줄 · 가지 0 · PR 0 이라 다섯 항목 모두 해당 없음.

## 미룬 것
새로 미룸 1(상담 기록 171줄) − 끝냄 1(임시 폴더 68개) = **순증감 0**

## 다음 일감으로
1. Wing 이 꺼진 때 상담 기록 171줄 지우기. 승인은 이미 있다.
2. `/private/tmp` 의 다른 기록 3개에 든 상담 본문 12줄을 지울지. 이번 승인 밖이다.
3. T7 백업에 옛 기록이 들어 있는지 꽂았을 때 확인.
4. 시험이 `careagent-*` 폴더를 끝나고 치우지 않아 다시 쌓일 수 있다.

## 지운 목록 (이름 | 크기 | 만든 시각 WIB)
```
careagent-admin-32539-e6B4U6 | 41616K | 2026-12-24 21:20:35
careagent-admin-43427-7YtSUz | 41616K | 2026-12-25 01:30:04
careagent-admin-87698-VS0pXb | 41616K | 2026-12-24 20:45:46
careagent-admin-88663-g4moee | 41580K | 2026-12-24 20:45:57
careagent-admin-88664-Q81DEL | 41204K | 2026-12-24 20:45:57
careagent-admin-88665-uB3wfg | 41204K | 2026-12-24 20:45:57
careagent-admin-88666-lKFs2P | 41204K | 2026-12-24 20:45:57
careagent-admin-89349-TWacAY | 41204K | 2026-12-24 20:46:11
careagent-admin-89566-l6frcJ | 41720K | 2026-12-24 20:46:19
careagent-admin-89571-gln3Ge | 41372K | 2026-12-24 20:46:19
careagent-admin-89573-nCsCYk | 41412K | 2026-12-24 20:46:19
careagent-admin-97197-NfQmlT | 41616K | 2026-12-24 21:05:40
careagent-admin-98441-zYtTs1 | 41580K | 2026-12-24 21:05:56
careagent-admin-98442-2ZLnvf | 41580K | 2026-12-24 21:05:56
careagent-admin-98443-KcFHQL | 41580K | 2026-12-24 21:05:56
careagent-admin-98444-BaXXiB | 41580K | 2026-12-24 21:05:56
careagent-admin-99073-HvmlMH | 41580K | 2026-12-24 21:06:05
careagent-admin-99239-pClkJC | 41752K | 2026-12-24 21:06:10
careagent-admin-99243-ivlEEV | 41752K | 2026-12-24 21:06:10
careagent-admin-99246-tgZi5Y | 41792K | 2026-12-24 21:06:10
careagent-pg-3b2ze7 | 0K | 2026-12-25 02:03:10
careagent-pg-4qmrPY | 0K | 2026-12-25 00:41:58
careagent-pg-56WqVb | 0K | 2026-12-25 01:29:57
careagent-pg-5RZFOg | 41676K | 2026-12-24 20:46:05
careagent-pg-5ivCQQ | 0K | 2026-12-24 21:06:15
careagent-pg-7YIXy5 | 0K | 2026-12-25 00:08:01
careagent-pg-9cEpeh | 41920K | 2026-12-24 21:20:42
careagent-pg-AvmzFu | 0K | 2026-12-25 01:53:38
careagent-pg-BIuC5u | 0K | 2026-12-25 00:37:21
careagent-pg-C3eJF6 | 0K | 2026-12-25 01:47:58
careagent-pg-CV5t1B | 0K | 2026-12-25 02:03:00
careagent-pg-HLvs0l | 0K | 2026-12-25 01:36:38
careagent-pg-IoMj8V | 39716K | 2026-12-25 00:14:55
careagent-pg-JCWpnV | 0K | 2026-12-25 01:44:17
careagent-pg-L2U7aI | 41732K | 2026-12-24 21:05:58
careagent-pg-N8WALp | 0K | 2026-12-25 02:11:27
careagent-pg-OQc2L1 | 0K | 2026-12-25 01:19:20
careagent-pg-P7sLbO | 0K | 2026-12-24 23:01:35
careagent-pg-Sxv4r8 | 0K | 2026-12-25 01:30:07
careagent-pg-W9tA3v | 39716K | 2026-12-25 00:07:56
careagent-pg-WJQPJx | 0K | 2026-12-25 01:48:04
careagent-pg-X6UxDm | 41516K | 2026-12-25 00:15:11
careagent-pg-XRAiKd | 0K | 2026-12-25 00:00:33
careagent-pg-Y09jO4 | 0K | 2026-12-24 21:40:33
careagent-pg-ZlSeNh | 0K | 2026-12-25 02:02:48
careagent-pg-a8xhgt | 0K | 2026-12-25 02:11:36
careagent-pg-aRXH8e | 0K | 2026-12-25 01:29:56
careagent-pg-b09k88 | 0K | 2026-12-25 00:38:50
careagent-pg-bxOcwE | 0K | 2026-12-25 00:37:16
careagent-pg-d2XmkI | 0K | 2026-12-25 02:46:38
careagent-pg-eT3scA | 0K | 2026-12-25 00:32:14
careagent-pg-ebMWLd | 0K | 2026-12-24 21:32:43
careagent-pg-eeqIP3 | 39716K | 2026-12-25 00:27:03
careagent-pg-kE2gvz | 0K | 2026-12-24 23:01:35
careagent-pg-kWufQt | 39716K | 2026-12-25 00:32:18
careagent-pg-kcF0aa | 0K | 2026-12-25 00:38:54
careagent-pg-mIjEQ9 | 0K | 2026-12-25 02:11:29
careagent-pg-mNs0fv | 0K | 2026-12-25 01:35:11
careagent-pg-orzVPq | 0K | 2026-12-25 00:38:52
careagent-pg-pYZo50 | 39740K | 2026-12-25 02:02:29
careagent-pg-saiSdH | 0K | 2026-12-25 01:29:54
careagent-pg-tkGCAd | 42824K | 2026-12-24 21:05:59
careagent-pg-uxAubD | 0K | 2026-12-25 01:30:03
careagent-pg-w7KI3V | 0K | 2026-12-25 01:35:14
careagent-pg-xcxvux | 0K | 2026-12-25 01:36:33
careagent-pg-yitJgo | 0K | 2026-12-24 21:17:17
careagent-pg-z1x2VZ | 0K | 2026-12-25 00:37:18
careagent-pg-zhmaSz | 0K | 2026-12-25 01:30:08
```
