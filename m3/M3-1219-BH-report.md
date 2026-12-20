M3-1219-BH · storeport #694 · head ca1ccbf6 · 환불 새 글 0/29 · 정상 글 사람에게 12/102 · CI check · route · markers · heavy-mac-cd 통과 · heavy-mac-pos 대기 중 · heavy-cloud 둘 건너뜀

**쉬운 말 결론**
1. 리뷰가 적은 두 줄을 그대로 고쳤습니다. 이제 "ganti rugi" · "minta ganti" · "compensation" · "charged me two times" · "보상" 다섯 글은 AI 가 잘못 알아들어도 봇이 답하지 않고 사람에게 갑니다(전에는 29번 새었는데 이제 0번).
2. 보통 손님 글이 사람에게 가는 수는 102개 중 12개로 그대로입니다. 이 숫자는 이제 시험으로 묶여 있어서, 바뀌면 시험이 빨갛게 됩니다. 두뇌 시험 1297개 모두 초록입니다.
3. 머지하기 전에 두 가지가 남았습니다. 무거운 CI 하나(heavy-mac-pos)가 아직 돌고 있고, main 보다 1커밋 뒤처져 있습니다(충돌 없음 · `apps/wing` 화면 시험만 다름). 리뷰는 이 두 줄만 다시 보면 됩니다.

## 한 일
- PR #694 가지 `M3-1219-BE` 에 커밋 `ca1ccbf6` 한 개 push(7b1842a9 → ca1ccbf6). 30분 안에 첫 push.
- `apps/careagent-brain/src/gates/near-locked.ts`: 환불 줄 두 개를 리뷰 diff 그대로.
- `apps/careagent-brain/tests/ladder.test.ts`: 다섯 글을 `BN` 에 넣음(전체 누수 시험에 들어가고, 글마다 따로 하나씩 `it.each` 시험으로도 있음) · 정상 글 시험에 `expect([102, 12])` 단언 추가.
- PR 본문: 표 한 줄(위험한 글 54 → 59 · BN 5글 29번 → 0) 고침 · 맨 아래 `M3-1219-BH` 칸에 실제로 친 명령을 붙임.
- 다른 파일 수정 0. 진짜 AI · WhatsApp · 결제 · 바깥 호출 0(가짜 AI 만 씀). 실채널 · 8094/8095 · Air · 러너 relay 폴더에 쓴 것 0.

## 실제로 친 명령 (워크트리 `~/projects/storeport-wts/M3-1219-BH` · `apps/careagent-brain`)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | - |
| `npx vitest run tests/ladder.test.ts` (`near-locked.ts` 만 7b1842a9 로 되돌리고 새 시험 둠) | 1 | 59글 × 6 · 봇이 답함 **29** · 글 5 · 6 실패(BN 5개 + 전체 누수 시험) |
| 같은 명령 (고친 상태) | 0 | 76 통과 · 봇이 답함 **0** · 정상 글 102 중 사람 **12** · 아닌 말 3 중 3 |
| `git push origin HEAD:M3-1219-BE` (push 훅) | 0 | 7b1842a9..ca1ccbf6 |
| `npx tsc --noEmit -p .` | 0 | 오류 0 |
| `npx vitest run` | 0 | 20 파일 · 1297 통과 |
| `pnpm run check:pr` | 1 | lint · typecheck · 단위 테스트 PASS · **origin/main 뒤처짐 FAIL** (1 커밋 · `apps/wing` e2e 만 · `git merge-tree` 충돌 없음 · GitHub MERGEABLE) |
| `gh pr checks 694` (약 20분 지켜봄) | - | check · route · markers-and-forbidden · changes-filter · heavy-mac-cd 통과 · heavy-mac-pos 대기 중 · heavy-cloud 둘 건너뜀 |

## 선택지
- (A) main 위로 rebase 하고 force-push (B) 그대로 둠. **B 채택**: 리뷰가 두 줄만 다시 보면 되도록 리뷰한 이력을 바꾸지 않았다. main 쪽 차이는 `apps/wing` 만이다. 머지 전에 오케가 update branch 하면 된다.

## 미검증
- heavy-mac-pos 결과(리포트 쓸 때 아직 대기 중) · 진짜 AI 정확도.

## 다음 일감으로 (이번에 하지 않음)
- `minta ganti alamat` 같은 글도 사람에게 간다(리뷰가 "넓게 잡는 쪽이라 그대로 둔다"고 함).
- 리뷰 nit 1–4(`a couple left` · 손님이 먼저 쓴 수 2 이상 · 넓은 낱말 · 상품 이름 숫자를 개수로 셈)는 리뷰에 이미 적혀 있다.

## 그 밖
- Kyu 확인 항목: 없음
- 이연 순증감: **−1** (새로 미룬 것 0 − 끝낸 것 1: M1-1219-BN blocker 1)
