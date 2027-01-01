M3-1219-FG · storeport #1093 새 head 1f0ebd15631a19fa08eb2b345269cc045003eef8 · 몰린 취소에서 멈춤 0 ✅ · 풀림 1 ✅ · 취소 한 번 전과 같음 ✅ · nit 2/4 · 시험 124/124(통합 4파일)

## 쉬운 말 결론
1. 관리 화면에서 취소가 한꺼번에 몰려도 이제 서버가 멈추지 않는다. 고치기 전에는 61초 걸리던 것이 1.3초에 모두 끝난다.
2. 같은 취소가 동시에 50번 와도 재고는 한 번만 돌아온다. 취소 한 번의 결과도 전과 같다.
3. 머지 전에 고친 부분만 좁게 다시 봐야 한다. 고침의 모양이 리뷰가 적어 준 것과 한 군데 다르다(아래 "선택").

Kyu 확인 항목: 지금 할 것 없음. 눈으로 볼 화면 변화도 없다.

## 먼저 알 것
- **20분 첫 push 를 못 지켰다.** 21:13 에 시작해 21:40 에 올라갔다(약 27분 · 30분 상한 안).
- 첫 push 를 막은 시험: `apps/careagent-admin` 의 4파일 · 38개(`store-broadcast.test.tsx` · `staff-phones.test.tsx` 등). G-next 를 합치며 들어온 `qrcode` 가 이 작업 폴더에 설치되지 않아서였다. `pnpm install --frozen-lockfile` 뒤 214개 모두 초록. `--no-verify` 는 쓰지 않았다.
- **#1093 에 CI 가 하나도 안 떠 있다**(push 직후 `no checks reported`). "전체는 CI" 가 아직 채워지지 않았다.
- 일감에 "새 가지 M3-1219-FG" 와 "#1093 의 가지를 이어서 · 새 PR 아님" 이 같이 있어 뒤의 것을 따랐다. 가지는 `M3-1219-FD` 그대로다.

## 한 일
- Admin 취소를 서버 한 대에서 한 건씩 처리하게 했다.
- 몰린 취소 12건 시험을 더했다. 고치기 전 코드에서는 빨강, 지금은 초록이다.
- `OKE-1226-G-next` 를 합쳤다(충돌 0).
- nit 1(공개되지 않은 속성이라는 말을 코드에) · nit 2(넘어간 뒤의 실패는 로그만) 를 넣었다.
- nit 3 · 4 는 그대로다. 3 은 잘못 고치면 줄 전체가 멈출 수 있고, 4 는 취소의 결과를 바꾼다.

## 선택
- A 리뷰대로 새 줄을 주문 잠금 밖에 / **B 주문 잠금 안에** / C 연결 수를 키움
- 채택: B
- 이유: A 는 오래 걸리는 주문 하나가 다른 주문의 Admin 취소까지 세운다. C 는 한도만 옮긴다.

## 내기 전에
- 취소의 결과가 달라짐 → 아니다. Admin 취소 한 번을 이 잠금이 없을 때와 지금 돌려 DB 의 모든 표를 견줬다. 바뀐 줄이 같고, 답은 매번 새로 뽑는 값 둘만 다르다. 다시 누른 답도 같다.
- 손님 취소 · POS Void · POS 환불의 코드는 이번에 고치지 않았다. 그 길은 앞뒤 견줌을 새로 하지 않고 기존 시험으로 확인했다.

## 실측 (`apps/commerce-core` · 통합 시험은 하나씩)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| 새 시험 · 고치기 전 코드 | 1 | 빨강 · 취소 60.9초 · 다른 요청 60.3초 |
| 새 시험 · 지금 | 0 | 초록 · 취소 1.3초 · 다른 요청 0.04초 |
| `bash scripts/it.sh m3-1219-fa` | 0 | 29 통과 (새 시험 · 50번 → 1번 포함) |
| `bash scripts/it.sh m3-1219-x-pickup-cancel` | 0 | 84 통과 |
| `bash scripts/it.sh void-refund-restock` | 0 | 6 통과 |
| `bash scripts/it.sh refund-ghost-reservation` | 0 | 5 통과 |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `pnpm lint` | 0 | 오류 0 · 경고 29 (전과 같은 수) |
| `node --test scripts/one-road.test.mjs` | 0 | 38 통과 · fail 0 |
| `feature-map-check --json --diff …` | — | unmatched `[]` |
| push 훅의 단위 시험 | 0 | commerce-core 1619 통과 · 1 건너뜀 / contracts 428 / careagent-admin 214 |

- `git ls-remote` 로 원격 커밋이 내 HEAD 와 같은 것을 확인했다. #1093 은 MERGEABLE.
- 진짜 AI · 결제 · 메시지 0. 상시 설계심은 건드리지 않았다.
- 로그: `/private/tmp/claude-501/s/334112502844/scratchpad/` 의 `red.log` · `green.log` · `fa.log` · `r-*.log` · `push2.log` · `one-old.txt` · `one-new.txt` (임시 폴더라 지워질 수 있다).

## 미검증
- 진짜 서버 두 대.
- nit 2 의 실패를 일부러 내 본 것.
- `check:pr` 와 전체 시험(일감 지시로 안 돌림 · CI 도 아직 없음).

## 다음 일감으로
- Admin 취소 하나가 오래 걸리면 다음 Admin 취소는 기다린다. 다른 요청은 기다리지 않는다.

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (nit 3 · 4 는 전부터 있던 것이고 blocker 는 미룬 것이 아니었다)
