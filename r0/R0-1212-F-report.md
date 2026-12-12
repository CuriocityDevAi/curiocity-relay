R0-1212-F · PR #252 · APPROVE · 차단 0

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/252#issuecomment-7640883158
대상: PR head 27f84a647 (M3-1212-B). 코드 수정 없음 · 커밋/푸시 없음 · 머지 없음.

## 환경 (상시 서버 미접촉)
설계심 8197 · storeport 8097 · 채널 = 로컬 bare repo(SIM_CHANNEL_REPO/DIR, TEST=1). 비교용 main 은 8198. 끝나고 전부 종료·worktree 삭제. 상시 8094/8095 는 그대로 가동 중 확인.
(8095 하드코딩된 기존 셸 spec 은 임시 복사본에서 포트만 바꿔 실행 후 삭제 — 상시 서버 POST 방지)

## 요구 항목
- 상품 클릭 1 → 단계 1 ("Add product · Americano") ✅
- Shift+클릭 · Shift+드래그 → 단계 0 · 앱 이벤트 0 · 장바구니/상세시트 안 열림 ✅ (probe: cart-items=0, add-to-cart 시트=0)
- 말풍선 달기·보내기·기기 크기·화면 전체·경로 초기화 → 단계 0 ✅ · 프레임 top 294 불변 ✅
- /cd · /pos → 슬래시 리다이렉트 ✅
- PR 테스트 scripts/__tests__/sim-timeline: 11 passed

## 회귀 (실제 POS 흐름, 직접 구동)
Americano·Croissant 담기 → Checkout → Ask phone → 손님 키패드 11자리+OK → 현금 → 손님 Continue·Yes → Process payment → 손님 "Points earned!" = 22단계, 전부 의미 있는 이름, 빈 단계 0.
- 단계 목록: 1 Add product·Americano / 2 Add to cart / 3 Add product·Croissant / 4 Add to cart / 5 Checkout / 6 Ask phone / 7~17 키 / 18 OK / 19 Cash / 20 Continue / 21 Yes, that's me / 22 Process payment
- R074 화면 단위 박스 정상 · R083 번호 묶음 "7~17 Enter phone number (11자리)" 정상
- 말풍선: Shift+클릭 대상(testid·rect·text) → 셸 샷 /sim/shots/1 → 보내기 → 채널 bubbles/_test 저장 확인. 채널 JSON screenshot:null 은 main 과 동일(PR 이 안 건드린 경로).
- 승인: 채널에 "path: approved" · "expected" 커밋 생성.

## 테스트 전체
- 셸 e2e(__tests__/shell): PR 11 passed / 17 failed, main 11 / 17 — 실패 집합 동일(기존, PR 무관)
- node --test sim 전체: PR 91/102 · main 91/102 동일
- charter/naming/schema/model 체크: 위반 0 (adapter-check 는 archive 경로 나열만)

## 차단: 없음

## 비차단 메모
1. 타임라인 레인 80px 고정 + 최신 단계 자동 스크롤 → POS 레인 박스 머리글(화면 이름)·첫 줄이 위로 잘려 보임 (renderer.js restoreTimelineScroll / index.html .tl-lane). 스크롤하면 보임.
2. (코드 읽기만, 미실행) bridge.js onGestureEvent: 앱 버튼 포커스 상태 Shift+Enter/Space 의 isTrusted click+shiftKey 는 설계심 선택으로 흡수. 이전 동작과 같은 계열, 회귀 아님.

재현 스크립트·스샷은 세션 scratchpad(휘발)에만 있음.
