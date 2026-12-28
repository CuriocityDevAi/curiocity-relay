R0-1219-JV · storeport #없음(push 막힘 · PR 못 엶) · head 9adb4c8b(이 맥에만 있음) · B2 · 픽업 답 그대로 · 주소 · 기사 번호 0 · 봇 스키마와 맞음

🔴 **막힘: push 훅에서 `apps/wing/src/wing/pickup/other-window.test.mjs` 의 시험 2개가 떨어진다.**
- 떨어진 시험: "다른 창에서 받는 방법이나 주소를 바꾸면 옛 QR 을 보이지 않고 다시 확인받는다" · "바꾼 것이 없으면 QR 을 그대로 보인다"
- 까닭: 바탕 가지 `OKE-1226-G-next`(eaf696a7)가 이미 빨갛다. #935 가 `qris/actions.ts` 에 `@wing/delivery/server` 를 새로 불렀고, #936 의 시험에는 그 가짜 모듈이 없다. 이 일감은 `apps/wing` 을 고치지 않았다.
- 푸는 사람: **오케.** 열려 있는 **#941**(M2-1219-HG)에 이 시험을 고치는 한 줄이 들어 있다. #941 이 먼저 들어오면 된다. 09:25 에 아직 열려 있었다.
- 그 뒤 할 일: worktree `~/projects/storeport-wts/R0-1219-JV` 에서 바탕을 다시 받아 합치고 `git push -u origin R0-1219-JV` → 아래 본문으로 PR(base = `OKE-1226-G-next`). #941 과는 충돌 없이 합쳐진다(`git merge-tree` 로 확인).
- `--no-verify` 는 쓰지 않았고, Wing 파일은 범위 밖이라 고치지 않았다.

## 쉬운 말 결론
1. 배달 주문이면 서버가 상담봇에게 "배달 · 단계 · 앱 이름 · 추적 링크나 번호"를 주도록 만들었고, 관련 시험은 모두 통과했다.
2. 픽업 주문의 답은 전과 같다. 시험한 답에서 주소 · 받는 사람 · 기사 이름과 번호 · 직원 메모는 나오지 않았다.
3. 아직 올라가지 않았다. 남의 시험 2개가 바탕에서 빨개 push 가 막혔고, #941 이 들어오면 풀린다.

## 한 일
- `apps/commerce-core/src/lib/care-agent/orders.ts`: 배달 주문에만 `delivery { stage, app, link, number }` 를 붙인다. 보일 것을 고르는 규칙은 #916 의 `customerDelivery` 를 그대로 쓴다. 봇이 만든 주문은 주문한 번호로 물을 때만 앱 이름 · 링크 · 번호를 주고, 아니면 단계만 준다.
- `apps/commerce-core/src/lib/care-agent/paid-notices.ts`: 배달 주문의 결제 소식에 단계만 붙는다.
- `apps/commerce-core/integration-tests/pos/m1-1219-hf-delivery-after-order.spec.ts`: 시험 6개를 더했다.

## 봇 스키마와 맞댄 결과
- 봇이 읽는 칸 이름은 `courier` 가 아니라 `app` 이다. 거기에 맞췄다.
- `shop-server.ts` 와 `order/` 는 `origin/main` 과 바탕 가지가 같다. main 의 봇도 이 칸을 읽는다.
- 봇의 진짜 함수(`shopServer().readShownOrders` · `paidServer().unsent`)로 이 서버의 답을 읽혀 픽업과 배달이 둘 다 읽히는 것을 시험으로 넣었다.
- 실제로 돌고 있는 봇이 B1 판인지는 **미검증**.

## 내기 전에
- 픽업 손님의 주문 조회가 멈춤 → **멈추지 않음.** 배달 주문이 생기기 전과 뒤의 픽업 답이 글자까지 같고, 칸 이름과 차례도 전과 같다. 전부터 있던 주문 조회 시험도 고치지 않고 통과했다. 일부러 픽업에 `delivery: null` 을 붙이니 시험이 떨어졌다.
- 주소나 기사 번호가 봇에게 감 → **시험한 경우에는 안 감.** 두 문의 답에서 주소 · 받는 사람 · 기사 이름과 번호 · 직원 메모를 찾아 0건. 기사 번호를 앱 이름 칸과 추적 칸에 적어도 빈칸으로 간다. 남은 한계는 "다음 일감으로" 1번.
- 링크를 줄 번호인지 보는 검사와 결제 소식의 "단계만" 을 일부러 망가뜨리니 시험이 떨어졌다. 픽업 것까지 합쳐 4개가 빨강이었고, 코드는 되돌렸다.

