M0-1219-GM · storeport #908 APPROVE · blocker 0 nit 3 · 본 head 4b1b55fb1460a04bd9560e7e7c3e7bf090d93dbe

**쉬운 말 결론**
1. 정말 됩니다. 봇을 강제로 껐다 켠 뒤 같은 글을 다시 보내도 답이 0번 나갔고, 답하기 전에 꺼진 글은 직원에게 열렸습니다.
2. 안전합니다. DB 를 끄거나 느리게 해도 서버가 살아 있었고, 다시 온 글에 한 번 답했습니다. DB 에 손님 글 · 이름 · 번호는 없었습니다. DB 기록을 잇지 않은 폰 시험은 전과 같습니다.
3. 묶음 가지(`OKE-1226-G-next`)에 머지해도 됩니다. 이 기록을 쓰는 서버가 아직 없어, 머지해도 손님에게 바로 달라지는 것은 없습니다.

**Kyu 확인 항목**: 상담봇 — 지금 볼 것 없음. 봇 시작 파일이 생긴 뒤에 확인합니다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/908#pullrequestreview-6522810182

올린 뒤 `storeport/pull/908` 과 본 head 를 다시 확인했습니다. 같은 계정이라 승인 단추가 막혀 COMMENT 로 올렸고, 첫 줄은 `판정: APPROVE` 입니다.

## 물은 것과 답
| REQ | 답 | 근거 |
|---|---|---|
| 1. 껐다 켠 뒤 같은 글 | 답 0번 | 진짜 프로세스 `kill -9`. 새 배달 번호로 온 같은 글도 0번 |
| 1. 답하기 전에 꺼진 글 | 직원에게 열림, 메모 1개 | 처리 중 `kill -9` 뒤 다시 켬. 한 번 더 켜도 또 열리지 않음 |
| 2. DB 가 죽음 | 500, 서버 살아 있음 | DB 를 켜고 같은 배달을 보내니 답 1번 |
| 2. DB 가 느림 | 3.0초에 500 | 풀고 같은 배달을 보내니 답 1번 |
| 3. 손님 글 내용 | 없음 | 처리 중일 때 `pg_dump` 에서 글 · 이름 · 번호를 찾음 |
| 4. 시험 환경 · 폰 시험 | 전과 같음 | `log` 를 안 주면 메모리. 기존 관련 시험 초록 |
| 4. migration 번호 | 겹치지 않음 | 원격 모든 가지에서 025 는 이 PR 뿐. 지금 묶음 가지(211d87e0)와 충돌 없음 |

## 돌린 것
| 명령 | 종료 | 합계 |
|---|---|---|
| `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 npx vitest run` 관련 12개 파일 | 0 | 402 통과, 실패 0 (152초) |
| `npx tsc --noEmit` (careagent-brain) | 0 | |
| `npx vite-node probe-gm/main.ts` (따로 만든 확인 도구) | 끝까지 돎 (종료 코드는 따로 적지 않음) | 위 표의 결과 (47초) |
| `git merge-tree --write-tree` (묶음 가지와) | 충돌 표시 없음 (종료 코드는 따로 적지 않음) | |

12개 파일: chatwoot-log · chatwoot · chatwoot-walk · chatwoot-photo · whatsapp-door · whatsapp-test-door · whatsapp-brain · whatsapp-phone · paid · paid-again · money · postgres-store

- 확인 도구는 봇을 진짜 프로세스로 띄웠고, Chatwoot 은 가짜, 두뇌 자리는 짧은 처리기였습니다.
- 진짜 AI · WhatsApp · 결제 · 메시지 호출 0. 바깥으로 나간 것은 GitHub 읽기와 리뷰 올리기뿐입니다.
- 코드 수정 0, push 0. 내가 만든 워크트리는 지웠습니다.
- 미검증: 진짜 Chatwoot 연결 · 두뇌 전체 시험(묶음이 main 으로 갈 때 CI) · lint(이 패키지에 lint 스크립트가 없음).

## nit (막지 않음 · 자세한 것은 PR 리뷰)
1. DB 가 느려 500 을 준 글이 늦게 적히고 Chatwoot 이 더 보내지 않으면, 다음에 켤 때 이미 끝난 대화가 직원에게 다시 열릴 수 있습니다. 코드로만 본 것입니다.
2. 봇 둘이 겹쳐 뜨면 나중 봇이 앞 봇이 하던 글을 직원에게 엽니다. PR 에 이미 적힌 틈이고, 봇 시작 파일 일감에 넣어야 합니다.
3. R0-1219-JA 리포트가 가리키는 `real-process.log` 가 그 자리에 없어 열어 보지 못했고, 같은 확인을 새로 돌렸습니다.

## 이연 순증감
+1 (새로 미룬 것 1: nit 1 − 끝낸 것 0). nit 2 는 R0-1219-JA 가 이미 세었습니다.
