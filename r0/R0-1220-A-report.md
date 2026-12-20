R0-1220-A · storeport #653 APPROVE · blocker 0 nit 4 · 본 head 982758dc1e4699283828efec4d53c89dff9460d3 / fork #370 APPROVE · blocker 0 nit 4 · 본 head 57336e746e20195690a1b39a8f8f0b5264815d94

쉬운 말 결론:
1. 정말 되나: 된다. #653 은 "큰 시험을 안 돌고 초록" 이 되는 길을 막고, #370 은 바뀐 것이 있으면 하루 한 번 실서버 e2e 를 띄운다. 다만 main 첫 실행과 05:17 실행은 머지 뒤에만 볼 수 있다(미검증).
2. 안전한가: PR 검사와 기존 e2e 길 셋은 그대로다. 둘 다 기준을 못 읽으면 건너뛰지 않고 돈다.
3. 언제 머지하나: #370 은 아무 때나(05:17 WIB 전이면 그날부터). #653 은 지금 도는 main 실행 50605436713 이 끝나고 PR 무거운 줄이 빠진 뒤에 하고, 그 뒤 45분쯤 다른 머지를 쉰다.

## 리뷰 주소 (올린 뒤 리포 · 번호 · head 확인함)
- storeport #653: https://github.com/CuriocityDevAi/storeport/pull/653#pullrequestreview-6429530657
- agilo-medusa-pos-fork #370: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/370#pullrequestreview-6429530703
- 작성자와 같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE` 다.
- 두 head 는 시작할 때와 리뷰 직전에 모두 일감에 적힌 sha 와 같았다.

## #653
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.test.sh` (head · 합친 트리) | 0 · 0 | 113/113 · 113/113 |
| `bash .github/scripts/route-heavy.sh --test` (head · 합친 트리) | 0 · 0 | 20/20 · 20/20 |
| `bash .github/scripts/light-fallback.test.sh` (head · 합친 트리) | 0 · 0 | 36/36 · 36/36 |
| `bash .github/scripts/ci-summary.test.sh` (head · 합친 트리) | 0 · 0 | 14/14 · 14/14 |
| `bash .github/scripts/cd-runner.sh --test` (head · 합친 트리) | 0 · 0 | 9/9 · 9/9 |
| `actionlint -shellcheck "" .github/workflows/*.yml` 1.7.12 (head · 합친 트리) | 0 · 0 | 오류 0 |
| `route-heavy.test.sh` 를 지금 main 의 스크립트 · ci.yml 로 | 1 | 93/113 (고치기 전에는 실패해야 맞음) |
| `git merge-tree --write-tree <head> origin/main` (40e7f4c) | 0 | 충돌 0 |
| 진짜 API 읽기만 `route-heavy.sh --main-base` | 0 | `base=` · 33초 |

실행 로그(발췌):
```
결과: 113 통과 / 113 전체
결과: 20 통과 / 20 전체
결과: 36 통과 / 36 전체
합계 PASS=14 FAIL=0
main heavy 기준 없음 (최근 main 실행 30개에 새 규칙 heavy 초록 없음) — 시험을 전부 돌린다
고치기 전: | main-base · 앞 커밋(서버) heavy 취소 + 이번은 문서뿐 → 돈다 | 통합=true | 통합=false | FAIL |
```

