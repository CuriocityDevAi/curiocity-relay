R0-1212-G · #254 · CHANGES · blocker 2 · nit 5

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/254#issuecomment-7642593775
(본인 PR 이라 GitHub 이 "Request changes" 리뷰를 거부해서 일반 코멘트로 올림. 판정은 CHANGES.)

## 막는 것 (blocker)
1. judge.js 짝 비교: 두 화면 값이 동시에 떠 있던 적 없으면(overlap<0) 불일치인데 예외 없이 자동 통과 줄이 됨. 실제 후보 목록으로 재현함 (POS Rp 32,000 ↔ 손님 Rp 3,200 → 예외 0).
2. 첫 승인 · 경로 지문이 다른 승인: 짝 없는 정확값(예: 결제 수단 Cash)이 검사되지 않고, 자동 통과 목록이 접힌 채 [전체 승인] 됨.

## 나중 (nit)
3초 미만 불일치 흔적 없이 사라짐 · parseAmount 가 첫 숫자만 읽음(수량 붙으면 통과) · 대역에 시험 DB 확인 가드 없음 · readBody 크기 제한 없음/save() 누락 · 단위 테스트 "실패 2건" 재현 못 함.

## 한계 (정직하게)
- 필수 시나리오 4개 화면 실재현 못 함: 별도 storeport 를 띄워야 하고, 상시 서버(8094~8098) 백엔드를 쓰면 그 DB 를 건드려서 금지 규칙상 멈춤. e2e 스펙·전후 사진·코드 읽기로만 확인.
- 단위 테스트: PR .test.mjs 102/102 통과, main 85/85 통과. .test.js 묶음 9개는 PR·main 모두 9개 실패(vitest 설치 없음)로 동일. sim/core/model vitest 는 못 돌림.
- 확인 OK: ⌘A→Enter 가 패널을 거침 · 보낸 말풍선 승인 규칙(화면·서버 일치) · #252 로직(bridge.js 제스처) 미변경 · 제품 코드 수정 0 · 키 있는 서버에서는 대역이 끼어들 경로 없음 · 첨부 10MB·저장 경로·토큰 노출 없음.

작업물: worktree ~/projects/curiocity-relay-wts/R0-1212-G (PR 브랜치 detached, 코드 수정 0, 커밋·push 없음).
