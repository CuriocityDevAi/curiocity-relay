R0-1219-EK · storeport #749 APPROVE · blocker 0 nit 3 · 본 head 01d206ca283ce749fdf09cf24f2df3e22f4a88d1

## 쉬운 말 결론
- 정말 되나: 무거운 검사를 반씩 나눠 돈다. 맥북이 맡은 조각은 실제로 27분 19초에 통과했다(전에는 57분에 끊김). 다른 조각과 마지막 관문은 리뷰 때 아직 도는 중이라 못 봤다.
- 전과 똑같은가/안전한가: 시험 110개가 55 + 55 로 빠짐없이 나뉜다. 한 조각이라도 실패하면 빨강이 나고, 머지에 필요한 검사 이름 5개도 그대로다.
- 머지해도 되나: `heavy-mac-pos` 가 초록으로 뜬 뒤 머지하면 된다. 필수 검사라 그 전에는 머지되지 않는다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/749#pullrequestreview-6451491390 (`storeport/pull/749` 확인 · COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)

## blocker 확인
| 항목 | 결과 |
| --- | --- |
| 필수 이름이 사라짐 | 아님. ruleset 5개(`route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd`)가 새 워크플로에 모두 있음 |
| 파일 수 합이 모자람 | 아님. 55 + 55 = 110 = 디스크 110 · 겹침 0. 조각 2 로그도 계획한 55개와 같음(시험 815개 통과 · 실패 0) |
| 조각이 실패해도 초록 | 아님. 관문 입력 조합 160개에서 어긋남 0 |
| 맥 한 대일 때 느려짐 | 약 1.6분(3%) 늘어남. 준비를 두 번 해서 생김(조각 2 실측 95초). 마감이 조각마다 따로라 끊김은 줄어듦 → blocker 아님으로 판단 |
| 클라우드로 샘 | 아님. 조각은 맥 라벨만 쓰고, 줄 세기는 실행 단위 그대로 |

## nit (머지 안 막음)
1. main 실행을 손으로 취소하면 `heavy-mac-pos` 가 "취소" 대신 "실패"로 남아, main 주기 확인이 그 커밋을 다시 띄우지 않는다.
2. `runner-watch.yml` 이 가벼운 러너를 기다리는 관문도 세어 "멈춤" 오경보가 잠깐 날 수 있다. `startswith("heavy-mac-pos-shard")` 로 좁히면 된다.
3. 맥 한 대일 때 1~2분 늘 수 있다는 말을 PR 본문에 적으면 좋다.

## 미검증
- 조각 1 의 결과, 관문 `heavy-mac-pos` 가 실제 실행에서 초록으로 뜨는 것(실행 50938759488 진행 중).
- iMac 과 맥북이 동시에 도는 모습. 이번 실행은 iMac 이 main 검사 중이라 맥북이 두 조각을 차례로 맡았다. "약 31분"은 아직 예상값이다.
- `actionlint` 는 로컬에 없어 CI 초록으로만 확인.

## 실제로 친 명령
- `gh pr view/checks/diff 749 -R CuriocityDevAi/storeport` · `gh api .../rules/branches/main` · 실행 50938759488 · 50926030671 · 50905798343 · 50937341652 의 잡 조회
- `bash .github/scripts/heavy-split.test.sh` → 종료 0 · 56/56
- `bash .github/scripts/route-heavy.test.sh` → 종료 0 · 120/120
- `bash .github/scripts/light-fallback.test.sh` → 종료 0 · 36/36
- `bash .github/scripts/ci-summary.test.sh` → 종료 0 · 14/14
- `POS_SHARD=1/2` · `2/2` `test-integration-pos.sh --list` → 55 · 55 · 겹침 0
- `cloud-gate.sh` 입력 조합 160개 → 어긋남 0
- 시험 합계: 226 통과 · 실패 0

코드 수정 · PR 가지 push · 새 CI 실행 0. 진짜 AI · 결제 · 메시지 호출 0 (바뀐 파일은 CI 설정 · 스크립트 · 문서뿐).

- Kyu 확인 항목: CI
- `m0/M0-1219-DC-report.md` 는 리뷰 때 relay 에 아직 없어 못 읽음. PR 본문과 로그로 대신함.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
