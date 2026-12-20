R0-1219-BF · storeport #664 · head cbfa41303372625508d027a4d3495aeeead34a37 · 더 실은 PR 2개(#661 #663) · 뺀 것 0 · 충돌 파일 2 · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록

## 쉬운 말 결론
1. 상담봇 묶음 2 에 "다시 알림 · 아침 요약"(#661)과 "관리자용 서버 문"(#663)을 같이 실었다. 이제 무거운 검사 한 번으로 PR 다섯을 확인한다.
2. 합친 뒤 이 컴퓨터에서 돌린 시험은 모두 초록이다. CI 는 새로 줄을 섰고 아직 결과가 없다.
3. 머지 순서는 그대로다. #658 을 먼저 머지하고, main 을 이 가지에 합친 뒤 #664 의 CI 초록을 보고 머지한다.

막힌 것: 없음. https://github.com/CuriocityDevAi/storeport/pull/664

## 시작 조건
- `heavy-mac-pos` 는 시작할 때와 push 직전 · 직후(18:51 JST)에 모두 `queued` 였다. push 하면서 옛 실행의 대기가 취소됐다.
- `heavy-mac-cd` 는 일하는 중에 옛 head(`9f264b4`)로 돌기 시작해 초록으로 끝났다. 지시의 멈춤 조건은 pos 뿐이라 계속했다. 새 head 에서 cd 도 다시 돈다.

## 합친 순서 (모두 --no-ff)
| 차례 | 무엇 | head | 충돌 |
| --- | --- | --- | --- |
| 1 | origin/main (Wing 묶음 1 · #659) | b3c0d7f | 없음 |
| 2 | #661 `M0-1219-AN` | e370f06 (지시와 같음 · APPROVE 때와 같음) | 2 |
| 3 | #663 `M1-1219-AQ` | 438a748 (지시와 같음 · APPROVE 때와 같음) | 없음 |

#666 은 지시대로 넣지 않았다.

## 충돌 표 (`packages/careagent-contracts/`)
| 파일 | 고른 쪽 |
| --- | --- |
| `src/common.ts` | 양쪽. 판 번호는 높은 쪽: ai 2 · flow 1 · message_line 1 · notify 3 |
| `contract-lock.json` | 양쪽 줄을 모두 남김 |

`git show --remerge-diff` 로 세 머지를 보니 손댄 곳은 이 두 파일뿐이다.

## 실측 (head cbfa413)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0 | 성공 |
| `careagent-*` typecheck | 0 | 오류 0 |
| `careagent-*` test | 0 | 두뇌 881 · 약속 308 · 줄 지우기 37/37 · 관리자 화면 48 |
| push 훅 `pnpm -r test` | 0 | commerce-core 1,193(건너뜀 1) · 손님 화면 696 · Wing 36 · event-contracts 21 · receipt-lines 50 · receipt-view-model 15 · 위 careagent 셋 |
| `npm run check:pr` | 0 | PASS 5 · FAIL 0 |

로그: `/private/tmp/claude-501/s/468871790972/scratchpad/` 의 `t.log` · `push.log` · `pre.log` (임시 폴더)

미검증: 새 head 의 CI 전부(대기 중) · 관리자 화면 `pnpm e2e`(새 head 에서 다시 돌리지 않음).

## 선택
- 선택지: A 번호가 겹친 DB 마이그레이션 `005_configs` · `005_manager_notices` 를 여기서 바꾸기 / B 그대로 두기
- 채택: B
- 이유: 이 일감은 충돌만 푼다. 이름이 달라 둘 다 돌고, 올리고 내리는 시험도 초록이다

## 머지할 때
squash 로 머지하면 #651 · #654 · #660 · #661 · #663 은 저절로 닫히지 않으니 손으로 닫는다.

이연 순증감: 0 (새로 미룸 0 − 끝냄 0)
push 1번 · 진짜 결제 · 메시지 · LLM 호출 0 · 배포 설정과 비밀값 변경 0
