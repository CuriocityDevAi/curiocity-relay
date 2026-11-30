제안 v1 · 추가 확인 필요 113경로 · 새 경로 79 · 테스트 15/15

# M0-1130-AB — Kyu 17:18·17:30·17:40 (R-A~R-E) 설계심 제안 P-1130-1718-v1

## 결과

- 브랜치: `M0-1130-AB` → `main` 직접 push (`41302b001`).
- 제안 파일: `sim/apps/meros-pos-cd/proposals/P-1130-1718-v1.json` (셸이 `/sim-config.json` 으로 읽음).
- 패치 ops: 47개 (setExpect 11 · setMeta 4 · addTransition 26 · removeTransition 2 · 표기 Ask Phone 통일 4).
- 영향 분석 버킷: 추가 확인 필요 113 · 폐기 79 · 그대로 8 (총 200 경로 · 새 totalBeforeLimit 97299 vs. 원본 58696).
- 첫 경로 후보: priority:1 = `53ca02d292` `handover_inprog` 경유 — fork#312 OrderChips.tsx:299-309 "#N · Hand over" 카트 칩 길 (Kyu 미실기).
- v2 는 만들지 않음. C1 은 Kyu 2026-11-30 17:40 "마지막 입력부터 30초" 확정 — 해석이 둘로 갈리는 지점 없음.

## R-A~R-E "무엇이 달라지나" (Kyu 설명용 한 줄씩)

- **R-A** — Hand over 눌러도 손님이 번호 입력 중이면 CD 초기화 안 됨. 번호 안 쓰고 가만 있으면 30초 뒤에 CD 가 자동 초기화 (매장 설정, 기본 30초).
- **R-B/C1** — 번호 쓰다가 마지막 키 누르고 30초 아무 입력 없으면 손님이 포기한 걸로 보고 자동 SKIP. (예전 "시작부터 20초 자동 타이머" 폐기 · Kyu 17:40 확정).
- **R-C** — 손님 화면이 Welcome 이 아닌 모든 때(물건 담는 중 · 결제 중 · 번호 입력 중 · 적립 완료 · 다른 카트 점유 중 전부) POS 상단에 [초기화] 아이콘이 떠서 캐셔가 눌러 손님 화면을 바로 비울 수 있음.
- **R-C2** — "Re-enter"(재입력) · "Ask again"(다시 묻기) 라고 적혀 있던 모든 POS 버튼·칩 라벨이 전부 **"Ask Phone"** 하나로 통일. 눌렀을 때 동작은 똑같되 이름만 바뀜.
- **R-D** — 결제가 이미 끝났는데 그제야 손님이 번호를 알려주면, 캐셔가 Order 상세에서 수기로 번호를 입력 → 손님 화면에 "이 번호 맞으세요" 확인 패널이 뜸 (추가 PAY-ORDER-MANUAL-CONF-01 칸).
- **R-E** — 포인트 적립("earned") 화면은 5초만 이름·포인트가 보이고 그 뒤로는 가려진 채 "감사합니다" 만 남음. CD 가 Welcome 으로 자동 전환되지 않음 — 다음 손님 카트가 와야 또는 캐셔가 초기화 아이콘을 눌러야 비워짐.

## 테스트

- `sim/apps/meros-pos-cd/model/__tests__/proposal-P-1130-1718-v1.test.js` — **15/15 초록** (vitest, singleFork, 81.81s).
- 코어 `sim/core/model/__tests__/proposal.test.js` — 5/5 초록 (같이 돌림, 93s).
- 기존 `sim/apps/meros-pos-cd/model/__tests__/machine.test.js` — 1/55 **pre-existing fail** (`설계서의 결정됨 칸이 최소 한 경로에 등장한다` · 누락 칸 = 이번 제안이 승인될 때 machine.js 에 추가될 7개 PAY-\*-01). machine.js 수정 금지 규칙으로 유지.

## 보존

- `machine.js` · `specs/**` · 제품 코드(`storeport/**`, `agilo-medusa-pos-fork/**`) 수정 없음.
- M0-1130-AA 셸 파일(`sim/core/shell/**`) 미변경.
- 러너 폴더 미변경 · worktree 는 `~/projects/curiocity-relay-wts/M0-1130-AB` 에만.

## 커밋 · Push

- SHA `41302b001` · `main` 직접 push 완료.
- 3 files · +37114 insertions.
- 메시지: `feat(sim/proposals): M0-1130-AB — Kyu R-A~R-E 설계심 제안 P-1130-1718-v1`.

## 참조

- `ledger/decision-kyu-cd-handover-phone-20261130-1718.md` (R-A~R-E · C1 확정 17:40).
- `ledger/decision-kyu-simulator-20261130-1357.md` ("승인 없는 설계서 변경으로 코딩 프롬프트 금지" · 기계 판정 준수).
- `specs/flows/pos-cd-sync.yaml` (R0-1130-X 반영본 · 승인 후 machine.js · yaml 반영 예정).
