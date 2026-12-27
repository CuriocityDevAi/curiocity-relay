# 리뷰 허브(R0)를 iMac 에서 돌리기 (M2-1212-I)

Air 한 대에 허브 5개 · 설계심 · 텔레그램 세션이 몰려 있어 R0 만 iMac 으로 옮긴다.
**머지만으로는 아무것도 옮겨지지 않는다.** 아래 전환 절차를 밟아야 바뀐다.

## 기기 배치

| 기기 | 맡는 것 | 러너 설정 |
| --- | --- | --- |
| Air | m0 · m1 · m2 · m3 (전환 전에는 r0 도) · 설계심 · 텔레그램 | 파일 없음 = 전 허브. 전환 뒤 `{"hubs_except":["r0"]}` |
| iMac | CI 러너 4개 · ci-watch-web · (전환 뒤) r0 | `imac-hub-install.sh` 가 만든다 |

설정 파일은 각 기기의 `~/.hub-runner/config.json` (리포 밖). 러너가 30초마다 다시 읽으므로 **재시작이 필요 없다**(기기 이름을 바꿀 때만 필요).
이미 돌고 있는 일감은 끝까지 돌고, 그 다음부터 새 목록을 따른다.
파일이 깨져 있으면 전 허브로 돌아가지 않는다 — 돌던 러너는 마지막 정상값을 쓰고, 새로 켜지는 러너는 시작하지 않는다.

| 키 | 뜻 |
| --- | --- |
| `device` | 기기 이름. 없으면 `air`. `air` 가 아니면 `hubs_only` 필수 |
| `hubs_only` / `hubs_except` | 이것만 / 이것 빼고 (둘 중 하나) |
| `display` | `background` = 화면 없는 실행 |
| `claude_bin` · `hubs.<허브>.cwd` · `hubs.<허브>.env` | 기기마다 다른 경로 · 환경 변수 |
| `extra_rule` | 그 기기 허브 프롬프트 머리에 붙는 한 줄 |

## 같은 일감을 두 기기가 집지 않게

`status/runner-config.json` 의 `"shared_hubs": ["r0"]` 에 든 허브는, 세션을 띄우기 전에 `origin/main` 에 예약 커밋을 먼저 민다.
GitHub 는 같은 부모에서 나온 커밋 둘 중 하나만 받으므로 한쪽만 이긴다. 진 쪽은 세션을 띄우지 않는다.
**이 줄은 두 기기 모두 있어야 막힌다.** 그래서 iMac 은 이 줄이 없으면 아무 일감도 집지 않는다.

큐 머리에 `기기: imac` 을 쓰면 그 일감은 iMac 만 집는다(시험 리뷰용).

claim 에 `device` 가 남고(Air 는 생략), 러너는 자기 기기가 시작한 일감만 복구·정리한다.
상태 보고는 iMac 이 `runner-status-imac` 브랜치에 따로 올리고, tower 머리줄에 `R0 = iMac 1분 전 · 메모리 …` 로 보인다.
iMac 러너는 CI 러너 재시작 감시(gh-watchdog)와 CI 기록을 하지 않는다.

## iMac CI 와 겹치지 않게

| 자원 | CI 가 쓰는 것 | R0 가 쓰는 것 |
| --- | --- | --- |
| 포트 | 4321 · 4322 · 5173~6173 · 8080 · 8082 · 9000 · 7700(ci-watch-web) | 8089 · 8193 · 8180~8188 |
| DB (같은 PostgreSQL 16) | `test_meros` · `storeport_ci_<번호>` | `review_r0*` · 설계심 `storeport_<tag>_8089_*` |
| 폴더 | `~/actions-runner*` · `~/ci-mirror` · `~/.ci-box-relay` · `~/projects/curiocity-relay-web` | `~/projects/pos-r0` · `~/projects/storeport` · relay 러너 폴더 |
| 상태 폴더 | `~/.hub-runner/status-wt` (ci-watch-web) | `~/.hub-runner/status-wt-imac` |

포트와 DB 이름은 환경 변수(`TEST_DB_NAME` 등)와 `extra_rule` 한 줄로 전달한다. 강제 차단이 아니라 지시다.

