M3-1222-B · storeport PR 없음(push 막힘) · head 62913dce (로컬 커밋) · Analytics 화면 · 진짜 서버로 걸음 O · CI 미실행

🔴 **막힌 것**: 화면은 다 만들었지만 GitHub 에 올리지 못했다. main 의 Wing 번역 시험(`messages.test.mjs` · ko-KR 열쇠 불일치)이 이미 빨강이라 push 전 검사가 막는다. 내 변경은 Wing 을 건드리지 않았다. 고치는 PR 은 storeport **#736**(23:33 WIB 현재 열림 · `heavy-mac-pos` 도는 중)이다. 검사 건너뛰기(`--no-verify`)는 금지라 쓰지 않았다. **푸는 사람 = #736 을 승인 · 머지하는 허브.**

**쉬운 말 결론**
1. Admin 왼쪽 메뉴에 Analytics 가 생기고, 누르면 이번 주 매출 · 결제수단 · 인기 상품이 한 화면에 나온다. 내 맥의 시험 서버에서 확인했다.
2. M3-1222-A 의 서버 코드(로컬 커밋 9c0c2b1b)와 붙여 진짜 숫자가 나오는 것도 봤다.
3. 아직 Kyu 가 볼 수는 없다. #736 머지 → 이 가지 push · PR → A 먼저 머지 → B 머지 순서가 남았다.

## 이어서 할 일 (#736 머지 뒤)
```
cd ~/projects/storeport-wts/M3-1222-B
git fetch origin && git rebase origin/main && pnpm run check:pr
git push -u origin M3-1222-B && git ls-remote origin M3-1222-B
```
그다음 맨 아래 "PR 본문"으로 PR 을 연다. 30분 안 중간 push 도 같은 까닭으로 못 했다(23:18 쯤 시도 · 거절).

## 내기 전에 — 해 본 것
브라우저 시험은 빌드한 진짜 Admin(포트 9417 · 내 시험 DB)에서 돌렸다. 숫자는 "진짜 서버" 항목만 진짜이고 나머지는 약속 모양의 가짜 응답이다.

| 항목 | 결과 |
|---|---|
| 1280 · 390 폭 사진 · 가로 스크롤 0 · 글자 겹침 0 | 통과. 시안 숫자 · 큰 수 · 빈 주 · 한 달을 두 폭에서 기계로 쟀다. 시안과는 HTML 값과 사진을 눈으로 견줬다 |
| 기간을 빠르게 여러 번 눌러도 마지막 것만 | 통과. 먼저 물은 답이 1.5초 늦게 와도 화면은 마지막 것 그대로 |
| Rp 1.250.000.000 · 음수인 날 · 전부 0 인 주 | 통과. 음수인 날은 기준선 아래로 그려진다 |
| 상품 이름 `=1+1` 의 CSV | 앞에 `'` 를 붙인 글자로 나간다. `+ - @` · 앞 빈칸 · 탭도 시험. **엑셀에서 직접 열어 보기는 미검증** |
| 다른 Admin 화면과 메뉴 | Analytics 를 뺀 빌드와 넣은 빌드에서 나머지 메뉴 12개의 순서와 화면 글자가 같다(diff 0) |
| 진짜 서버 | 통과. 진짜 결제 라우트로 넣은 주문 → Net sales Rp 4.500.000, 없는 매장은 오류 화면. 로그인 없이 부르면 401 |

**미검증**: 엑셀 실물(인도네시아 지역 설정은 쉼표 CSV 가 한 칸에 몰릴 수 있다) · 어두운 화면 · Safari · 진짜 서버의 Online 주문 / 환불 / 재고 숫자.

## 돌린 명령
- `pnpm run check:pr` → 종료 0 · PASS 5 / FAIL 0 (단위 시험 1236 통과 · 1 건너뜀 · 새로 더한 것 8개)
- `npx playwright test e2e/m3-1222-b-analytics.spec.ts` → 종료 0 · 15 통과
- `git push -u origin M3-1222-B` → 실패(pre-push · Wing 시험 1개). 원격에 이 가지 없음
- 사진 · CSV: `~/projects/storeport-wts/M3-1222-B/apps/commerce-core/e2e/test-results/analytics/` (git 에 안 들어감)

## 고른 것
1. **이번 주 · 이번 달은 끝날까지 묻는다**(오늘까지 묻는 안 대신). 오늘까지만 물으면 월요일이나 1일에 하루짜리가 되어, A 의 서버가 지난주가 아니라 어제와 비교한다. 아직 안 온 날은 빈칸이고 CSV 에서 뺀다.
2. **폰에도 Custom · Export CSV · 은행 · 시간대 · 매장별을 넣었다**(폰 시안에는 없다). REQ 2 · 3 과 "칸을 빼지 않는다" 결정을 따랐다. 시안에 있는 칸의 차례는 그대로다.
3. **메뉴 자리는 우리 메뉴의 맨 위**(`rank: 1`). 시안의 자리다.

## 다음 일감으로
- 새 브라우저 시험은 CI 에서 돌지 않는다. CI 의 Admin 시험은 `admin-smoke.spec.ts` 만 부른다. 단위 시험 8개는 `pnpm test` 에 들어간다.
- `medusa develop` 으로 띄운 Admin 이 기존 위젯 `order-qris-refund-failed.tsx` 의 중복 선언 오류로 열리지 않았다(시험 작업 폴더에서 봄 · 원인 미확인). 빌드한 Admin 은 정상이다.

이연 순증감 = **+2** (새로 미룬 것 2: push · PR 열기, 브라우저 시험 CI 편입 − 끝낸 것 0)

## PR 본문 (그대로 붙이면 된다)
제목: `feat(analytics): M3-1222-B — Admin 판매 분석 화면 (/app/analytics)`

```
🔴 M3-1222-A 가 먼저 머지되어야 숫자가 나온다.

Admin 왼쪽 메뉴에 Analytics 를 더한다. 기간과 매장을 골라 매출 · 결제수단 · 인기 상품 · 시간대 · 매장별 숫자를 보고 CSV 로 내려받는다. 숫자는 서버가 준 것만 보인다.

**Kyu 가 볼 화면**: Admin 로그인 → 왼쪽 Analytics → 이번 주 매출

확인 항목
- [x] 1280 · 390 폭에서 가로 스크롤 0 · 글자 겹침 0
- [x] 기간을 빠르게 바꿔도 마지막에 고른 숫자만
- [x] 큰 수 · 음수인 날 · 전부 0 인 주
- [x] 이름이 =1+1 이어도 CSV 에서 글자로 나감
- [x] 다른 Admin 메뉴 12개 화면이 전과 같음
- [ ] 엑셀에서 직접 열기 (미검증)

고른 것: 이번 주 · 이번 달은 끝날까지 묻는다(월요일 · 1일에도 지난주 · 지난달과 비교하려고). 폰에도 Custom · Export CSV · 은행 · 시간대 · 매장별을 둔다. 메뉴는 시안대로 맨 위.
새 브라우저 시험(15개)은 서버가 있어야 돌아서 CI 에서는 돌지 않는다.

processes: [commerce-core.analytics-admin]

(rebase 뒤 다시 돌린 check:pr 요약 블록)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```
