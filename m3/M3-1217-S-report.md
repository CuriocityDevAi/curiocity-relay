M3-1217-S · relay #346 · head 3f7b4f834 · 새 e2e 4/4 ×3 · sim-flow 103/103 · sim-timeline 12/12

## 쉬운 말 결론
- 설계심에서 Shift+클릭으로 대상을 고르면 뜨는 말풍선 창이, 이제 옆에 있는 다른 대상을 덜 가리는 쪽에 뜬다.
- 그래서 창을 띄운 채 바로 옆 카드 · 타임라인 칩을 Shift+클릭해 하나 더 고를 수 있다(앱 화면 모든 레인 · 타임라인 모든 레인 · 견본 앱 설정에서 확인).
- 예전 자리 규칙으로 되돌리면 새 시험이 빨강이 되는 것도 확인했다. PR 만 열었고 머지는 안 했다.

## 한 일
- `sim/core/shell/flow.js` `placePopover`: 대상 오른쪽 · 왼쪽 × 아래 · 위 · 윗줄 · 아랫줄 8자리 중 고를 수 있는 다른 대상(타임라인 박스·칩 · 같은 출처 앱 화면 안 testid · 조작 요소 · 글자 · 그림, 다른 출처 화면은 통째로)을 가장 덜 가리는 자리. 가까운 대상일수록 무겁게, 고른 대상 자체를 가리면 크게 깎음, 값이 같으면 예전 자리. 레인 수 · 이름 안 봄.
- 새 e2e `scripts/__tests__/sim-flow2-popover-place/` (4개): 앱 화면 모든 레인 ×(1440×900 · 1024×768) / 타임라인 모든 레인 / sample-toy 설정으로 셸을 따로 띄워 타임라인. 화면 안 · 가로 넘침 0 · 밀지 않음 · Esc 로 풀림 단언 포함.
- 선택지: A bridge 가 후보를 보냄 / B 셸이 같은 출처 화면을 직접 읽음 / C 고정 자리. 채택 B — 파일 주인 범위만으로 끝남 · bridge 규약 안 늘림.

## 실측 (로그 · 스샷: /private/tmp/claude-501/s/328872431155/scratchpad/)
| 명령 | 결과 |
|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-place` ×3 | 4 passed ×3 · exit 0 (final-pp1..3.log) |
| 망가뜨리기(scratch · 셸 flow.js 를 main 것으로) | 2 failed (앱 화면 1440 · 1024 · "바로 옆 대상이 말풍선 창에 가리면 안 된다" Received bubble-popover) · exit 1 → 원복 (break.log) |
| `-c scripts/__tests__/sim-flow2-popover` | 6 passed · exit 0 (final-sim-flow2-popover.log) |
| `-c scripts/__tests__/sim-timeline` | 12 passed · exit 0 (final-sim-timeline.log) |
| `-c scripts/__tests__/sim-flow` | 103 passed · exit 0 (final-sim-flow.log) |
| `cd sim && npm run test:unit` | 초록 · 파일 43 · 돈 466 · 바닥 466 (unit.log · floor 안 고침) |
| `bash scripts/sim-charter-check.sh --mode report` | TOTAL:36 = main 36 (charter.log) |
| 실 브라우저 스샷 | final-shots/app-pos-1440.png · app-pos-1024.png · timeline-chip-1440.png · sample-toy-timeline-chip-1440.png |

## 범용 5항
2 레인 수 무관 — 통과 · 4 단계 사진 레인 무관 — 통과(해당 코드 안 건드림) · 5 앱 이름 금지 — 통과(charter 36 = main) · 1 · 3 — 해당 없음.

## 확인 항목 (Kyu)
- 상품 카드 하나 Shift+클릭 → 창이 옆 카드를 덮지 않는 쪽에 뜨고, 그대로 옆 카드 Shift+클릭하면 대상 2개.

## 이연
- 끝낸 미룸 1 (M3-1217-RA nit 1) · 새로 미룸 1 (타임라인 · sample-toy 경우는 옛 규칙에서도 초록 — 회귀 지킴일 뿐 자리 규칙 판정은 앱 화면 시험이 함) → 순증감 0.
