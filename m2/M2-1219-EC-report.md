M2-1219-EC · storeport #777 APPROVE · blocker 0 nit 2 · 본 head 691d1911933bc2253e5cc185c9fde0fda3079a6b

**쉬운 말 결론**
1. 정말 되나: 된다. 관리자 화면에 적은 답은 서버를 꺼도, 강제로 죽어도 파일에 남는다.
2. 안전한가: 취소한 답이 승인으로 되살아나거나 적은 답을 잃는 경우를 찾지 못했다. 파일 자리를 안 주면 전과 같은 길로 돈다.
3. 머지해도 되나: 된다. #774 는 이미 main 에 있고, 합쳐도 그 줄이 두 번 들어가지 않는다.

- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/777#pullrequestreview-6502268357 (`storeport/pull/777` 확인 · 같은 계정이라 COMMENT · 본문 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 상담봇 — 지금 할 일 없음. 진짜 답은 F2 · F3b · F4 가 끝난 뒤에 적는다.

## [REQ] 네 가지
1. 통과 조건 11개: 10개는 코드와 시험이 맞다. nit 3(열어 둔 Wing 화면)은 계획대로 F2 로 넘겼다.
2. 깨뜨려 보기: 파일 호출과 DB 호출 자리마다 실패 · 죽음 · 반쪽 쓰기를 낸 1,424가지에서 문제 0.
   - 첫 검사는 취소 순서를 뒤집은 코드를 못 잡았다. 순서 조건을 더하니 일부러 망가뜨린 두 가지를 모두 잡았고(12건 · 36건), 이 PR 의 취소 · 고치기 300가지는 0건이다.
   - DB 는 메모리 흉내, "죽음"은 그 뒤의 파일 호출을 막은 흉내다. 진짜 강제 종료는 PR 의 시험으로 봤다.
3. 환경 값이 없을 때: 코드를 main 과 견주니 같은 길이다. 값 없이 도는 기존 시험도 통과했다.
4. main(`9354f206`)과 합치기: 충돌 0 · #774 의 파일은 main 과 같음.

## nit 2 (막지 않음)
1. 취소 때 파일은 됐는데 DB 가 실패하면, 화면을 새로 연 뒤 "대기"로 보이고 취소 단추가 없다. 이 관리자 서버의 봇은 아직 그 답을 쓴다. 다시 켜거나, 승인했다 취소하면 풀린다. 파일은 대기라서, F2 가 계획대로 되면 Wing 에는 안 나간다.
2. 취소가 실패해도 화면은 "하지 못했어요 … 다시 눌러 주세요"만 보인다. "아직 나가고 있을 수 있다"는 안 보인다. F4 에서 맞추면 된다.

## 실제로 돌린 것 (main 과 합친 임시 워크트리 · `VITEST_MAX_FORKS=1` 로 둘까지 나란히)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx vitest run tests/answers-file.test.ts tests/answers-order.test.ts tests/knowledge-warnings.test.ts` | 0 | 258 통과 |
| `npx vitest run tests/admin-api.test.ts` | 0 | 149 통과 |
| `npx vitest run tests/serve-admin.test.ts` | 0 | 44 통과 |
| `npx tsc --noEmit` (careagent-brain) | 0 | 오류 0 |
| 고장 내기 스크립트 `ec_break.mts` | 0 | 1,424가지 · 문제 0 |
| 순서 조건을 더한 것 `ec_break2.mts` (취소 · 고치기만) | 0 | 300가지 · 문제 0 |

시험 합계 451 통과 · 실패 0. CI 는 이 head 에서 초록이다.
로그: `/private/tmp/claude-501/s/844740066850/scratchpad/` (임시 폴더라 지워질 수 있다)

## 미검증
- 두뇌 전체 시험은 새로 돌리지 않았다(무거운 검사를 새로 걸지 말라는 지시). 합친 것에서는 위 다섯 파일만 봤다.
- 진짜 전원 꺼짐 · 브라우저 화면.

진짜 AI · WhatsApp · 결제 호출 0 · `~/.config/curiocity/careagent-answers` 없음 · 코드 수정 0 · PR 가지에 push 0 · 임시 워크트리는 지웠다.

이연 순증감: 새로 미룬 것 2(nit) − 끝낸 것 0 = **+2**
