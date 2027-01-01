M0-1219-JK · storeport #1088 새 head 2bf9a48170409e8ce297d0ae50077536973e1104 · 업체 답이 앞섬 ✅(다시 만든 물음 26 = 업체 글 13줄 × 물음 2) · 직원에게 갈 주문의 답 ✅ · nit 3/4(넷째는 고칠 것 없는 기록) · 꺼짐일 때 같음 ✅ · brain 시험 6810/6810 · one-road ✅ · feature-map []

## 쉬운 말 결론
1. 업체가 "돈은 안 돌려드립니다"를 여러 표현으로 적어도 상담봇이 알아듣고, 우리 글 대신 그 글로 답합니다.
2. "취소는 어떻게 하나요"의 답이 이제 금액이 크거나, 결제한 지 오래됐거나, 포인트를 쓴 주문은 매장이 직접 돌려주고 영업일 1일 안에 연락한다고 말합니다.
3. 자동 환불은 아직 꺼져 있고, 꺼져 있는 동안 손님이 보는 글은 전과 같습니다. 머지 전에 고친 줄의 재검토가 필요합니다.

Kyu 확인 항목: 지금 볼 것 없음(켠 뒤 볼 차례는 PR 본문의 8줄).

## 고친 것 (PR #1088 · 가지 M0-1219-JI 를 이어서 · 새 PR 없음)
- 막는 것 1: 환불 이야기를 알아듣는 식을 `src/gates/refund-talk.ts` 하나로 모아 지식 화면의 경고와 같이 씀. 리뷰의 세 줄에 더해 그 식도 놓치던 표현을 넣음.
- 막는 것 2: 앱으로 돌려준다는 말 뒤에 매장이 직접 돌려주는 경우를 늘 붙임. "환불은 어떻게"의 답도 같은 문장.
- nit 1: 결제한 지 오래된 주문도 말함 · nit 2: 비회원에게는 "주문 찾기"(화면과 봇 둘 다) · nit 3: 비회원의 취소 앞 화면을 영어로도 찍음(자동 · 직원) · nit 4: 리뷰가 "그대로 좋다"고 한 기록이라 바꾸지 않음.
- G-next 를 c46af573 까지 합침. 그 뒤에 들어온 #1087(시험만)은 겹치는 파일이 없어 합치지 않음.

## 고른 것
- 선택지: "7일"을 숫자로 적기 / "결제한 지 오래됐거나"로 말하기
- 채택: 뒤의 것
- 이유: 봇의 글에 숫자를 적지 않는 규칙이 있고, 기한이 바뀌면 글이 틀려짐. 어느 쪽인지는 취소하기 전 화면이 말함.

## 내기 전에
- 꺼져 있는데 글이 달라짐: 쓰는 법의 답 576가지(18가지 × 네 언어 × 메일 켜짐/꺼짐 × 화면 4)를 고치기 전 94061f03 과 견줌 → 다름 0. Wing 에서 바꾼 줄은 켜졌을 때만 나오는 줄. 꺼짐 걷기 `member-cancel` 은 이번에 다시 돌리지 않음 = 미검증.
- 직원에게 갈 주문에 자동이라고 말함: 네 언어의 두 답에 직원 쪽 문장이 있고 "자동"이라는 말이 없음(시험). 비회원의 직원 주문 영어 화면 사진도 "The store will make this refund for you".
- AI 를 부름: 업체 글 26물음과 취소하는 법의 답에서 AI 부름 0(시험).

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 npx vitest run` (상담봇 전체) | exit 0 · 파일 121/121 · 6810/6810 · 1499초 |
| 위 가운데 `tests/site-help.test.ts` · `tests/knowledge-warnings.test.ts` | 73/73 · 235/235 |
| `node --test` Wing cancel · my · i18n · ask | 180/180 |
| `WALK_CORE_BUILT=1 bash apps/wing/e2e/ci-walks.sh auto-refund` (가짜 결제사) | exit 0 · 2/2 |
| `node --test scripts/one-road.test.mjs` | 초록 |
| `node scripts/feature-map-check.mjs --json --diff …` | unmatched [] |
| `scripts/naming-check.sh` · `tsc --noEmit` Wing 과 상담봇 · `next lint` cancel 과 my | 모두 exit 0 · 오류 0 |
| `git push` (앞단 시험 포함) | exit 0 · `git ls-remote` = 내 HEAD |

- 사진: `~/curiocity-live/storeport-wts/M0-1219-JI/apps/wing/e2e/.out/shots/auto-refund-guest-before-{going,staff}-en.png`
- 미검증: `member-cancel` 걷기 · 서버 통합 시험(이번에 서버 코드는 바꾸지 않음) · 상담봇 lint(따로 없음).
- 이 PR 가지에는 CI 기록이 없음(`gh pr checks` = no checks reported). 위는 모두 이 맥에서 돌린 결과.
- 진짜 AI · WhatsApp · 결제 0. 첫 push 18:49(시작 약 8분 뒤) · 시험까지 끝난 때 19:16.

## 다음 일감으로
- `scripts/customer-sentences.test.mjs` 가 빨강(44개 묶음 가운데 2 · CI 에서는 안 돎): 이 PR 의 환불 글과 매장 방송 글이 손님 문장 표에 아직 없음. 표에 적고 `docs/careagent/customer-sentences.html` 을 다시 뽑으면 됨.
- 업체가 적은 "uang kembalian"(거스름돈) 줄도 환불 이야기로 알아들을 수 있음. 놓치는 것보다 안전한 쪽이라 그대로 둠.

이연 순증감: +2 (새로 미룬 것 2 − 끝낸 미룬 것 0)
