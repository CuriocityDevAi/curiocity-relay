R0-1215-A · relay #307 · APPROVE · blocker 0 · nit 3

- 클라우드 칸이 "오늘 쓴 건수/한도(8)"로 바뀌었고 넘었을 때만 빨강이 된다. 머지해도 된다.
- 한도를 못 읽어도(403 · 망 끊김 · 형식 바뀜) 화면 수집이 죽거나 다른 GitHub 값을 잃지 않는다.
- 웹(iMac)은 같은 collectData 를 쓰므로 서버 재시작 시 반영되고, 옛 데이터 · limit null 에도 안전하다.

## 상세
- 리뷰한 head: 8d8a577b305e1c9c4ef79165c56bfdcdd23bdc4c (main 791149d8f 기준)
- 판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/307#issuecomment-7730737338
- 명령 · 결과
  - `gh pr view 307 --json files` → 5개 파일만 (REQ1 OK)
  - 가짜 gh(PATH 앞) + 임시 HOME 으로 `collectData()` 4모드(ok/403/net/fmt) + 옛 캐시 있는 403/net → 전부 정상 반환 · limit 8(live) / null(unknown) / 8(last) · 캐시 미덮어씀 (REQ2 OK)
  - 코드 확인: server.mjs 가 tower.mjs collectData import · ui.js 는 realCount 만 사용 (REQ3 OK)
  - storeport route-heavy.sh 와 대조 → isQuotaJob 규칙 동일 · extra 합산 (REQ4 OK)
  - `node --test w112 w113` → 28/28 pass, fail 0
  - 전체 `node --test scripts/test/*.test.mjs` (main 과 PR 각각, 임시 HOME): main tests 892 pass 871 fail 21 / PR tests 897 pass 877 fail 20 · 새 실패 0 · main 에만 실패 `W10-no-duplicate` 1건(PR 이 고침). 리포트 주장 "기존 실패 11"과 숫자가 다르다(이 환경 21) — 동일 집합이라 환경 차이로 판단.
  - 문구 grep → 코드에 "넘김 폐지"·"zero-cloud"·"지출 한도" 없음 (REQ6 OK)
- nit: ① checkRateLimit 가 Promise.all 로 묶여 조회 사이클이 최대 10초 늘 수 있음 ② storeport 는 PARTNER_REPO · 예약만 된 슬롯도 세므로 tower 숫자가 더 적을 수 있음 ③ 기존 실패 수 환경 차이
- 미검증: 실제 GitHub 403 응답(가짜 gh 로 대체) · iMac 실기 반영
- 이연 순증감: 0 (새 이연 없음 · nit 3건은 PR 코멘트에만 기록)
- 선택지 · 채택 · 이유: 한도 읽기 실패 재현 — 실제 403 유도 / 가짜 gh / 코드만 읽기 → 가짜 gh 채택 · 러너 · 실제 한도 파일을 건드리지 않고 재현 가능.
