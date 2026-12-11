M1-1212-D · 기동 즉시 + r 즉시 · 자동 끔 · Air 로컬 실시간 · 테스트 44/44 · PR #243

- 기동 직후 fetch 1회(최대 5초 대기, 실패/지연 시 "확인 불가"로 첫 화면) · r = 즉시 fetch(10초 중복 방지) · 키 안내 "r 지금 GitHub 에서 새로"
- 자동 주기 기본 끔(TOWER_GH_FETCH_SEC 로 켬, 하한 60초) · gh API 대기열/최근 CI 캐시도 기동 1회 + r 만
- Air 판별(호스트명 AIR* 또는 러너 pid 생존 + all.json 10분 내) → 로컬 status-wt/all.json 1차 출처, 그 외(MBP)는 GitHub
- 머리 줄 `데이터: GitHub 12초 전 (r=새로) · Air 러너 로컬 실시간` · 60초 넘으면 노랑
- 시간당 GitHub 호출 = 연 횟수 + r 횟수뿐 (PR 본문 기재)
- 파일: gh-truth.mjs · tower.mjs · ci-watch-render.mjs · docs/tower.md · tower-gh-truth.test.mjs

로그: tower-gh-truth 44/44 (신규 12). tower/ci-watch 묶음 483 중 475 통과 · 실패 8건은 변경 전 main 에서도 동일(기존 실패, diff 로 확인).
이연 순증감: 0 (신규 이연 없음 · 기존 실패 8건 그대로)
미확인: MBP 실기 `tower` → "N초 전" 10초 이내 · r 시 0초 (PR 본문 확인 항목)
