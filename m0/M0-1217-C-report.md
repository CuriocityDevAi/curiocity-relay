M0-1217-C · #316 CHANGES (blocker 1 · nit 5 · 본 head e3ec61198b51e1e0991758293d59d5306584c5bc) · #314 APPROVE (blocker 0 · nit 3 · 본 head 05a66c780eb7ae0a1891795bdedd4eec5c2b176f)

쉬운 말 결론
1. 원장 자동 닫기 장치(#316)는 열린 PR · 시작만 한 일감 · 다른 리포 같은 번호 · 없는 파일 · manual 을 하나도 잘못 닫지 않았다. 다만 "다음 단계(then)"에 끝 조건을 빠뜨린 항목은 다음 회차에 단계 하나를 통째로 지운다 — 오케가 main 에 바로 올리는 원장에는 검사기가 막지 못하므로 고쳐야 한다(blocker 1).
2. 설계심 [버리기](#314)는 고쳐졌다 — 고치기 전 main 코드에서 시험 빨강, PR 과 PR+main 합본에서 초록, 보낸 말풍선은 채널에 그대로 남는다.
3. 오케가 머지 전에 할 일: #316 은 blocker 고침 + main 의 지금 plan.json(Kyu 할 일 7 · 보유 23, id · 끝 조건 없음)에 이행 다시 돌리기(충돌 있음). #314 는 Kyu 실기 눈 확인만.

## 리뷰 주소 (리포 · 번호 두 번 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/316#pullrequestreview-6380605961 (COMMENTED · 첫 줄 "판정: CHANGES" · 같은 계정이라 REQUEST_CHANGES 거절됨)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/314#pullrequestreview-6381088053 (COMMENTED · 첫 줄 "판정: APPROVE" · APPROVE 거절됨)

## #316 원장 자동 동기화
### 1번 표 — 가짜 bare(relay · 채널 · gh 흉내)에 runOnce 직접 실행
| 항목 | 조건 | 사실 | 결과 |
|---|---|---|---|
| pr:relay#316 | OPEN | 남음 ✅ |
| pr:storeport#200 | MERGED | 닫힘 ✅ |
| pr:fork#200 (다른 리포 같은 번호) | OPEN | 남음 ✅ |
| pr:storeport#201 | CLOSED | 남음 ✅ |
| pr:storeport#999 | gh exit 1 | 남음 ✅ |
| manual / 머지+manual / 머지+모르는 조건 | — | 남음 ✅ |
| channel path-approved-after (승인이 이전) | — | 남음 ✅ |
| channel path-approved-after (승인이 이후) | — | 닫힘 ✅ |
| channel proposal-picked (proposal: 커밋만) | — | 남음 ✅ |
| claim started 만 / 파일 없음 | — | 남음 ✅ (done 넣은 뒤 닫힘) |
| claim done | — | 닫힘 ✅ |
| file-exists 없는 파일 / ../ 탈출 | — | 남음 ✅ |
| file-exists 있는 파일 | — | 닫힘 ✅ |
| held ref→열린 K / 닫힌 K | — | 남음 / 같이 닫힘 ✅ |
| held then 정상 | claim done | 다음 단계 · 다음 회차 유지 ✅ |
| **held then 에 resolves_when 없음** | claim done | **1회차 다음 단계 → 2회차 바로 닫힘 ❌ (blocker)** |
| claim state:started + status:done | — | 닫힘 △ (nit · 실제 claims 2676 중 status 키 1개) |

### 2번 원장 보존
- 이행 전(ea5166f) → PR: kyu_todo 5→5 · held 22→21. 빠진 1건(맥북프로 · Air 설치 줄, wait_kind=kyu)은 K-1217-05 로 합침(PR 본문과 일치). 그 외 제목 유실 0.
- 스키마 8키 유지 + health 추가. JSON 왕복 바이트 동일(base/PR/main).
- plan.json 읽는 곳: scripts/tower.mjs · scripts/plan-drift.mjs · scripts/watch/{plan,plan-drift-core,held-conditions,kyu-todo,plan-freshness,origin,archive}.mjs · tower-*/plan-drift 시험. 시험 PR 291/292 · main 291/292(같은 기존 실패 1: changes.kind=land). 이 PR 탓 새 실패 0. 단 sync 가 쓰는 kind=close 가 CHANGE_KINDS 에 없어 닫을 때마다 validatePlan 오류 +1(nit).

### 3번 멱등 · 경합 · 끄기
- 같은 입력 2회 → no-change · 커밋 0 ✅
- push 앞질러짐(오케가 사이에 H-1217-99 추가 push) → tries 2 · 오케 항목 보존 ✅
- OFF 파일 → off · main sha 불변 ✅. 재부팅 뒤 · --remove 는 코드 읽기로만 확인 — 실제 launchd **미검증**(설치 금지).
- nit: 새 claim done 마다 health.stale_min 이 바뀌어 "닫은 것 없음" 커밋 발생(claim 2개 → 커밋 2개 실측).

### 4번 지금 main(810a8d1) plan.json 에 ledger-check — 오류 61 (머지 전 오케가 정리)
- kyu_todo 7개 전부 id · resolves_when 없음 (14): 카드 결제 은행 칸 시안 고르기 · 설계심 합본 보내기 · POS That's me · 주문 번호 일치 · Admin #7 표기 · 포인트 320 · 맥북프로 hub live m1
- held 23개 전부 id · resolves_when 없음 (46)
- held[17] "맥북프로 · Air 에서 설치 줄…" wait_kind=kyu 가 held 에 따로 (1)
- ledger/plan.json merge-tree 충돌 → blocker 아님 · "머지 전 main 맞추기 + 이행 다시 돌리기 필요"

### 5번 시험
- `node --test scripts/__tests__/ledger-check.test.mjs scripts/__tests__/ledger-sync.test.mjs` → exit 0 · 23/23 (리포트 주장 일치)
- `node scripts/ledger-check.mjs --mode pr` (PR plan) → exit 0 · 오류 0 · 경고 0
- CI: ledger-check · charter · sim-unit · dup-gate SUCCESS

## #314 설계심 [버리기]
- 6번: proposal-reset 시험 — main(f5345ff · #305 포함) 코드 + PR 시험 = exit 1 빨강(reset-path disabled · end-fail=default) · PR head = exit 0 1 passed · PR+main 합본(5dd60e8 · merge-tree 충돌 없음 · 3e1ef05 포함) = exit 0 1 passed. 시험 안에서 채널 말풍선 1개 유지 확인.
- 7번: 걸은 길 + 일반 틀림 말풍선 → 통과 막힘 유지 · 단계0·말풍선0 → 버리기 무동작 유지 · 시안 아닌/섞인 말풍선 → 실패 판정 유지(코드 읽기). 승인 때 시안 말풍선은 도구 말풍선과 함께 보냄(app.js:1153).
- 시험 합계(합본): sim test:unit exit 0 "문제 0건 · 323" · sim-flow 103 passed · sim-flow2-fail-case 12 passed · proposal-reset 1 passed. 나머지 sim-flow2 9묶음 **미검증**(시간 상한으로 중단).
- CI: charter · sim-unit · dup-gate SUCCESS
- 아이패드 눈 확인 **미검증**.

## 실제로 친 명령 (요약)
- gh pr view 316/314 (head 확인 · 위 sha 와 일치)
- node --test ledger-*.test.mjs → exit 0 · 23 pass
- node scripts/ledger-check.mjs --mode pr (PR) → exit 0 · (main plan) → exit 1 · 오류 61
- node scratchpad/e2e/run.mjs · race.mjs · noise.mjs (가짜 bare · 위 표)
- node --test tower-*.test.mjs plan-drift.test.mjs → PR 291/292 · main 291/292
- npx playwright test -c scripts/__tests__/sim-flow2-proposal-reset → main exit 1 · PR exit 0 · 합본 exit 0
- cd sim && npm run test:unit (합본) → exit 0
- playwright sim-flow / sim-flow2-fail-case (합본) → exit 0 · 103 / 12 passed
- 시험은 전부 own-stack(새 DB · 빈 시험 채널). 실제 relay main · 실제 채널 · 8094/8095 · launchd 무접촉.
- 참고: 끝날 때 포트 8092 에 own-stack medusa(storeport-sim-wts/p8092-…, 04:26 시작) 하나가 떠 있음 — 이 리뷰의 시험이 남긴 것인지 확정 못 해 끄지 않음.

## 이연 순증감
- 새로 미룸 1(#314 sim-flow2 9묶음 미검증) − 끝낸 미룸 0 = +1
