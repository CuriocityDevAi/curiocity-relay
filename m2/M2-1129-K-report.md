PASS

# M2-1129-K — ci-watch / 검색 + 진행 줄 PR 번호 표시 + 제목 # 헤딩

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/91

## 판정

PASS — 테스트 전부 통과, imports ok, PR #91 발의 완료

## 검색 사용법 (오케가 Kyu에게)

1. ci-watch 터미널에서 `/` 키를 누르면 검색 모드 진입
2. 검색어 입력 (예: `313`, `fork#313`, `M3-1129-K`, `투명`)
3. Enter 없이 실시간 결과 표시 — ◉정확 ◈PR번호 ◇키워드 매칭 구분
4. `Esc` 또는 `q`로 닫기 (기존 `r`·`q` 키 그대로 유지)

웹(폰)에서는 헤더의 "/ 검색" 버튼 → 오버레이 input.

## 변경 내용

| 파일 | 변경 |
|------|------|
| `watch/sources-local.mjs` | readQueueTitle에 `# ` 헤딩 우선순위 추가 |
| `watch/collect-view.mjs` | getRepoAbbr export + prDisplayStr 추가 |
| `watch/ci-watch-render.mjs` | 진행 줄 PR → `fork#313`/`sp#497`/`relay#89` 형태 |
| `ci-watch.mjs` | v1.28→v1.29, 검색 함수 4개, `/` 키 핸들러 |
| `ci-watch-web/server.mjs` | /api/search 엔드포인트 |
| `ci-watch-web/ui.js` | 검색 오버레이 UI |
| `test/ci-watch-m2-1129-k.test.mjs` | fixture 테스트 6개 |

## 증거

```
[ci-watch-m2-1129-k.test] 모두 통과  (node scripts/test/ci-watch-m2-1129-k.test.mjs)
[ci-watch:once] imports ok            (node scripts/ci-watch.mjs --once)
```

테스트 커버:
① `313` 검색 → M3-1129-K + R0-1129-W (PR번호 매칭)
② ID 직접 → 정확 매칭(◉)
③ 없는 키워드 → 0건 "없음"
④ 키워드 "투명" → M1-1129-I
⑤ prDisplayStr → `fork#313` / `sp#497` / `relay#89`
⑥ readQueueTitle `# ` 헤딩 우선

커밋: `79699bd22`
워크트리: ~/projects/curiocity-relay-wts/M2-1129-K
브랜치: feat/M2-1129-K
