M2-1219-DG · relay #413 · 설계심 기본 언어 영어

**쉬운 말 결론**
1. 설계심에서 Wing 을 처음 열면 영어로 뜨게 바꿨습니다. `ds wing on` 과 가게 한 벌(one-shop) 둘 다입니다.
2. 상품 이름까지 영어가 되려면 storeport #756 이 먼저 머지돼야 합니다. 그 전에는 화면 글만 영어이고 상품 이름은 인니어입니다.
3. 두 PR 이 머지된 뒤, 새 설정이 Air 에 내려온 상태에서 설계심을 껐다 켜야 폰에서 보입니다. 지금 켜져 있는 설계심은 건드리지 않아 아직 인니어입니다.

## 오케가 할 일
- 머지 차례: storeport #756 → relay #413. 거꾸로 하면 그 사이 Wing 걷기 2 · 3 · 5 는 통과할 수 없습니다(CI 에서 도는 시험은 아님).
- 머지 뒤 `ds wing off` → `ds wing on`.

## 미검증
- one-shop 을 POS 칸까지 붙인 전체 화면과 걷기 5개. POS 최신 화면(fecc957)이 구워져 있지 않아 서버와 Wing 만 띄워 봤습니다.
- Air 에 설치된 설계심에서 바뀐 모습(건드리지 않는 조건).

## 바뀐 것
- `sim/apps/wing/boot.json` · `sim/apps/one-shop/boot.json`: `WING_DEFAULT_LOCALE` `id-ID` → `en-US`
- `sim/apps/wing/e2e/walks.json`: 지시에 적힌 세 파일 말고 여기가 인니어를 기대하고 있었습니다.
  - 기본 기대 글을 영어로. 걷기 1 은 메뉴에서 인니어를 고르고, 걷기 2 는 아무것도 안 골라 "기본이 영어" 를 지킵니다.
  - 이 일과 별개로 이미 낡아 있던 두 곳도 맞췄습니다: 언어 단추가 메뉴(≡) 안으로 옮겨진 것(storeport #728), 첫 화면 상품 넷이 켤 때마다 달라지는 것.

## 지시 2번 확인
- `sim/core/shell/intake.js` · `sim/core/fakes/pay-page.mjs`: `id-ID` 는 시각 · 돈 표기 모양일 뿐이라 그대로.
- `sim/verify/store-seed.test.mjs`: 요청마다 언어를 직접 적어 확인하므로 그대로.

## 해 본 것
시험 서버는 8485~8491 포트와 따로 둔 임시 홈 폴더에서 띄웠고, 끝난 뒤 남은 포트는 0 입니다.

| 명령 · 확인 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` (마지막 커밋) | exit 0 · 851/851 · 실패 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · `sim/core` · `scripts` 변경 0 |
| Wing 설계심 · #756 가지(6dec5c2) · `node sim/core/walk/run.mjs sim/apps/wing` 을 넷씩 나눠 두 번 | 둘 다 exit 0 · 걷기 8/8 · 사진 45장 |
| Wing 설계심 · storeport main(584ba69) · 첫 방문 | `lang="en-US"` · 상품 이름은 인니어(Es Teh 등) |
| 위 main 에서 고치기 전 걷기 | 4/8. 빨강 1 · 2 · 3 · 5 → 원인을 찾아 위처럼 고침 |
| one-shop 레시피 · #756 가지 · `/id` · `/id/store` | 둘 다 `lang="en-US"` · Chocolate Cake (Whole) · Custom Cake |
| one-shop · 인니어를 고른 손님(쿠키) | `lang="id-ID"` 로 유지 |
| PR CI | charter · sim-unit · dup-gate 초록 · sim-e2e 는 건너뜀 |

- 중간에 Wing 굽기가 글꼴 단계(`next/font`)에서 한 번 실패했고, 그대로 다시 켜니 됐습니다. 일시적인 내려받기 문제로 보입니다.
- 설계심이 켜져 있으면 시험 서버를 막는 메모리 보호가 있습니다. 끌 수 없는 조건이라, 남은 메모리 9.6GB 를 확인하고 시험용 설정(`SIM_BOOT_ALWAYS_ON`)으로 지나갔습니다.
- 로그 · 사진: 이 폴더의 `walk.log` · `one-shop-boot.log` · `wing-home-en.png` · `wing-products-en.png`

## 내기 전에
- ds on(one-shop): 서버와 Wing 은 영어 확인 · POS 를 붙인 전체는 미검증
- ds wing on: 영어 확인

## 범용 5항
1. intake app 필드: 해당 없음(채널에 쓰는 코드 변경 0)
2. 레인 수: 해당 없음(화면 코드 변경 0)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: 코어 변경 0 · 헌장 합계 36

## 선택지
- A) 설정 두 줄만 바꾼다 · B) 걷기 시험도 같이 맞춘다
- 채택: B
- 이유: A 만 하면 인니어 상품 이름을 기대하는 걷기가 #756 뒤에 깨집니다.

## 다음 일감으로
- one-shop 전체(POS 포함) 걷기 5개를 #756 머지 뒤 한 번 돌리기
- `sim-unit-floor.txt` 838 → 851 (CI 가 권하는 값)

이연 순증감: **+1** (새로 미룬 것 1 = one-shop 전체 걷기 · 끝낸 것 0)

마지막 커밋: `d877b0a820` (원격 가지와 같음 확인)
