M2-1217-F · 착지 · #309 Air 설치 켜짐 · 설치 · 첫 실행(110개 '본 것' · 일감 0) · 2분 주기 3회 무오류 · off/on 확인 끝 — 단 Kyu 의 `ds` 명령은 아직 `watch` 를 모름

**쉬운 말 결론**
1. 설치됐나 — 됐다. Air launchd 에 `com.curiocity.sim-channel-watch` 가 올라가 있고, 처음 돌 때 채널에 있던 110개를 모두 '본 것'으로만 표시했다(일감 0건).
2. 2분마다 조용히 도나 — 돈다. 21:40 · 21:42 · 21:44 · 21:48(UTC)에 돌았고 모두 "새 항목 없음" · 종료 0 · 오류 0. 꺼 둔 동안(21:46)에는 아무것도 하지 않았다.
3. Kyu 가 설계심에 말풍선을 남기면 이제 일감이 되나 — 된다. 2분 안에 relay 큐 일감으로 바뀐다(이번 확인 중에는 새 말풍선이 없어서 실제로 만든 일감은 0건). 단, 끄는 법 ① `ds watch off` 는 Kyu 가 쓰는 `ds` 명령(~/.curiocity-cmds)으로 치면 "없는 명령"이라고 나온다 → 지금은 ② `touch ~/.hub-runner/sim-watch/OFF` 나 `bash ~/.peer-watch-relay/scripts/ds.sh watch off` 로 꺼야 한다(아래 문서 어긋남 1).

## 실제로 친 명령 · 종료 코드
| # | 명령 | 종료 | 요지 |
|---|---|---|---|
| 1 | `git -C ~/projects/curiocity-relay pull --ff-only` | 0 | fea621893→fd868c3e8 (ba6594d 포함 확인: `merge-base --is-ancestor ba6594d origin/main` 참) |
| 1b | `~/.peer-watch-relay` (launchd 가 실제로 돌리는 스크립트 자리) | — | HEAD 7af8ed68 · `sim-channel-watch.mjs` · `sim-watch-templates/` 가 relay main 과 똑같음(`diff -q` 같음). shallow 라 ba6594d 객체는 없지만 파일 내용은 같음 |
| 2 | `bash scripts/sim-channel-watch-install.sh --load` (21:40:07Z) | 0 | `plist: OK` · `loaded: com.curiocity.sim-channel-watch · 로그 ~/.hub-runner/sim-watch.log` |
| 5 | `bash ~/.peer-watch-relay/scripts/ds.sh watch status` | 0 | 아래 그대로 |
| 6 | `ds.sh watch off` → status → (2분 한 차례 기다림) → `ds.sh watch on` → (2분) → status | 모두 0 | 아래 |

## 로그 (`~/.hub-runner/sim-watch.log` 전체)
```
[2026-12-16T21:40:07Z] tick
처음 켜짐 — 채널의 110개를 '본 것'으로 표시 · 일감 0건
[2026-12-16T21:42:10Z] tick
새 항목 없음
[2026-12-16T21:44:18Z] tick
새 항목 없음
[2026-12-16T21:48:20Z] tick
새 항목 없음
```
- 21:46 차례 = 꺼진 상태(OFF 파일) → plist 앞머리 bash 에서 바로 끝 · 로그 줄 없음 · `state.json` 의 last_run_at 그대로(21:44:18) · launchd runs 3→4 · last exit 0 → "꺼져 있으면 아무것도 안 함" 실측.
- 상태 파일 `~/.hub-runner/sim-watch/state.json`: seen 110개 · issued 0 · 미리 발부된 `FC-20261217-0231-c268` · `BB-20261217-0231-5e5e` 둘 다 seen 안에 있음.
- 주기: 21:40:07 → 21:42:10 → 21:44:18 → (21:46 꺼짐) → 21:48:20 · 2분보다 잦은 실행 없음.

## launchd
- `launchctl list | grep sim-channel` → `-	0	com.curiocity.sim-channel-watch` (돌 때만 pid · 마지막 종료 0)
- `launchctl print gui/<uid>/com.curiocity.sim-channel-watch` → `run interval = 120 seconds` · `last exit code = 0` · runs 3(오프 전) → 4(오프 차례)
- 허브 러너 `com.curiocity.hub-runner` 그대로(pid 72716 · 0) · 건드리지 않음. 올린 launchd 항목은 이것 하나.

