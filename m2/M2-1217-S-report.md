M2-1217-S · 착지 · storeport PR #604 · anchor stub lint 37→0 · check:pr 초록

**쉬운 말 결론**
1. POS 앱의 웹용 대역 파일 2개에 원래 있던 lint 오류 37건을 고쳐 0건이 됐다. 설정은 건드리지 않고 코드만 고쳤다.
2. 이제 `pnpm run check:pr` 이 PASS 5 · FAIL 0 으로 끝난다. 앞으로 빨강이 뜨면 진짜 문제다.
3. 화면·동작 변화는 없다. 내보내는 이름·인자·반환값이 그대로이고, 타입 선언 비교 차이도 0이다. PR CI 는 초록이다. 머지는 하지 않았다.

## 무엇을
- 가지 `M2-1217-S` (origin/main 9c2fc96 기준) · 커밋 8177a3a · PR https://github.com/CuriocityDevAi/storeport/pull/604
- 워크트리 `/Users/kyu.lee/curiocity-live/storeport-wts/M2-1217-S`
- 건드린 파일: `apps/anchor/src/stubs/tauri-core.ts` · `apps/anchor/src/stubs/tauri-plugins.ts` (2 files, +55 −16)

## 선택지 / 채택 / 이유
- A) eslint 설정에 `argsIgnorePattern "^_"` 추가 · B) 안 쓰는 인자 이름 삭제 · C) 함수 안에서 `void _x;` 로 인자를 쓴 것으로 표시
- 채택: C
- 이유: A 는 발부 조건상 금지(설정 변경). B 는 인자 개수와 타입 모양이 바뀜. C 는 코드만 바꾸고 모양은 그대로임. 참고로 anchor `eslint.config.js` 에는 `_` 무시 패턴이 없어서, 이미 `_` 가 붙은 인자도 오류였다.

## 실측 (명령 · 종료 코드 · 합계 · 로그)
로그 폴더: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1217-S/logs/`
| 명령 | main | 가지 | 로그 |
|---|---|---|---|
| `npx eslint apps/anchor/src/stubs/tauri-core.ts apps/anchor/src/stubs/tauri-plugins.ts` | 종료 1 · 37 errors (5+32) | 종료 0 · 0 | eslint-main.log |
| `eslint .` (apps/anchor) | 종료 1 · 37 errors · 14 warnings | 종료 0 · 0 errors · 14 warnings | anchor-lint-main.log / anchor-lint-new.log |
| `pnpm --filter anchor typecheck` | 종료 0 · error TS 0 | 종료 0 · 0 | typecheck-orig.log / typecheck-new.log |
| `node --test apps/anchor/tests` | 종료 0 · 28/28 pass | 종료 0 · 28/28 pass | test-orig.log / test-new.log |
| `pnpm --filter anchor build` | — | 종료 0 | build-new.log |
| `tsc --declaration` 두 파일 → `diff -r` .d.ts | — | 종료 0 (차이 0 · export 19 + 27개) | dts-diff.log |
| `export` 줄 비교 | — | core 같음 · plugins 는 `save` 한 줄만 다름(`=> null;` → `=> {` 블록, 이름·인자·반환 타입 같음) | export-lines-diff.log |
| `pnpm run check:pr` | FAIL 1 (lint, M2-1217-R 리포트 기준) | 종료 0 · PASS 5 · FAIL 0 | check-pr.log |
| `git merge-tree --write-tree origin/main HEAD` | — | 종료 0 · 충돌 없음 | merge-tree.log |
| `node scripts/feature-map-check.mjs --diff <2 files>` | — | 종료 0 · matched 2/2 (infra.anchor-envelope) | — |
| PR #604 CI (`gh pr checks 604 --watch`) | — | 종료 0 · changes-filter·check·heavy-mac-cd·heavy-mac-pos·markers-and-forbidden·route 통과 · heavy-cloud 는 경로 규칙상 건너뜀 | — |

- "check:pr main FAIL 1" 은 이번에 다시 돌리지 않았다. M2-1217-R 리포트 수치를 인용했다. 그 원인인 37 errors 는 이번에 main 에서 직접 확인했다.
- 어설션 테스트 파일은 추가하지 않았다(미검증 아님). 파일 주인 범위가 두 파일뿐이라서다. lint 0 은 CI lint 와 check:pr 이 매번 확인한다.
- Kyu 실기: 없음 (동작 변경 없음 · 기계 확인만).

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0** (이번 일은 원장 Deferred 항목이 아니라 품질 바탕 일)
- 남은 것(범위 밖 · 미룸 아님): anchor lint 경고 14건이 그대로 있다. 경고는 check:pr 을 실패시키지 않는다.
