M2-1219-HA · storeport #928 APPROVE · blocker 0 nit 3 · 본 head 24a2b44afc7f1ca3d905de544367d20ef4840ef5

**쉬운 말 결론**
1. 정말 된다. 돈을 다 돌려준 배달(포인트를 뺀 환불 · 현금으로 준 환불 포함)과 취소된 배달은 "늦은 배달" 에서 빠진다. 일부만 환불한 배달과 진짜 늦은 배달은 그대로 남는다.
2. 픽업 주문 목록은 고치기 전과 글자까지 같다.
3. 머지해도 된다. 다만 관리 화면은 아무도 실제로 띄워 보지 않았으니, 배달을 켜기 전에 화면 시험을 한 번 돌려야 한다.

- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/928#pullrequestreview-6524476013 (`storeport/pull/928` 맞음 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- head 는 시작할 때와 올리기 직전 두 번 확인했고 같았다.
- Kyu 확인 항목: Wing — 배달을 켜기 전, 관리 화면에서 환불된 배달이 빨간 칸에 없는지 한 번 본다.

## 여섯 경우 (고치기 전 30cdaa19 과 이 head 를 같은 자료로 나란히)
| 어제 날짜의 배달 | 전 | 이 head |
| --- | --- | --- |
| 다 환불 | 안 늦음 | 안 늦음 |
| 포인트 빼고 환불 | 늦음 | 안 늦음 |
| 현금 환불(전액) | 늦음 | 안 늦음 |
| 일부 환불(장부 · 현금 · 포인트 뺌 · 1 모자람) | 늦음 | 늦음 |
| 취소 | 안 늦음 | 안 늦음 |
| 진짜 늦음 | 늦음 | 늦음 |

목록 줄과 맨 위 칸이 같은 답을 준다.

## nit (막지 않음)
1. 주문 상세의 배달 칸은 취소만 봐서, 전액 환불된 배달이 아직 "Not sent yet" 로 보인다(전부터 · R0 가 다음 일감으로 적음). 배달을 켜기 전에 맞추는 것이 좋다.
2. 목록 줄 쪽의 새 물음은 실패하면 목록 전체가 안 나온다. 바로 앞의 결제 상태 물음도 전부터 같은 성질이다.
3. lint 설정이 공용 폴더만 봐서 바뀐 여섯 파일은 검사 대상이 아니다. "lint 종료 0" 은 이 PR 의 증거가 못 된다(전부터 · 이 PR 탓 아님).

## 실측
| 명령 | 종료 코드 · 결과 |
| --- | --- |
| `npx jest --runInBand --forceExit ha-probe` (따로 쓴 비교 시험 · 임시 파일 · 지움) | 0 · 4 통과 |
| `npx jest --silent --runInBand --forceExit orders-list pickup.unit store-check care-agent.unit` | 0 · 5 묶음 99 통과 · 실패 0 |
| `npx tsc --noEmit` | 0 |
| `npx medusa lint <바뀐 6 파일>` | 0 · 6개 모두 "File ignored" |
| `npx medusa lint` (commerce-core 전체) | 0 · 오류 0 · 경고 159 (바뀐 파일의 경고 없음) |
| `npx prettier --check <바뀐 6 파일>` | 0 |
| `bash scripts/naming-check.sh` | 0 |
| `git merge-tree --write-tree HEAD origin/OKE-1226-G-next` (a1826ea5) | 충돌 없음 |

시험 합계: 103 통과 · 실패 0. 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · 커밋 · push 0.
워크트리 hub-m2 를 잠깐 PR head 로 옮겼다가 원래 가지(M2-1219-GY)로 돌려놓았다. 시험 서버는 켜지 않았다.

## 미검증
- 관리 화면 smoke 와 실제 화면.
- 통합 시험과 진짜 DB. 맨 위 칸의 SQL 은 가짜 답으로 대신했다(이 PR 은 SQL 을 바꾸지 않는다).
- CI: 이 PR 에 걸린 검사가 0개다. 묶음이 main 으로 갈 때 돈다.

이연 순증감: **+2** (새로 미룬 것 2 = nit 2 · 3 − 끝낸 것 0. nit 1 과 smoke 는 R0 가 이미 셌다)
