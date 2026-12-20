R0-1219-BA · storeport #660 · head 01b3e71 · 껐다 켜도 그대로 ✅ · 동시 저장 하나만 ✅ · 되돌리기 = 새 판 ✅ · DB 직접 고쳐도 끌 수 없는 것 안 꺼짐 ✅ · CI 아직 안 끝남(미검증)

## 쉬운 말 결론
1. 상담봇 설정이 이제 데이터베이스에 남는다. 서버를 껐다 켜도 그대로이고, 누가 · 언제 · 왜 바꿨는지 보이고, 옛 설정으로 되돌릴 수 있다.
2. 누가 데이터베이스를 직접 고쳐 끌 수 없는 것을 끄면, 5초 안에 봇이 꺼지고 모든 글이 사람에게 간다.
3. "그만" 후보 기록도 남는다. 1분 한도 세기는 아직 메모리라 다음 일감이다.

## 상태
- https://github.com/CuriocityDevAi/storeport/pull/660 · #658(`origin/M0-1219-AM` b941ee5) 위에 쌓음 · 머지하지 않음
- 리포트를 쓸 때의 CI: actionlint pending,changes-filter pending,check pending,docker-build-commerce-core (ubuntu) pending,markers-and-forbidden pending,route pending

## 시험한 것
| 명령 | 결과 |
| --- | --- |
| `npm run check:pr` | 종료 코드 0 · PASS 5 · FAIL 0 |
| 그 안의 단위 시험 | admin 48 · brain 786(+할 일 표시 2) · contracts 132 통과 |
| 새 시험 `tests/postgres-config-book.test.ts` | 23개 통과 (임시 Postgres) |
| push 훅의 리포 전체 시험 | 통과해서 push 됨 |

- 동시 저장: 서버 셋에서 20명이 같이 저장해 하나만 됐다.
- DB 직접 고치기: 큰 주문 기준, 끌 수 없는 것 8가지, 판 번호, 앱 이름을 하나씩 고쳤다. 켜져 있던 서버와 새로 뜬 서버 모두 봇을 껐다.
- 진짜 LLM · WhatsApp · 결제 호출 0. 새 의존성 없음.

## 알아 둘 점
- 고친 값이 약속의 틀에 맞으면 알아채지 못한다. 예: 윗값 안에서 큰 주문 기준을 바꾼 것.
- 맞는 판이 하나도 없는 앱은 글을 받지 못한다. 다른 앱은 그대로 돈다.
- 마이그레이션 번호는 계획서대로 005. 원격 가지들을 훑었을 때 겹치는 005 는 없었다.
- "건드릴 파일" 밖에서 고친 것: `src/store/postgres.ts` · `src/store/index.ts`("그만" 후보, REQ 4) · `src/index.ts`(내보내기) · README. `gates/` · `cost/` · `handoff/` · contracts 는 건드리지 않았다.

## 선택 3줄
- 선택지: A 글마다 DB 에서 읽기 · B 5초마다 다시 읽기 · C Postgres 알림으로 받기
- 채택: B
- 이유: A 는 다른 일감이 고치는 `handoff/` 를 바꿔야 하고, C 는 끊긴 연결을 다시 잇는 일이 더 든다.

## 다음 일감으로
- 1분 한도 세기(`RateGate`)를 Postgres 로. `gates/` 와 `brain.ts` 를 같이 바꿔야 한다. 껐다 켜면 최대 1분어치를 다시 센다.
- 켜 둔 채 단가표에 없는 모델로 바꾸는 설정을 저장할 때 막기. 전부터 있던 빈틈이고 지금은 켤 때만 검사한다.

이연 순증감: **-1** (새로 적은 것 1 = 단가 없는 모델 · 끝낸 것 2 = 설정 저장, "그만" 후보. 1분 한도는 그대로 남음)
