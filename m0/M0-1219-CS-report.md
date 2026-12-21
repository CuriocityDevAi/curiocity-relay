M0-1219-CS · storeport #729 APPROVE · blocker 0 nit 1 · 본 head 5c1021dd9fe463e8034156ff8e47ed95658a0920

**쉬운 말 결론**
1. **정말 되나**: 된다. WhatsApp 링크로 Wing 을 열면 새 대화창이 뜨고, 묻고 답을 받는 것까지 폰 · 노트북 크기에서 통과했다(가짜 봇으로 확인).
2. **전과 똑같은가**: 같다. 대화창과 머리줄 ≡ 화면 파일은 main 과 똑같고, 합치면서 손으로 바꾼 것은 설명 글 두 줄과 시험 추가뿐이다.
3. **머지해도 되나**: 된다. 단, CI `heavy-mac-pos` 가 01:10(WIB) 직전에 아직 대기 중이었으니 초록을 보고 머지한다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/729#pullrequestreview-6445968762 (리포 `CuriocityDevAi/storeport` · PR 729 를 올리기 전과 뒤에 확인)
- 같은 계정이라 GitHub 승인 단추는 막혔다(종료 코드 1). 일감대로 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 를 적었다.
- 일감의 가지 이름 `M2-1219-CP` 는 원격에 없다. PR 의 진짜 가지는 `M2-1219-CK` 이고, head sha 는 일감과 같다.

## `fecde867..5c1021dd` 에서 main 이 아닌 줄
| 자리 | 바뀐 것 |
| --- | --- |
| `apps/wing/README.md` | 충돌을 푼 곳. main 의 표 + "WhatsApp 대화 링크" 한 줄 |
| `apps/wing/src/wing/talk-link/rules.mjs` | 첫 줄 주석만 |
| `apps/wing/e2e/talk-link.spec.ts` | 시험 24줄 추가 |

## blocker 기준
| 기준 | 결과 |
| --- | --- |
| #735 대화창 동작이 사라짐 | 아니다. `ask-box.spec.ts` 통과 |
| 링크로 열 때 새 대화창이 안 뜸 | 뜬다. `talk-link.spec.ts` 통과, 스샷도 눈으로 봤다 |
| 머리줄 ≡ 깨짐 | 아니다. `shell.spec.ts` 통과 |

## nit
1. `ask-box.spec.ts:507`(장바구니)이 상품 순서에 기댄다. M2-1219-CP 에서는 떨어졌고, 새로 심은 내 DB 에서는 순서를 안 바꿔도 통과했다. main 의 시험이라 따로 고칠 일이다.

## 돌린 것 (이 head · 새 워크트리 · 새 DB)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `git diff` · `git show --remerge-diff a7491555` · `5c1021dd` | 0 | 위 표 |
| Wing `pnpm test` | 0 | 149 통과 · 0 실패 |
| Wing `npx tsc --noEmit` | 0 | 통과 |
| Wing `pnpm lint` | 0 | 경고만 |
| Wing `npx next build` | 0 | 통과 |
| `npx playwright test --config e2e/playwright.config.ts talk-link.spec.ts ask-box.spec.ts shell.spec.ts --workers=4` | 0 | 64 통과 · 4 건너뜀(폰 전용 시험의 노트북 쪽) · 0 실패 |
| 두뇌 `npx vitest run tests/links.test.ts tests/customer.test.ts` | 0 | 28 통과 |
| `scripts/naming-check.sh` | 0 | 통과 |

- 시험 합계: 241 통과 · 0 실패 · 4 건너뜀.
- lint 는 처음에 명령을 잘못 불러 종료 코드 2 였고, 리포의 `pnpm lint` 로 다시 돌린 것이 위 결과다.
- CI(01:10 WIB 직전): `heavy-mac-pos` 대기 · `heavy-cloud` 와 `heavy-cloud-shard` 건너뜀 · 나머지 6개 초록.
- 로그(임시 폴더라 지워질 수 있다): `/private/tmp/claude-501/s/530591642962/scratchpad/e2e.log` · `/private/tmp/claude-501/s/530591642962/scratchpad/unit.log` · `/private/tmp/claude-501/s/530591642962/scratchpad/build.log`
- 봇과 결제사는 가짜였다. 진짜 AI · WhatsApp · 결제 호출 0.
- 코드 수정 · 커밋 · push 0. 내가 만든 시험 서버 · DB · 워크트리는 치웠다.

## 미검증
진짜 폰 · WhatsApp 앱 안 브라우저 · 진짜 AI 답 · Wing 걷기의 나머지 파일(결제 · 취소 등) · CI `heavy-mac-pos` 결과.

## Kyu 확인 항목
- Wing: 링크 화면에서 [이어가기] 를 누르고 대화창에서 물어보기. 봇이 링크를 보내는 일은 아직 없어서, 지금은 시험용으로 만든 링크로만 볼 수 있다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0. 장바구니 시험 고치기는 M2-1219-CP 가 이미 미룬 것)
