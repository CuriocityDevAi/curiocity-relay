#152 APPROVE · 높이 ✓ · 한글 폭 초과 0줄 · 옛 줄 잔존 ✓

## 검증 결과

### ① 높이 42 (REQ1)
- `fitLinesToHeight(lines, maxRows)`: 앵커(첫 줄·`─` 머리줄·`범례:`·마지막 줄) 보존, 아이템 뒤 삭제 + `… +n` ✓
- `buildFinalLines`에서 `maxRows = process.stdout.rows - 1` → 카운트다운 `\x1b[1A` 커서 정합성 ✓
- 신규 테스트 12/12 통과 (130×42 · 112×42 · 130×30 · 진행 중 중복 0)

### ② 한글 폭 초과 (REQ2)
- `text-width.mjs` cpWidth: 한글 음절(AC00–D7AF) = 2칸 ✓
- `renderDiff`에서 `truncateAnsiWidth(l, tw)` 전 줄 적용 ✓
- 시뮬레이션(130×42 · 8요구 · 4진행): 초과 줄 **0개** ✓
  - 「요구」 머리줄 = 129col (한계 130 내) ✓

### ③ 옛 줄 잔존 (REQ3)
- `renderDiff` 차분: `\x1b[2K]` 각 변경/삭제 줄 지움 ✓
- `\x1b[J]` 화면 끝까지 소거 ✓
- 시뮬레이션(8요구→5요구): 여분 3줄 모두 소거 ✓

### ④ 기존 테스트
- 29개 중 28 통과, 1 실패 → `REQ3·filterCat 머리줄 (N/total)` main에서도 동일 실패(본 PR 도입 아님)

## 판정
**APPROVE** — PR 코멘트 게시 완료 (자기 PR 승인 불가로 COMMENT 대체)
