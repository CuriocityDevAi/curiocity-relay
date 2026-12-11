M0-1211-A · A5 위반 36→30 (0 미달) · 경로 테스트 9/9 · #222 push 8cc372e43

## 결과
- **A5 0 은 달성하지 못함.** 면제 플래그를 삭제했고, #222 가 추가한 6건은 `sim/tests/meros-pos-cd/` 로 옮겨 없앰. 남은 30건은 main 에 원래 있던 파일이며 항목별 사유표를 PR 본문에 넣음. A1 위반 0. 검사기 규칙은 변경 없음.
- 모르는 경로: `/products` · `/no-such-screen` → `알 수 없는 화면 (/경로)` · `/` → 초기 화면 · `/orders/abc` → 주문 상세
- origin/main 병합 · PR #222 본문 갱신 · 머지 안 함 · main push 안 함

## 오케가 정할 것
- **남은 30건 처리**: 별도 티켓 발부 권장. 이번 지시의 수정 범위 밖이고, 앱 코드를 둘 위치를 정한 뒤 `sim-boot-storeport.sh` 등 참조 경로도 바꿔야 함. 폐기 후보(옛 build 스크립트 · 보관 제안 코드)를 먼저 지우면 줄어듦. 0 이 머지 조건이면 #222 는 아직 머지 불가.

## 실행 로그 (커밋 8cc372e43 내용 기준)
```
sim-charter-check: A4 0 · A5 30 · A1 0 · B2 0 · B1 0
vitest@3 screen-name.test.js: 103 passed (103)   (경로·경계 9건 포함)
node --test action-map-schema + schema-dup: pass 17 · fail 0
playwright vlite-m0-1207-s (SIM_CHANNEL=off, 8197): 3 passed
GitHub CI: charter pass · dup-gate pass · MERGEABLE
```
- vitest · playwright 는 임시 폴더에 설치해 실행.
- **미검증**: 실제 POS 를 부팅한 타임라인 (e2e 는 셸에 step 을 주입하는 방식). 첫 화면 주소가 `/pos/` 로 기록되면 `알 수 없는 화면 (/pos/)` 로 보일 수 있음.
- 미실행: model 테스트 · 기존 shell e2e (해당 파일 변경 없음).
- sim-fake-server-check.sh 69행에 `integer expression expected` 오류가 출력됨 (기존 버그 · 범위 밖이라 안 고침).

## 판단해서 처리한 것
- 러너 지시의 "push 는 HEAD:main 만" 과 티켓의 "main push 금지 · #222 head 에 커밋" 이 충돌 → 티켓대로 `HEAD:fix/sim-screen-names-2` 에 push (새 브랜치 없음).
- 경로 원문 표시로 M0-1207-O R075 의 "ID 부분 줄임" 은 모르는 경로에 더는 적용되지 않음.
- `/checkout/새경로` 처럼 아는 화면의 하위 경로는 기존대로 상위 화면 이름.
- 테스트가 로직 사본을 검사하던 것을 renderer.js 의 실제 함수를 검사하도록 바꿈.

## 이연 순증감
+2 · 해소 0 : (1) A5 잔여 30건 (2) 실제 POS 부팅 타임라인 확인
