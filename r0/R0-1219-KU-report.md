R0-1219-KU · storeport #985 CHANGES · blocker 1 nit 2 · 본 head e8b10925069c61fe2f88aabe9f7225cfc9bdc468

**쉬운 말 결론**
1. 정말 되나: 된다. 로그인 단추 순서, 적는 칸 없는 취소, 기한이 지난 주문 거절이 폰 크기 화면과 서버에서 모두 맞게 움직였다.
2. 안전한가: 아직 아니다. 보통 주문은 남이 취소할 수 없지만, 한 종류의 주문에서 로그인한 다른 사람이 남의 주문을 취소할 수 있는 길을 하나 찾았다. 전에는 막히던 것이다.
3. 머지해도 되나: 안 된다. 몇 줄 고침을 PR 리뷰에 적어 두었고, 그 고침으로 막히는 것까지 확인했다. 고친 뒤 그 줄만 다시 보면 된다.

Kyu 확인 항목: Wing — 고친 뒤 시험 Wing 에서 로그인 → 내 주문 → 취소를 폰으로 한 번.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/985#pullrequestreview-6537971795 (리포 `CuriocityDevAi/storeport` · #985 맞음을 올리기 전과 뒤에 확인)
- 같은 계정이라 변경 요청 리뷰가 막혀 COMMENT 로 올렸다. 본문 첫 줄 `판정: CHANGES`.
- 막은 까닭의 자세한 내용과 재현 순서는 PR 리뷰에만 있다(relay 는 공개 저장소).

## 본 것
| 항목 | 결과 |
| --- | --- |
| 남의 주문 · 비회원 주문 취소 (서버 직접, 남의 주문은 화면도) | 보통 주문은 404, 로그인 없으면 401. **한 종류의 주문은 취소됨 = blocker** |
| 기한 지난 주문 (화면 · 주소 직접 · 여는 사이에 지남 · 서버) | 모두 거절 |
| 비로그인 취소 | 그대로 된다. 결제한 기기에서 주문 번호와 코드가 채워진다 |
| 배달 · 전액 환불 · 이미 나간 주문의 규칙 | 새 길과 옛 길의 답이 8가지 경우 모두 같다 |
| 취소 단추 | 취소할 수 있는 주문의 칸에만 (위 blocker 의 경우는 빼고) |

nit 2: 배달 정보를 못 읽을 때 현금으로 전액 환불한 주문에 취소 단추가 잠깐 보일 수 있음(코드로만 봄) · 기한 지난 주문의 WhatsApp 문의에 주문 번호가 안 실림.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `bash scripts/it.sh m3-1219-x` | 26 통과 · exit 0 |
| `bash scripts/it.sh r0-1219-ko` | 4 통과 · exit 0 |
| `bash scripts/it.sh m1-1219-hf` | 29 통과 · exit 0 |
| 탐침 시험 (커밋 안 함) | 5 통과 · exit 0 · 고침을 넣고 다시 5 통과 |
| `WALK_CORE_BUILT=1 bash apps/wing/e2e/ci-walks.sh member-cancel` (폰 390) | 3 통과 · exit 0 |
| `pnpm --filter wing test` | 360 통과 · 실패 0 · exit 0 |
| `pnpm --filter wing typecheck` · `lint` | exit 0 · exit 0 |
| commerce-core `tsc --noEmit` (고침을 넣은 상태) | exit 0 |

- Wing typecheck 는 처음에 exit 2 였다(오류 1개, `logo.svg` 형식을 못 찾음). 빌드한 뒤 다시 돌리니 exit 0.
- 눈으로 본 화면: 로그인(en) · 내 주문(ko) · 취소 확인(ko) · 기한 지남(en) · 취소됨(id).
- 미검증: 진짜 폰 · 노트북 폭 · CI(base 가 main 이 아니라 안 돈다).
- 진짜 AI · 결제 · WhatsApp 은 부르지 않았다(시험용 가짜). PR 가지에 push 하지 않았다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