부하 (iMac heartbeat 2026-12-12 13:17~21:26 WIB · 95건): CI 작업 0~3개일 때 메모리 여유 최저 45%, 스왑 0, 5분 부하 최고 4.1, 디스크 여유 95GB 이상.
리뷰 1건은 claude 약 0.3GB + 시험 서버 약 0.5~1GB + 브라우저 약 1GB 로 **2~3GB 추정**(앞의 둘은 Air 실측, 브라우저는 추정).
16GB 라면 무거운 CI 와 겹쳐도 남지만, iMac 의 실제 메모리 크기는 확인하지 못했다. 8GB 라면 여유가 1GB 안팎이라 빠듯하다.

## Kyu 가 직접 할 일

| 할 일 | 칠 한 줄 (iMac 터미널) | 정상일 때 |
| --- | --- | --- |
| (처음 한 번) GitHub 로그인 · `gh` 가 없으면 먼저 `brew install gh` | `gh auth login --hostname github.com --git-protocol https --web` | `Logged in as …` |
| 준비 | `if S=$(gh api -H 'Accept: application/vnd.github.raw' repos/CuriocityDevAi/curiocity-relay/contents/scripts/imac-hub-install.sh); then printf '%s\n' "$S" > ~/imac-hub-install.sh; bash ~/imac-hub-install.sh; else echo '✗ 못 받았습니다. 먼저 칠 것: brew install gh && gh auth login'; fi` | `빠진 것 0개` · `전부 준비됨 (러너는 꺼져 있음)` |
| (ssh 로 들어가 로그인이 안 보이면) 열쇠고리 열기 | `security unlock-keychain ~/Library/Keychains/login.keychain-db` | 비밀번호를 묻고 아무 말 없이 끝남 |
| 시험 리뷰 1건 | `bash ~/imac-hub-install.sh --trial` | 러너 로그에 `won=true` → `R0-… → done` 뒤 종료 |
| 켜기 | `bash ~/imac-hub-install.sh --load` | `켜짐 · R0 = iMac` |

git 자격 증명은 스크립트가 받는 리포 안에만 `gh` 를 연결하므로 따로 할 일이 없다.

## 전환 절차

| 단계 | 누가 | 무엇을 | 확인 |
| --- | --- | --- | --- |
| 0 | 오케 | PR 머지 → Air 러너가 쉴 때 스스로 v8.11.12 이상으로 바뀜 → `status/runner-config.json` 에 `"shared_hubs": ["r0"]` 커밋 | tower 머리줄 러너 버전 · 다음 R0 일감에 `claim(r0): … reserved` 커밋 |
| 1 | Kyu | iMac 에서 "준비" 한 줄 | `빠진 것 0개` |
| 2 | 오케 → Kyu | 오케가 `기기: imac` 을 적은 리뷰 1건 발부 → Kyu 가 "시험 리뷰 1건" | `r0/<ID>-report.md` 가 올라오고 claim 이 `done` · `"device": "imac"` |
| 3 | Kyu | "켜기" 한 줄 | tower 에 `R0 = iMac` |
| 4 | 텔레그램 봇(Air) 또는 Kyu | Air 에서 `printf '{"hubs_except":["r0"]}\n' > ~/.hub-runner/config.json` | Air 러너 로그에 `맡은 허브 변경 · m0,m1,m2,m3,r0 → m0,m1,m2,m3` |

**0단계의 버전 확인을 건너뛰면 안 된다.** 옛 러너는 예약도 설정 파일도 모른다.

## 되돌리기

| 상황 | 누가 | 한 줄 |
| --- | --- | --- |
| R0 를 Air 로 되돌림 | 텔레그램 봇(Air) 또는 Kyu | `mv ~/.hub-runner/config.json ~/.hub-runner/config.json.off` (Air · 1분 안에 적용) |
| iMac 러너 끄기 | Kyu | `bash ~/imac-hub-install.sh --off` (iMac) |
| iMac 이 일감을 쥔 채 멈춤 | 오케 | `node scripts/claim.mjs <ID> issued` (Air 러너 폴더) → Air 가 다시 집음. 큐에 `기기: imac` 줄이 있으면 먼저 지운다 |

iMac 에 닿지 않아도 첫 줄만으로 R0 는 Air 에서 다시 돈다. iMac 응답이 10분 넘게 끊기고 Air 도 r0 를 안 맡고 있으면 tower 머리줄에 빨갛게 나온다.
