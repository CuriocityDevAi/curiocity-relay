M1-1219-GB · storeport #860 · 7a480e97 · 경우 다섯 · 언어 셋

**쉬운 말 결론**
1. 직원에게 넘길 때 붙일 주문 쪽지(주문 번호 · 상품 · 픽업 날)를 만드는 함수가 됐습니다. PR 은 `OKE-1226-G-next` 로 열었습니다.
2. 아직 봇에 잇지 않아 지금 직원에게 보이는 것은 그대로입니다. `brain.ts` 주인이 아래 줄을 붙이면 켜집니다. 잠깐 붙여 돌려 보니 맞게 나갔습니다.
3. 🔴 이 PR 에는 CI 가 뜨지 않습니다(CI 는 base 가 main 일 때만 돎). 관련 시험은 통과했고, 두뇌 전체 시험은 **미검증**입니다.

## 남은 흠
- 직원 알림은 200자에서 잘립니다. 쪽지가 160자까지 쓰므로 주문이 셋이면 손님 질문은 약 40자만 보입니다. 상품 화면에서 온 글은 상품 이름까지 앞에 붙어 더 줄어듭니다.
- 직원 언어 설정(`manager_language`)은 id · en 뿐입니다. ko 쪽지는 만들었지만 설정에서 고를 수 없습니다.

## 직원이 받는 글
| 경우 | id (기본) | en | ko |
| --- | --- | --- | --- |
| 하나 | `[Pesanan: PIM-26C1042 · Nastar (500 g) x2 · ambil 27 Des 10:00-12:00 (PIM 3)]` | `[Orders: PIM-26C1042 · Nastar (500 g) x2 · pickup 27 Dec 10:00-12:00 (PIM 3)]` | `[주문: PIM-26C1042 · Nastar (500 g) x2 · 픽업 12월 27일 10:00-12:00 (PIM 3)]` |
| 여럿 (가까운 셋) | `…; +1 lagi]` | `…; +1 more]` | `…; 외 1건]` |
| 없음 | `[Pesanan: tidak ada pesanan lunas di nomor ini (90 hari terakhir)]` | `[Orders: no paid order for this number (last 90 days)]` | `[주문: 이 번호의 결제된 주문 없음 (최근 90일)]` |
| 못 읽음 | `[Pesanan: gagal dibaca, mohon cek manual]` | `[Orders: could not be read, please check manually]` | `[주문: 못 읽음, 직접 확인해 주세요]` |
| 번호 확인 안 됨 | `[Pesanan: nomor belum terverifikasi]` | `[Orders: phone number not verified]` | `[주문: 번호 확인 안 됨]` |

- 여럿의 실제 예: `[Pesanan: PIM-26C1042 · Nastar (500 g) x2 · ambil 27 Des; PIM-26C1050 · Lapis x1 · ambil 30 Des]`
- 취소만 있을 때: `DIBATALKAN` · `CANCELLED` · `취소됨`. 찾아간 주문: `sudah diambil` · `picked up` · `찾아가심`. 살아 있는 주문 옆의 취소: `+1 lagi (1 dibatalkan)` · `+1 more (1 cancelled)` · `외 1건 (취소 1건)`.
- "없음" 에 "결제된 · 최근 90일" 을 붙인 까닭: 주문 서버가 결제 안 끝난 주문과 90일 지난 주문을 주지 않습니다. 그냥 "없음" 이면 사실과 다를 수 있습니다.

## 스스로 깨뜨려 본 것
- 남의 주문이 보임: 다른 번호 · 확인 안 된 번호 · 앱 로그인 · 웹 · 직원 글로 해 봄 → 남의 주문 0. 확인 안 된 번호는 읽기 호출도 0.
- 못 읽었는데 없다고 말함: 끊김 · 500 · 이상한 꼴 · 권한 거절 · 읽는 함수 없음 → 모두 "못 읽음".
- 취소된 주문이 살아 있는 것처럼 보임: 더 가까운 취소 주문을 섞음 → 수로만 적힘. 취소뿐이고 글이 길 때 → 보인 주문마다 표가 남음.

## 돌린 것
| 명령 (`apps/careagent-brain`) | 결과 |
| --- | --- |
| `vitest run tests/order-note.test.ts` | 종료 0 · 14 통과 |
| `vitest run` order-views · connector · handoff | 이 세 파일 모두 통과 (같이 돌린 새 시험 1개는 그때 실패, 고친 뒤 위 줄에서 통과) |
| `tsc --noEmit` · prettier | 종료 0 |
| 연결 줄을 붙인 임시 시험 | 종료 0 · 19 통과 · 되돌림, 커밋에 없음 |
| `git ls-remote origin M1-1219-GB` | 원격 = 내 HEAD (7a480e97) |

- lint: 이 패키지와 리포에 두뇌를 보는 lint 설정이 없어 돌릴 것이 없었습니다.
- 진짜 WhatsApp 알림에서의 모습은 미검증입니다. 진짜 AI · WhatsApp · 결제 호출 0.

## 선택지
- 선택지: 읽는 함수 `readOrderCards` / `readShownOrders` · 쪽지 자리 질문 앞 / 뒤.
- 채택: `readShownOrders` · 질문 앞.
- 이유: 앞의 함수는 상태를 버려 취소를 가릴 수 없고, 뒤에 붙이면 긴 질문에서 쪽지가 잘립니다.

## `brain.ts` 에 이을 줄 (M0-1219-FP)
```diff
diff --git a/apps/careagent-brain/src/brain.ts b/apps/careagent-brain/src/brain.ts
index e79d7285..be47ae01 100644
--- a/apps/careagent-brain/src/brain.ts
+++ b/apps/careagent-brain/src/brain.ts
@@ -36,6 +36,7 @@ import type { RecordSent } from "./cost/messages";
 import { readFacts, readProducts } from "./facts";
 import { FakeAi } from "./fake-ai";
 import { allow, guardedConnector } from "./gates/actions";
+import { orderNote } from "./handoff/order-note";
 import { easyIn } from "./gates/easy";
 import { orderLink } from "./gates/order-link";
 import { paidNotices } from "./order/paid";
@@ -1394,11 +1395,18 @@ export function startBrain(parts: BrainParts) {
     };
 
     const toHuman = async (contact_id: string, why: Reason) => {
-      await desk.handOver(
-        flow.asked ? { ...m, text: flow.asked } : m,
-        contact_id,
-        why,
-      );
+      let asked = flow.asked ?? m.text;
+      if (!flow.asked && heard.kinds.includes(STATUS_KIND)) {
+        const read = async (m: Message) => {
+          const target = { app_id: m.app_id, asker_id: m.sender.id };
+          allow(config, m, "read_orders", target);
+          return (await parts.order?.readOrders?.(m)) ?? null;
+        };
+        const { manager_language } = config.handoff;
+        const how = { manager_language, now: now() };
+        asked = `${await orderNote(read, m, how)} ${asked}`;
+      }
+      await desk.handOver({ ...m, text: asked }, contact_id, why);
       await tell("handOff", m, () =>
         inbox.handOff({
           ...where,
```
- [직원에게 물어보기] 단추로 온 글은 이미 주문을 달고 오므로 쪽지를 또 붙이지 않습니다.

## 다음 일감으로
- `order/views.ts` 의 [직원에게 물어보기] 단추: 취소된 주문의 번호로 누르면 직원 알림에 취소 표시가 없습니다(코드로 읽음, 돌려 보지는 않음). 범위 밖이라 두었습니다.

이연 순증감: +1 (새로 미룸 1 − 끝낸 미룬 것 0)
