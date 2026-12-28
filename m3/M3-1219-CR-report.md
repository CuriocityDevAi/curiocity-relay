M3-1219-CR · storeport #934 APPROVE · blocker 0 nit 3 · 본 head 81b6f6ddc33335bd7d39cce4d0386436da33b167 | storeport #933 APPROVE · blocker 0 nit 0 · 본 head 9d069a4cdfd5212060be928d350b31ca1466b65b

**쉬운 말 결론**
1. 정말 됩니다. 터미널 한 줄로 끄면 그 뒤 손님 글에 봇이 답하지 않고 직원에게 가고, 켜면 다시 답합니다. 봇을 다시 띄워도 꺼진 채입니다.
2. 안전합니다. 누가 · 왜 없이는 바뀌지 않고, 시험한 열쇠 값은 화면에 나오지 않았습니다. 아직 어디에도 켜지 않아 손님에게 달라지는 것은 없습니다.
3. 둘 다 머지해도 됩니다. 합칠 때 시험 파일 하나가 부딪히는데 #933 쪽을 고르면 됩니다.

**Kyu 확인 항목**: 상담봇 — 지금 할 것 없음. 급히 끄는 명령은 상자 안에서 돌려 보는 연습(G11) 뒤에 쓰면 됩니다.

## 리뷰 주소 (올린 뒤 리포 · 번호 확인함)
- #934: https://github.com/CuriocityDevAi/storeport/pull/934#pullrequestreview-6524999041
- #933: https://github.com/CuriocityDevAi/storeport/pull/933#pullrequestreview-6524999218
- 같은 계정이라 GitHub 승인은 막혀(422) COMMENT 리뷰로 올렸습니다. 본문 첫 줄이 `판정: APPROVE` 입니다.

## 오케가 쌓을 때
- `apps/careagent-brain/tests/serve.test.ts` 가 글자로 부딪힙니다. **#933 쪽 파일을 고릅니다.** 그 상태로 32개 통과했습니다.

## 본 것
| [REQ] | 결과 |
| --- | --- |
| 1. 누가 · 왜 여덟 가지 × 넣기 · 끄기 · 켜기 | 24번 모두 거절 · DB 그대로 (아주 드문 예외 하나는 nit 로 PR 에) |
| 1. 지은 열쇠 여덟 개 | 넣기는 거절 · 이미 들어간 것은 보기에서 가려짐 |
| 2. 끄기 뒤 손님 글 다섯 + 다시 띄운 봇에 다섯 + 하던 대화 하나 | 열한 번 모두 답 0 · 직원에게 열림 |
| 2. 켜기 | 다시 답함 |
| 2. G3 의 끄는 차례 | 부름(`finishWork`) |
| 3. #933 의 blocker 1 | 옛 명령은 종료 1 로 재현 · 새 명령은 셋 다 종료 0 |

끄기 뒤 5초쯤은 봇이 아직 답할 수 있습니다. 명령이 화면에 그렇게 말하므로 막지 않았습니다.

## nit (#934 · 자세한 것은 PR 에)
1. 누가 칸의 빈칸 검사에 드문 예외 하나
2. 안내 글이 `pnpm run config` 만 알려 줌. 상자 안에는 pnpm 이 없어 `node dist/serve/config-cli.js` 로 불러야 함
3. 8자보다 짧은 비밀번호는 가리지 않음

## 돌린 것
| 명령 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) | 종료 | 합계 |
| --- | --- | --- |
| #934: `vitest run tests/serve-config-cli.test.ts tests/serve.test.ts` | 0 | 25 통과 |
| #934: `tsc --noEmit` | 0 | |
| #934: 내 임시 시험 첫 번 | 1 | 7 통과 · 2 실패(nit 1 하나, 내 시험 글이 너무 긴 것 하나) |
| #934: 내 임시 시험, 고친 뒤 관련된 것만 | 0 | 4 통과 |
| 합친 것: `vitest run` 세 파일(`serve-migrate` · `serve` · `serve-config-cli`) | 0 | 32 통과 |
| 합친 것: `tsc --noEmit` | 0 | |
| 합친 것: `vite build --target node20 --ssr` 셋 | 0 · 0 · 0 | |

시험은 하나씩 돌렸고, 타입 검사와 설치만 옆에서 같이 돌렸습니다.

**미검증**: `docker build` · Railway 상자 안에서 돌리기 · 이번 묶기의 Node 20(이 맥은 Node 26, 같은 줄을 앞 리뷰 때 Node 20 으로 통과) · 전체 시험(이 base 에는 CI 가 돌지 않음)

## 안전
진짜 AI 0 · 진짜 WhatsApp 0 · 진짜 결제 0 · 상시 설계심과 남의 프로세스 건드림 0 · 코드 수정 0 · push 0. 내가 만든 임시 워크트리 둘은 지웠습니다.

이연 순증감: **+2** (새로 미룸 3 = nit 셋 · 끝낸 미룬 것 1 = #933 좁은 재리뷰)
