M0-1212-B · 실제 사진 4/4 · 라이선스 CC0 1.0 (Wikimedia Commons) · 합계 243 KB (25~81KB/장) · 테스트 9/9 (node:test 8 + Playwright 1) · PR #248

## 한 일
- 카페 상품 4종(Americano · Croissant · Club Sandwich · Air Mineral) 이름·가격(Rp 25,000/32,000/45,000/15,000 · R030 충족) 그대로, M0-1212-A 의 단색 SVG 를 실제 사진 JPEG 로 교체.
- 사진 4장: `sim/apps/meros-pos-cd/seed/img/{croissant,club-sandwich,air-mineral,americano}.jpg` · 정사각 600px · 리포 안 파일(외부 링크 없음).
- 출처: `seed/img/SOURCES.md` — 장마다 원본 URL · 작가(Daderot ×2 · Jiafei Slay Queen · Jubair1985) · CC0 1.0. 얼굴·상표 로고 없음 확인
  (첫 후보 Americano 사진은 Nespresso 봉지 로고가 보여 폐기하고 다른 사진으로 교체).
- `idr-seed.ts`: jpg data URI 를 `thumbnail` + `images[0]` 에 주입 → POS Sell 타일 · 상품 상세 시트 둘 다 새 사진.
  손님 화면은 이번 seed 의 같은 상품 이미지 필드를 쓰므로 별도 수정 없음(손님 화면에서 상품 사진 노출 지점은 따로 확인하지 않음).

## 중간에 만난 문제 (해결)
- 실사진 data URI 는 `image.url` btree 인덱스 한도(~2.7KB)를 넘어 seed 가 실패(`insert into "image"` 에러). SVG 는 작아서 통과했던 것.
- 해결: seed 가 fallback_seed(깨끗한 시험 DB)에서만 url 인덱스를 제거한 뒤 상품 생성. devdb_copy(MBP 개발 DB 복사)는 seed 를 안 타므로 동작 무변경.

## 테스트 · 실행 로그
- node:test `scripts/__tests__/sim-seed-images.test.mjs` 8/8: 4종 파일 존재 · ≤120KB · JPEG 매직바이트 · 정사각 500~700 · SOURCES.md 4건 · svg 잔재 0 · 인덱스 제거가 상품 생성보다 앞 · 이름 유지.
- 실제 기동(포트 8093 BE + 8089 설계심, `sim-try.sh M0-1212-B`): seed 성공 로그 "상품 4종 생성 완료 (Rp 25,000 / 32,000 / 45,000 / 15,000)".
- Playwright 1/1: Sell 이미지 4개 naturalWidth = 600 (단색 SVG 가 아님을 `>=400` 으로 확인).
- 기동 시 `cloudflared 없음` 경고는 QRIS 완료 알림 한정으로 이번 건과 무관.

## 스샷
- 후(Sell 타일 4장): /Users/kyu.lee/.hub-runner/reports/m0/M0-1212-B/after-sell.png
- 후(Croissant 상세 시트): /Users/kyu.lee/.hub-runner/reports/m0/M0-1212-B/after-detail.png
- 전: 별도 캡처 안 함(시간 상한) — 전 상태 = M0-1212-A 의 단색 원+글자 SVG (A 리포트 기술). 필요하면 후속으로 main 기동 스샷 추가.

## 범위 · 금지 준수
- 수정: seed/img/* · idr-seed.ts · scripts/__tests__/sim-seed-images.test.mjs · seed-images e2e spec · SOURCES.md(신규) 만.
- sim 타임라인/셸 · sim-always-on · hub-runner · watch · Air 상시 8094~8098 · iMac 접촉 없음. 검증 포트 8089/8093 사용 후 종료 확인. main push 없음 · PR 머지 안 함.
- 참고: `sim-try.sh` 가 `~/projects/sim-try` 워크트리를 신규 생성함(스크립트 정상 동작).
- 임시 node_modules 심링크(pos-m1 의 playwright) 는 제거함.

## 한계 · Kyu 확인
- 머지 후 Air 교체(시험 DB 재생성) 뒤 POS Sell 화면 사진 4장 + 상품 상세 시트 확인(PR 본문 항목).
- Air Mineral 사진은 세로 병 사진을 정사각으로 잘라 병 하단이 살짝 잘림. 더 나은 컷이 필요하면 교체 가능.
- 상품당 이미지 필드 2곳(thumbnail · images[0])에 같은 data URI 를 넣어 products 목록 응답이 약 0.5MB. 시험 DB 한정이라 허용.

## 이연 순증감
순증 0 · 순감 0 (신규 이연 없음).
