M0-1222-A · storeport #없음(push 막힘) · head 3c07e25f(로컬만) · 봇만 읽는 문 둘 · CI 안 돎

**쉬운 말 결론**
1. 봇 서버만 열쇠로 읽는 문 둘(상품 · 주문)을 다 만들었고, 진짜 DB 로 돌린 시험 7개와 단위 시험이 모두 통과했습니다.
2. 하지만 **아직 GitHub 에 올라가지 않았습니다.** push 전 검사가 Wing 시험 1개에서 떨어집니다. main 에 이미 있던 빨강이고 이 작업과 무관합니다.
3. 그 빨강을 고치는 **#736 이 머지되면** 아래 명령으로 바로 올리고 PR 을 열 수 있습니다.

## 막힌 것과 푸는 법
- 막은 것: `.husky/pre-push` → `apps/wing` 시험 "네 언어의 열쇠와 끼워 넣는 값이 같다"(ko · ja 에 남은 `ask.*` 열쇠). push 2번 시도, 2번 모두 종료 코드 1.
- 이 가지의 `apps/wing` · `packages` 변경은 0줄(`git diff --quiet origin/main -- apps/wing packages` 통과). commerce-core 를 바꾸면 Wing 시험도 같이 돌게 돼 있어 걸립니다.
- `--no-verify` 로 건너뛰지 않았고, 남의 고침(#736)을 이 가지에 섞지도 않았습니다. "main 이 빨강이면 기다리지 말고 리포트로 끝낸다"를 따랐습니다.
- 풀 수 있는 사람: 오케 (#736 머지). 마지막으로 봤을 때 #736 은 열려 있고 `heavy-mac-pos` 가 줄을 서 있었습니다.
- 30분 안 중간 push 는 이 때문에 지키지 못했습니다.

```
cd ~/projects/storeport-wts/M0-1222-A
git fetch origin && git rebase origin/main
git push -u origin M0-1222-A && git ls-remote origin M0-1222-A
gh pr create --base main --head M0-1222-A   # 본문 = 아래 "PR 본문"
```

## 내기 전 확인
| 항목 | 해 본 것 | 결과 |
|---|---|---|
| 열쇠 없음 · 틀림 · 짧음 · 서버에 없음 | 두 문에 각각 요청. 한 글자 모자란 열쇠, `Bearer` 빠짐, 관리자 로그인 토큰도 포함 | 틀리면 401, 서버 열쇠가 없거나 짧으면 503. 통과 |
| 번호 꼴 셋 | `0812…` · `62812…` · `+62 812-…` 를 손님 기록과 주문 주소에 각각 저장(주문 6건) | 6건 다 나옴. 통과 |
| 남의 번호 0건 · 개인정보 없음 | 모르는 번호, 뒷자리가 겹치는 번호, 계정 손님이 손으로 적은 번호. 응답 전체에서 이름 · 번호 · 주소 · 상품 · 결제 수단 찾기 | 0건, 한 글자도 없음. 통과 |
| 안 낸 주문 · 임시 주문 | 미결제, 임시 주문, 계약금만 낸 예약, QR 만 만든 Wing 주문 | 안 나옴. 통과 |
| 상품 값 = Wing 값 | Wing 이 부르는 `/store/products` 와 전 상품 비교. 할인 값, 세금 포함으로 적는 설정까지 | 같음. 통과. Wing 화면을 브라우저로 열어 보지는 않음(미검증) |
| 비공개 · POS 전용 상품 | 비공개 상품, 다른 판매 채널 상품, 값 없는 상품 | 안 나옴. 통과 |
| 로그에 열쇠 · 번호 없음 | 진짜 DB 오류를 일으키고 서버가 찍은 글 전체를 검색 | 없음. 통과. 운영 접속 기록은 코드만 읽어 확인(주소 · IP · 브라우저 이름만 남김), 실제로는 미검증 |
| 상품 · 주문마다 따로 조회 안 함 | 주문 1건일 때와 10건일 때 DB 조회 수 비교 | 같음. 통과. 상품 쪽은 코드로만 확인 |

일부러 깨 보기: "결제 확인"과 "공개 상품만"을 지우고 돌리니 7개 중 4개가 떨어졌습니다. 그중 1개(조회 수)는 뒤에서 도는 다른 조회까지 세던 불안정한 시험이라 고쳤고, 고친 뒤 두 번 연달아 통과했습니다.

## 돌린 것
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `bash scripts/it.sh m0-1222-a` (고친 뒤 2번) | 0 · 0 | 7/7 · 7/7 |
| `pnpm test` (commerce-core) | 0 | 1255 통과 · 1 건너뜀 |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `npx medusa build` | 0 | 새 문 둘과 설정 파일이 결과물에 들어감 |
| `scripts/naming-check.sh` · `feature-map-check.mjs` | 0 · 0 | 통과 |
| `git push` (2번) | 1 · 1 | Wing 시험 1개 실패 |

`pnpm run check:pr` 와 lint 는 돌리지 않았습니다(미검증). 진짜 LLM · WhatsApp · 결제 호출은 0건, 손님에게 나간 글도 0건입니다.

## 알아 둘 것
- **하루 픽업 수량은 `available` 에 들어 있지 않습니다.** 약속 문서가 "재고를 세지 않는 상품은 true"라고 해서 그대로 했습니다. 하루 수량이 0 이거나 안 정해진 상품도 봇은 "있다"고 답하고, 손님은 Wing 에서 날짜를 못 고릅니다. Wing 메뉴의 품절 표시도 지금 같은 규칙입니다.
- 인도네시아 번호(62 · 08…)만 됩니다. 다른 나라 번호는 400 이라 봇이 사람에게 넘기게 됩니다.

## 다음 일감으로 · 이연 순증감 **+3** (새로 3 − 끝낸 것 0)
1. 하루 픽업 수량을 `available` 에 넣을지 정하기(약속 문서를 고쳐야 함).
2. 배달을 손님이 받았다는 기록이 POS 에 없음 → 배달 주문은 `ready` 에서 멈춤.
3. 몸이 JSON 이 아니면 Medusa 가 열쇠 검사 전에 400 을 내며 몸 앞 몇 글자를 로그에 남길 수 있음(코드로만 봄). 고치려면 `api/middlewares.ts` 를 건드려야 해서 두었음.

---

## PR 본문 (그대로 붙이면 됨)
제목: `feat(care-agent): 상담봇 서버만 읽는 상품 · 주문 문 (M0-1222-A · R104)`

상담봇이 지어낸 상품 대신 진짜 상품 값과 손님의 주문 상태로 답할 수 있도록, 봇 서버만 읽는 문 둘을 만든다. 약속은 `docs/plans/careagent-connector-20261222.md`(이 PR 에 포함).

- `GET /care-agent/products` · `POST /care-agent/orders`. 읽기만 한다.
- 새 표 · 새 의존성 · medusa-config 변경 없음.

**필요한 환경값**: `CARE_AGENT_SERVER_KEY` = 봇 서버와 주문 서버가 같이 갖는 열쇠. 32자 이상. 없으면 두 문이 503 으로 닫혀 있다.

**미리 있어야 하는 것**: `setup-wing` 이 만든 공개 키("Wing Storefront")와 지역. 없으면 빈 목록이 아니라 500 으로 답한다. 빈 목록이면 봇이 "파는 것이 없다"고 말하게 되기 때문이다.

**상태의 근거** (`apps/commerce-core/src` 아래 · 판정은 `lib/care-agent/orders.ts:56`)

| 기록 | 자리 | status |
|---|---|---|
| 받은 돈이 총액 이상 | `workflows/_shared/payment-utils.ts:46` · 총액 `api/admin/pos/orders/[id]/tenders/route.ts:622` | `received` |
| 제작 · 싸는 단계로 보냄 | `workflows/pos-fulfill/steps/update-metadata.ts:73` | `preparing` |
| 다 쌌고 건넨 기록이 없음 | `packed_at` (Medusa 관리 화면에서 처리한 주문) | `ready` |
| 손님에게 건넴 | `workflows/pos-fulfill/steps/record-handover-at.ts:60` + `execute-fulfillment.ts:201`, 또는 `delivered_at` | `completed` |
| 취소 · Void | `workflows/pos-void/steps.ts:544` · `workflows/pickup/cancel-order.ts:297` | `cancelled` |
| 전부 환불 | `workflows/_shared/payment-utils.ts:46` · 안 나간 주문은 `workflows/pos-refund/steps/cancel-if-unshipped.ts:35` | `cancelled` |

POS 에는 "준비 끝" 단추가 없어, POS 로만 처리하는 주문은 `ready` 를 거치지 않는다.

**고른 것**
1. 배달 기사에게 넘긴 주문: `completed` / `ready` → `ready`. 손님이 받은 기록이 없다.
2. `pack` 단계: `ready` / `preparing` → `preparing`. 싸는 단계로 보냈다는 표시일 뿐, 다 쌌다는 기록이 아니다.
3. 매장 재고: 합쳐서 / 매장마다 → 매장마다. 두 매장에 반씩 있는 것은 팔 수 없다.

**확인 항목**
- [x] 열쇠 없음 · 틀림 · 짧음 · 서버에 없음 → 닫힘
- [x] 번호 꼴 셋으로 저장된 주문이 다 나옴 · 남의 번호 0건 · 개인정보 없음
- [x] 미결제 · 임시 주문 없음
- [x] 값이 Wing 이 쓰는 API 와 같음 · 비공개 · POS 전용 상품 없음
- [x] 로그에 열쇠 · 번호 없음
- [ ] 서버에 열쇠를 넣은 뒤 진짜 상품으로 한 번 불러 보기 (오케 · Kyu 승인 뒤)

processes: [commerce-core.care-agent-door]

🤖 Generated with [Claude Code](https://claude.com/claude-code)