## 돌린 것
통합 시험은 `apps/commerce-core` 에서 한 번에 하나씩 돌렸다. 로그는 `/private/tmp/claude-501/s/243596777724/scratchpad/` 에 있다(임시 폴더).

| 명령 | 종료 코드 | 결과 | 로그 |
| --- | --- | --- | --- |
| `bash scripts/it.sh m1-1219-hf` | 0 | 18개 통과(새 시험 6) | `hf.log` |
| `bash scripts/it.sh m0-1222-a` | 0 | 6개 통과 | `m0-1222-a.log` |
| `bash scripts/it.sh r0-1219-ha` | 0 | 8개 통과 | `r0-1219-ha.log` |
| 일부러 망가뜨린 뒤 `it.sh m1-1219-hf` | 1 | 4개 실패 · 14개 통과(바란 결과) | `mut.log` |
| `pnpm typecheck` | 0 | 오류 0 | `tsc.log` |
| `pnpm lint` | 0 | 오류 0 · 경고 29(고친 파일 밖 포함 전체) | `lint.log` |
| `git push`(훅) | 실패 | commerce-core 1,446 통과 · 1 건너뜀 / careagent-contracts 419 통과 / wing 264 통과 · **2 실패** | `push.log` |

- `git ls-remote origin R0-1219-JV` = 비어 있음(원격에 없음).
- 미검증: CI · 두뇌 전체 시험 · 진짜 WhatsApp. `check:pr` 는 지시대로 돌리지 않았다.
- 20분 첫 push 는 지키지 못했다. 훅이 약 11분 돈 뒤 위 시험에서 멈췄다.

## 기술 선택
- 갈림길: 배달 규칙을 봇용으로 새로 쓰기 / #916 의 함수를 쓰기. 채택: #916 의 함수. 이유: 규칙이 한 곳이라 Wing 화면과 봇이 어긋나지 않는다.
- 갈림길: 결제 소식에 링크까지 주기 / 단계만 주기. 채택: 단계만. 이유: 봇의 완료 글은 배달인지만 쓴다. 링크는 손님이 주문을 물을 때 간다.

## 다음 일감으로
1. #916 의 규칙은 앱 이름 칸과 추적 칸의 64자 이하 글을 전화번호 꼴만 아니면 그대로 보인다. 직원이 거기에 주소를 적으면 Wing 화면과 봇에 보일 수 있다. 코드를 읽어 안 것이고 돌려 보지는 않았다. 고칠 곳은 `lib/wing/read-delivery.ts` · `delivery.ts` 라 이 일감 밖이다.

**이연 순증감: +2** (새로 미룬 것 2 = push 와 PR · 위 1번 / 끝낸 미룬 것 0)

## PR 본문(그대로 붙이면 됨)
제목: `feat(care-agent): R0-1219-JV — 상담봇에게 배달 칸을 준다 (Wing 배달 B2)`

> 🔴 **배포 차례: 봇(B1 · #915 · main 에 있음)이 켜진 뒤에 이 서버를 올린다.** 거꾸로 올리면 배달 주문이 있는 손님의 주문 조회를 옛 봇이 통째로 못 읽는다.
>
> - 배달 주문에만 `delivery { stage, app, link, number }` 를 붙인다. 픽업의 답은 전과 같다.
> - 주소 · 받는 사람 · 기사 · 직원 메모는 주지 않는다. 결제 소식에는 단계만 준다.
> - 봇이 만든 주문은 주문한 번호로 물을 때만 앱 이름 · 링크 · 번호를 준다.
> - 봇 쪽 스키마(`shop-server.ts` 의 `Delivery`)와 맞댔고, 봇의 진짜 함수로 읽는 시험을 넣었다.
> - 시험: `it.sh m1-1219-hf` 18 · `m0-1222-a` 6 · `r0-1219-ha` 8 통과. 타입 검사와 lint 오류 0.
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
