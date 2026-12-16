M1-1216-B · 올림 · Issuing bank 키보드 입력을 없애는 화면 제안 2안을 실제 설계심 채널에 올렸고 Kyu 화면에 "제안 골라줘"로 떴다

**쉬운 말 결론**
1. 카드 결제 화면의 "Issuing bank" 칸을 ① 큰 버튼 5개(BCA·BNI·Mandiri·BRI·Others)로 한 번 탭 ② 그 버튼 + 카드 앞자리로 자동 고르기 — 두 그림을 만들어 설계심 채널에 올렸다(코드는 안 고침).
2. 설계심 Kyu 화면 오른쪽 위에 "제안 골라줘 1"이 뜨고, 누르면 이 말풍선 아래 제안 1·2가 [눌러보기][이걸로]와 함께 보인다(실 브라우저로 확인 · [이걸로]는 누르지 않음).
3. Kyu 가 할 일: 설계심에서 "제안 골라줘" → 제안 1 또는 2의 [이걸로] 한 번. 2를 고르면 실제 BIN 표를 어디서 받을지(매입 은행) 정해 줘야 한다.

막힌 것: 없음.

## 1. 케이스 대조
- 채널 체크아웃 = `~/curiocity-live/sim-always-on/channel` ($AO_HOME 기본값 · `git pull` 후) · 커밋 `ba75d67` "fail: FC-20261217-0231-c268 말풍선 1"
- FC = `fails/FC-20261217-0231-c268/case.json` · 말풍선 = **`BB-20261217-0231-5e5e`** (`bubbles/BB-20261217-0231-5e5e.json`)
- 일치: step 6 · 가리킨 부품 testid `card-bank-input`(안쪽 `card-tender-panel`) · 라벨 "BCA, BNI, Mandiri, BRI" · 원문 동일(FC 원문은 "재일 좋고" 오타 그대로).
- **다른 점**: FC 의 화면 이름은 `screen_id: pos.tender.cash` · where "POS · 현금 결제 · …"(경로 이름이 tender-cash 라서). 실제로는 같은 화면(`app/checkout/tender-cash/[draftOrderId].tsx`)의 **Card 탭** 패널이다. FC 를 따라 `--change` 화면 칸에 `pos.tender.cash` 를 넣었다.

## 2. 현재 화면 (fork main = 설계심이 띄운 SHA = `0c9770f` · 같음)
- 화면: `app/checkout/tender-cash/[draftOrderId].tsx:484` 에서 `CardTenderPanel` 렌더(분할 결제 `app/checkout/split-tender/[draftOrderId].tsx:854,982` 도 같은 부품).
- 부품: `components/payment/CardTenderPanel.tsx`
  - `:74` `card-tender-panel` · `:87` 라벨 "Issuing bank" · `:88-96` **`TextInput` 자유 타이핑** `testID="card-bank-input"` placeholder "BCA, BNI, Mandiri, BRI" · autoCapitalize characters → iPad 시스템 키보드가 뜬다.
  - **은행 박스는 없다** — Kyu 가 본 "BCA, BNI, Mandiri, BRI"는 placeholder 글자다.
  - 승인번호 · 끝4 는 이미 앱 안 `NumericKeypad`(`:154` `card-numpad`) · 확인 `card-confirm`(`:192`).
- 저장 값: `onConfirm({ bank: bank.trim(), approval_code, card_last4 })` → 서버 `input.bank` 필수 · 자유 문자열(파일 머리 주석 · storeport pp_edc_manual_default). 버튼으로 바꿔도 서버 계약 변경 없음.
- 쓰는 부품: `Text` · RN `TextInput` · `NumericKeypad`(키 `h-14 rounded-2xl bg-surface-muted`) · `Button`(`BUTTON_H=min-h-[3.625rem]` · `rounded-xl` · `py-4`) · 탭은 `OptionChip`(variant tab · `components/ui/OptionChip.tsx` · `pickerChipStyles.ts`)
- 색 토큰(`tailwind.config.js`): `surface` · `surface-muted` · `ink` · `ink-muted` · `ink-subtle` · `ink-disabled` · `line` · `selected` · `on-selected` · `on-ink` · `danger` · `info` · `info-soft`

## 3. 시안 (relay PR #308 · 브랜치 `M1-1216-B` · 커밋 `17231c093`)
- 시안 1: `m1/M1-1216-B-sian1.html` · 스샷 `m1/M1-1216-B-sian1-land.png`(1194×834) · `m1/M1-1216-B-sian1-port.png`(834×1194)
  - `OptionChip` tab 모양 버튼 5개 한 줄 · 선택 = `selected` 채움 + 체크 · 하나만 · Others 탭 → `input.bank="Others"` · 입력칸 없음.
  - **BIN 확보처: BIN 표 불필요.**
