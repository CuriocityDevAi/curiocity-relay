M0-1219-JP · storeport #1095 새 head 97dc3084 · 5분 안내 한 번만 ✅ · 맡으면 안 감 ✅ · 꺼짐일 때 0 ✅ · AI 0 ✅ · brain 시험 전체 6857/6857 · hub-check ✅ (16/16)

**쉬운 말 결론**
1. 직원에게 넘긴 문의를 5분 동안 아무도 안 맡으면 손님에게 "조금만 더 기다려 주세요" 가 한 번 갑니다. 지금은 꺼져 있고, 꺼져 있으면 아무것도 달라지지 않습니다.
2. 밀린 묶음(G-next)과 합쳤고, 직원이 폰에서 "확인하고 있습니다" 를 보낸 뒤에도 이 글이 또 갈 수 있던 틈을 막았습니다.
3. PR #1095 는 머지를 기다립니다. 켜기 전에 인도네시아어 · 일본어 문장을 그 말을 쓰는 사람이 읽어야 합니다.

## 못 고친 것 · 알아 둘 것
- 🔴 한계(JL 때부터, 그대로 둠): 5분이 되기 전에 봇을 껐다 켰고 손님이 그 뒤로 다시 쓰지 않으면 안내가 **가지 않는다**. 상담함의 안전문이 막는다. 두 번 가는 일은 없다. 시험으로 적혀 있다.
- 🔴 `scripts/customer-sentences.test.mjs` 는 3/6 이다. 바탕 가지(a1295d88)에서도 같은 셋이 빨강이라 이 PR 탓이 아니다. hub-check 는 이 시험을 돌리지 않는다.
- lint 는 미검증: `eslint` 이 설정 파일을 못 찾아 돌지 않았다(종료 2). 타입 검사와 prettier 는 통과.
- 시간: 첫 push 가 한 번 막혔다. 막은 것은 `careagent-admin` 의 시험 38개이고, 합치며 들어온 `qrcode` 가 작업 트리에 안 깔려 있던 탓이다. `pnpm install --frozen-lockfile` 뒤 214/214, 두 번째 push 성공. 두뇌 시험 전체가 31분 걸려 리포트는 45분을 넘겨 약 55분에 냈다.

## 된 것과 남았던 것
| 일 | JL 이 끊겼을 때 | 지금 |
| --- | --- | --- |
| 5분 뒤 한 번 · DB 표시(migration 030) · 네 언어 문장 | 됨 | 그대로 |
| 안 가는 때(답함 · 맡음 · 해결 · 밤 · 꺼짐) | 됨 | 그대로 |
| G-next 와 합치기 | 안 됨(세 파일 부딪힘) | 됨. 양쪽을 다 살림 |
| 직원 폰의 한 번에 보내는 답과 겹치지 않기 | 없음(합쳐야 생기는 틈) | 막음 + 시험 1개 |
| 두뇌 시험 전체 · hub-check | 기록 없음 | 됨 |
| 리포트 | 없음 | 이 글 |

이번에 고친 코드는 `apps/careagent-brain/src/brain.ts` 의 `quickReply` 한 곳이고, 시험은 `tests/store-phone.test.ts` 에 더했다.

## 내기 전에 깨뜨려 본 것
- 진짜 WhatsApp 이나 상담함을 부름: 시험은 가짜 상담함 · 주문 서버 · 텔레그램으로만 돈다. 진짜 호출 0.
- 안내가 두 번 감: 껐다 켜기 · 여러 봇이 함께 잡기 · 보내다 실패 · 이어서 묻기 시험 통과. 이번에 막은 곳을 일부러 없애니 새 시험이 빨강(1건 나감), 되돌리니 초록.
- 꺼져 있는데 달라짐: 방송 없음 · 꺼짐 · 안내 비움에서 한 시간이 지나도 첫 안내뿐인 시험 통과. 이 확인을 일부러 없애 보는 것은 JL 이 했고(PR 본문) 이번에는 다시 하지 않았다.

## 돌린 것
| 명령 | 종료 | 결과 |
| --- | --- | --- |
| `vitest run` (`apps/careagent-brain` 전체 · 한 번에 하나) | 0 | 124 파일 · 6857/6857 · 1863초 |
| `bash scripts/hub-check.sh` | 0 | 통과 16 · 실패 0 · 안 돌림 0 |
| `store-phone` + `store-wait-notice` | 0 | 43/43 |
| `one-road.test.mjs` | 0 | 38/38 |
| `careagent-filter` · `tested-tree` | 0 | 44/44 |
| `feature-map-check --diff` | 0 | unmatched `[]` |
| `tsc --noEmit` (봇) · naming-check · prettier | 0 | 통과 |
| `git ls-remote origin M0-1219-JL` | 0 | 97dc3084 = 내 HEAD |

로그: `/private/tmp/claude-501/s/200353151556/scratchpad/brain.log` · `/private/tmp/claude-501/s/200353151556/scratchpad/hub.log` (임시 폴더라 재부팅하면 사라질 수 있음)

합친 뒤 G-next 가 3커밋(#1102 판매 분석) 더 갔다. 부딪히지 않고 PR 은 MERGEABLE 이다. 그 3커밋과 합친 상태의 시험은 미검증.

## 고른 것
1. 가지: 일감에 "새 가지 · PR 하나" 와 "#1095 의 가지를 이어서(새 PR 아님)" 가 함께 있었다.
2. 채택: #1095 의 가지 `M0-1219-JL` 을 이었다. base 는 `OKE-1226-G-next` 그대로다.
3. 이유: 리포트 첫 줄도 "#1095 새 head" 를 요구한다.

## 다음 일감으로
- `customer-sentences` 의 빨강 셋: 표에 없는 묶음 일곱(`phone-words.ts#WORDS`, `words.ts#HELP` · `#WHAT`, `store-broadcast.ts#QuickReply` · `#Templates`, `guide.ts#REFUND_SAY` · `#STAFF_REFUND`)과 Wing 의 `refundNote` 를 싣고 한 장을 다시 뽑는다.

이연 순증감: 0 (새로 미룬 것 1: 문장 표 − 끝낸 것 1: #1095 마무리)
