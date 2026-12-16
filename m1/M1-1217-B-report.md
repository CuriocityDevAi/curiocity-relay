M1-1217-B · 올림 · 카드 "앞 6~8 + 뒤 4" 한 칸 · 발급 은행 자동 인식 시안 2개를 실제 설계심 채널에 올렸고 Kyu 화면에 "제안 골라줘"로 떴다

**쉬운 말 결론**
1. 발급 은행 자동 인식은 **일부 가능**하다. 공개 BIN 목록(무료 · 상업 사용 가능 CC BY 4.0)에 BCA · BNI · Mandiri · BRI 앞 6자리가 239개 있어 Visa/Mastercard 는 대부분 알아본다. 다만 목록이 완전하지 않고 국내 GPN 데빗 카드는 거의 없어서, 모르는 번호는 은행 버튼으로 고르게 해야 한다.
2. 승인 전표 모양 그대로 `455633 •••••• 1234` 한 칸(키보드 없이 앱 숫자패드) → 은행이 크게 자동 표시 · 모르면 버튼 · 탭으로 바꾸기 — 시안 1, 같은 화면에 은행 글자 배지를 더한 시안 2를 이 말풍선에 올렸다. 설계심 Kyu 화면에 "제안 골라줘 2"로 뜨고 이 말풍선 아래 제안 1 · 2가 [눌러보기][이걸로]와 함께 보인다(실 브라우저로 확인 · [이걸로]는 누르지 않음).
3. Kyu 가 할 일: 설계심 "제안 골라줘" → 제안 1 또는 2의 [이걸로] 한 번. 어제 말풍선(BB-20261217-0231-5e5e)도 아직 "고르는 중"으로 남아 있어 그것도 골라 주거나 버려 주면 된다.

막힌 것: 없음.

## 1. 말풍선 대조 (채널 `~/curiocity-live/sim-always-on/channel` · `git pull` 후)
- 커밋 `93a285e` "bubble: BB-20261217-0254-ae3d 1" → `bubbles/BB-20261217-0254-ae3d.json`
- 일치: text "6자리만 넣는게 이상해." · expected 원문 발부서 인용과 한 글자도 다르지 않음 · `want_proposal: true` · 가리킨 부품 testid **`card-bin-input`** ("제안 2 · 455633 박스", within `card-bin-field` > `card-tender-panel`, `proposal: {bubble: BB-20261217-0231-5e5e, n: 2}`).
- 다른 점: `screen: null`(화면 이름 없음) · `card-bin-input` 은 **어제 시안 안에만 있는 testid**이고 실제 POS 코드에는 없다. → `--change` 에는 실제 코드 testid(아래 5)를 넣고, 어제 제안 2 위에 쌓인 제안이라 `--on-top-of BB-20261217-0231-5e5e/2` 를 붙였다.

## 2. 기술 가능성 — 공개 BIN 목록 조사 (실제로 내려받아 셈 · 인도네시아(ID) 행 중 4개 은행 발급사 이름 일치)
| 출처 | 주소 | 4개 은행 BIN 수 (BCA / BNI / Mandiri / BRI) | 라이선스(상업 사용) | 갱신 시점 |
|---|---|---|---|---|
| bin-list-data (venelinkochev) | github.com/venelinkochev/bin-list-data | 208 (35 / 93 / 59 / 21) · ID 전체 808행 | CC BY 4.0 — 출처 표기하면 상업 사용 가능 | 2025-02-11 |
| binlist-data (iannuttall) | github.com/iannuttall/binlist-data | 93 (11 / 46 / 27 / 9) · ID 전체 505행 | CC BY 4.0 — 상업 사용 가능 | 2020-12-24 |
| binlist.net 데이터 리포 | github.com/binlist/data (`ranges.csv`) | 11 (3 / 3 / 4 / 1) · ID 전체 27행 | 라이선스 표기 없음 → 사용 불가로 봄 | 2023-08-19 |
| Perl `Business::BankCard::Indonesia` 0.070 | metacpan.org/pod/Business::BankCard::Indonesia | 4줄 (BNI 만 · 전체 6줄) | Perl 5 와 같음(Artistic/GPL) | 데이터 2012-07 |
| binlist.net API | binlist.net | (조회형 · 건수 없음) | 무료 · 호출 수 제한 | — · 결제 중 외부로 카드 앞자리를 보내게 되어 제외 |

