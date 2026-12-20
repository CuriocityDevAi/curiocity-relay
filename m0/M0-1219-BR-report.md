M0-1219-BR · storeport #698 · head 3587b0a5 · main 과 차이 = 이 PR 만(17 파일 · 리뷰 받은 diff 와 한 글자도 같음) · 시험 Wing 106/106 · CI check SUCCESS

**쉬운 말 결론**
1. 밑의 PR 둘(#696 · #695)이 main 에 들어가며 부딪힌 8 파일을 풀었다. main 쪽 그 파일들이 이 가지의 바탕과 똑같아서, 이 PR 의 변경만 그대로 얹으면 됐다.
2. 그래서 지금 main 과의 차이는 리뷰에서 APPROVE 받은 내용과 정확히 같다(새로 바뀐 코드 0).
3. Wing 시험 106개 모두 통과, push 전 검사 통과, GitHub CI 초록. 머지는 하지 않았다.

PR: https://github.com/CuriocityDevAi/storeport/pull/698 (MERGEABLE · 머지 안 함)

## 한 일
- 워크트리 `~/curiocity-live/storeport-wts/M0-1219-BP`(clean 확인) 에서 `git merge origin/main` → add/add·content 충돌 8 파일:
  `apps/wing/src/app/api/ask/route.ts` · `modules/ask/{ask.tsx,core.mjs,lines.mjs,server.ts}` · `modules/products/templates/index.tsx` · `wing/i18n/messages/{en,id}.json`
- 확인: 8 파일 모두 `git diff --quiet 7a4ee323 origin/main -- <f>` → same (7a4ee323 = 이 가지가 BO·BN 을 합친 바탕). 즉 main 쪽 = 바탕 그대로 → 이 PR 쪽(ours)으로 풀이.
- 검증: `diff <(git diff --cached origin/main) <(git diff 7a4ee323 58bcb31a)` → IDENTICAL. `git diff origin/main --stat` = 17 파일 · +1213/−168 (이 PR 몫만).
- 커밋 3587b0a5 (merge commit · pre-commit 훅 naming-check PASS · `--no-verify` 안 씀) → `git push origin M0-1219-BP` (pre-push 훅 전체 실행 후 exit 0).
- PR 본문 맨 위에 "main 맞춤" 한 줄 추가.

## 선택 (A/B/C)
- (A) 충돌마다 손으로 합치기 / (B) main 쪽이 바탕과 같음을 확인하고 이 PR 쪽 채택 → **B**. 바이트 비교로 결과가 리뷰 받은 diff 와 같음을 증명할 수 있어서 재리뷰가 필요 없다.

## 실측
| 명령 | 결과 |
| --- | --- |
| `pnpm --filter wing test` | exit 0 · tests 106 · pass 106 · fail 0 |
| `apps/wing: npx tsc --noEmit` | error TS 0 |
| pre-commit(naming-check) | PASS |
| pre-push 훅 | exit 0 (push 성공 · 원격 head 3587b0a5) |
| GitHub CI (`gh pr checks 698 --watch`) | exit 0 · check SUCCESS |
| 바이트 비교(merge 결과 vs 리뷰 diff) | IDENTICAL |

## 미검증
- 이 PR 전용 e2e 파일은 없다(`git diff origin/main --name-only` 에 e2e/spec 0). own-stack 브라우저 재실행은 하지 않음 — 코드가 리뷰(M2-1219-BS) 때 본 head 58bcb31a 의 PR 몫과 바이트 동일하므로 그 결과가 유효하다고 판단. 화면 사진 없음.
- 진짜 LLM · WhatsApp · 결제 · 실채널 · 8094/8095 · relay 러너 폴더 호출/쓰기 0.

## 이연 순증감
- 새로 미룸 0 − 끝낸 미룸 0 = **0**
