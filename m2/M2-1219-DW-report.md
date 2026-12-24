M2-1219-DW · storeport #772 · Haiku 먼저 올림

**쉬운 말 결론**
1. 허브 맥에만 있던 "싼 AI(Haiku)가 먼저 답하기"가 GitHub 에 올라갔고 PR 이 열렸다: https://github.com/CuriocityDevAi/storeport/pull/772
2. 올리기 전 시험은 모두 초록이다(두뇌 2,064개). 지난번에 막던 DB 자리 문제는 이번에 한 번도 안 났다.
3. 남은 것은 CI 와 R0 리뷰, 그다음 머지다. 머지되기 전에는 Kyu 가 쓰는 화면에 아직 안 들어간다.

## 한 일
- #769(시험 DB 적게)를 `origin/R0-1219-FF`(a498781e)에서 먼저 합쳐 push 했다. 도는 사이 #769 가 main 에 들어가서 main(24ef8148)을 다시 합치고 한 번 더 push 했다.
- 충돌 0 · 손으로 고친 줄 0. PR 의 diff 는 원래 4개 파일 그대로다(`ladder/answer.ts` · `ladder/text.ts` · 시험 2개).
- 원격 커밋 = 내 HEAD = `dc537ecd9df3ae6dd33f425fd4594923536957f9` (`git ls-remote` 로 확인).
- `--no-verify` 쓰지 않음. 진짜 AI · WhatsApp · 결제를 부르는 일은 따로 하지 않았다.

## 내기 전에
- **합친 뒤 #762 의 자료 묶음 시험이 그대로 초록인지**: 초록. `facts-bundle` 을 포함한 5개 파일 594개 통과. 전체 시험에서도 통과.
- **미검증이던 `serve-admin` "시험 + 열쇠 없음"**: 통과를 봤다("가짜 한 줄 · 설정도 전과 같다" 1,947ms). `serve-admin` + `db-guard` 41개 통과.

## 실측 (`VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals}.test.ts` | 0 | 594 통과 |
| `npx vitest run tests/serve-admin.test.ts tests/db-guard.test.ts` | 0 | 41 통과 |
| `npx tsc --noEmit -p .` (두뇌) | 0 | - |
| 첫 `git push` (훅 · 13분) | 0 | 약속 410 · 관리자 152 · 두뇌 2,064 통과 |
| 첫 `pnpm run check:pr` | 1 | 시험 · lint · typecheck 통과. "main 뒤처짐" 1건(#769 가 막 머지됨) |
| 두 번째 `git push` (훅 · 12분) | 0 | 같은 합계로 통과 |
| 두 번째 `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 |

로그: 허브 맥 `/private/tmp/claude-501/s/273041036184/scratchpad/` 의 `push.log` · `push2.log` · `check.log` · `check2.log` (임시 자리라 지워질 수 있다)

## 미검증
- CI: 04:54(WIB) 에 `check` · `markers-and-forbidden` 통과, `changes-filter` · `route` 는 도는 중이었다. 끝까지 보지 않았다.
- 진짜 AI 의 답 · 실제 토큰 수 · Haiku 가 못 답하는 비율.

## 지시서와 다르게 한 것
- **선택지**: 지시서 머리는 새 가지 `M2-1219-DW`, [REQ] 2번은 가지 `M2-1219-DP`.
- **채택**: `M2-1219-DP`.
- **이유**: [REQ] 가 더 구체적이고 커밋이 이미 그 가지에 있다.
- 첫 원격 push 는 시작 뒤 약 16분, PR 은 약 42분에 열었다. "30분에 PR"은 못 지켰다. #769 머지로 훅과 검사를 한 번 더 돌린 탓이다. 상한 60분 안이다.

## 다음 일감으로
1. 한국어 · 일본어 상품 이름 알아보기(다른 상품의 값이 나갈 수 있다 · PR 본문 "남은 구멍").
2. "bisa kurang harganya"(깎아 주세요)를 규칙으로도 잡기.
3. Sonnet 쪽 "품절인데 있다" 막기(G3).

## 이연 순증감
-1 (새로 미룸 0 · 끝낸 것 1: M2-1219-DP 의 push 와 PR)
