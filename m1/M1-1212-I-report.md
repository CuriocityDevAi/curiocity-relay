M1-1212-I · ci-watch-web GitHub 재시도 · 테스트 355/355 · PR #256

https://github.com/CuriocityDevAi/curiocity-relay/pull/256 (미머지 · 브랜치 M1-1212-I)

## 결과
iMac 감시 서버가 GitHub 받기에 실패해도 약 60초 뒤 스스로 다시 받는다. 로컬 재현에서 수정 전은 210초 내내 "확인 불가 · v8.11.7", 수정 후는 82초 조회에서 "ok · v8.11.10" 으로 회복했다. 실제 iMac 은 머지 전이라 아직 옛 값이다(04:46:59Z 스냅샷에서 "확인 불가(시도 10:06)").

## REQ
1. gh-truth: 마지막 fetch 실패면 자동 주기 설정과 무관하게 60초 간격 재시도(타이머 흔들림 여유 5초 → 실제 하한 55초). 터미널 화면은 최대 5초만 기다림.
2. server.mjs: TOWER_GH_FETCH_SEC 가 비어 있으면 60. 터미널 기본 0 유지.
3. state.json 에 ghFetch {ok, okAt, attemptAt}.
4. 신규 테스트 6건(tower-gh-truth 50/50): 실제 임시 git 으로 기동 실패 → 60초 재시도 → airJudge ok · 서버 60 · 터미널 0.
5. 머지 뒤 자동 재시작됨(예상 · Kyu 손 불필요): 서버가 30초마다 main 을 받고 scripts/watch·ci-watch-web 변경 시 스스로 launchctl kickstart. 근거 = 코드 + #253 머지 10:04:53 직후 10:05 재시작.
   - 3분 뒤 확인: git fetch -q origin ci-watch-state && git show FETCH_HEAD:state.json | grep -A4 '"ghFetch"'
   - 안 보이면 iMac 에서: launchctl kickstart -k gui/$(id -u)/com.curiocity.ci-watch-web

지시 밖 추가 1건(server.mjs 안): 30초 gitRefresh 가 끝난 뒤 수집(최대 10초 대기). 같은 clone 의 동시 fetch 가 ref 잠금으로 실패하는 것을 막기 위함.

## 실행 로그
node --test scripts/__tests__/*.test.mjs → tests 355 · pass 355 · fail 0

로컬 server.mjs (임시 HOME · 로컬 bare origin · 호스트명/pid 판정만 iMac 처럼 대체 · origin 끊고 기동, 4초 뒤 복구)
수정 전(origin/main)
4s {"air":"unknown","ver":"v8.11.7","label":"러너 확인 불가(시도 11:53)","imac":"unknown","src":"데이터: GitHub 확인 불가(성공 기록 없음) (r=새로) · Air 러너 갱신 10:05 WIB"}
82s {"air":"unknown","ver":"v8.11.7","label":"러너 확인 불가(시도 11:53)","imac":"unknown","src":"데이터: GitHub 확인 불가(성공 기록 없음) (r=새로) · Air 러너 갱신 10:05 WIB"}
210s {"air":"unknown","ver":"v8.11.7","label":"러너 확인 불가(시도 11:53)","imac":"unknown","src":"데이터: GitHub 확인 불가(성공 기록 없음) (r=새로) · Air 러너 갱신 10:05 WIB"}
수정 후
4s {"ghFetch":{"ok":false,"okAt":null,"attemptAt":"2026-12-12T04:53:27.607Z"},"air":"unknown","ver":"v8.11.7","label":"러너 확인 불가(시도 11:53)","imac":"unknown","src":"데이터: GitHub 확인 불가(성공 기록 없음) (r=새로) · Air 러너 갱신 10:05 WIB"}
56s {"ghFetch":{"ok":false,"okAt":null,"attemptAt":"2026-12-12T04:53:27.607Z"},"air":"unknown","ver":"v8.11.7","label":"러너 확인 불가(시도 11:53)","imac":"unknown","src":"데이터: GitHub 확인 불가(성공 기록 없음) (r=새로) · Air 러너 갱신 10:05 WIB"}
82s {"ghFetch":{"ok":true,"okAt":"2026-12-12T04:54:45.296Z","attemptAt":"2026-12-12T04:54:45.296Z"},"air":"ok","ver":"v8.11.10","label":"runner v8.11.10  heartbeat 2분전","imac":"online","src":"데이터: GitHub 1초 전 (r=새로) · Air 러너 갱신 11:53 WIB"}
159s {"ghFetch":{"ok":true,"okAt":"2026-12-12T04:56:02.682Z","attemptAt":"2026-12-12T04:56:02.682Z"},"air":"ok","ver":"v8.11.10","label":"runner v8.11.10  heartbeat 3분전","imac":"stale","src":"데이터: GitHub 1초 전 (r=새로) · Air 러너 갱신 11:53 WIB"}
state.json: {"_fetchedAt":"2026-12-12T04:56:55.073Z","ghFetch":{"ok":true,"okAt":"2026-12-12T04:56:02.682Z","attemptAt":"2026-12-12T04:56:02.682Z"},"airJudge":"ok","allJson":"v8.11.10","mismatch":false}

- 첫 실행은 테스트 기기가 Air 라 "로컬 실시간" 판정이 섞여 수정 전도 airJudge ok 로 나왔음 → 무효 처리하고 위 조건으로 재실행.
- 159초의 imac "stale" 은 시험용 origin 의 heartbeat 가 고정이라 12분을 넘긴 것으로, 정상 판정.
- okAt 간격 77초는 검증 조회(25초마다)가 서버의 4초 캐시와 겹친 탓으로 봄.

## 미검증
- 실제 iMac 에서의 재시작·회복(머지 뒤 확인)
- 10:06 실패의 직접 원인(iMac 로그 안 봄). ref 잠금 충돌은 추정.
- 조회자 없는 서버의 실제 60초 간격(단위 테스트로만 확인)

## 참고
- 서버의 gh API 조회도 M1-1212-D 이전 주기(30초~5분)로 다시 돈다(같은 환경변수).
- #255(열림)와 시험 병합 충돌 없음. #255 가 먼저 머지되면 rebase 필요 여부 재확인.
- 실행 중인 러너·tmux·iMac 프로세스는 건드리지 않음.

이연 순증감: 0
