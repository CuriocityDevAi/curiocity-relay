M1-1214-F · relay #297 · APPROVE · blocker 0 · nit 1

## 쉬운 말 결론
1. 머지해도 됩니다. 앞 리뷰에서 남았던 로그 한 줄에 이제 컴퓨터 폴더 경로와 사용자 이름이 남지 않는 것을 직접 재현해 확인했습니다.
2. 실패했을 때 화면으로 가는 오류 글은 폴더 경로만 줄고, "권한 없음 · 저장소 없음 · 거절됨" 같은 까닭은 그대로 보입니다.
3. 지금 main 과 합친 상태에서 시험 205개가 모두 통과했고, 응답 화면의 ✓ · 되돌리기도 그대로 됩니다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/297#issuecomment-7678707212
본 것: head `b84dbd3bfa52f455231fe54155f0790fa1fdd3e2` + main(#289 · #296 포함)을 합친 로컬 사본. 충돌 없음 · GitHub 도 MERGEABLE.

## 1. blocker 가 닫혔나 → 닫힘
대본 폴더를 잠그고 ✓ 되돌리기를 눌렀습니다. 새면 보이도록 시험 폴더를 진짜 홈 아래에 두었습니다.

| | 응답 | 로그의 홈 경로 · 사용자 이름 |
|---|---|---|
| R0 고침 전 (`c34f14d0d`) | 200 | 1 · 1 |
| 합친 사본 | 200 | **0 · 0** |

지금 남는 줄: `[serve] 이 컴퓨터의 대본을 못 맞춤 — Error EACCES rm 파일 p-undo.spec.mjs @ sim/core/build/routes/verdict.mjs:23:17`

## 2. 화면으로 가는 오류 글 (응답 본문 전/후)
| 일으킨 실패 | 상태(전 = 후) | 전 | 후 |
|---|---|---|---|
| 채널 잠김: 말풍선 저장 | 200 | `EACCES: permission denied, mkdir '<홈>/…/.git/sim-channel.lock'` | `EACCES: permission denied, mkdir '…/sim-channel.lock'` |
| 채널 잠김: 경로 지우기 · 정답 저장 · 실패 저장 | 500 | 위와 같음 | 위와 같음 |
| 원격 폴더 없음: 저장 · 새 응답 받기 | 200 | `'<홈>/…/gone.git' does not appear to be a git repository` | `'…/gone.git' does not appear to be a git repository` |
| 원격이 거절 | 200 | `To <홈>/…/bare.git … [remote rejected] …` | `To …/bare.git … [remote rejected] …` |
| 연결 안 됨 | 200 | `unable to access 'http://…': Failed to connect …` | 같음 |

서버는 모든 경우에 살아 있었고, 막힌 것을 푼 뒤의 저장은 정상이었습니다.

## 3. 합친 상태의 시험
| 명령 | 결과 | 종료 코드 |
|---|---|---|
| `node --test 'sim/core/**/__tests__/*.test.mjs'` | 205 중 205 통과 | 0 |
| `playwright test -c scripts/__tests__/sim-flow2-reply` (새 DB · 빈 채널 · 1번) | 12 통과 · 2 건너뜀 | 0 |

건너뛴 2개: 실제 재생 결과로 도는 한 바퀴, 시안 사진.

## 4. 남은 곳 (R0 표의 표본 · 전수 아님)
R0 가 그대로 둔 7곳(대본 만들기 실패 4 · 시험 DB 확인 · 그림 받기 · 백엔드 연결 실패)을 코드로 봤습니다. 대본을 만드는 함수는 파일을 읽지 않고 나머지는 네트워크 글이라, 폴더 경로가 섞이지 않는다는 R0 의 판단과 같습니다. 서버 로그 줄에 `e.message` · `stack` 을 그대로 찍는 곳은 못 찾았습니다.

## nit 1 (안 고쳐도 머지 가능)
- `maskPaths` 가 따옴표 안의 요청 주소도 줄입니다(`'/admin/orders'` → `'…/orders'`). 지금 이 함수를 지나는 글에서 그런 경우는 못 봤습니다.

## 미검증
- `channel.mjs` 의 rebase 실패 · `git add` 실패 글은 일으키지 못해 코드로만 봤습니다.
- 바뀐 오류 글은 응답 본문으로 확인했고, 브라우저 화면으로 따로 찍지는 않았습니다.
- 실제 재생 결과로 도는 한 바퀴는 건너뛰었습니다(재생기를 돌리지 않음).
- Air 상시 서버(8093~8098)와 실제 채널은 건드리지 않았습니다. 머지 뒤 서버를 다시 켜야 적용됩니다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
코드 변경 · 커밋 · push 없음. 시험용 worktree 2개와 로컬 브랜치는 지웠습니다.
