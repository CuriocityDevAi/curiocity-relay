M1-1215-A · relay #307 · tower 클라우드 칸 새 규칙 · 고침 · 시험 통과 28 / 실패 0

1. 클라우드 칸이 `오늘 쓴 건수/8건`으로 바뀌었고, 8건을 넘을 때만 빨강입니다. "넘김 폐지 · 위반" 문구는 없앴습니다.
2. PR #307 은 CI 3개가 초록이고 아직 머지 전입니다. 머지되면 iMac 화면은 사람 손 없이 바뀌게 되어 있습니다(실기 미확인).
3. 지금 이 MBP 에서는 CI 기록이 빠져 있어 tower 가 오늘 통계를 통째로 숨깁니다. 그동안은 클라우드 줄도 안 보입니다(relay #271 쪽, 여기서 안 고침).

## 바뀐 것
- 한도: storeport `route-heavy.sh` 의 `CLOUD_DAILY_LIMIT`(지금 8) + 그날 extra. 못 읽으면 `(한도는 지난 값)` 또는 `한도 모름`.
- GitHub 호출 수: 그대로. `rate_limit` 호출 1번을 route-heavy.sh 읽기 1번으로 바꿨습니다(남은 호출 수는 응답 머리글에서 읽음).
  - 읽은 한도는 `~/.hub-runner/cloud-limit.json` 에 남깁니다. 검증하면서 이 MBP 에 `limit 8` 로 1개 생겼습니다.
- 센 것: 한도에 세는 `heavy-cloud` 만(건너뜀 제외 · 러너를 못 받고 취소된 것 제외). 화면에 `heavy-cloud` 라고 적었습니다. 전에는 클라우드 잡 전부를 셌습니다.
  - fork `ci.yml` 의 heavy-cloud 는 자체 러너용이고 늘 건너뜁니다.
  - 배차만 되고 아직 안 생긴 건("Reserve cloud slot")은 화면 건수에 없습니다.

## 시험
명령: `node --test scripts/test/ci-watch-w112.test.mjs scripts/test/ci-watch-w113.test.mjs`

고치기 전(새 시험 · 옛 코드) 종료 1:
```
✔ W10-1: renderLayout — "클라우드 오늘" 줄 등장 (폭 100)
✖ W10-2 (M1-1215-A): renderLayout — PR 3 · PT 4 · 잡 18 · 2/8건 (폭 100)
✔ W10-3: renderLayout — 클라우드 오늘 줄 등장 (폭 140)
✖ M1-1215-A 칸: 0건
✖ M1-1215-A 칸: 한도 안 (2/8)
✖ M1-1215-A 칸: 한도와 같음 (8/8)
✖ M1-1215-A 칸: 한도 넘음 (9/8)
✖ M1-1215-A 칸: 못 읽음 · 지난 값
✖ M1-1215-A 칸: 못 읽음 · 값 없음
✖ M1-1215-A 건수: 한도에 세는 잡 = heavy-cloud · 건너뜀 제외 · 러너 받은 취소는 포함
✖ M1-1215-A 값: 응답 하나에서 rate 잔여와 CLOUD_DAILY_LIMIT 를 읽는다
✖ M1-1215-A 값: 지금 읽음 = live · 못 읽으면 지난 값 · 아무것도 없으면 모름 · extra 더함
✔ W10-4lines(100): MBP M1 오늘 / iMAC M1 오늘 / 클라우드 오늘 / 전체 오늘 4줄 등장
✔ W10-4lines(140): 폭 140 에서도 4줄 등장
✔ W10-MBP줄: PR · PT · 잡 값 포함
✔ W10-iMAC줄: PR · PT · 잡 값 포함
✖ W10-cloud줄(M1-1215-A): PR · PT · 잡 · 쓴 건수/한도 표시 · 한도 안이면 경고 없음
✔ W10-전체줄(v1.15): 세 줄 PR·PT·잡 단순 합 (summary* 는 고유 참고용)
✔ W10-일관성: cloudData.realCount 가 오늘 처리(잡) 클라우드 칸과 클라우드 오늘 줄에 동일 등장
✔ W10-전체PR(v1.15): 전체 PR = mbpPR + imacPR + cloudPR (단순 합 · Kyu 규칙)
✔ W10-no-duplicate: 오늘 완료 섹션 이후 단독 PR·PT·잡 줄 없음 (전체 오늘로 통합)
ℹ tests 28
ℹ pass 17
ℹ fail 11
```

고친 뒤 종료 0:
```
✔ W10-1: renderLayout — "클라우드 오늘" 줄 등장 (폭 100)
✔ W10-2 (M1-1215-A): renderLayout — PR 3 · PT 4 · 잡 18 · 2/8건 (폭 100)
✔ W10-3: renderLayout — 클라우드 오늘 줄 등장 (폭 140)
✔ M1-1215-A 칸: 0건
✔ M1-1215-A 칸: 한도 안 (2/8)
✔ M1-1215-A 칸: 한도와 같음 (8/8)
✔ M1-1215-A 칸: 한도 넘음 (9/8)
✔ M1-1215-A 칸: 못 읽음 · 지난 값
✔ M1-1215-A 칸: 못 읽음 · 값 없음
✔ M1-1215-A 건수: 한도에 세는 잡 = heavy-cloud · 건너뜀 제외 · 러너 받은 취소는 포함
✔ M1-1215-A 값: 응답 하나에서 rate 잔여와 CLOUD_DAILY_LIMIT 를 읽는다
✔ M1-1215-A 값: 지금 읽음 = live · 못 읽으면 지난 값 · 아무것도 없으면 모름 · extra 더함
✔ W10-4lines(100): MBP M1 오늘 / iMAC M1 오늘 / 클라우드 오늘 / 전체 오늘 4줄 등장
✔ W10-4lines(140): 폭 140 에서도 4줄 등장
✔ W10-MBP줄: PR · PT · 잡 값 포함
✔ W10-iMAC줄: PR · PT · 잡 값 포함
✔ W10-cloud줄(M1-1215-A): PR · PT · 잡 · 쓴 건수/한도 표시 · 한도 안이면 경고 없음
✔ W10-전체줄(v1.15): 세 줄 PR·PT·잡 단순 합 (summary* 는 고유 참고용)
✔ W10-일관성: cloudData.realCount 가 오늘 처리(잡) 클라우드 칸과 클라우드 오늘 줄에 동일 등장
✔ W10-전체PR(v1.15): 전체 PR = mbpPR + imacPR + cloudPR (단순 합 · Kyu 규칙)
✔ W10-no-duplicate: 오늘 완료 섹션 이후 단독 PR·PT·잡 줄 없음 (전체 오늘로 통합)
ℹ tests 28
ℹ pass 28
ℹ fail 0
```
(`W10-no-duplicate` 는 발부 때 이미 빨강이었습니다. 원인 = 섹션 제목이 "오늘 완료" → "오늘 CI잡 N" 으로 바뀐 것을 시험이 못 따라감. 같은 파일에서 고쳤고, 위 "고치기 전" 로그는 이 수정이 들어간 시험이라 초록입니다.)

전체 `node --test scripts/test/*.test.mjs scripts/__tests__/*.test.mjs`: 종료 1
- 전: 1572건 · 1560 통과 · 12 실패
- 후: 1577건 · 1566 통과 · 11 실패
- 실패 이름 목록 비교: 새로 생긴 것 0 · 사라진 것 1(`W10-no-duplicate`). 남은 11건은 고치기 전에도 같은 이름으로 실패했고 원인은 안 봤습니다.

## 화면 (12-15 05:00Z 무렵)
`node scripts/tower.mjs --once --live --detail=ci --width=120` 종료 0 — 클라우드 줄 **안 나옴**:
```
  ⚠ 미분류 러너: mac-heavy
  ⚠ 미분류 러너: mac-light
  오늘 통계: CI 기록이 빠져서 숨김
```
`--once`(네트워크 없음)는 "CI 큐 (모름) · 아직 조회 안 함" 이라 역시 안 나옵니다.

클라우드 줄 글자: 실제 `collectData` 결과(`limit 8 · live · ciLogLeak=true`)를 `renderCiTodayLines` 로 직접 그린 것입니다. tower 화면 자체는 **미검증**입니다.
```
  MBP M1 오늘     PR 0 · PT 0 · 잡 0
  iMAC M1 오늘    PR 0 · PT 0 · 잡 0
  클라우드 오늘   0/8건 heavy-cloud · PR 0 · PT 0 · 잡 0
  전체 오늘       PR 0 · PT 0 · 잡 0
```
`--export` 종료 0: `cloud_used_today 0 · cloud_limit 8` (GitHub 직접 조회) — 위 `0/8건` 과 같습니다.

## iMac ci-watch-web 반영
자동입니다. 서버가 30초마다 origin/main 을 받고 `scripts/watch/` 가 바뀌면 스스로 재시작합니다(코드로 확인, iMac 실기는 미검증). 떠 있는 MBP tower 는 껐다 켜야 합니다.
- 미검증: iMac 의 gh 로그인이 storeport 파일을 읽는지. 못 읽으면 `한도 모름` 으로 나옵니다.

## 확인 항목 · 이연
- PR 본문에 선택지 · 채택 · 이유와 확인 항목을 적었습니다.
- 이연 순증감 +1 (새 2 · 해소 1)
  - 새: 배차만 된 heavy-cloud 미반영
  - 새: ci-watch-web `ui.js` 클라우드 칸에 한도 없음(수정 범위 밖)
  - 해소: `W10-no-duplicate`
- 커밋 `8d8a577b3` · 브랜치 `M1-1215-A` · 머지하지 않았습니다.
