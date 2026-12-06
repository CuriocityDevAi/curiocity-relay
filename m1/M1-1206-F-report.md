M1-1206-F · PR #196 · 리뷰 라벨 ✓ · tower  12/06 10:00:00  ●진행 0  ■주의 0  ✔오늘 19+리뷰13

## 실측 증거

**명령**: `node --test scripts/test/tower-m1-1206-e.test.mjs`
**종료 코드**: 0
**테스트 합계**: 7/7 pass, 0 fail

**tower 머리줄 출력** (renderV2, doneToday=19, reviewsDoneToday=13):
```
tower  12/06 10:00:00  ●진행 0  ■주의 0  ✔오늘 19+리뷰13  runner 8.8.3
─ 오늘 완료 19 · 리뷰 13 (Enter 펼치기) ──────────────────────────────
```

## 변경 내용

- `collect-view.mjs`: `ciJobsDoneToday` → `reviewsDoneToday` (sync/async 양쪽, 주석도 "CI 잡" → "리뷰")
- `render-v2.mjs`: `+CI잡N` → `+리뷰N` (머리줄), `· CI 잡 N` → `· 리뷰 N` (섹션 헤더)
- `tower-m1-1206-e.test.mjs`: 단언문·주석 갱신 (7/7 통과)
- `specs/screens/tower.md`: CW-DONE 정의 "완료 = M* 허브 claims done · 리뷰 = r0 claims done · 둘 다 WIB 오늘 · 중복 ID 1회" + 이력 한 줄

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/196
브랜치: fix/M1-1206-F-tower-review-label → main (머지 금지 · 오케만)
