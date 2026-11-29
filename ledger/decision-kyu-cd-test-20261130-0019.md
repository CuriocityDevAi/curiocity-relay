# Kyu 00:19 — 🔴 번호 이어쓰기가 안 됨 (재지적) + ruleset 동작 확인

## 1. 이어쓰기 미동작 (B10)
Kyu 원문(00:19): "아참 위 시나리오대로 하다보니까, 고객이 입력하다가 만 전화번호가 다시 re-entry 나 ask again , 혹은 고객이 직접 누르는 enter phone number 등의 절차를 거쳐서 다시 핸드폰 입력화면을 받으면 거기에는 본인이 입력했었던 전화번호가없고, 그냥 입력된 번호가 없는 상태로 다시 떴음을 확인했었어. 그것을 내가 언급을 못했네."

- 최초 요구: decision-kyu-basic-flow-20261129-1441.md "새 요구 — 번호 입력 이어쓰기" (같은 주문 안에서만 · 다음 손님으로 넘어가거나 초기화 아이콘이면 지움).
- storeport#497(M0-1129-H P2)가 "이어쓰기" 를 포함해 머지·배포됐다고 보고됐으나 운영 76ad49c9 에서 Kyu 실기로 **미동작** 확인 → 🔴 (두 번째 언급).
- 대상 경로 3가지 모두: 캐셔 Re-enter · 캐셔 Ask again · 손님이 직접 "Enter phone number".
- 상태: 문서화 O / 구현 X(보고와 실제 불일치) / 실기 X · 소유 M0 — M0-1130-A 답 뒤 다음 발부에 무조건 포함.

## 2. storeport ruleset `main-ci-green` 동작 확인 (오케 · 00:17~00:24)
- 통과 쪽: storeport#500 (필수 5개 초록) 머지 성공 → main e749aac.
- 차단 쪽: storeport#505 (확인용 문서 PR)을 검사 완료 전에 머지 시도 → **405 "Repository rule violations found · 5 of 5 required status checks are expected"** 로 거절. 오케 머지도 예외 없이 막힘 확인.
- 남은 확인: 문서만 바꾼 PR 에서 필수 5개가 실제로 보고되는지(#505 로 관찰 중).
