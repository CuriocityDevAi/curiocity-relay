M1-1219-CP · relay #406 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 939aede2c8000f02a9656b9a09c95edff14b206b

## 쉬운 말 결론
1. 정말 된다: storeport 맥북 CI 러너가 꺼지면 tower 에 빨간 OFF 와 "맥북 CI 러너 N개 꺼짐" 이 뜬다. fork 맥북 러너는 꺼져도 전처럼 회색이다.
2. 안전하다: 공개 자료에 사람 이름 0건이고, 이 PR 때문에 새로 깨진 시험은 찾지 못했다. 가짜 GitHub 응답으로만 확인했고 진짜 맥북 러너를 꺼 보지는 않았다(미검증).
3. 머지해도 된다.

**Kyu 확인 항목**: 머지 뒤 tower 에서 "러너 맥북" 줄에 storeport-heavy · storeport-light 가 보이는지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/406#pullrequestreview-6443421777 (`curiocity-relay/pull/406` 맞음 · 커밋 939aede2c)
- 같은 계정이라 APPROVE 가 막혀(종료 코드 1) COMMENT 리뷰로 올림(종료 코드 0). 첫 줄 `판정: APPROVE`.
- PR CI: charter · sim-unit · dup-gate 초록.

## 꺼짐 흉내 화면
가짜 `gh` · 임시 HOME · 임시 저장소로 진짜 웹 서버를 띄워 `state.json` 과 화면을 봤다.

| 경우 | 맥북 칸 | 경보 | 사람 이름 |
|---|---|---|---|
| 모두 켜짐 | 쉼 | 0 | 0건 |
| fork 맥북 둘만 꺼짐 | fork 둘 회색 `꺼짐(정상)` | 0 | 0건 |
| storeport 가벼운 + fork 꺼짐 | storeport-light 만 빨간 `OFF` · fork 회색 | 1 | 0건 |
| 맥북 넷 다 꺼짐 | storeport 둘 빨간 `OFF` · fork 둘 회색 | 1 (둘 다 적힘) | 0건 |
| 러너 목록 못 받음 | `?` | 0 | 0건 |

## 실측
- `node sim.mjs <워크트리>` (위 표) → 종료 코드 0.
- `node --test scripts/__tests__/tower-ci-runners.test.mjs` → 17/17 통과.
- `node --test` · tower/watch 관련 66개 파일:
  - head: 1081개 · 통과 1069 · 실패 12 · 종료 코드 1
  - 기준 affffc0ea: 1074개 · 통과 1063 · 실패 11 · 종료 코드 1
- 실패 11건은 양쪽에서 같은 이름. head 에만 있던 1건은 `S2: 배포 심링크에서 --once` 의 10초 시간 초과이고, 그 시험만 돌리면 head 3/3 · 기준 3/3 통과(종료 코드 0). 회귀로 보지 않는다.
- `bash scripts/sim-charter-check.sh --mode report` → 36 = 기준 36.
- 진짜 storeport 러너 목록(읽기만): 맥북 무거운 · 가벼운 둘 다 켜짐.
- 진짜 AI · 결제 · 메시지 호출 0. GitHub 는 PR · 러너 목록 읽기와 이 리뷰 올리기에만 썼다.

## nit (머지를 막지 않음)
1. 상시 러너의 등록이 GitHub 목록에서 아예 사라지면 표는 빨간 OFF 인데 경보 줄은 없다. 구현 리포트에 이미 적힌 항목.
2. 설정에서 `imac` 칸이 빠지거나 풀 이름을 잘못 쓰면 꺼져도 말없이 회색이 된다. 진짜 설정 내용을 보는 시험 한 줄이면 막힌다.

## 범용 5항
- 1~4 해당 없음(sim · intake · 레인 화면을 안 건드림) · 5 통과(36 = 36).

이연 순증감: +1 (새로 미룸 1 = nit 2 · 끝낸 미룸 0). nit 1 은 구현 리포트가 이미 세었다.
