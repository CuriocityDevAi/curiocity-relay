M0-1219-IS · storeport #1046 · 두 커밋 찾음 ✅(Air 의 로컬 가지 M3-1222-A · M3-1222-B, 워크트리 ~/projects/storeport-wts/) · 합 맞음 ✅ · 화면 사진 9 · 충돌 푼 곳 0

## 쉬운 말 결론
1. 열흘 전에 만든 판매 분석을 잃지 않고 찾아서, 지금 코드 위에 올리고 PR 을 열었다. 고칠 것 없이 그대로 돈다.
2. 매장 · 온라인 · 배달 · 환불을 섞어 팔아 봤더니 결제수단 합 · 매장 합 · 날짜 합이 순매출과 1원까지 같다. 화면과 CSV 숫자도 같다.
3. Kyu 는 머지 뒤 개발 서버의 Admin 왼쪽 메뉴 **Analytics** 에서 본다. 아직 머지 전이라 지금은 보이지 않는다.

## 상태
- 가지 `M0-1219-IS` · head `bb715b15` · base `OKE-1226-G-next` · 원격 커밋 = 내 HEAD · 충돌 없음(MERGEABLE)
- 시작 22:15 · 첫 push 완료 22:29 · PR 22:30 (WIB). push 를 막은 시험 없음, `--no-verify` 쓰지 않음
- 🔴 **CI 결과는 확인하지 못했다**: PR 을 연 직후 `gh pr checks` 에 검사가 하나도 없었다. 머지 전에 오케가 봐야 한다.

## 한 일
- 원래 커밋 넷을 cherry-pick 했다. 충돌 0, 네 커밋 모두 내용(patch-id)이 원본과 같다. 제품 코드는 새로 고치지 않았다.
- 새로 쓴 것: 섞인 하루 통합 시험 `m0-1219-is-analytics-mixed.spec.ts` 와 feature-map 한 줄.
- 열흘 사이 바뀐 것: 배달은 온라인 주문과 같은 길이라 Online 에 들어간다. 지금 코드는 배달비를 주문 금액에 더하지 않는다.

## 돌린 것
| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh m0-1219-is` (새 시험) | 종료 0 · 1/1 · 순매출 569.697 = 세 합 |
| `bash scripts/it.sh m3-1222-a` | 종료 0 · 5/5 · 주문 2,000건 2,293 · 2,393 · 2,264 ms |
| 분석 단위 시험 | 종료 0 · 27/27 |
| push 훅 | 종료 0 · commerce-core 1,533 통과 1 건너뜀 · wing 473 · careagent-admin 166 · careagent-contracts 419 |
| 브라우저 `m3-1222-b-analytics` (빌드한 Admin · 진짜 서버 포함) | 종료 0 · 15/15 |
| typecheck · commerce-core lint | 오류 0 (lint 경고 159, 분석 파일에는 없음) |

띄운 시험 서버에 주문 20건(매장 14 · 온라인 6, 그중 배달 3)과 환불 3건을 넣었다. 순매출 · 결제수단 합 · 매장 합 · 날짜 합이 모두 1.830.909. Xendit 은 모의 응답이고 다른 외부 주소는 막았다(진짜 결제 · WhatsApp · AI 0).

## 화면 사진 9장 + CSV 2개
Air `~/projects/storeport-wts/M0-1219-IS/apps/commerce-core/e2e/test-results/analytics/` (git 에 안 들어감)
- `real-full-1280.png`(요약 포함 전체) · `real-full-390.png`(폰)
- `real-card-0`(일별) · `1`(결제수단과 카드 은행) · `2`(인기 상품) · `3`(시간대) · `4`(매장별)
- `empty-full-1280.png` · `empty-full-390.png`: 주문 0 인 가게. "No sales in this period", 페이지 오류 0
- `real.csv` · `empty.csv`

## 내기 전에
- 못 찾았는데 새로 만듦: 아니다. 두 커밋을 찾았고 patch-id 가 원본과 같다.
- 합이 안 맞는데 PR 을 엶: 아니다. 통합 시험과 띄운 서버 둘 다 1원까지 같은 것을 보고 열었다.
- Admin 의 다른 화면을 건드림: 아니다. diff 에 `admin/routes/analytics/**` 와 `admin/lib/analytics-api.ts` 뿐이다. 브라우저에서 Orders · Products 가 열리는 것도 봤다.
- POS 앱에 넣음: 아니다. diff 에 POS 앱 파일 0.

## 미검증
CI 전체 · 엑셀에서 CSV 열기 · Safari · 어두운 화면 · 실제 가게 데이터. `check:pr` 는 발부문대로 돌리지 않았다.

## 다음 일감으로
- (새로) 배달비를 주문 금액에 넣게 되면 순매출에 자동으로 들어간다. 매출로 볼지 Kyu 가 정해야 한다.
- (전부터) 환불됐다고 적은 QR 환불이 나중에 실패해도 분석은 돌려준 돈으로 센다. 교대 요약과 같다.
- (전부터) 브라우저 시험 15개는 서버가 있어야 해서 CI 에서 건너뛴다.

이연 순증감: 0 (새로 미룬 것 1: 배달비 − 끝낸 것 1: 막혀 있던 push · PR)
