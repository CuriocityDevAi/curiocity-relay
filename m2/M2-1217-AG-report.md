M2-1217-AG · 켜짐 · ledger-sync dry-run 닫힘 0 다음 0 지움 0 · 첫 회차 변화 없음(health ok · exit 0) · 둘째 회차 aebc89ba "닫은 것 없음"

**쉬운 말 결론**
1. 켜졌나: 네. Air 에서 원장 자동 동기화가 10분마다 돈다(13:41 WIB 켬 · 회차 2번 모두 exit 0 · health ok).
2. 무엇을 저절로 닫았나: H-1217-04 하나(보유 → 다음 단계 · M2-1217-A done 조건 충족). 단, 이건 **설치 전에 제 실수로 한 번 실제 실행되어** 닫힌 것이다(아래 ⚠️). 오케 dry-run 예측과 같은 항목이고 지움 0 · health ok.
3. 끄는 법: `bash ~/.peer-watch-relay/scripts/ds.sh sync off`(켜기 `… sync on`). ⚠️ PATH 의 `ds`(~/.curiocity-cmds/bin/ds)는 `sync` 를 모른다 → `ds sync off` 는 도움말만 찍고 OFF 파일을 안 만든다.

## ⚠️ 실수 1건 (정직 보고)
- dry-run 전에 사용법을 보려고 `node ~/.peer-watch-relay/scripts/ledger-sync.mjs --help` 를 쳤는데, 스크립트가 모르는 플래그를 무시하고 **실제 실행**함 → relay main 에 `d75027ae ledger-sync: 1개 닫음 (H-1217-04) · health ok` push(13:40:29 WIB). 기본 state dir `~/.hub-runner/ledger-sync/` 사용.
- 바뀐 것: `ledger/plan.json`(H-1217-04 보유→다음 단계 · history 에 origin=ledger-sync close 1행 · health {ok:true, mismatches:[]}) · `ledger/ledger-alerts.md` 새로 생김("경고 없음"). 지운 항목 0.
- 되돌리지 않음: 오케 머지 직전 dry-run 이 예측한 것과 같은 항목이고, 고정 머리상 "첫 회차가 ledger-sync 커밋을 만드는 것은 정상". 되돌리려면 오케가 판단(revert 1커밋).
- 이 실행 뒤의 정식 dry-run 은 그래서 0/0/0 이다(이미 닫혀서).

## 실제로 친 명령 · 종료 코드
| # | 명령 | 종료 | 결과 |
|---|---|---|---|
| 1 | `git -C ~/.peer-watch-relay fetch origin && reset --hard origin/main` | 0 / 0 | HEAD 7b43ff6f. 얕은 clone 이라 로컬 `merge-base` 불가 → `gh api compare/3dbb0d6...7b43ff6f` = ahead 45 · behind 0 (3dbb0d6 이후 확인 · #316 MERGED 05:57Z) |
| – | `node …/ledger-sync.mjs --help` (실수) | 0 | 실제 실행 · d75027ae push |
| 2 | `node …/ledger-sync.mjs --dry-run --state-dir <scratchpad>/ls-state` | 0 | last.json result=dry-run · closed [] → **닫힘 0 · 다음 0 · 지움 0 · 오류 0** (멈춤 기준 미해당) |
| 3a | `ls -l /opt/homebrew/bin/node` | 0 | 있음(→ Cellar/node/26.15.0) |
| 3b | `bash …/ledger-sync-install.sh` | 0 | plutil OK · 설치만 |
| 3c | `bash …/ledger-sync-install.sh --load` | 0 | loaded · 13:41:05 WIB |
| 3d | `bash …/ledger-sync-install.sh status` | 0 | "켜짐 · 10분마다" |
| 4 | launchctl print | – | runs=2 · last exit 0 · run interval 600s · RunAtLoad 있음 |
| 5a | `~/.curiocity-cmds/bin/ds sync off` | 0(도움말) | OFF 파일 **안 생김** — sync 서브명령 없음. `ds off`(설계심 끄기)로 새지 않음(sim-always-on 가동 유지 확인) |
| 5b | `bash ~/.peer-watch-relay/scripts/ds.sh sync off` → `sync status` → `sync on` | 0 / 0 / 0 | OFF 생김(13:41) → "꺼짐" → OFF 지움 → "켜짐" 복구 |

## 첫 회차 · 둘째 회차
- `~/.hub-runner/ledger-sync/last.json`: `{"at":"2026-12-17T06:41:07.003Z","script_sha":"3d65568a491a","result":"no-change","closed":[]}`(첫 회차 시점)
- `~/.hub-runner/ledger-sync.log` 전체(끝 20줄 = 2줄뿐):
  - `[06:41:07Z] 변화 없음 · health ok` (load 회차)
  - `[06:51:11Z] push aebc89ba4 · ledger-sync: 닫은 것 없음 · health ok` (10분 회차)
- relay main ledger-sync 커밋: d75027ae(H-1217-04 닫음 · 내 실수 실행) · aebc89ba(ledger-alerts.md 1줄: "손 기록 낡음: 0분 → 11분" 만 바뀜)

## 발견 (고치지 않음 · 오케 확인)
1. **모르는 플래그 무시 → 실제 실행**: `ledger-sync.mjs` main() 이 argv 를 indexOf 로만 읽어 `--help`·오타(`--dryrun` 등)도 진짜 push 로 감. 모르는 플래그면 거부하고 exit 2 권고.
2. **PATH 의 `ds` 가 `sync` 를 모름**: relay `scripts/ds.sh` 15행에만 sync 분기 있음. `~/.curiocity-cmds/bin/ds`(→ cmds.sh) 는 넘기지 않음 → plist 문구 · 로그 · 상태 출력의 "끄기 ds sync off" 가 이 Air 에서 안 먹힘. cmds.sh 에 sync 위임 추가 필요(curiocity-cmds 쪽 파일 주인).
3. **"닫은 것 없음" 커밋 잡음**: alerts 파일에 `손 기록 낡음: N분`(ledger-check.mjs:161)이 들어가 claim done 이 새로 생길 때마다 숫자가 바뀌면서 닫은 것이 없어도 relay main 에 커밋이 생김(aebc89ba 실증). 낡음이 한도를 넘을 때만 쓰거나 분 단위를 빼면 줄어듦.
4. (기존 #316 이연 nit) node 경로 고정 `/opt/homebrew/bin/node` — 이 Air 에는 있음, 문제 없음. 이연은 그대로.

## 건드리지 않은 것
러너 폴더 `~/projects/curiocity-relay` · hub-runner.mjs · 러너/peer-watch launchd 무변경. `~/.peer-watch-relay` 는 fetch · reset --hard 만. 코드 수정 · PR 0.

## 이연 순증감
+3 (새 발견 1·2·3) − 0 (끝낸 이연) = **+3**. 미검증: 없음(로그 경로 ~/.hub-runner/ledger-sync.log).
