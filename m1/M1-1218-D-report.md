M1-1218-D · 착지 · relay PR #359 · ciLogLeak 실측 true→false · 멈춤 의심 재현 됨 · 시험 400/406 (실패 6은 main 과 동일) · head 99a0a7838

- 감시판의 "오늘 CI 기록이 빠짐" 거짓 경고를 껐습니다. relay 검사 시각은 이제 판정에 안 넣습니다.
- relay 때문에 가려지던 "CI 멈춤 의심" 경고가 다시 뜹니다.
- PR 머지 전이라 iMac 화면은 아직 그대로입니다. "착지" = PR 발의까지이며 머지는 하지 않았습니다.

## 바꾼 것
- scripts/tower.mjs: ciRecordedOnly() 추가, 두 판정에 적용, 1.58 + 버전 이력
- scripts/lib/ci-health.mjs: DEFAULT_REPOS 에 export 만 추가(동작 변화 없음)
- scripts/test/ci-watch-w158.test.mjs: 새 시험 5개

## 명령 · 종료 코드 · 합계
- node scratchpad/repro.mjs (storeport 45분 전 · relay 1분 전 · 대기 1): 고치기 전 stall alerts [] → 고친 뒤 "CI 멈춤 의심 (마지막 완료 45분 전)"
- node --test scripts/__tests__/tower-computed.test.mjs scripts/test/ci-watch-*.test.mjs
  - 가지: exit 1 · tests 406 · pass 400 · fail 6
  - origin/main(임시 워크트리, 확인 뒤 삭제): exit 1 · tests 401 · pass 395 · fail 6
  - 양쪽 같은 실패 목록: ci-watch-m2-1129-k.test.mjs(파일) · T-K1 · T-N1 · T-N2 · T-Q1 · T-W6
- 망가뜨리기(커밋 안 함, 원복 cmp 확인): node --test scripts/test/ci-watch-w158.test.mjs
  - 저장소 거르기 끔: 5개 중 3 빨강
  - 빠짐 판정 끔: 5개 중 3 빨강
- git push -u origin M1-1218-D · gh pr create → https://github.com/CuriocityDevAi/curiocity-relay/pull/359

## 선택 · 알아둘 것
- 첫 구현에서 옛 시험 1건("러너가 도는 중이면…")이 빨강: 가짜 줄에 repo 칸이 없음. 옛 시험은 두고 "다른 저장소라고 적힌 줄만 뺀다"로 좁혔습니다.
- 저장소 상태 조회가 실패해 repos_scanned 에서 빠지면 그 회차는 그 저장소를 비교하지 않습니다.
- 04:41Z 값은 지시서에 적힌 값을 시험에 넣은 것이고, GitHub 에서 다시 재지는 않았습니다(미검증).
- iMac ci-watch-web 에 새 버전 반영: 머지 뒤라 미검증.
- 이연 순증감: 0