- 두 CC BY 목록 합침 = **4개 은행 239개**(BCA 32 · BNI 121 · Mandiri 64 · BRI 22) · 겹치는 58개는 은행이 **서로 다른 것 0개**. BCA Digital(blu) · BCA Finance · 은행 시아리아 계열은 다른 회사라 빼서 버튼으로 가게 했다.
- 한계: 목록은 Visa/Mastercard 가 대부분(ID 행 중 Visa 383 · MC 296) · **국내 GPN 데빗(9360…) 은 거의 없음**(10행) · 6자리만(8자리 BIN 없음) · 은행이 새로 연 BIN 은 늦게 들어감.
- **판정: 일부 가능(버튼 보조 필요)** · 권장 출처: **venelinkochev/bin-list-data (CC BY 4.0)** — 건수 가장 많고 가장 최근. 운영 전에 매입 은행(EDC 를 준 은행) BIN 목록으로 맞추면 더 정확.
- 덤: 어제 시안 2의 예시 표는 410505 를 BCA 로 적었는데 공개 목록 두 곳 모두 **BNI**. 이번 시안은 실제 공개 목록 값만 쓴다.
- 조사 명령: `curl -sL raw.githubusercontent.com/<리포>/…csv` 3개 → `python3 -I count.py`(스크래치 · 리포에 안 넣음).

## 3·4. 시안 (relay PR **#315** · 브랜치 `M1-1217-B` · 커밋 `d8c7818d6`, `d9a47dc65`)
- 시안 1: `m1/M1-1217-B-sian1.html` · 스샷 `m1/M1-1217-B-sian1-land.png`(1194×834 기준) · `m1/M1-1217-B-sian1-port.png`(834×1194)
  - 상단 한국어 설명: 카드번호 전체를 안 받는 이유(PCI DSS — 매장 iPad · 서버가 카드 보안 규정 대상) · 사용법.
  - "Card number" 한 칸 `455633 •••••• 1234` · 전표 숫자를 왼쪽부터 그대로 누름(10자리 = 앞 6 + 뒤 4 · 12자리 = 앞 8 + 뒤 4 · 가운데 가림은 자동) · 기존 숫자패드 · 키보드 없음 · 기존 "Card last 4" 칸은 합침.
  - 앞 6자리가 들어가면 발급 은행 **큰 표시**(28px) + "Auto · from card number" · 누르면 버튼(BCA · BNI · Mandiri · BRI · Others)으로 바꿈 → "Changed by cashier" · 목록에 없으면 버튼이 바로 뜸.
  - 아래 "상태 예시" 3칸: ① 455633 → BCA 자동 ② 421405(CIMB Niaga · 목록 밖) → 버튼 ③ 410505 자동 BNI → 캐셔가 Mandiri. 뒤 4자리는 모두 가짜(1234 · 5678 · 4321) · 카드번호 전체 없음.
  - 서버로 가는 값은 지금 계약 그대로(`bank` · `card_last4`) · 앞자리는 은행 고르기에만.
- 시안 2: `m1/M1-1217-B-sian2.html` · `m1/M1-1217-B-sian2-land.png` · `m1/M1-1217-B-sian2-port.png` — 시안 1 + 은행 글자 배지(BCA · BNI · MDR · BRI). 로고 파일 없음 · 브랜드 색은 토큰에 없어 흑백.
- 색: `:root` 에 M1-1216-B 토큰(`surface` · `surface-muted` · `ink` · `ink-muted` · `ink-subtle` · `ink-disabled` · `line` · `selected` · `on-selected` · `on-ink` · `danger` · `info` · `info-soft`)만 정의 · 규칙은 `var()` 만.
- 검사(어설션 파일): `PW_FROM=/Users/kyu.lee/projects/pos-m1/package.json node m1/M1-1217-B-check.mjs` → **56 PASS / 0 FAIL · ALL PASS · exit 0** (raw 색 없음 · 키보드 입력칸 없음 · 13~19자리 번호 없음 · PCI DSS 설명 · 가로/세로 넘침 없음 · last4 칸 따로 없음 · 첫 모습 `455633••••••1234` · BCA 자동 큰 표시 · 목록 밖 → 버튼 5개 한 줄 높이≥56 · Others 저장 · 410505→BNI · 탭으로 Mandiri · 앞 8 + 뒤 4 · 자리 수 틀리면 빨간 안내 · 상태 예시 3개 · 배지 시안 2만)
- 선택지 3줄: 뒤 4자리와 앞자리를 나누는 법 (A) 두 칸 (B) 한 칸 + "다음" 키 (C) 한 칸 · 누른 자리 수(10 또는 12)로 자동 나눔 → **C 채택**: Kyu "한 칸" 결정 그대로 · 전표를 왼쪽부터 그대로 누르면 끝이라 탭이 가장 적음 · 앞 8자리 BIN 도 같은 칸으로 받음.
  BIN 목록: (A) 공개 목록 1개 (B) 두 CC BY 목록 합침 (C) 매입 은행 목록 → **B 채택(시안)**: Kyu 결정 2 "공개 목록" · 합쳐도 서로 다른 값 0 · C 는 운영 전 보강으로 남김.

