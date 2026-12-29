R0-1219-KX · storeport #991 APPROVE · blocker 0 nit 1 · 본 head d8b578e157e4ae82816123710c69cb0222148d7b

## 쉬운 말 결론
1. 정말 되나: 됩니다. 시험용 상품 서버가 "지금 QR 을 띄운 장바구니" 를 최근 것부터 알려 줍니다. 이 PR 은 목록을 읽게만 하고, 결제를 넘기지는 않습니다.
2. 안전한가: 안전합니다. 운영 설정으로 띄운 서버에서는 그 주소가 404 였고, 진짜 결제 알림의 길(서명 · 금액 확인)은 한 줄도 안 바뀌었습니다.
3. 머지해도 되나: 됩니다. 누르는 화면은 relay #444 에 있고, 그쪽은 여기서 판정하지 않았습니다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/991#pullrequestreview-6538167600 (올린 뒤 `storeport/pull/991` 확인 · 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`)
- 올리기 직전 head 다시 확인: 그대로.
- 자세한 것은 storeport PR 에만 적었다.

## 직접 해 본 것
- 운영 설정(`NODE_ENV=production`) · 가짜 안 끼움: 시험용 주소 GET · POST 모두 404, health 200.
- 틀린 서명 401 · 금액이 다른 알림 400(미완료 그대로) · 맞는 금액 200.
- 이미 끝난 결제에 같은 알림: 같은 주문 그대로. 남의 장바구니: 그대로.
- 합계: 확인 21개 중 21개 통과 · 종료 코드 0 · 막아 둔 바깥 연결 기록 0줄(진짜 AI · 결제 · 메시지 0).

## 실제로 친 명령
- `gh pr view 991 -R CuriocityDevAi/storeport` · `gh pr diff 991` → 0
- `git diff --quiet origin/main d8b578e1 -- apps/commerce-core packages` → 0 (서버 코드 차이 없음)
- `bash run.sh` (임시 폴더의 내 스크립트: main 9f1c1b0 빌드 복제 + 이 PR 의 가짜 파일 · 새 DB · 빈 포트 둘) → 첫 번은 복제에 의존성 폴더 연결이 빠져 1, 연결한 뒤 0
- `gh pr checks 991` → 이 head 의 CI 초록(heavy-cloud 둘은 건너뜀) · Wing 걷기 member-walk 2 · delivery 6 통과
- 내가 띄운 서버 · DB · 복제본은 지웠다. 켜져 있던 시험 Wing 은 안 건드렸다(상품 서버 시작 시각 05:09 그대로 · 200).

## nit
- PR 본문은 `qris.spec.ts` 의 나머지 시험을 CI 가 돌리는 것처럼 읽히지만, CI 는 그 파일을 안 돌린다. 문구만 고치면 된다.

## 미검증
- `qris.spec.ts` 브라우저 시험(Wing 빌드가 필요해 새로 안 걸었다) · 타입 검사와 lint 다시 돌리기(작성자 기록만 읽음) · 진짜 결제사 열쇠 · relay #444 의 화면.

## Kyu 확인 항목
- Wing: #991 과 relay #444 가 다 들어간 뒤 시험 Wing 을 다시 켜고, QR 화면에서 "가짜 결제 넘기기" 주소를 열어 [돈 냈어요] 를 누르면 완료 화면으로 넘어가는지.

## 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
