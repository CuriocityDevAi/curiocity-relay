M2-1211-D · MBP 끄기 = 불가 · MBP 전용 잡 0 · 미커버 라벨 1 · ci-mirror 의존 0

## 한 줄 결론
iMac 은 지난 7일에 돈 잡 종류를 모두 한 번 이상 처리했습니다. 하지만 storeport 배차 스크립트가 MBP 가 꺼진 것을 몰라서, **iMac 이 바쁠 때 무거운 테스트를 MBP 로 보내고 그 잡은 대기에 걸립니다.** 이것을 먼저 고친 뒤 끄면 됩니다.

(첫 줄의 "ci-mirror 의존 0" = MBP 의 미러에 의존해서 멈추는 것 0건. 미러를 읽는 곳은 1곳이며 iMac 에서 자체로 돕니다.)

## 판정표
| 항목 | 판정 | 근거 |
|---|---|---|
| 잡 처리 이력 | 통과 | 7일간 MBP 만 처리한 잡 0 |
| 워크플로에 적힌 `runs-on` 라벨 | 통과 | `curiocity-mac`, `-light`, `-fork`, `-fork-light`, `-imac` 모두 iMac 러너에 있음 |
| 배차 스크립트가 고르는 라벨 | **실패** | `curiocity-mac-mbp` 는 MBP 에만 있음 (`.github/scripts/route-heavy.sh`) |
| ci-mirror | 통과 | 최근 4회 중 3회 iMac 처리 · fork e2e 는 미러가 뒤처지면 직접 갱신 |
| fork e2e iMac 초록 | 통과 (PR 경로) | 7일 내 5건. SHA 지정 경로는 7일 내 iMac 성공 없음 (12-02 에 1건) |

## 막는 문제: route-heavy.sh
- 적용 대상: storeport `ci.yml` 의 `heavy-mac-pos` · `heavy-mac-cd`, draft 가 아닌 PR.
- 순서: iMac 이 바쁨 → MBP 가 "안 바쁨"이면 MBP 로 보냄. 러너의 `status`(online/offline)는 보지 않습니다.
- 재현: origin/main 의 스크립트를 가짜 `gh` 로 로컬 실행. 세 경우 모두 `runs_on=["self-hosted","curiocity-mac-mbp"]`
  - MBP offline (busy=false)
  - MBP 러너 등록 해제 (목록에 없음)
  - 러너 API 실패 → 대체 경로
- 따라서 **끄기만 해도, 등록을 해제해도** 같은 문제가 납니다.
- 결과(추론, 실제 GitHub 에서는 미검증): 잡이 queued 로 남고, GitHub 기본 한도(24시간) 뒤 실패합니다. `runner-watch` 는 iMac heavy 가 바쁘면 건너뛰므로 바로 알리지 못할 수 있습니다.
- 빈도: 지난 7일 heavy 20잡은 전부 iMac 이었고 MBP 로 넘어간 적은 0회입니다. PR 두 개가 겹칠 때 발생합니다.

## 1. 잡별 처리 러너 (2026-12-04 ~ 12-11 UTC)
칸 = 실행 수 (성공 수). skipped 31건(러너 미배정)은 제외.
- iMac 러너: `ci-box-{storeport,fork}-{heavy,light}-imac`
- MBP 러너: `Youngkyus-MacBook-Pro-M1`, `curiocity-mac-light`, `curiocity-mac-fork`, `curiocity-mac-fork-light`