## 5. 실제로 친 명령 (relay worktree `~/projects/curiocity-relay-wts/M1-1217-B` · `unset SIM_CHANNEL_REPO SIM_CHANNEL_TEST` 후)
```
node scripts/sim-reply.mjs proposal --bubble BB-20261217-0254-ae3d --n 1 --title "카드 앞 6~8 + 뒤 4 한 칸 → 발급 은행 자동(공개 BIN 목록) · 모르면 버튼 · 키보드 없음" --html m1/M1-1217-B-sian1.html --code pos=0c9770f --base-at 2026-12-14T10:56:48+07:00 --change pos,pos.tender.cash,card-bank-input --change pos,pos.tender.cash,card-last4-input --on-top-of BB-20261217-0231-5e5e/2 --dry-run   → exit 0 "검사 통과 · 안 올림"
(같은 줄 --dry-run 없이)   → exit 0 "올림 · proposal: BB-20261217-0254-ae3d 1 · 커밋 9da770b8f"
node scripts/sim-reply.mjs proposal --bubble BB-20261217-0254-ae3d --n 2 --title "시안 1 + 은행 글자 배지(로고 파일 대신)" --html m1/M1-1217-B-sian2.html (나머지 칸 위와 같음) --dry-run   → exit 0
(같은 줄 --dry-run 없이)   → exit 0 "올림 · proposal: BB-20261217-0254-ae3d 2 · 커밋 beb40c486"
```
- 채널 origin 로그: `beb40c4 proposal 2` ← `9da770b proposal 1` ← `d06e182` …
- `--code pos=0c9770f` = 설계심이 띄운 POS(`bash scripts/ds.sh status` → "POS 0c9770f" · exit 0) = fork master · `--base-at` = 그 커밋 시각.
- `--change`: 실제 코드 `components/payment/CardTenderPanel.tsx:94` `card-bank-input`(은행 칸) · `:141` `card-last4-input`(합쳐지는 끝 4 칸) · 화면은 어제와 같은 `pos.tender.cash`(`app/checkout/tender-cash/[draftOrderId].tsx` 의 Card 탭).

## 6. Kyu 화면
- headless Chromium → https://air-m1.taild09147.ts.net/ → `[data-testid-pp-count]` = **"제안 골라줘 2"** → 눌러 목록 → `pp-item BB-20261217-0254-ae3d` "고르는 중" "6자리만 넣는게 이상해." · 제안 1 · 제안 2 각각 [눌러보기][이걸로] (`pp-try` 2개). 어제 말풍선 5e5e 도 "고르는 중"으로 같이 보임.
- 스샷: `m1/M1-1217-B-kyu-count.png` · `m1/M1-1217-B-kyu-panel.png` (relay PR #315). [이걸로]는 누르지 않음.
- 미검증: [눌러보기]로 시안이 Kyu 화면 안에서 열리는 모습(안 눌렀음) · Kyu 실제 iPad 화면.

## 고정 머리 지킴
- POS fork · storeport 코드 수정 0 · PR 은 relay #315 만(시안 원본) · 실제 결제 · 은행 · 카드번호 전체 · DB 접촉 0 (BIN 앞 6자리는 공개 목록 값 · 뒤 4는 가짜).
- 발부서의 relay 리포트 경로 · "단계마다 push" 대신, 러너 지시대로 이 경로에 마지막 한 번만 씀.
- `m1/M1-1217-B-check.mjs` 는 BUILD 목록 밖이지만 상시 조항(어설션 파일)대로 같이 넣음.

## 이연 순증감
- 새로 미룸 1 (운영 전 매입 은행 BIN 목록으로 공개 목록 보강) − 끝낸 미룸 0 (M1-1216-B 의 "시안 채택 뒤 구현"은 아직 Kyu 선택 전이라 그대로) = **+1**
