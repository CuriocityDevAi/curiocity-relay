M2-1219-AJ · relay #380 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head e7c34d161bc642529c5f049863293cead7a535fd

## 쉬운 말 결론
1. **된다.** Wing 이 29초 만에 켜졌고, 담기부터 QR, [돈 냈어요], 완료 화면까지 끝까지 걸었다. 끄면 남는 것이 없다.
2. **MEROS 는 그대로다.** `ds on` 이 쓰는 파일은 한 줄도 안 바뀌었다. 새 문(8443)도 열지 않았다.
3. **머지해도 된다.** #377 · #378 · #379 가 먼저다. 실제 주소(443 문)와 Safari 로 여는 것은 아직 아무도 안 해 봤고, Kyu 가 처음 열 때 확인된다.

**Kyu 가 볼 길이 생긴다**: `ds wing on` 으로 Wing 주문 한 바퀴. 순서는 맨 아래에 있다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/380#pullrequestreview-6429110276 (리포와 번호를 올리기 전후로 확인)
- 같은 계정이라 승인 단추가 막혀 COMMENT 로 올렸다. 본문 첫 줄이 `판정: APPROVE` 다.
- 리뷰하는 사이 head 가 `f9ffa0159` 에서 `e7c34d161` 로 바뀌었다. 실행 시험은 앞의 것으로 했다. 뒤의 커밋은 합치기 하나이고, 이 PR 의 주요 파일과 ds 스크립트는 두 판의 차이가 0줄이다.
- 새 head 의 CI: charter · dup-gate · sim-unit · toy/replay · result 초록, sim-e2e 는 건너뜀.

## 돌려 본 것
진짜 Wing(storeport `8122327`)을 포트 18390, 채널 끔, Tailscale 없이 띄웠다.

| 명령 · 상황 | 결과 | 종료 코드 |
| --- | --- | --- |
| `node scripts/sim-up.mjs wing on` | 29초 만에 떴음 (전에 구워 둔 것을 다시 씀) | 0 |
| `wing status` · 또 `wing on` | 마지막 사용과 꺼질 때가 나옴 · "이미 켜져 있음" | 0 · 0 |
| 크롬으로 한 바퀴 | 담기 → PIM 3 → Rp 19.800 → QR → [돈 냈어요] → 완료. 화면 오류 0 · 가로 넘침 0 | 0 |
| `wing off` | 프로세스 0 · 포트 0 · 임시 DB 0 | 0 |
| 켜는 도중 `off` (이름과 포트만 바꾼 설정 사본) | 남은 것 0 | 0 |
| 안 쓰면 끄기 (1시간을 40초로 줄임 · 화면은 열어 둠) | 50초에 저절로 꺼짐 · 남은 것 0 | - |
| 다른 앱이 켜져 있을 때 `on` | "한 번에 하나만 켜요. 먼저 끄세요: ds wing off" | 5 |
| MEROS 가 켜져 있을 때 `wing on` (가짜 포트로 흉내) | "지금 상시 설계심이 켜져 있어요 … 먼저 끄세요: ds off" | 5 |
| 메모리 부족 (1000MB 로 꾸밈) | "남은 것 1000MB · 필요한 것 2500MB" | 4 |
| `wing on 8443` | 문이 안 열렸다는 안내와 여는 · 닫는 명령만 나옴 | 7 |

| 시험 | 합계 | 종료 코드 |
| --- | --- | --- |
| `cd sim && npm run test:unit` | 돈 시험 722개 · 문제 0 | 0 |
| `node --test scripts/__tests__/{cmds,cmds-install,ds,ds-sync-tg}.test.mjs` | 84개 통과 · 실패 0 | 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 36 (main 과 같음) | 0 |
| `bash scripts/sim-schema-check.sh --mode enforce` | 위반 0 | 0 |

사진 (폴더 `/Users/kyu.lee/.hub-runner/reports/m2/M2-1219-AJ/`)
- `/Users/kyu.lee/.hub-runner/reports/m2/M2-1219-AJ/2-form.png` 결제 칸
- `/Users/kyu.lee/.hub-runner/reports/m2/M2-1219-AJ/3-qr.png` QR 이 뜬 뒤의 은행 칸
- `/Users/kyu.lee/.hub-runner/reports/m2/M2-1219-AJ/4-done.png` 완료

## nit 3 (머지를 막지 않음)
1. Wing 이 켜져 있을 때 `ds on` 은 "포트 8095 를 다른 프로그램이 쓰는 중", `ds off` 는 "이미 꺼져 있음" 이라고만 한다(코드로 봄). Wing 이 켜져 있다고 말해 주면 좋다.
2. 타임라인의 화면 이름이 모두 "알 수 없는 화면 (/id/…)" 이다. 일감 5 에서 이름을 넣으면 된다.
3. 켜는 도중에 끄면 켜던 쪽에 "✗ 못 켰음" 이 나와 고장처럼 읽힌다.