| repo | 워크플로 / 잡 | 라벨 | iMac | MBP |
|---|---|---|---|---|
| storeport | cancel-on-close / cancel-on-close | `curiocity-mac-light` | 1 (1) | 3 (3) |
| storeport | ci / changes-filter | `curiocity-mac-light` | 6 (6) | 4 (4) |
| storeport | ci / heavy-mac-cd | `curiocity-mac-imac` | 10 (10) | 0 |
| storeport | ci / heavy-mac-pos | `curiocity-mac-imac` | 10 (8) | 0 |
| storeport | ci / markers-and-forbidden | `curiocity-mac-light` | 5 (5) | 5 (5) |
| storeport | ci / route | `curiocity-mac-light` | 5 (5) | 5 (5) |
| storeport | ci-mirror-main / mirror | `curiocity-mac` | 3 (3) | 1 (1) |
| storeport | ci-summary / post | `curiocity-mac-light` | 8 (8) | 8 (8) |
| storeport | feature-map-check / check | `curiocity-mac-light` | 3 (3) | 3 (3) |
| storeport | rehearsal-dispatch / fork e2e-cd-pos 트리거 | `curiocity-mac` | 1 (1) | 1 (1) |
| storeport | runner-watch / runner-watch | `curiocity-mac-light` | 10 (10) | 7 (7) |
| storeport | stale-deferred / scan | `curiocity-mac-light` | 5 (5) | 2 (2) |
| fork | CI / assertions | `curiocity-mac-fork-light` | 10 (9) | 10 (10) |
| fork | CI / flow-tests | `curiocity-mac-fork-light` | 9 (9) | 11 (11) |
| fork | CI / playwright | `curiocity-mac-fork` | 6 (6) | 13 (10) |
| fork | CI / route | `curiocity-mac-fork-light` | 8 (8) | 12 (12) |
| fork | CI / unit-tests | `curiocity-mac-fork-light` | 10 (10) | 10 (9) |
| fork | Lint / lint | `curiocity-mac-fork-light` | 12 (12) | 8 (8) |
| fork | Lint / route | `curiocity-mac-fork-light` | 12 (12) | 8 (8) |
| fork | cancel-on-close / cancel-on-close | `curiocity-mac-fork-light` | 3 (3) | 5 (5) |
| fork | ci-summary / post | `curiocity-mac-fork` | 16 (16) | 24 (24) |
| fork | e2e-cd-pos / e2e · case 1 (실서버) | `curiocity-mac-fork` | 9 (5) | 6 (1) |
| fork | workflow-lint / actionlint | `curiocity-mac-fork-light` | 4 (4) | 0 |

- 합계: iMac 166잡, MBP 146잡. 클라우드 실행 0.
- 7일 내 마지막 실행: storeport 12-10 19:54 UTC, fork 12-07 10:59 UTC. 조회 시점 queued/in_progress 0.
- curiocity-relay: 워크플로 2개 모두 `ubuntu-latest`, self-hosted 러너 없음 → MBP 와 무관 (잡 단위 조회는 생략).

7일 내 실행이 없는 storeport 워크플로 (과거 기록으로 확인):
| 워크플로 | 최근 기록 |
|---|---|
| docker-smoke | 12-03 iMac heavy 에서 3잡 모두 성공 |
| workflow-lint | 12-03 iMac light · MBP light 성공 |
| docker-build-pr | 11-27 iMac light 성공 |
| linux-check | 11-26 이전 클라우드만 확인. 현재 라벨(`-light`)의 iMac 실행은 **미검증** |
| nightly-commerce-core-smoke | 수동 실행 전용. 마지막 07-28 클라우드 실패. iMac **미검증** |

## 2. 라벨 커버
| 라벨 | 쓰는 곳 | iMac | MBP |
|---|---|---|---|
| `curiocity-mac` | ci-mirror-main, docker-smoke, nightly, rehearsal-dispatch | 있음 | 있음 |
| `curiocity-mac-light` | storeport 가벼운 잡 전부 | 있음 | 있음 |
| `curiocity-mac-imac` | route-heavy 기본값 | 있음 | 없음 |
| `curiocity-mac-mbp` | route-heavy 넘김 | **없음** | 있음 |
| `curiocity-mac-fork` | fork heavy · e2e · ci-summary | 있음 | 있음 |
| `curiocity-mac-fork-light` | fork 가벼운 잡 | 있음 | 있음 |
| `ubuntu-latest` | heavy-cloud, relay | 클라우드 | |

`macOS` · `ARM64` 라벨은 MBP 러너에만 보이지만, 검색한 `runs-on` 에서 쓰는 곳은 없습니다.

## 3. ci-mirror-main
- 하는 일: storeport main 을 러너의 `$HOME/ci-mirror/storeport` 로 복사. 라벨이 `curiocity-mac` 이라 지금은 iMac · MBP 중 먼저 잡는 쪽이 갱신합니다 (파일 주석의 "MBP 단일"은 옛 내용).
- 읽는 곳: fork `e2e-cd-pos.yml` 1곳 (storeport SHA 를 지정하지 않은 실행). storeport 의 다른 파일, relay 의 `scripts` · `tools` · `ci` · `.github` 에는 참조 없음 (`status/` 기록만 있음). ci-watch · tower 는 미러를 읽지 않습니다.
- MBP 가 꺼지면 멈추는 것: **MBP 안의 미러 갱신뿐** (읽는 MBP 러너도 같이 꺼지므로 영향 없음).
- iMac 확인: run 47770953609 로그에 `/Users/KyuLee/ci-mirror/storeport` 사용, 미러 SHA = main HEAD.

## 4. fork e2e · iMac 초록
| run id | 시각 (WIB) | 이벤트 |
|---|---|---|
| 47614016726 | 12-06 12:38 | pull_request |
| 47683337910 | 12-07 01:08 | pull_request |
| 47686290971 | 12-07 01:36 | pull_request |
| 47687467611 | 12-07 01:48 | pull_request |
| 47770953609 | 12-07 14:20 | pull_request |