- 시안 2: `m1/M1-1216-B-sian2.html` · 스샷 `m1/M1-1216-B-sian2-land.png` · `m1/M1-1216-B-sian2-port.png`
  - "Card first 6–8 digits (optional)" 칸 → 기존 숫자패드 공유 → 6자리부터 표 대조 → 은행 버튼 자동 선택 + "Auto · from card number" 표시 · 표에 없으면 Others · 버튼 누르면 사람 선택이 이김 · 비워도 결제 가능 · 앞자리는 서버에 안 보냄.
  - 예시 BIN 표 8줄(은행당 2개 · **예시 값, 실제 확인 전** · 전체 카드 번호 없음).
  - **BIN 확보처: 매입 은행(EDC 단말을 준 은행)의 BIN/IIN 목록을 받는 것이 정답 · 공개 자료(binlist 류 공개 IIN DB)는 시작용일 뿐 은행 확인 필요.**
- 색: 시안 머리 `:root` 에 위 토큰을 이름 그대로 한 번 정의하고, 모든 규칙은 `var(--토큰)`만 씀(토큰 블록 밖 raw hex/rgba 0개 — 검사로 확인).
- 검사: `PW_FROM=/Users/kyu.lee/projects/pos-m1/package.json node m1/M1-1216-B-check.mjs` → **30 PASS / 0 FAIL · exit 0** (raw 색 없음 · 키보드 부르는 입력칸 없음 · 가로/세로 버튼 5개 한 줄 높이≥56 · 가로 넘침 없음 · Others 저장 · 하나만 선택 · BIN→BCA · 모르는 BIN→Others · 자동 뒤 수동 변경)
- 선택지 3줄: (A) 드롭다운 (B) 큰 버튼 한 줄 (C) 2열 격자 → **B 채택**: Kyu "손가락으로 선택 · 키보드 없음"을 한 번 탭으로 가장 짧게 만족하고 기존 OptionChip 탭과 같은 모양. 드롭다운은 탭이 2번 필요.
  저장 글자: Kyu 원문 "OTHERS" vs 발부서 "Others" → 화면 글자 · 저장 값 모두 "Others"(다른 버튼과 같은 대소문자) · 바꾸려면 한 글자.

## 4. 실제로 친 명령 (relay worktree `~/projects/curiocity-relay-wts/M1-1216-B` · `unset SIM_CHANNEL_REPO SIM_CHANNEL_TEST` 후)
```
node scripts/sim-reply.mjs proposal --bubble BB-20261217-0231-5e5e --n 1 --title "Issuing bank: 큰 버튼 5개 한 번 탭 (BCA·BNI·Mandiri·BRI·Others) · 키보드 없음" --html m1/M1-1216-B-sian1.html --code pos=0c9770f --base-at 2026-12-14T10:56:48+07:00 --change pos,pos.tender.cash,card-bank-input --dry-run   → exit 0 "검사 통과 · 안 올림"
(같은 줄 --dry-run 없이)                                                                       → exit 0 "올림 · proposal 1 · 커밋 0f72f8b38"
node scripts/sim-reply.mjs proposal --bubble BB-20261217-0231-5e5e --n 2 --title "Issuing bank: 큰 버튼 + 카드 앞자리(BIN)로 자동 고르기 · 키보드 없음" --html m1/M1-1216-B-sian2.html --code pos=0c9770f --base-at 2026-12-14T10:56:48+07:00 --change pos,pos.tender.cash,card-bank-input --dry-run   → exit 0 (1번 올리기 전엔 "다음 번호는 1" 로 exit 1 — 순서 검사, 정상)
(같은 줄 --dry-run 없이)                                                                       → exit 0 "올림 · proposal 2 · 커밋 ea34da140"
```
- 채널 origin 로그: `ea34da1 proposal 2` ← `0f72f8b proposal 1` ← `ba75d67 fail`
- `--base-at` = `0c9770f` 커밋 시각.

## 5. Kyu 화면
- `bash scripts/ds.sh status` → 켜짐 · https://air-m1.taild09147.ts.net/ · 설계심 bd8ecc8 · POS 0c9770f (exit 0)
- headless Chromium 으로 접속 → `[data-testid-pp-count]` = **"제안 골라줘 1"** → 눌러 목록 열기 → `pp-item BB-20261217-0231-5e5e` "고르는 중" · 제안 1 · 제안 2 각각 [눌러보기][이걸로].
- 스샷: `m1/M1-1216-B-kyu-count.png` · `m1/M1-1216-B-kyu-panel.png` (relay PR #308). [이걸로]는 누르지 않음.
- 미검증: [눌러보기]로 시안이 Kyu 화면 안에서 열리는 모습(안 눌렀음) · Kyu 실제 기기(iPad) 화면.

## 고정 머리 지킴
- POS fork · storeport 코드 수정 0 · PR 은 relay #308 만(시안 원본) · 실제 카드/은행/결제 · DB 접촉 0.
- 발부서의 relay 리포트 경로(`m1/M1-1216-B-report.md`)와 "단계마다 push" 대신, 러너 지시대로 이 경로에 마지막 한 번만 씀.
- `m1/M1-1216-B-check.mjs` 는 BUILD 목록 밖이지만 상시 조항(어설션 파일)대로 같이 넣음.

## 이연 순증감
- 새로 미룸 1 (시안 채택 뒤 실제 `CardTenderPanel` 구현 · 시안 2면 BIN 표 확보) − 끝낸 미룸 0 = **+1**
