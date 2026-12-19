M2-1219-P · storeport #627 · head f92f017ad65440d004dc4a5d2588656dd6efb240 · 충돌 파일 3개 · 충돌 풀기 밖의 변경 1(문서 표 줄맞춤 · 자동 훅 · 코드 0) · 로컬 시험 24 통과/실패 0 · typecheck 0

## 쉬운 말 결론
1. 충돌이 풀렸다. GitHub 도 이제 "합칠 수 있음"(MERGEABLE)이라고 한다.
2. 충돌 난 세 파일은 양쪽 글을 다 남겼고, 빠진 글은 0개다. Wing 시험과 typecheck 는 초록이다.
3. 지시와 다른 점이 하나 있다. 커밋할 때 자동 정리 도구가 CareAgent 설계 문서의 표 줄맞춤을 바꿨다. 글 내용은 같다. 남은 것은 새 head 의 CI 확인이다.

Kyu 확인 항목: 화면 변화 없음(새로 만든 화면 없음).

## 푼 파일
| 파일 | 고른 쪽 |
|---|---|
| `apps/wing/README.md` | 양쪽 다: #627 의 `error.tsx` 줄 + main 의 `cart/resume` 줄 |
| `apps/wing/src/wing/i18n/messages/en.json` | 양쪽 다: #627 의 `error` 묶음 + main 의 `cartLink` 묶음 |
| `apps/wing/src/wing/i18n/messages/id.json` | 위와 같음 |

M1-1219-U 리뷰가 적은 방법(양쪽 다 남기기) 그대로다. 합친 것 = `c5bd14d` + origin/main `70eba58`.

## 충돌 밖에서 달라진 파일 1개 (머지하는 쪽이 볼 것)
- 파일: `docs/plans/careagent-design-20261220.md` (main #624 의 문서). 203줄이 줄맞춤으로 바뀌어 PR 변경 목록에 나온다.
- 이유: main 을 합치는 커밋에서 pre-commit 훅(lint-staged 의 prettier)이 따라온 이 파일까지 정리했다. push 뒤 대조하다가 알았다.
- 확인: main 원문에 prettier 를 돌린 결과와 우리 파일이 똑같다(diff 0). 그 밖에 기계 합치기 결과와 다른 것은 충돌 세 파일뿐이다.

선택 3줄:
- 선택지: A 그대로 두고 밝힌다 / B 훅을 건너뛰고 main 원문으로 되돌린다.
- 채택: A.
- 이유: 글 내용이 같고, 훅을 건너뛰는 것은 허락받지 않았다. 다시 커밋해도 훅이 또 정리한다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | |
| `pnpm --filter wing test` | 0 | 24 통과 · 실패 0 · 건너뜀 0 |
| `pnpm --filter wing typecheck` | 0 | |
| 두 언어 글을 양쪽 부모와 대조 | - | 빠지거나 바뀐 글 0 · 합친 뒤 각 169개 |
| `npx prettier --check`(충돌 세 파일) | - | 통과 |
| `scripts/naming-check.sh` | - | PASS |
| `scripts/precheck.sh`(커밋 뒤) | 0 | PASS 5 · FAIL 0 |
| `git push origin HEAD:M3-1219-J`(훅이 전체 단위 시험을 돌림) | 0 | `c5bd14d..f92f017` |

PR #627 본문에 "고침 (M2-1219-P)" 절을 넣었다. 새 PR 은 없다.

## 미검증
- 새 head 의 CI(`wing` · `heavy-mac-pos` · `heavy-mac-cd`): 지시대로 기다리지 않았다. `wing` 은 필수 체크가 아니라서 머지 전에 직접 봐야 한다.
- 합친 상태의 걷기 시험(playwright) · `next build` · Railway 배포.

## 정리
내 워크트리와 로컬 가지는 지웠다. 진짜 결제 · WhatsApp · LLM 호출 0. 리뷰 nit 은 건드리지 않았다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