## `ds watch status` (최종 · 21:50Z)
```
감시 장치: 켜짐
launchd 항목: 올라가 있음
마지막 실행: 2026-12-17 04:48 WIB (2분 전)
마지막 만든 일감: 없음
지난 1시간 만든 일감: 0건 (상한 6건/시 · 3건/회)
```

## off / on 확인
- off → `감시 장치 꺼짐 — 채널 pull · 일감 쓰기 모두 멈춤 · 재부팅 뒤에도 꺼진 채 …` · `~/.hub-runner/sim-watch/OFF` 생김 · status `감시 장치: 꺼짐 (OFF 파일 있음 · 켜려면 ds watch on)` · launchd 항목은 `올라가 있음`(OFF 는 파일로만 끔 = 문서대로)
- on → `감시 장치 켜짐 — 다음 차례(2분 안)부터 돎` · OFF 파일 사라짐 · 다음 차례 21:48:20 에 실제로 돎
- **마지막 상태 = on**

## 끄는 법 3가지 대조 (PR #309 본문 · `sim-channel-watch.mjs:6-10` · plist 주석 · install.sh 머리)
| 끄는 법 | 문서 | 실제 |
|---|---|---|
| ① `ds watch off` | 세 곳 모두 같음 | **`ds` 명령으로는 안 됨**(문서 어긋남 1). `scripts/ds.sh watch off` 로 치면 문서대로 동작(실측) |
| ② `touch ~/.hub-runner/sim-watch/OFF` | 같음 | ①(ds.sh)이 만드는 것이 바로 이 파일 · 꺼진 차례 무동작 실측 → 동작 같음 |
| ③ `install.sh --remove` (또는 `unload -w`) | 같음 · `-w` 없는 unload 금지도 같음 | 코드 읽기만(bootout + plist 삭제). **실제로 돌리지는 않음 — 미검증**(켜진 상태로 끝내야 하고, 한 번만 off/on 하라는 지시라 ①로 함) |

## 새 일감
- **새 일감 0** · relay origin/main 에 sim-watch-bot 커밋 0 · `ledger/sim-watch-log.md` 없음(만들어진 적 없음).

## 문서 어긋남 (고치지 않음 · 다음 발부)
1. **`ds watch …` 가 Kyu 의 `ds` 명령에서 안 먹음.** Air 대화형 zsh 의 `ds` = `~/.curiocity-cmds/bin/ds` → `cmds.sh ds …` (12-13 설치본). `zsh -ic 'ds watch status'` → `'ds watch status' 은 없는 명령이에요.` relay main 의 `scripts/cmds/cmds.sh` · `commands.txt` 에도 `ds watch` 가 없음 → cmds 를 다시 설치해도 안 고쳐짐. `watch` 는 `scripts/ds.sh:7,11` 에만 있음. PR #309 표 7행 "실제 `ds` 체크아웃 = 설치 일감 확인 항목" 의 답 = **연결 안 돼 있음**. 고침 = cmds 에 `ds watch on|off|status` 를 `~/.peer-watch-relay/scripts/ds.sh watch` 로 넘기는 줄 추가(+텔레그램 여부).
   - 이 때문에 끄지는 않음: 감시 장치 자체(스크립트 · plist)는 문서대로 동작했고 오류 · 중복 · 옛 항목 일감화 · 잦은 실행 없음(REQ 8 조건 해당 없음). 지금 끄는 법 = ② 또는 `bash ~/.peer-watch-relay/scripts/ds.sh watch off`.
2. install.sh 출력 문구 `상태 ds watch status` 도 같은 이유로 그대로 치면 안 됨(1과 같은 뿌리).

## 기타
- 선택지: ① 를 확인할 때 (A) `ds` 그대로 (B) `scripts/ds.sh watch` → `ds` 가 없는 명령이라 B 채택(같은 OFF 파일을 만드는 같은 코드) · A 실패는 문서 어긋남 1로 적음.
- 코드 · 문서 · 채널 저장소 · `sim/**` · 허브 러너 수정 없음. 러너 폴더에서는 `git pull --ff-only`(지시 1번)만 함.
- 미검증: ③ `--remove` 실제 실행 · 텔레그램으로 끄기 · 재부팅 뒤 꺼진 채 유지 · 실제 새 말풍선 → 일감(확인 중 새 항목 없음).

## 이연 순증감
- 새로 미룸 1 (`ds watch` 를 cmds `ds` 에 연결) − 끝낸 미룸 1 (#309 Air 설치 · "실제 ds 체크아웃" 확인 항목 판정) = **0**
