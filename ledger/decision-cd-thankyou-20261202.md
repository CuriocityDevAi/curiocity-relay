# 결정 — 손님 화면 결제 후 흐름 (Kyu 2026-12-02 16:31 WIB)

이 문서가 decision-kyu-cd-handover-phone-20261130-1718 R-E 의 "감사합니다 유지 · Welcome 전환 금지"를 **대체**한다. decision-cd-occupancy-20261129 규칙 1~8 은 유지하되 "끝남" 정의만 바뀐다.

## Kyu 원문 (16:31)
"결제후 Points earned 화면은 5초뒤 이름과 포인트를 가리고 "감사합니다" 를 보여주는건 OK. 그런데, 계속 감사합니다를 보여주면 안되고 감사합니다 화면은 5초정도만 보여주면 되. > 그리고 첫화면 Welcome 으로 넘어가야해. 이 과정에서 POS 에서 hand over 를 눌러도 감사합니다 화면까지는 다 보여줬으면 좋겠어. 그런데 hand over 을 누른다음에 다음 손님 장바구니를 열어서 물건을 추가하게 되면, (즉, 고객화면에 기존고객이 남아있는데 신규 고객이 물건을 결제할려고 줄 선경우잖아) 그때는, 기존 고객 화면에서 Points earned 이후, 감사합니다 (5초) 까지 나오고 나서야 손님 2번에서 payment 를 진행한다고 내가 과거에 말한적이 있어. 그때는 thank you 화면이 없었기때문에, point earned 화면까지만 말했었는데, 그때와 지금의 달라짐은 thank you 화면뿐이야."

## 최종 흐름 (손님 1)
번호 입력(시간 제한 없음) → Points earned 5초 → 감사합니다 5초(이름·포인트 가림) → Welcome (다음 카트에 상품이 있으면 Welcome 대신 그 카트 화면)

## 바뀐 정의
- 진행 중 = 번호 입력 중 · Points earned 5초 · **감사합니다 5초**
- 끝남 = **감사합니다 5초 경과** (기존: Points earned 5초 경과) · Skip 경로는 아래 미정

## 규칙 (11-29 점유 규칙에 적용)
1. Hand over: POS 는 Sell 로 · 손님 화면은 감사합니다 5초까지 다 보여준 뒤 Welcome(또는 다음 카트).
2. 다음 손님 카트(#2)에 상품을 담으면: 담기·Checkout 허용 · **Payment 만 잠금** · 손님 1 이 감사합니다 5초까지 끝나면 손님 화면이 #2 카트로 바뀌고 Payment 풀림.
3. 초기화 아이콘: 상태와 무관하게 즉시(캐셔 강제) — 유지.
4. 번호 입력 중 자동 시간 초과 없음 — 유지.

## 미정 (Kyu 답 대기)
- Skip 경로: 현재(11-29 B) = Skipped 5초 → 영수증+다시 입력 화면(계속 남음). 새 흐름에 맞춰 Skipped 5초 → 감사합니다 5초 → Welcome 으로 할지.

## 상태
문서화: 이 파일 · 명세(specs/screens/customer-display.md · specs/flows/pos-cd-sync.yaml) 갱신 = 미완 · 구현(storeport deriveCdOccupancy · 손님 화면 앱 · POS Payment 잠금 해제 시점) = 미착수 · 설계심 확인 = 시간 경과 칸(v2 ③) 라운드 뒤 · 실기 = 미실시