- **paths-filter v3 + depth 1 = 확인함.** v3 코드를 읽었고, 진짜 depth 1 clone 에서 v3 dist 를 로컬로 돌렸다. base=9012583 → 222개(`git diff` 와 같음), base 없음 → 직전 커밋의 1개. push 와 workflow_dispatch 둘 다 222개. 옛 main 실행 50518491231 의 로그도 depth 1 에서 준 커밋부터 견줬다. Actions 러너 위의 실행은 미검증.
- **PR 실행 그대로:** 실행 50582955409 에서 새 단계 = skipped · heavy-mac-pos · heavy-mac-cd 초록 · 클라우드 잡 건너뜀.
- **main 이 끝없이 취소되나:** 끝없지는 않다. 12-17 에 02:25Z~05:35Z 에 시작한 main 실행 7개가 연달아 취소됐고 다음 완주는 09:07Z 였다. 바쁜 날에는 첫 초록이 몇 시간 늦고, 그동안 iMac 을 main 이 잡아 PR 이 클라우드(하루 한도 안)로 더 갈 수 있다.
- **지금 줄(리뷰 때):** heavy-mac-pos 대기 PR 4개(#627 · #657 · #658 · #659) + main 실행 1개. 지금 머지하면 도는 main 실행이 취소된다.
- **#658 · #659:** 둘 다 충돌 0. #658 은 겹치는 파일 없음. #659 는 ci.yml · route-heavy.sh · route-heavy.test.sh 가 겹친다 → 뒤에 들어가는 쪽이 합친 트리에서 시험을 다시 돌린다.

nit: ① 첫 초록 전 양보 없음 ② #659 와 같은 파일 3개 ③ 초록이 최근 30개 밖이면 전부 돔(안전한 쪽) ④ 전부터 있던 것 — `commerce_core` 필터에 medusa-config.ts · patches · tsconfig.json 이 없어 이것만 바뀌면 통합 시험이 안 돈다.

머지 뒤 볼 것: 첫 main 실행의 changes-filter 요약에 "main heavy 기준 없음 … 전부 돌린다" + heavy-mac-pos 약 40분 초록.

## #370
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx vitest run __tests__/e2e-nightly-decide.test.ts` | 0 | 7/7 |
| `actionlint -shellcheck "" .github/workflows/*.yml` 1.7.12 | 0 | 오류 0 |
| `DRY_RUN=true node scripts/e2e-nightly-decide.mjs` | 0 | 돈다 · 띄우지 않음 |
| `git merge-tree --write-tree <head> origin/master` (b3ad5a9) | 0 | 충돌 0 |

```
Tests  7 passed (7)
e2e 하루 한 번 판단: **돈다** — 마지막 초록(실행 50048927535) 뒤 바뀜: storeport 5df9224→40e7f4c
DRY_RUN — 띄우지 않음
```

- 실행 이름 · 잡 이름 · merge-gate 와 tower 가 읽는 값은 그대로다.
- PR 리허설 취소 없음: 판단은 다른 그룹에서 돌고, 띄우기 전에 기다리는 실행을 본다. heavy 그룹을 쓰는 워크플로는 이 파일 하나뿐이다.
- 건너뛰는 길은 "같은 SHA 쌍의 마지막 결과가 초록" 하나뿐이다.
- 클라우드 없음 · `actions: write` 는 판단 잡에만 있고 필요한 만큼이다 · CI 초록.

nit: ① 판단 잡 빨강은 tower 경보가 읽지 않는다 ② 판단 잡이 setup-node 없이 node · gh 를 쓴다(fork-light 에서 잡히는지 미검증 · 없으면 빨강) ③ storeport SHA 를 계속 못 읽으면 매일 돈다(지금 토큰은 clone 성공) ④ 기다리던 밤 e2e 가 PR 리허설에 밀려 취소될 수 있다(다음 날 다시 돔).

머지 뒤 볼 것: 다음 날 아침 `gh run list -R CuriocityDevAi/agilo-medusa-pos-fork -w e2e-cd-pos.yml -L 5` 에 `nightly-decide`(schedule) 초록과 `storeport/<sha> · fork/<sha>`(workflow_dispatch) 실행이 둘 다 있는지.

## 미검증
- #653: main 에서의 첫 실행 · Actions 러너 위에서 기준 커밋을 받아 견주는 것
- #370: 05:17 에 실제로 뜨는 것 · 러너에서 e2e 를 띄우는 것 · fork-light 의 node 와 gh · 기다리는 실행이 있을 때 안 띄우는 길(코드만 읽음 · 시험 없음)

## 다음 일감으로
- `commerce_core` 필터에 medusa-config.ts · patches · tsconfig.json 넣기(전부터 있던 구멍)
- tower 가 `nightly-decide` 빨강도 알리게 하기

이연 순증감: 새로 미룬 것 2 − 끝낸 것 0 = **+2**

코드 수정 · push · 머지 · GitHub 실행 띄우기 없음. 시험용 워크트리 3개는 지웠다.