## 범용 5항
| # | 판정 | 본 것 |
| --- | --- | --- |
| 1 intake 앱 이름 | 해당 없음 | 채널에 쓰는 코드를 안 바꿈 |
| 2 레인 수 무관 | 통과 | 설정의 모든 레인이 200 인지 보고, 시험 앱은 레인 3개 |
| 3 `whereOf` 레인 3개 | 해당 없음 | 안 건드림 |
| 4 단계 사진 | 해당 없음 | 안 건드림 |
| 5 앱 이름 · 경로 | 통과 | 새 코드에 앱 이름 0 · charter 36 |

## 미검증
- 실제 443 문을 지나 8095 에서 Wing 을 보는 것 · 맥북에서 진짜 ssh 로 부르기 · Safari
- 진짜 1시간을 기다리는 것 · Wing 이 켜진 동안 진짜 `ds on` 을 치는 것
- 영어 한 바퀴 · 큰 주문 · 매장 바꾸기(일감 5)

## 이연 순증감: +3 − 0 = +3
새로 미룬 것은 위의 nit 3개다.

## 치운 것
내 서버 · 리뷰용 워크트리 · 시험용으로 구운 것을 치웠다. 코드 수정과 push 는 없다. 상시 설계심 · 실채널 · 러너 폴더의 파일 · Tailscale 설정은 바꾸지 않았다.

---

## Kyu 실기 안내 — Wing 주문 한 바퀴

**#377 ~ #380 이 모두 머지된 뒤에 된다.** 진짜 돈은 나가지 않는다. 번호는 아래의 지어낸 것을 쓴다.

### 준비 (맥북에서 처음 한 번만)
1. **터미널** 앱을 연다.
2. 아래 한 줄을 붙여 넣고 Enter 를 누른다.
   ```
   curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
   ```
   - 정상: 명령 목록이 나오고 그 안에 `ds app on` 이 있다.

### 켜기
3. `ds off` 를 치고 Enter 를 누른다. MEROS 와 Wing 은 한 번에 하나만 켤 수 있다.
   - 정상: "꺼짐" 또는 "이미 꺼져 있음".
4. `ds wing on` 을 치고 Enter 를 누른다.
   - 정상: "켜는 중…" 뒤에 **"떴음"** 과 주소가 나온다. 보통 1분 안이고, Wing 코드가 새로 바뀐 날은 3분쯤 걸린다.
5. Safari 에서 그 주소를 연다: `https://air-m1.taild09147.ts.net/`
   - 정상: 맨 위에 "설계심 · Wing 픽업 예약", 아래 왼쪽에 **손님 주문 화면**, 오른쪽에 **가짜 은행 앱**.
   - 손님 화면이 작으면 그 칸 오른쪽 아래의 빗금 모서리를 끌어 키운다.

### 주문하기 (왼쪽 손님 화면)
6. **Lihat produk** 를 누른다. → 상품 목록이 나온다. 아래로 내려야 상품이 보인다.
7. **Es Teh** → **Lemon** → **+ Keranjang** 을 누른다. → 위쪽이 `Keranjang (1)` 로 바뀐다.
8. `Keranjang (1)` → **Lanjut ke pembayaran** 을 누른다. → 번호와 매장을 적는 칸이 나온다.
9. 번호에 `081234567890`, 이름에 아무 이름이나 적는다.
10. 매장 **PIM 3**, 나흘 뒤 날짜, 시간 **13:00 – 15:00** 을 고른다. → 합계가 **Rp 19.800** 이다.
11. **Bayar dengan QRIS** 를 누른다. → QR 이 나오고, 오른쪽 은행 칸에도 **Rp 19.800** 이 나온다. 진짜 은행 앱으로 찍지 않는다.

### 돈 내기 (오른쪽 가짜 은행)
12. **돈 냈어요** 를 누른다. → 왼쪽이 저절로 **Terima kasih, pembayaran Anda terkonfirmasi** 로 바뀐다. 여기까지 오면 한 바퀴 끝이다.
    - 주문 번호 · 매장 · 시간이 "Menunggu konfirmasi"(확인 중)인 것은 지금은 정상이다.
    - 위쪽 타임라인에 "알 수 없는 화면" 이라고 나오는 것도 지금은 정상이다.

### 끄기
13. 터미널에서 `ds wing off` 를 친다. → "꺼짐 … 남은 프로세스 0 · 남은 포트 0". 잊어도 1시간 안 쓰면 저절로 꺼진다.
14. MEROS 를 다시 보려면 그 다음에 `ds on` 을 친다.

### 이상하면
- "먼저 끄세요: ds off" 가 나온다 → `ds off` 를 치고 4번부터 다시 한다.
- 주소가 안 열린다 → `ds wing status` 를 치고 나온 글을 보내 준다.
- 칸 위에 "연결 대기" 가 계속 보인다 → 화면을 찍어 보내 준다.
