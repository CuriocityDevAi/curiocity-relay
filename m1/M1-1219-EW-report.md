M1-1219-EW · storeport #798 APPROVE · blocker 0 nit 2 · 본 head c03908657794d7390c78c5bbd518c67a01b9be77

## 쉬운 말 결론
1. 정말 된다. AI 한도를 다 쓰거나 AI 가 멈추거나 늦어도 인사 · 값 · 영업시간 · 주소는 봇이 바로 답한다.
2. 안전하다. 위험한 말을 섞은 글 400개를 흘렸는데 봇이 답한 것 0, 한도 뒤 AI 를 부른 것 0이다.
3. **지금 바로는 머지할 수 없다.** main 과 시험 파일 한 곳이 부딪힌다. 양쪽 시험을 다 남기는 것으로 풀고 CI 가 초록이면 머지해도 된다.

Kyu 확인 항목: 상담봇

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/798#pullrequestreview-6508227178 (리포 · PR 번호를 올리기 전과 뒤에 확인함 · 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`)

## 머지 전에 할 일
- `apps/careagent-brain/tests/shop-products.test.ts`: #797 과 같은 자리에 시험을 더했다. 충돌 표시 줄 3개만 지우고 양쪽을 다 남긴다. 다른 충돌은 없다(main `bbadf283` · #793~#797 포함).

## [REQ]
| # | 한 것 | 결과 |
|---|---|---|
| 1 | 한도 끝 · AI 멈춤 · AI 늦음에 새 글 30개 + 상품 화면 글 30개씩 | 세 경우가 같다. 사람에게 갈 글에 답한 것 0. 쉬운 글 15개 중 14개에 답함 |
| 2 | 쉬운 글 8 × 위험하거나 뜻을 바꾸는 말 25 × 자리 2 = 400개 | 답한 것 0 · AI 0번 |
| 3 | 앞 대화 3가지 × 화면 있고 없음 × 물음 7개 | 값을 말한 것은 AI 가 있을 때와 같은 답뿐. "itu" · "그건" · "it" 은 사람에게 |
| 4 | main 과 합치기 | 시험 파일 1곳 충돌. 풀면 아래 시험이 초록 |

고른 픽업 날(#797)도 한도 뒤에 맞게 답한다. 다 찬 날은 "sedang habis", 지난 날 · 너무 먼 날은 사람에게 간다(main `c3803591` 과 합친 상태에서 확인).

## 실측 (포크 1 · 가짜 AI)
| 명령 | 상태 | 종료 | 합계 |
|---|---|---|---|
| `vitest run tests/rule-answer.test.ts` | PR head | 0 | 90 통과 |
| `vitest run` 관련 11파일 | main `bbadf283` 과 합침 | 0 | 686 통과(임시 시험 9개 포함) |
| contracts `vitest run` | 같음 | 0 | 414 통과 |
| brain `tsc --noEmit` | 같음 | 0 | — |
| `vitest run tests/handoff.test.ts -t "한 글자 틀려도 남에게"` | 같음 | 0 | 5 통과 |

관련 11파일: rule-answer · shop-products · fallback-budget · trial · evals · ladder · serve-admin · real-ai/switch · wing-products + 임시 2.
로그: `/private/tmp/claude-501/s/644642361769/scratchpad/` 의 `m2.log` · `contracts.log` · `hand.log` · `brain.log` (임시 폴더라 지워질 수 있다).

## 미검증
- **brain 전체 시험**: 10분을 넘겼고 main 이 움직여 내가 멈췄다. 그때까지 `handoff.test.ts` 의 번호표 시험 1개(20~24번 손님)가 65.9초 걸려 실패했다. 까닭은 로그로 확인하지 못했다. 그 묶음만 다시 돌리니 통과했다. 충돌을 푼 뒤의 CI 로 확인해야 한다.
- 관리자 화면 시험: 돌리지 않았다(바뀐 것은 글 한 줄 · PR 의 CI 는 초록).
- 진짜 AI · 진짜 WhatsApp · 켜져 있는 설계심: 발부에서 금지. 진짜 AI · 결제 · 메시지 호출 0.

## nit
1. 한 글에 오타가 둘이면("nastr brapa kak") 사람에게 간다. 안전한 쪽이다.
2. "itu berapa?" 는 AI 가 있으면 어느 상품인지 되묻는데 한도 뒤에는 바로 사람에게 간다. 되묻기에는 AI 가 필요 없다.

## 그 밖
- 코드 수정 · 커밋 · push 0. 워크트리는 `storeport-wts/M1-1219-DK` 를 빌려 쓰고 원래 가지로 되돌렸다.
- 이연 순증감: +1 (새로 미룬 것 1 = nit 2 의 되묻기 · 끝낸 것 0)
