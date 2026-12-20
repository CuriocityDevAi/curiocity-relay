M3-1219-AJ · storeport #659 · head db25faba703367864684173dd1b54df14970659f · 묶은 PR 3개(#647 · #648 · #643) · 뺀 것 1(#650 — 안에 #627 전체와 ci.yml 이 들어 있음) · 충돌 파일 0 · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록 · #627 새 head dcfc30924a81a8be8bdf6e54ed3e62229a2cd2b9

## 쉬운 말 결론
1. 통과한 Wing PR 넷 가운데 셋을 #659 하나로 묶었다. 무거운 검사를 한 번만 받으면 셋이 같이 들어간다.
2. #650(화면 글자 두 언어)은 뺐다. #627 위에 쌓인 PR 이라, 넣으면 따로 머지하기로 한 #627 까지 딸려 들어온다.
3. #627 은 main 과의 충돌을 풀어 올렸다. **#627 을 merge commit 으로 넣으면 #650 은 충돌 없이 이어지고, squash 로 넣으면 네 파일이 충돌한다.**

Kyu 확인 항목: 없음.

## 다음에 할 일 (오케 · 다른 허브)
1. #659: CI 초록이면 **merge commit 으로** 머지.
2. #627: CI 초록이면 `gh pr merge 627 --merge`. #659 와 겹쳐도 충돌 없음(`git merge-tree` 로 확인).
3. #650: #627 이 들어간 뒤 머지. 가지를 고칠 필요는 없을 것으로 보인다(main 을 합쳐 CI 는 다시 돌려야 함).

리포트를 쓸 때 #627 의 `heavy-mac-pos` · `heavy-mac-cd` · `wing` 은 대기 중이었다. #659 의 CI 결과는 보지 않았다(지시대로 기다리지 않음). 두 PR 의 무거운 검사가 같은 iMac 줄에 선다.

## 안에 든 PR
네 PR 의 head 는 모두 발부문에 적힌 것과 같았다.

| PR | head | 리뷰 |
| --- | --- | --- |
| #647 | 05ec35c | APPROVE · `m2/M2-1219-X-report.md` (본 head fb5dc50 · 그 뒤는 main 합치기뿐: `m0/M0-1219-Y-report.md`) |
| #648 | 2210a91 | APPROVE · `m0/M0-1219-AB-report.md` |
| #643 | 701cf04 | APPROVE · `m2/M2-1219-U-report.md` |

## 충돌
| 어디 | 파일 | 고른 쪽 |
| --- | --- | --- |
| #659 묶음 | 없음 | 손으로 고친 줄 0 · 잠금 파일 변경 0 |
| #627 (`M3-1219-J`) | `apps/wing/src/wing/i18n/messages.test.mjs` 의 `read` 함수 | main 것. 글자 파일을 두 폴더(`messages` · `../shell/messages`)에서 읽으므로 #627 것을 포함한다. #627 이 더한 검사는 그대로 있다 |

## #650 을 뺀 근거
- `git merge-base origin/M3-1219-J origin/M2-1219-Z` = `bed3da6`(#627 의 옛 head 그 자체). #650 본문에도 "#627 위에 쌓았다"고 적혀 있다.
- 발부문 8번은 "#627 없이 #650 을 묶는다"고 봤지만, 가지를 그대로 합치는 방법으로는 할 수 없다.
- 새 #627 + #650: merge commit 이면 충돌 0. squash 면 `UPSTREAM.md` · `messages.test.mjs` · `en.json` · `id.json` 충돌.

## 선택
1. (A) #650 을 빼고 셋만 / (B) #627 까지 같이 넣기 / (C) #650 의 마지막 커밋만 옮겨 심기.
2. 채택: A.
3. 이유: B 는 7번 지시와 부딪히고 workflow 파일 때문에 오케의 머지 도구가 못 넣는다. C 는 가지를 다시 쓰는 일이고 #650 이 머지됨으로 표시되지 않는다.

## 실측 (로컬 · 임시 Postgres 16 포트 55461 · 끝나고 멈춤)
| 무엇 | 결과 |
| --- | --- |
| 묶음 `pnpm install --frozen-lockfile` | 종료 코드 0 |
| 묶음 `pnpm check:pr` (lint · typecheck · 단위 시험) | 종료 코드 0 · PASS 5 · FAIL 0 |
| 묶음 관련 통합 시험 파일 50개 (픽업 · Wing 주문 · 결제 · 건네기 · 환불 · 세 갈래 동시) | 50개 모두 종료 코드 0 · 889 통과 · 실패 0 · 건너뜀 8 (`pos-cd-sync` · 이 묶음이 바꾸지 않은 파일) |
| 묶음 `it-template.test.sh` | 종료 코드 0 · 13 통과 · 실패 0 |
| 묶음 픽업 마이그레이션 3개 | 올리기 → 3개 되돌리기 → 다시 올리기 모두 됨 |
| #627 `pnpm --filter wing` test / typecheck | 42 통과 · 실패 0 / 종료 코드 0 |
| 두 가지의 push 전 훅 (모든 꾸러미 단위 시험) | 통과 |

- 로그: `/private/tmp/claude-501/s/935755562056/scratchpad/` 의 `it-*.log` · `shard0.out`~`shard2.out` · `pre.log` · `tpl.log` · `wingJ.log` (임시 폴더라 지워질 수 있음)
- 미검증: POS 통합 시험 전체(#659 의 `heavy-mac-pos` 가 본다) · Wing 걷기 시험(묶음에 `apps/wing` 변경 없음 · #627 에서도 안 돌림).
- 진짜 결제 · 메시지 · LLM 호출 0. 머지 0.
- 워크트리: `~/projects/storeport-wts/M3-1219-AJ`(새로 만듦) · `~/projects/storeport-wts/M3-1219-J`(있던 것 사용).

## 이연 순증감
+1 (새로 미룬 것 1: #650 머지 · 끝낸 미룬 것 0)
