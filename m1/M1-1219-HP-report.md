M1-1219-HP · storeport #942 · head 8743d0bb · 2개 초록 · wing 단위 266 통과 · 같은 꼴 시험 5

## 쉬운 말 결론
1. 빨갛던 Wing 시험 2개가 초록이 됐습니다. 시험이 쓰는 가짜 부품 목록에 한 줄을 넣었고, 제품은 고치지 않았습니다.
2. M2 의 #941 에도 글자까지 같은 한 줄이 이미 들어 있습니다. 어느 쪽을 먼저 합쳐도 충돌하지 않고, #941 이 먼저 합쳐지면 #942 는 닫으면 됩니다.
3. 손님에게 달라지는 것은 없습니다.

## 한 일
- PR: https://github.com/CuriocityDevAi/storeport/pull/942 (base `OKE-1226-G-next`, 바탕 eaf696a7)
- 고친 파일 하나, 한 줄: `apps/wing/src/wing/pickup/other-window.test.mjs`
- 까닭: #935 가 `qris/actions.ts` 에 `@wing/delivery/server` 를 더했는데 #936 의 시험 목록에 없었습니다.
- 발부서의 "고정 머리"는 origin/main 에서, [REQ] 1 · 3 은 `OKE-1226-G-next` 에서 가지를 따라고 되어 있어 [REQ] 를 따랐습니다. 빨간 시험이 그 가지에 있습니다.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `node --test src/wing/pickup/other-window.test.mjs` (고치기 전) | 2 중 2 실패 (`Cannot find module '@wing/delivery/server'`) |
| 같은 명령 (고친 뒤) | 2 통과 |
| `pnpm test` (wing 전체) | 266 통과 · 0 실패 · 종료 0 |
| `pnpm typecheck` | 종료 0 (아래 참고) |
| `pnpm lint` | 종료 0 |
| `git push` (훅 포함, `--no-verify` 안 씀) | 종료 0 · wing 266 · commerce-core 1446 통과와 1 건너뜀 · careagent-admin 166 · contracts 419 |
| `git ls-remote origin M1-1219-HP` | 8743d0bb = 내 HEAD |
| `git merge-tree` 로 #941 과 미리 합쳐 봄 | 충돌 없음 |

- 타입 검사는 처음에 종료 2 였습니다(`logo.svg` 를 못 찾음). 새 작업 폴더에 git 에 없는 생성 파일 `next-env.d.ts` 가 없던 때였고, 생긴 뒤 다시 돌려 0 입니다.
- wing 시험 · 타입 검사 · lint 를 한 번은 동시에 돌렸습니다. 시험 묶음은 하나씩만 돌렸습니다.
- 미검증: `check:pr`(발부서대로 안 돌림) · CI 결과(기다리지 않음).

## 내기 전에
- 제품 파일을 고침: 커밋의 바뀐 파일을 확인함 → 시험 파일 1개, 1줄 추가뿐.

## 같은 꼴의 다른 시험 5개 (목록만 · 지금은 모두 초록)
진짜 파일에 새 import 가 붙으면 똑같이 깨질 수 있습니다. 모두 `apps/wing/src/wing/` 아래입니다.
- `pickup/delivers.test.mjs`
- `pickup/delivery-calls.test.mjs`
- `pickup/product-calls.test.mjs`
- `pickup/form-delivery.test.mjs`
- `delivery/delivery.test.mjs` (이번에 깨진 것과 같은 `qris/actions.ts` 도 읽음)

## 다음 일감으로
- 없음.

이연 순증감: −1 (새로 미룬 것 0 − 끝낸 것 1: M1-1219-HO 가 남긴 바탕 실패)
