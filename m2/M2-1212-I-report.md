M2-1212-I · iMac 에서 R0 를 돌릴 준비 완료 · PR relay #263 · iMac 위 실행은 미검증

막힌 것: Air 에서 iMac 에 접속하지 못했다(`ssh imac` → 이름을 찾을 수 없음). 지시대로 한 번만 시도했다. Tailscale 에 보이는 이름은 `imac` 이 아니라 `imac-m1` 이다. 푸는 사람 = Kyu (아래 한 줄을 iMac 에서 실행).

## 쉬운 말 결론
1. 리뷰 허브만 iMac 으로 떼어낼 프로그램과 설치 스크립트가 준비됐고, 머지해도 Air 의 허브 배정은 그대로다.
2. 러너 두 대를 동시에 띄우는 시험에서 같은 리뷰는 한 번만 돌았다. 화면 없는 실행에서 리포트가 사라지던 기존 결함도 고쳤다.
3. 남은 것은 iMac 에서 직접 돌려 보는 일이다. 내일 밤 출국 전에 하려면 PR 머지 → Kyu 한 줄 → 시험 리뷰 1건 순서다.

## REQ 1 — 러너가 기기 2대를 지원했나
| 항목 | 이전 | 지금(#263) |
| --- | --- | --- |
| 맡을 허브 목록 | 고쳐야 함 — `--all` 이면 5개 고정 | 기기 설정 파일로 정함 · 30초마다 다시 읽음 |
| 같은 일감 동시 집기 방지 | 고쳐야 함 — `started` 를 세션이 뜬 뒤에 올려 둘 다 집을 수 있었음 | 세션 전에 `main` 에 예약 · 한쪽만 성공 |
| 켜질 때 정리 | 고쳐야 함 — iMac 러너가 켜지면 Air 의 진행 중 일감을 `blocked` 로 닫았을 것 | 자기 기기 일감만 정리 |
| 상태 파일 all.json | 고쳐야 함 — 한 브랜치를 강제로 덮어씀 | iMac 은 `runner-status-imac` 브랜치 |
| tower 표시 | 고쳐야 함 — Air 것만 읽음 | `R0 = iMac 1분 전 · 메모리 …` |
| 화면 없는 실행 | 있었지만 고쳐야 함 — 리포트를 수거하지 않고 원본을 지움 | 창 실행과 같은 규칙으로 수거 |
| CI 러너 재시작 감시 | 고쳐야 함 — iMac 에서도 돌아 CI 를 건드릴 수 있었음 | iMac 에서는 끔 |

## Kyu 가 직접 할 일 (iMac 터미널 · PR 머지와 0단계 뒤)
1. 준비: `curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/imac-hub-install.sh -o ~/imac-hub-install.sh && bash ~/imac-hub-install.sh` → `빠진 것 0개`
2. (목록에 나오면) GitHub 로그인: `gh auth login --hostname github.com --git-protocol https --web` → `Logged in as …`
3. (ssh 로 들어가 로그인이 안 보이면) `security unlock-keychain ~/Library/Keychains/login.keychain-db` → 비밀번호를 넣으면 말없이 끝남
4. 시험 리뷰 1건: `bash ~/imac-hub-install.sh --trial` → `won=true` 뒤 `done`
5. 켜기: `bash ~/imac-hub-install.sh --load` → `켜짐 · R0 = iMac`

git 자격 증명은 스크립트가 처리하므로 따로 할 일이 없다.

## 전환 절차 (전문 = `docs/imac-hub.md`)
| 단계 | 누가 | 무엇을 |
| --- | --- | --- |
| 0 | 오케 | #263 머지 → Air 러너가 v8.11.12 이상으로 바뀐 것을 tower 에서 확인 → `status/runner-config.json` 에 `"shared_hubs": ["r0"]` 커밋 |
| 1 | Kyu | 위 1번(준비) |
| 2 | 오케 → Kyu | 큐 머리에 `기기: imac` 을 적은 리뷰 1건 발부 → Kyu 가 위 4번 |
| 3 | Kyu | 위 5번(켜기) |
| 4 | 텔레그램 봇(Air) 또는 Kyu | Air: `printf '{"hubs_except":["r0"]}\n' > ~/.hub-runner/config.json` |

- **되돌리기**: Air 에서 `mv ~/.hub-runner/config.json ~/.hub-runner/config.json.off`. 1분 안에 적용되고 iMac 에 닿지 않아도 된다.
- **iMac 이 일감을 쥔 채 멈추면**: 오케가 `node scripts/claim.mjs <ID> issued`.
- **0단계의 버전 확인은 건너뛰면 안 된다.** 옛 러너는 예약도 설정 파일도 모른다.

## CI 와의 간섭 (REQ 8)
- CI 가 쓰는 것: 포트 4321 · 4322 · 5173~6173 · 7700 · 8080 · 8082 · 9000, DB `test_meros` · `storeport_ci_*`.
- R0 가 쓸 것: 포트 8089 · 8193 · 8180~8188, DB `review_r0*`. 환경 변수와 프롬프트 머리 한 줄로 전달한다. 강제 차단은 아니다.
- 오늘 iMac heartbeat 95건: CI 0~3개일 때 메모리 여유 최저 45% · 스왑 0 · 5분 부하 최고 4.1 · 디스크 95GB 이상.
- 리뷰 1건은 2~3GB 로 추정한다(브라우저 몫은 측정값 아님). iMac 이 16GB 면 겹쳐도 남고, 8GB 면 빠듯하다. 실제 크기는 확인하지 못했다.

## 실측 증거
- `node --test scripts/test/hub-runner-device.test.mjs scripts/test/imac-hub-install.test.mjs` → 13건 + 4건 모두 통과. 러너 시험은 실제 프로세스 · 로컬 저장소 · 가짜 claude 로 돌렸다.
- 러너 자체 시험(preflight) 33종 통과. LANG 없는 환경이고 한글 보존 시험을 포함한다.
- 러너 · tower 관련 시험 535건 중 530 통과, 5 실패. 같은 5건이 `origin/main` 에서도 실패한다(usage-limit 3 · runner-alerts · tower-m2-1203-e).
- 작업 뒤 Air 러너는 같은 프로세스(pid 13914)로 계속 돌고, Air 에 설정 파일은 만들지 않았다.

## 선택지
- A 별도 잠금 / B `main` 에 예약 커밋 / C 사람이 순서를 지킴 → **B 채택**
- 이유: 이미 쓰는 올리기 경로라 새 권한이 필요 없고, 남는 잠금 청소가 없으며, 사람 순서에 기대지 않는다.

## 미검증
- iMac 위에서의 모든 것: 설치 스크립트 · 로그인 상태 · 러너 · 실제 리뷰 1건
- 실제 GitHub `main` 에서의 예약 경쟁(로컬 저장소로만 확인)
- 무거운 CI 와 리뷰가 실제로 겹칠 때의 부하
- 발부문에 Air 전용 절대 경로가 있을 때 iMac 에서 문제없는지(`/Users/kyu.lee/` 는 iMac 홈으로 자동 치환)
- CI 설정이 `rm` 으로 지우는 폴더 목록: 그 검색 명령이 안전 검사에 막혀 확인하지 않았다

## PR 본문 확인 항목
- 통과: 새 시험 17건 · preflight 33종 · 관련 시험 535건(기존 실패 5건 제외)
- 남음: iMac 실행 · 실제 GitHub 경쟁 · #261 과의 충돌 1곳(러너 버전 줄. 나중에 머지되는 쪽이 더 높은 버전)
- 이 PR 에는 자동 검사가 붙지 않았다(보고된 체크 없음)

이연 순증감: +1 (새로 미룬 것 1 = iMac 실행 확인 · 끝낸 미룬 것 0)
