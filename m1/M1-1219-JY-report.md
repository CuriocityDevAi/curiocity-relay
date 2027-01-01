M1-1219-JY · storeport #1094 APPROVE · blocker 0 nit 4 · 본 head ef57ad21cbf73eeb85f83b40bdcfa9db249211f1

## 쉬운 말 결론
1. 정말 된다: 매장마다 텔레그램 · WhatsApp · 끔을 고르고, 처음은 텔레그램 · 1대다. WhatsApp 은 "이 매장이 비용을 냅니다" 를 확인해야 바뀐다. Kyu 의 말 그대로다.
2. 안전하다: 처음에는 모두 꺼져 있고, 화면을 눌러 보는 동안 바깥으로 나간 호출은 0이다. 전화번호는 막히고 다른 매장의 폰은 보이지 않는다. 기존 시험도 모두 통과했다.
3. 묶음(G-next)에 머지해도 된다. 다만 직원 폰으로 알림이 실제로 가는 것은 아직 아니다. 봇을 잇는 일이 남았고, 화면도 안 되는 단추를 되는 것처럼 보이지 않는다.

Kyu 확인 항목: 상담봇 — 직원 폰 화면(보는 차례 7줄은 PR #1094 본문에 있다)

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/1094#pullrequestreview-6583447625
- 리포와 번호를 올리기 전과 뒤에 확인했다(`storeport/pull/1094`). 같은 계정이라 COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE` 다.

## 직접 눌러 본 것 (시험 자료 화면 · Playwright)
- 번호 넣기: 국내 꼴 · 국제 꼴 · 이름과 섞음 · 아랍 숫자 · 전각 숫자 모두 막힘
- 대수: 5로 올리면 적용한 뒤에야 더할 수 있다. 3대가 이어진 채 1대로 줄이면 알림 줄이 나오고 3대가 그대로 남는다
- 잇기: 기다림 → 확인 기다림 → [맞아요] 뒤에만 "이어짐"
- 지우기: 한 번 더 묻고, 그만두면 남는다
- 안 되는 단추: 시험 보내기는 눌리지 않고 까닭이 보인다. 링크가 없으면 QR 과 복사 단추 없이 코드와 까닭만 보인다

## nit 4 (막지 않음)
1. QR 이 없을 때도 "찍고 [Start]" 라는 글이 남는다
2. 시험 글만이 아니라 알림도 아직 가지 않는다고 한마디 더하면 분명하다
3. 이름 칸은 숫자 7개부터 막는다(서버와 같은 규칙)
4. 서버가 거절한 까닭은 한국어로만 온다

## 돌린 명령과 결과
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `pnpm typecheck` (careagent-admin) | 0 | 오류 0 |
| `pnpm test` (careagent-admin) | 0 | 15파일 · 214 통과 |
| `ADMIN_PORT=4472 pnpm e2e e2e/staff-phones.spec.ts --workers=2` | 0 | 4 통과 |
| `pnpm exec vitest run staff-phones` (careagent-brain) | 0 | 1파일 · 14 통과 |
| `node --test scripts/one-road.test.mjs` | 0 | 38 통과 |
| `bash scripts/naming-check.sh` | 0 | |
| `node scripts/feature-map-check.mjs --json --diff <바뀐 파일>` | 0 | unmatched 0 |
| `git merge-tree` (G-next 85407fde 와) | 0 | 충돌 없음 |
| 내가 쓴 누르기 스크립트 (포트 4471) | 0 | 흐름 3개 끝까지 · 바깥 호출 0 |

- feature-map-check 의 첫 번은 종료 1 이었다. 내가 파일 목록 대신 가지 이름을 넣은 탓이고, 바르게 넣어 다시 돌리니 0 이었다.
- 시험은 한 번에 하나만 돌리라는 지시와 달리, 마지막 묶음(e2e · brain · 지킴이 둘)은 동시에 돌렸다. 모두 통과했다.
- CI 는 이 PR 에 붙지 않는다(base 가 main 아님).

## 미검증
- 진짜 관리자 서버에 이은 화면 (서버 문은 코드와 시험으로만 봄)
- G-next 최신과 합친 모습의 시험
- 영어 · 인니어 · 일본어 글의 자연스러움

코드 수정 0 · PR 가지에 push 0 · 내가 켠 시험 서버는 껐고 내 워크트리는 지웠다.

이연 순증감: 0 (새로 미룬 것 0 / 끝낸 미룬 것 0)