- SHA 지정 경로(repository_dispatch / workflow_dispatch)의 iMac 성공: 46909459269 (12-02 22:01 WIB). 이후 iMac 이 처리한 2건(12-03)은 실패였고 원인은 **미검증**.
- fork 의 `CI / playwright` 는 7일간 iMac 6/6 성공.

## MBP 끄기 전에 할 일
| 순서 | 누가 | 할 일 |
|---|---|---|
| 1 | 오케 | 결정: MBP 넘김을 없애면 iMac 이 바쁠 때 바로 클라우드(하루 5건 한도, 초과 시 iMac 대기)로 갑니다. 비용을 원치 않으면 "iMac 대기"로 정하기 |
| 2 | 허브 코드 | `route-heavy.sh` 에서 MBP 단계(4번) 제거 + `--test` 사례 갱신. `status=="online"` 검사만 추가하는 방식은 비권장: API 실패 시 쓰는 대체 경로는 온라인 여부를 알 수 없습니다 |
| 3 | Kyu 장치 손 | 2번이 main 에 들어간 뒤, MBP 에서 아래 4줄 실행 (relay `scripts/ci-box/README.md` "2단계") |
| 4 | Kyu 장치 손 | iMac 이 잠들지 않고, 재부팅 뒤 러너 4개가 자동으로 켜지는지 확인 (**미검증**: 원격 접속 금지) |
| 5 | 오케 | 10분 뒤 MBP 러너 4개가 offline 으로 남아 있는지 확인, 다음 PR 의 heavy 잡이 iMac 에서 도는지 확인 |
| 6 | 허브 코드 (급하지 않음) | `ci-mirror-main.yml` 의 "MBP" 주석, tower · watchdog 의 MBP 러너 표시 정리 |

```bash
launchctl unload -w ~/Library/LaunchAgents/actions.runner.CuriocityDevAi-storeport.Youngkyus-MacBook-Pro-M1.plist
launchctl unload -w ~/Library/LaunchAgents/actions.runner.CuriocityDevAi-storeport.curiocity-mac-light.plist
launchctl unload -w ~/Library/LaunchAgents/actions.runner.CuriocityDevAi-agilo-medusa-pos-fork.curiocity-mac-fork.plist
launchctl unload -w ~/Library/LaunchAgents/actions.runner.CuriocityDevAi-agilo-medusa-pos-fork.curiocity-mac-fork-light.plist
```

- watchdog(`gh-runner-watchdog.mjs`)의 잠깨기 · partial 경로는 launchd 에서 내린 러너를 건너뜁니다. 다른 재시작 경로와 MBP 의 hub-runner 가동 여부는 **미검증**.
- 끈 뒤에는 iMac 한 대가 단일 장애점이고, heavy 러너가 repo 당 1개라 대기가 늘 수 있습니다. 동시 부하 시 안정성은 **미검증**.

## 실행한 명령 로그 (조회 전용, 실행 기기 AIR-M1)
```
gh auth status
gh api repos/CuriocityDevAi/{storeport,agilo-medusa-pos-fork,curiocity-relay}/actions/runners
gh api orgs/CuriocityDevAi/actions/runners                      # 404
gh api repos/CuriocityDevAi/{3 repos}/actions/variables         # 출력 없음
gh api repos/.../actions/runs?created=2026-12-{04..11}&per_page=100
gh api repos/.../actions/runs/<id>/jobs?per_page=100&filter=all  # storeport·fork 343잡, 오류 0
gh api repos/.../actions/runs?per_page={3,5} · ?status={queued,in_progress}
gh api repos/.../actions/workflows
gh api repos/.../actions/workflows/<file>/runs                   # 7일 밖 이력
gh api repos/CuriocityDevAi/storeport/commits/main               # 841df26
gh run view {47770953609,47801045970,47773241576} -R <fork> --log
git fetch / show / grep / ls-tree  (storeport origin/main 841df26, fork origin/master 84e3a7e, relay origin/main)
PATH=<scratch>/stub:$PATH SCEN={offline,removed,noapi} IS_PR=true bash route-heavy.sh   # 로컬 모의
```

## 변경 · 이연
- 코드 · 워크플로 · 러너 등록 변경 없음. commit · push · PR 없음. SSH 접속 없음.
- handoff §4-4 의 확인 2건(iMac e2e 통과, ci-mirror 의존)은 완료. "MBP 러너 4개 종료"는 열린 상태.
- 이연 순증감: **+1** (route-heavy.sh MBP 넘김 제거). 원장 파일은 수정하지 않았습니다.
