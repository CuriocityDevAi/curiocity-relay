APPROVE
mergeable=UNKNOWN (GitHub 미계산 · 충돌 없음) · CI 없음 → 로컬 테스트 6개 fixture 모두 통과

## relay#91 리뷰 — ci-watch / 검색 + PR 표시 + # 제목

### 검색 5개 시나리오 결과

| # | 검색어 | 결과 | matchType |
|---|--------|------|-----------|
| ① | `fork#313` | 복수 결과 (R0-1129-W 등) | pr (◈) |
| ① | `sp#497` | 복수 결과 (R0-1129-U 등) | pr (◈) |
| ① | `relay#89` | R0-1129-X (pr) + R0-1129-Z (keyword) | pr/keyword |
| ② | `M2-1129-K` | M2-1129-K 항목 포함 | keyword |
| ③ | `점유` (한글) | 2건 (R0-1129-Y 등) | keyword (◇) |
| ④ | `xyznothing999` | 0건 | — |
| ⑤ | 검색 닫기 | exitSearchMode() _prevLines=[] 초기화 후 renderLayout 재실행 (코드 검토) | — |

### 스크린샷 경로

- `r0/evidence/R0-1129-Z/web-390x844.png` — 390×844 초기 화면 (/ 검색 버튼 확인)
- `r0/evidence/R0-1129-Z/web-1050x1370.png` — 1050×1370 초기 화면
- `r0/evidence/R0-1129-Z/web-search-fork313-390x844.png` — 390×844 검색 오버레이 (fork#313)
- `r0/evidence/R0-1129-Z/web-search-M2-1129K-1050x1370.png` — 1050×1370 검색 오버레이 (M2-1129-K)

### 로컬 테스트 로그

```
$ cd ~/projects/curiocity-relay-wts/M2-1129-K
$ node scripts/test/ci-watch-m2-1129-k.test.mjs
[ci-watch-m2-1129-k.test] 모두 통과
```

### 기존 화면 보존

- ci-watch v1.29 · 진행 20 · 주의 0 카운터 ✓
- TUI SSE 실시간 (1초 갱신) ✓ · 스피너 ✓
- 진행 줄 PR 표시: `fork#292`, `sp#490`, `relay#89` 형태 ✓
- "디자인: 터미널" 토글 버튼 ✓

### 관찰 (차단 아님)

- 버전 이력 주석 1.28 누락 (이전 PR M2-1128-B 오류 · 이번 범위 외)
- 웹 UI 결과 항목에 matchType 강조 미표시 (API는 matchType 반환 · 터미널은 ◉/◈/◇ 정상)

### PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/91#issuecomment-7257642489
