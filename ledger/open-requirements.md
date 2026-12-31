# CurioCity 열린 요구 원장 (오케 유지 · Kyu 원문 기준)

갱신: 2026-12-28 07:05 WIB (Wing 배달 · 회원 실기 · ds on · 포인트 쓰기 이연) · 그 전 2026-11-27 15:45 WIB (Kyu 손님 화면 실기 반영) · 그 전 2026-11-17 WIB (전화번호 Q2~Q4 결정 · M0-1117-A/B · M3-1117-A/B 발부 · 오케 작업자) · 그 전 2026-11-13 06:40 WIB (Kyu 06:35 회신 7항 반영 · decision-next-big-20261113 · 오케 작업자) · 그 전 2026-11-13 WIB (handoff-20261113 §2~§9 병합) · 직전 갱신 2026-11-11 17:55 WIB (11-09 11:05 판 + 11-10~11 결정·착지 통합) · 규칙: 새 요구 = 여기 먼저 등재(Kyu 원문 그대로 · 오케 번역은 괄호) · 소유 허브 필수 · 착지·실기 통과 시 ✅ · 이 파일이 챗보다 우선
**발부 규약(09-16)**: 모든 프롬프트 작성 직전 이 파일을 읽고 `원장 대사:` 한 줄. 재언급 🔴. 주 1회 미발부 요구 표.
**갱신 규약(11-06)**: 결정·착지마다(최소 하루 1회) 이 파일 + `work-queue.md` 갱신. **이 파일이 기억의 정본**.
**세션 교체 규약(11-09)**: 오케 세션·클로드코드 허브 세션은 **매일 새로**. 마감 시 `ledger/handoff-<날짜>.md`(당일 스냅샷) 작성. 새 세션 첫 줄: `CurioCity 오케. relay ledger/open-requirements.md · work-queue.md · 최신 handoff 읽고 현황판부터.` **최신 handoff: `ledger/handoff-20261211.md`** (그 전 handoff-20261202) (11-13 05:40 WIB 정본 · 세부 = handoff-20261112.md · handoff-20261113-night.md)
**상태판**: https://claude.ai/artifact/Fpm1UFYvxX4mzCJYHtnBGE · 자동 투입: `queue/<hub>/<ID>.md` → Kyu Mac hub-runner(v6.5 가동 · v6.6 = M2-1105-AC).

## 🔴 12-28 Kyu — Wing 완성도 · 회원 실기 · 도구 (오케 유지 · 자세한 것 = `ledger/handoff-20261228.md`)

| Kyu 원문 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| 00:27 "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 하는 부분, 그래서 고객이 배달앱에서 받은 주문번호를 시스템에 업데이트하면, 고객은 그 주문 번호를 클릭하면, 배달앱쪽으로 접근가능하도록" · 00:45 "원해."(오케 추천대로 코딩까지) | M0 · M1 · M2 · R0 | storeport `docs/plans/wing-delivery-handoff-20261228.md`(14 일감) | main: S1 ~ S4 · B1 / 묶음 대기: W1 · S5 · S6 / 리뷰 · 진행: W1 남은 것 · W2 / 미착수: W3 · W4 · B2 · P1(POS · 이연) · E1 | 아직(배달 스위치 꺼짐 · W2 가 들어온 뒤) |
| 07:44 "시간이 찍혔으면해. 특히 켜는중과 떴음에 … 진행되고 있는건지 아니면 아예 멈춘건지 모르겠더라구 … 스피너같은것이 돌아갔으면하고, 멈춘거면, 그 스피너가 멈추도록 … ds xx on 모든 명령어에서 같은방식으로" | R0 | relay #438 본문 | relay #438 머지(`fbcc5b61`) | ✅ Kyu 11:46 "보기에 괜찮았어" |
| 11:46 "스피너색상을 초록색으로 해줄수잇어? … `⠇ 켜는 중 · 2분 15초 ||||||` 즉 진행이 될때마다 | 가 하나씩 쌓이는 느낌으로.. 이 바도 색깔을 초록색으로. 색깔바꾸는게 안되면 안되어도 상관없어." · 11:48 "[서버명] 시간 , description 형태로. 즉, 서버명이 추가되었으면해 … ds wing 을 켜는 서버명을 맨 앞에" | R0 | handoff 11:50 · 11:53 | R0-1219-JY 발부(JX 폐기) | 머지 뒤 설치 한 줄 → Kyu |
| 11:51 "아침에 만든 계정으로 로그인이 안됨"(시험 Wing 은 켤 때마다 새 DB) → 오케 제안 "켜질 때 시험 회원을 미리" · 12:03 "ㅇㅋ" | R0 | handoff 11:56 · 12:20 | R0-1219-JZ 발부 | 머지 뒤 설치 한 줄 → Kyu 가 `ds wing on` 으로 |
| 12:23 "작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘"(Air 디스크 0.2GB) | M2 | handoff 12:30 | M2-1219-HM 발부 | — (도구) |
| (오케 발견 12-28 13:00 · M1-1219-HT · R0-1219-KB) 매장 픽업 주문은 "결제됨" 에서 "완료" 로 바로 건너뜀 — POS 에 "만들기 시작 · 다 됨" 단추가 없음 | POS(이연) | handoff 13:00 | 안 함(POS 를 다시 열 때 Kyu 가 정함) | — |
| 22:36 "추천대로"(배달일 때 화면 글을 배달 말로 · QR 화면 번호에 이름표) | M2 | handoff 22:50 | M2-1219-HR 발부 | 머지 뒤 시험 Wing 에서(배달 스위치를 켠 채) |
| 22:36 "상담봇 진짜 가게 설정 : 너가 나에게 물어보고싶은것들 질문리스트로 만들어서 물어봐줘" | 오케 | handoff 22:50 | 질문 목록을 채팅으로 냄 · 답을 받으면 오케가 storeport 에 설정 파일 | Kyu 의 켜기 4번 걸음 |
| 22:44 "19. 응 진행해줘."(개인정보 안내문 화면) | M1 | handoff 23:00 | M1-1219-HY 발부(초안) | 글을 Kyu 가 확정 |
| 22:44 가게 설정 질문 1 ~ 19 의 답 · "계속자동작업을 부탁해. 나는 이제 잘게." | 오케 | storeport `docs/careagent/shop-answers-20261228.md` | 가게 설정 파일은 오케가 만듦(진행) | Kyu 의 켜기 4번 걸음 |
| 12-29 07:11 "| 으로 진행사항을 보여주는게, 약간 어설퍼서 … 좀더 일반적인 기호로 바꿨으면해." | M1 | handoff 12-29 07:15 | M1-1219-II 발부(`━`) | 머지 뒤 설치 한 줄 → `ds wing on` 에서 |
| 12-29 07:28 "login 버튼과 log in with whatsapp number 자리를 바꾸는게 맞을것같아" · "Cancel by 칸은 안보여주는게 맞을것같아" · "다 자동으로 입력이 되게 해서, 고객은 진짜로 cancel 을 할건지 confirm 만 하게 했으면해" · "취소기한을 이미 넘겼으면 취소가 안된다고 하는게 맞을듯" | M2 | handoff 12-29 07:30 | M2-1219-ID 발부 | 머지 뒤 시험 Wing 에서 로그인 → 내 주문 → 취소 |
| 🔴 12-29 07:31 "기본인것들은 넣어줘야해. 이것 말고도 더 있다면 어떤건지 알려줘 … medusa 에서 제공하는건데, 우리 wing 에 반영안한것들 … 다른게 있으면 그것도 넣어줘야해." | M3 · M1 · M2 | handoff 12-29 07:45 | M3-1219-DM(빠진 것 표) · M1-1219-IJ(작은 넷) 발부 · 로그인 뒤 화면 단추는 M2 다음 일감 | 표가 나오면 Kyu 에게 목록과 정할 것 |
| 12-29 07:50 "CONFIRM NUMBER 가 검정색이여야 하지 않을까? 이미 CONFIRM 한 경우에는, MY ORDERS가 검정색이 여도 상관없을것같아." · "왜 Are these your orders? 은 어떤맥락에서 나온거지? 번호가 성공적으로 인증되었다고 성공메세지 혹은 / 실패 매새지가 나와야하는거 아닐까?" | M2 | handoff 12-29 07:55 | 보류 — M2-1219-ID 가 끝나면 로그인 뒤 화면 단추와 함께 발부 | 머지 뒤 시험 Wing 에서 번호 확인 |
| 12-29 07:43 (오케) 시험 Wing 의 시험 회원에 포인트 스위치 켬 · 확인된 번호 · 포인트 조금 — Kyu 가 포인트 화면을 한 번에 보게 | M1 | handoff 12-29 07:55 | 보류 — M1-1219-IJ 가 끝나면 발부 | `ds wing on` → My account 에 Points 줄 |
| 🔴 12-29 08:02 "픽업은, 카트에 추가되고나서, 카트에서 한번에 모든 품목을 픽업일자/시간을 정하는걸로 프로세스를 바꾸는게 맞아보여" · "픽업과 배송중 하나를 고를수 있도록 해줘야해 … 일반적인 전자상거래 프로세스를 따라가면" · "상품상세에서 … 수량을 입력하는게 없고" | M0 → 코딩 허브 | handoff 12-29 08:10 | M0-1219-HY(계획서 #988) → Kyu 09:00 "추천대로" → M0-1219-IB(일감 1 · 2) 발부 · 일감 3 · 4 · 5 는 그 뒤 | 머지 뒤 시험 Wing 에서 여러 개 담고 한 번에 픽업 고르기 |
| 12-29 08:02 "카트에서 숫자를 조절해보면, 속도가 엄청 느려. 그것은 따로 조사를 해봐야해." | M0 | handoff 12-29 08:10 | M0-1219-HZ(진단) 큐에 쌓음 | 고친 뒤 폰에서 수량 + / − |
| 🔴 12-30 09:34 "텔레그램에서도 맥북 프로처럼 모든 정보를 보여주게 해줄수 있어? 왜냐면 지금 어차피 테스트 단계 … 텔레그램에서는 주소나 아이디, 비번같은건 복사하기 좋도록 복사 버튼까지 … 그게 안되면 각기 다른 말풍선에 담아서" | M1 | handoff 12-30 09:40 | M1-1219-IS 발부(relay · IR 다음) | 머지 뒤 텔레그램에서 `ds wing on` |
| 🔴 12-30 07:10 (Wing 모든 화면의 아래 구성) "하단에, 자주쓰는 버튼(들)이 있고, 상담봇이 그 아래에 … 상담봇은, 항상 맨 밑에 있었으면해 … (상품 화면의) SELECT VARIANT 버튼과 상담봇 버튼의 거리감도 적당 … (장바구니) Go to Checkout 버튼과 상담봇 버튼이 분리되어있어 … (주문 정보) 상담봇 창이 위에, PAY WITH QRIS 가 아래에 — 내가 원하는것은 PAY WITH QRIS 가 위에, 상담봇이 아래 … (QR 화면) 상담봇 창이 아예 없어 … 어떤창에도 상담봇이 접근 가능할수 있도록" — 12-29 08:12 의 요구(묻기 칸 ~ 주 단추 간격)와 같은 자리: 차례가 뒤집힌다(#994 는 묻기 칸 위 · 단추 아래로 냄) | M0 | handoff 12-30 07:20 | Kyu 07:14 "추천대로" → M0-1219-IH 발부(디자인 문서부터) | 머지 뒤 시험 Wing 의 모든 화면 |
| 12-29 08:12 (주문 정보 화면의 묻기 칸) "이 단계에서 상담봇은, 가장많이 물어볼만한 질문을 질문 예제로 보여주는게 좋을듯 … 예를들어, pickup 에 대해서 궁금하신게 있으세요? 를 영어로" · 🔴 "그 밑에 PAY WITH QRIS 버튼과 너무 멀리있어. 이거 gap 을 줄여달라고 요청했던 과거의 건이 적용안된것같아."(12-25 의 간격 3/5 는 상품 화면에만 들어감 #780 — 주문 정보 화면에는 안 들어감) | 빈 허브 | handoff 12-29 08:20 | 보류 — 먼저 비는 허브에 발부(묻기 칸의 화면별 예시 글 · 묻기 칸 ~ 주 단추 간격을 모든 화면에서 상품 화면과 같게) + 오케가 본 것: 주문 정보 화면 맨 아래에 스타터의 "In your Cart" 요약이 다른 글꼴로 한 번 더 나옴 | 머지 뒤 시험 Wing 의 주문 정보 화면 |
| 🔴 12-29 07:31 "기본인것들은 넣어줘야해 … medusa 에서 제공하는건데, 우리 wing 에 반영안한것들" · 12-29 18:28 "resend 로 진행하자" (메일 업체 = Resend → 비밀번호 찾기 · 이메일 확인 · 이메일 바꾸기) | M0 | handoff 12-29 18:35 | 계획서 M0-1219-IG 발부 → Kyu 승인 뒤 일감 · Kyu: Resend 계정 · 도메인 설정 · 열쇠 | 계획서 뒤 시험 Wing 의 가짜 메일함으로 |
| 07:56 "메뉴에서 my account 가 맨 밑에 있는게 어색했고 … products 는 메뉴에서 빼도 될듯" · "whatsapp number 를 추가하면 포인트를 쌓을수 있습니다. 매장방문시 whatsapp 번호로 편리하게 포인트를 쌓고, 사용하세요! , 요런 비슷한 메세지가 있어야해" · 07:58 "전부 너의 추천에 따름." | M1 | storeport #932 본문 | storeport #932(리뷰 M2-1219-HB) | 쌓인 뒤 시험 Wing 에서 Kyu |
| 10:10 "wing 의 진행률이 궁금한데, 기본기(medusa에서제공하는 기능들) 를 더 추가한다고 했었는데 어떤것들을 했고 어떤게 남았나" · 10:32 "올려줘"(오케가 낸 7줄: 검색 · 주문 상세 · 내 정보 고치기 · 포인트 보기 · 주문 상태 · 결제 칸 미리 채우기 · 종류 · 사이트맵) | M1 · M0(차례로) | relay `r0/R0-1219-IW-report.md` 대사표 | 1 검색 M1-1219-HO · 2 주문 상세 M0-1219-HD 발부 / 3 ~ 7 미착수 | 아직 |
| 09:01 "너의 추천에 따름"(= **포인트 쓰기**(결제 때 차감)를 요구로 올려 두고 POS 작업을 다시 열 때 같이) — 지금은 쌓기만 되고 쓰기는 서버 · POS 에 없음 | 미정(POS 를 다시 열 때) | 이 줄 | 미착수(이연 · POS 와 같이) | — |
| (뒤에) 번호 확인을 코드 대신 "WhatsApp 으로 한마디 보내기" 로(오케 제안 · Kyu 07:58 동의) | 미정 | 이 줄 | 미착수(상담봇을 켠 뒤) | — |
| 07:27 "m3 허브 써도 됨" · 07:30 "테스트 포털은 더이상 안쓰거든 왜냐면 tower 가 테스트포탈의 새로운 버전이야" | 오케 | handoff | 적용됨(M3 사용 · 포털에 일감 안 냄) | — |

## 🔴 12-17 12:22 WIB Kyu — 설계심 개선 최우선
> 앞으로는 설계심 개선을 최우선으로 진행해줘. 왜냐면 설계심에 잘 개발되면 pos와 고객화면 말고도 다른 인접 어플리케이션 전부 개발속도가 빨라질것으로 기대하거든

| 원문 요지 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| 설계심 개선 최우선 — 설계심 일감은 두 글자 우선 ID 로 각 허브 큐 맨 앞 · 비는 허브는 설계심 2단계 남은 일감(D · G · G') → 설계심 품질 바탕(e2e "⌘A 승인" 흔들림 1/9 · #322 CI e2e 잡 없음 등) 순 · R0 는 설계심 PR 리뷰 우선(예외 storeport #610 손님 돈) | 오케 | plan.json `priority` · handoff-20261217 0절 상시 규칙 | 12:35 발부 C M2-1217-AE · D M3-1217-MA · E M0-1217-PA · F M1-1217-TA | — |
| (a) 타임라인에서 화면 · 액션 Shift 선택 말풍선 (12-17 원문 "화면이 존재하지않지만, 프로세스흐름상 … shift + 클릭이나 shift+드레그로 …") | M2 · M3 | docs/plans/sim-stage2-plan-20261217.md 4(a) | C M2-1217-AE · D M3-1217-MA 발부 | 착지 뒤 |
| (d) 진짜 상태 (12-17 원문 "오케의 상황을 계속 알려주는 장치가 있어야해 …") | M0 · M1 | 같은 계획서 4(d) | E M0-1217-PA · F M1-1217-TA 발부 | 착지 · F 설치 뒤 |

### 12-17 20:40 WIB Kyu — 설계심 사이드바 재구성 (실기 중 · "권고대로.")
> 1. 보낸 말풍선 : 이건 의미가 없어. 눌러도 뭐 반응도 안해.  (그냥 이거는 없에는게 좋을듯)
> 2. 제안과 /접수 상태, 경로목록중에서 가장 많이 쓰는 것을 상단에 올려야할듯해. 내 생각에는 제안일듯. 그리고 이게 내용이 많아지면, 화면이 아래로 너무길어질수있을듯. 이것은 너의 제안이 필요.
> (오케 제안에) 권고대로.

| 원문 요지 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| 사이드바: '보낸 말풍선' → '진행 중'(안 끝난 것만 · 상태 점 · 답 오면 빠짐 · 누르면 대상 화면/답 이동 · 비면 숨김) · 순서 제안 → 진행 중 → 경로 목록 · 접수 상태 맨 아래 한 줄 고정 · 제안 칸 고를 것만 + '지난 제안 N개' 접힘 · 칸 접기/펼치기(개수 · localStorage · 경로 목록 기본 접힘) · 칸 최대 높이 + 칸 안 스크롤 | M1 | decision-kyu-answers-20261217-0501.md 12-17 20:40 · queue/m1/M1-1217-AD.md | M1-1217-AD 발부 | 착지 · 머지 뒤 |
| (오케 실기 관찰) 감시 장치 전 옛 말풍선 "아직 아무도 안 봄 · N분째" 영원히 → "이전 기록 · 상태 기록 없음" 회색 · 타임라인 손님 화면 줄이 POS 동작으로 화면이 바뀌어도 "—" 진단/고침 | M2 | queue/m2/M2-1217-AO.md | M2-1217-AO 발부 | 착지 · 머지 뒤 |

### 12-17 12:24 WIB Kyu — 설계심 범용화
> 응 다른 앱들도 설계심에서 쓸수 있도록 범용적으로 설계해야해 체크해줘 특히 앞으로 careagent, wing, 그리고 todoboss앱 까지도 다 붙일거야

### 12-17 12:32 WIB Kyu — 순서 승인 · Todoboss 모바일 조건
> 1. 권고대로 따름 2. 응 조건으로 넣어줘 다양할수록 좋아

| 원문 요지 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| 설계심 범용화 — CareAgent · Wing · Todoboss 도 붙일 수 있게 · U1~U14 일감 표 = [진단 4절](../docs/plans/sim-generalization-diagnosis-20261217.md) | M0 · M2 → 전 허브 | docs/plans/sim-generalization-diagnosis-20261217.md · plan.json held "설계심 범용화 U1~U14" | U1 M0-1217-PB · U2 M2-1217-AF 발부 · U3~U14 대기 | — |
| 진행 중 2단계 일감에 범용 5항(intake app · 모든 레인 · whereOf 레인 3 · 레인 사진 · 앱 이름 금지) | M0 · M1 · M2 · M3 · R0 | 진단 5 · 6절(리뷰 체크리스트) | PA · MA · AE · TA 모두 이미 시작 → 네 PR 리뷰 때 진단 6절 체크리스트로 판정 | — |
| 순서(12:32 "권고대로 따름"): 2단계 C·D·E·F → U1·U2 → G(+G') → U3~ → U8 두 번째 앱 시범 = Todoboss web-admin | 오케 | plan.json priority · held · 진단 4절 | 발부 중 | — |
| Todoboss 모바일 기술 선택 조건(12:32 "응 조건으로 넣어줘") — 웹으로도 내보낼 수 있는 스택(예 RN/Expo web export)이어야 설계심에서 띄울 수 있다 · 순수 네이티브는 Maestro 등 후순위 · 덧말 "다양할수록 좋아" = 설계심이 붙일 수 있는 앱 종류(웹 · 대화 · 이벤트 · 모바일 웹 내보내기 등)가 넓을수록 좋다 | 오케 · Todoboss | 진단 3절 · U2 [REQ] 7 · 11 | U2 M2-1217-AF 계획서 | — |
| 12-18 06:07 JST "2. 권고대로" — U2 계획서 relay #335(어댑터 계약 v3) 승인 · Q1~Q8 권장안 · Q5 = Kyu 가 허브의 todoboss 리포 접근 허락 | 오케 → M0 · M2 | ledger/decision-kyu-answers-20261218.md · 계획서 0-2절 | #335 머지 7bd78ca36 · U3 M0-1217-AA · U9 M2-1217-AR 발부 | — |
| 12-18 06:07 JST "3. 권고대로" — 설계심 화면 시험(103개)을 PR 마다 자동으로 (B) Mac relay 용 self-hosted 러너 + 막는 설정 5가지 | M3 → Kyu | plan.json H-1218-01 · K-1218-01 | M3-1217-X 발부(PR 까지만) · 등록은 Kyu 단계 뒤 | — |
| 12-18 06:07 JST "1. 권고대로" — 백로그 6번 말풍선 창 크기 (가) 기본 폭 줄이고 [접기]로 한 줄(떠 있는 창 유지) | M0 | plan.json H-1218-02 · ledger/held-queue-20261217/M0-1217-AB.md | 보류(#351 머지 뒤 발부) | — |

## 12-11 Kyu 원문 (오케 창 · Air 허브 이전일)
| 원문 요지 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| "B 가 나을듯" — tmux 는 허브마다 세션 1개, MBP cmux 칸마다 하나씩 보기(11:41) | M1 | #226 docs/hub-runner.md | #226 ✅ | 0j |
| "air 에서 작업이 돌아가는게 cmux 에서 보였으면 해"(12:55) · 보면서도 투입돼야 함 | M1 | — | M1-1211-D 진행 | 0j |
| "지금은 바꾸지 않겠어"(12:55) — 러너 구조 전환은 보류 | 오케 | work-queue 8 | — | — |
| "맥북에어를 사무실로 … 한달간 여기다 두고 원격으로"(15:52) · 제대로 처리하는지 + MBP 로 모니터링 가능한지 시험 | 오케·M1 | 이 표 | Wi-Fi ✅ | 0j · 1 |
| 정전·회사 인터넷 장애 걱정(16:06) — 자동 복구 여부 | M1 | 이 표 | 0m(끊김 경보) | 1(재부팅·자동부팅) |
| 하루 2회 검증 대상을 ci-watch 아닌 tower 로 · 개발 환경 문제는 자동으로 고치기 "A"(16:40대) | 예약 작업 | trig_01RLK29Z… 프롬프트 | V2 | 12-12 11:41 첫 실행 |
| 출국 중 워크플로: 밤에 설계심 테스트·말풍선·성공/실패 기준 → 낮에 구현 → 저녁 최종 테스트 요청(16:59) | 오케 | work-queue T1a·T1b | T1a 진행 | — |
| 설계심 서버는 상시(Air/iMac) · MBP 는 브라우저만 · 주간 오케 1시간마다는 **토요일 저녁부터**(17:08) | 오케·M2 | work-queue T1a·T1b | M2-1211-F | — |
| "둘 다 준비하고 한가한 쪽으로"(17:13) → 오케 수정안(주/예비 · 장애 시만 전환) 동의 → M2 진단 뒤 **주 Air · iMac 예비 나중** 동의(17:33) | M2 | plans/sim-always-on-20261211.md | PR #238 | Air 설치 뒤 |
| 경보는 ntfy 대신 **텔레그램** · 받고 바로 조치까지(17:29 · 예전 요구 재확인) | M1·오케 | docs/hub-runner.md | #237 ✅ · 0n Air tg 세션 ✅ | 경보 시험 ✅ · 조치 실기 ✅(20:58 상태 확인 · 20:59 러너 링크 복구) |
| tower 를 GitHub 로 바꾸되 GitHub 호출 낭비 금지(20:48) | M1 | — | M1-1211-I 검수 조건 | — |

## 🔴 12-01 설계심 v2 (원문·결정 = [decision-sim-v2-20261201](decision-sim-v2-20261201.md) · 시안 = sim/design/v2-mockup-20261201.html)
| 항목 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|
| 문제1 손님 화면 연동 · ①~⑧ · 🔴 회귀 금지 | M3(계획) → 라운드별 | M3-1201-D 계획서 | — | Kyu |

## 🔴 11-27 15:38 Kyu 손님 화면 실기 (원문 = [decision-kyu-cd-test-20261127-1538](decision-kyu-cd-test-20261127-1538.md))
| 항목 | Kyu 원문 요지 | 소유 | 상태 |
|---|---|---|---|
| 🔴🔴 POS 칩 입력 중 "…" (WhatsApp 방식) | "여러번 이야기했거든 … 다시 살려달라고 여러번" | M3 (fork#288) | CI 정리 중 → 머지 → 실기 |
| 🔴 Correct 후 적립 완료 화면 대신 Welcome (오전 버그 재현) | "적립완료 화면이 안나오고 초기화면으로 이동" | R0-Q 진단 → M0 | 진단 |
| 키패드 등장 부드럽게 | "더 빨라졌어. 뭔가 위압적이야" | M0 | M0-M 뒤 |
| Ask again 때 영수증 애니메이션 없이 | "이미 나와있는상태로" | M0 | M0-M 뒤 |
| Re-enter = 다시 입력 허용(화면 살아 있는 동안) · 이전 번호 적립 취소+새 번호 적립 · 변경 기록 | "캐시어의 결정에 의해서 Re-enter … 다시 번호를 입력할수 있게" · 15:41 조건 ㅇㅋ | M0(서버) | 진단 → M0 |
| POS "Unexpected text node" 빨간 오류 없애기 | "이거 없에고싶어" | M3(fork) | R0-Q 출처 진단 → M3 |
| 보이는 주문 번호 #N (Order #215) | "아직 215로 찍힘" | M0-M(손님 화면) · 영수증 R2/R3 | 진행 |

## 🔴 11-19 12:50 CI 클라우드 넘기기(overflow) — 결정만 되고 구현 누락 (재언급)

Kyu 원문(11-19 12:50): "큰 작업 CI 에 작업이 쌓이지 않도록, 기존에 작업이 돌고있어서, 신규CI 작업이 Queue 에 들어가는경우에, 그런 작업은 클라우드CI(github) 을 사용하자고, 그리고 5개까지 허용하고나서 그거 이상이면 나에게 물어보자고 이미 정의했는데, 왜 queue 에 CI 작업이 쌓였지?"
원 결정: [decision-ci-cloud-overflow-20261118](decision-ci-cloud-overflow-20261118.md) (하루 5건 · 6건째 Kyu 문의 · 무응답 = 로컬 대기 + 계속 문의) · handoff-20261118-evening "#369 머지 → overflow 구현 라운드"
누락 원인(오케): 11-19 #369 머지(dfa7788) 뒤 overflow 구현 프롬프트를 발부하지 않음 · 원장에 미등재 상태로 handoff 메모에만 있었음.
| 항목 | 소유 | 상태 |
|---|---|---|
| heavy 러너 busy/대기 시 GitHub 클라우드로 자동 전환 · 하루 5건 카운트 · 6건째 Kyu 문의 | M2 | 구현 ✅ M2-1119-M (#394 · ubuntu 실측 2m25s · 한도 5+extra · 초과 라벨) · R0 리뷰 → 머지 대기 |

## 11-17 08:22 전화번호 = 손님 식별 키 (storeport #320 계획서 · M0-1116-AS + BB) — 이 절이 최신

Kyu 원문(11-16 23:03): "나는 1명인데 3명의 유저에게 매출 로열티가 나뉘어서 쌓여버렸음 … best practice 해법이 있어? 결국 국가번호와 진짜 전화번호를 나누어서 관리해야할듯해."
Kyu 원문(11-17 08:22): "Q2~Q4는 권장대로" → **Q2 = (a) 병합 시 비어 있는 쪽 채우기(있는 값 덮어쓰기 금지)** · **Q3 = (a) 당분간 인도네시아(+62) 모바일 번호만(libphonenumber 도입 안 함)** · **Q4 = (b) R4 dry-run 은 오케 · `--apply` 는 Kyu 터미널**.
Q1(운영 DB `*2480` 3레코드 조회 · SQL = #320 §7) = **Kyu 나중에 실행 — 대기**.

| # | 항목 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|---|
| PH-R1s | 서버: phone-id 확장 + findCustomersByPhone + POST /admin/pos/customers + GET /admin/pos/customers/search (W9·S7 서버 입구) | M0 | #320 §6 | **M0-1117-A 발부** | — |
| PH-R2s | 서버: orders-list q 정규화(S1) + 로컬 maskPhone 제거(R3 일부) | M0 | #320 §6 | **M0-1117-B 발부** | Admin Orders 081… 검색 |
| PH-R1f | fork: Add new customer → 서버 입구 + 번호 칸 숫자패드 + 검색 교체(W9·S7) | M3 | #320 §6 | **M3-1117-A 발부**(M0-1117-A 머지 뒤 머지) | iPad Add new customer · 검색 |
| PH-R2f | fork: Orders 탭 검색 → /admin/pos/orders-list(S8) | M3 | #320 §6 | **M3-1117-B 발부** | iPad Orders 검색 |
| PH-R3b | 백필 스크립트 정규화 + `--rewrite-phone` | M0 | #320 §R3 | ⏸ R4 와 함께(Q1 대기) | — |
| PH-R4 | 중복 손님 병합 스크립트(dry-run 기본 · Q2 채우기 규칙) + link-customer-order S2 레거시 조회 | M0 | #320 §R4 | ⏸ **Q1 대기** | dry-run 오케 → apply Kyu |
| PH-R5 | customer.phone full unique 인덱스 | M0 | #320 §R5 | ⏸ R4 운영 적용 뒤 | — |
| PH-anc | anchor(W1·S3) 정규화 | M0 | #320 §6 | ⏸ 후순위(매장 미사용) | — |

## 11-14 09:23 Kyu K1 실기 반영 (원문 = [decision-k1-qris-20261114](decision-k1-qris-20261114.md))

| # | Kyu 원문 요지 | 소유 | 상태 |
|---|---|---|---|
| K1 | QRIS 기본 결제 재실기 (storeport #247) | M0 | ✅ 실기 통과 11-14 |
| N1 | "성공하고나서 영수증화면으로 (즉,Payment successful) 가는게 아니라, Orders 화면으로 가" | M3 | ✅ Kyu 12:52 실기 "checkout 이 있어. 정상!" · "Simulate Payment (test) 성공." → fork #132 머지 0539f5b |
| N2 | "Paid 가 아니라 Captured 라고 표기됨. Paid 로 고치는게 좋을듯" | M2 | ✅ storeport #249 머지 0d58850 (R0-EA APPROVE) · Kyu 배포 후 Admin 확인 |
| R1 | 나눠결제 QRIS R1 (서버 split 가드 해제) | M0 | ✅ storeport #248 머지 181a532 (R0-ED APPROVE · CI 초록) · 서버 단독 · 실기는 R3 뒤 |
| R2 | ✅ 나눠결제 QRIS R2 storeport #251 머지 82ac983 (Kyu 15:16 "머지해") · /fulfill 부분출고·/return 재고위치 기존 버그 수정 포함 |
| R2-old | M0 | #251 R0-ED APPROVE · pos-integration 초록(e542085 · 160 pass) · BY 가 /fulfill 부분 출고·/return 재고 위치 기존 버그 수정 → R0-1105-EG · ✅ R3 fork #134 머지 6855e0a (R0-EE APPROVE · CI 4 초록) · 실기 7종 대기 |
| L1 | 🔴 로열티 1단계 (decision-loyalty-20261114 · 적립금 장부 · 점원 번호입력 · 손님용 앱/화면 · Admin 파라미터) | M0 | 진단 발부 M0-1105-BZ |
| C1 | (Kyu 10:00 선택) "고객·포인트·WA 영수증 계획서" | M1 | ✅ storeport #250 머지 044017f · 열린 질문 Q1~Q8 Kyu 결정 대기 |
| R3 실기 | 나눠결제 QRIS 실기 7종 (계획서 §6-1) | Kyu | **실기 가능** (R1 #248 · R2 #251 · R3 #134 머지) |
| RUN | 러너 v7.3 교체 | Kyu | ✅ 15:16 |
| C2 | (Kyu 10:00 선택) "매장 투입 준비 점검표" | M1 | ✅ fork #133 머지 bc29c8a |
| C3 | (Kyu 10:00 선택) "품질 일만" | M3 | ✅ fork #138 머지 d64f14b |
| C4 | (점검표 · Kyu 13:02 "계속 작업지시 내려서 허브들 일하게 시켜줘") 오프라인 배너 | M2 | ✅ fork #135 머지 9532dc6 (R0-EH "재빌드 전 머지 안전") · **Kyu EAS 재빌드 후 실기** |
| C5 | (점검표) QRIS 라이브 전환 런북 · Sentry 런북 | M1 | ✅ QRIS 라이브 런북 fork #136 머지 42325a7 (Simulate 버튼 라이브 숨김 안전) · ✅ Sentry 런북 fork #137 머지 3374168 |
| K2 | #131 실기: View order "성공" (Kyu 09:55) | M3 | ✅ #131 머지 c8ed669 (오케 · Kyu 09:55 "4시간동안 머지는 … 너 마음대로") |
| N3 | (K2 실기 09:35) "Process payment 버튼이 있는 화면에 상단이 뒤로가기 버튼이 그냥 <  라고만 되어있어 … < Checkout  이런식으로 버튼명이 되어있길 기대했었어. 근데 그게 없어짐." | M3 | ✅ Kyu 12:52 실기 "checkout 이 있어. 정상!" · "Simulate Payment (test) 성공." → fork #132 머지 0539f5b |
| N4 | (오케) dev-refresh.sh 가 master 전용이라 PR 실기 때 우회 필요 → PR 실기 옵션 | M3 | ✅ Kyu 12:52 실기 "checkout 이 있어. 정상!" · "Simulate Payment (test) 성공." → fork #132 머지 0539f5b |

## 11-13 06:35 Kyu 회신 반영 (이 절이 최신 · 원문 = [decision-next-big-20261113](decision-next-big-20261113.md))

| # | 항목 | 상태 |
|---|---|---|
| K1 | storeport #233 머지 | ✅ Kyu "머지 결정" → 오케 squash 머지 **#233 = 03226a1 · #236 = 19f38d5** |
| K3 | 실기: QRIS 테스트 결제 | **Kyu 실기 대기(지금 가능)** — Railway 배포 2~3분 뒤 iPad QRIS → QR 화면 하단 "Simulate payment (test)" → 수 초 내 영수증 · Admin 주문 Paid · Xendit Webhook Logs 200 |
| K2 | 실기: fork #118 결제수단 아이콘 | **부분 통과** — 아이콘 있음 ✓ · 크기 불변 ✓ · 나눠결제 화면 동일 ✓ · 남은 1개 = 선택된 버튼(배경 옅은 검정)에서 아이콘이 흰색으로 보이는지 Kyu 재확인 |
| K8 | 러너 재설치 | ✅ Kyu 완료 |
| K4 | 다음 큰 덩어리 | ✅ 결정 = **EAS 새 앱 빌드만** · 현금 서랍 = 당분간 불필요(범위 밖) · BT-58D 프린터 = 이연 → **M2-1105-BE EAS 계획서(코드 없음) 발부** |
| K7 | CI 비용 절감 | ✅ 종결 = 안 함 |
| K5 | 외부 신청 3건 | Kyu 나중에 |
| K6 | 11-12 실기 잔여 | Kyu 나중에(다음에 몰아서) |
| — | M2-1105-BD(vitest 2 fail) | 착지 · fork #122(clean · CI 4종 pass · 원인 = #114 `action`→`sameShift`) → **R0-1105-DH 리뷰 발부** |

이연 갱신: R0-CJ-3/4 · #236 실제 DB 케이스 · fork lint warnings 46 = 이연 → 발부(위) · BLE 프린터(BT-58D) = Kyu 11-13 "나중으로" · 현금 서랍 = Kyu 11-13 "당분간 필요없을듯"(범위 밖) · EAS 재빌드는 이연 → 진행(계획서 단계).
Kyu 06:38 원문: "모든 허브들이 놀고있는데, 테스트없이는 투입할 프롬프트가 없어?" → 품질 일(제품 동작 변경 0 · Kyu 실기 불필요) 발부: **M0-1105-BM**(#236 실제 DB 통합 테스트) · **M1-1105-BN**(R0-CJ-3/4 · 보이는 금액 변경 시 계획서만) · **M3-1105-BP**(fork lint warnings 46) · **R0-1105-DI**(#232 판정).
**다음 ID**(쓰기 전 queue 폴더 확인): M0-1105-BN · M1-1105-BO · M2-1105-BF · M3-1105-BQ · R0-1105-DJ

## 11-13 현재 상태 (05:40 판 · 위 06:35 절이 최신 · 출처 = handoff-20261113.md 05:40 WIB · 아래 11-11 절 이하는 이력)

**한 줄**: 모든 허브 idle(진행 프롬프트 0) · 남은 것 = Kyu 결정·실기 + fork vitest 2 fail 수정(M2-1105-BD 발부).

### Kyu 할 일 (우선순 · 상태판 kyu_tasks 와 같은 내용)
| # | 항목 | 내용 |
|---|---|---|
| K1 | **storeport #233 머지 결정** | Admin POS Settings "Payment integrations" Xendit 키 저장 화면. R0-1105-DE APPROVE(AES-256-GCM · 끝 4자리만 표시 · 해석기 단일). 돈/설정이라 Kyu "머지해" 필요 → 오케가 #233 → **#236**(R0-1105-DG APPROVE · #233 의존) 순서 머지 |
| K2 | 실기: 결제수단 버튼 아이콘 (지금 가능) | `cd ~/projects/agilo-fork-test && git pull && bash scripts/dev-refresh.sh` → iPad 결제 화면 Cash/Card/QRIS 글자 오른쪽 아이콘 · 선택=흰색 · 크기 불변 · 나눠결제 화면도 (fork #118) |
| K3 | 실기: QRIS 테스트 결제 (K1 후) | Railway 배포 후 2~3분 → iPad QRIS → QR 화면 하단 "Simulate payment (test)" → 수 초 내 영수증 · Admin 주문 Paid · Payments QRIS 1줄 · Xendit Webhook Logs 200. 실패 시 웹훅 코드(401 토큰 · 400 금액 · 503 env) |
| K4 | 결정: 다음 큰 덩어리 | 오케 추천 = EAS 새 앱 빌드 + BT-58D 프린터·현금 서랍(옛 dev client 때문에 새 네이티브 기능마다 우회 중 · Apple Individual 승인 완료) |
| K5 | 외부 신청 3건(리드타임 김) | Xendit "Verify Your Business"(CV 서류) · Meta WhatsApp Business API 번호(CareAgent) · MTI(Mandiri) EDC 연동 API·테스트 환경 문의 |
| K6 | 실기 잔여(11-12) | #224 세금(Admin Tax 줄 · Outstanding 0 · 환불에 세금 포함) · 앱 #111~#114 확인 · Stock cleanup: 11-13 저녁 #82~#85 가 Open orders 에 나오는지 · #81 Stale 칸 Release |
| K7 | 미답 질문 | CI 비용 절감(Playwright 조건 실행·캐시·취소) "줄여"/"아니" |
| K8 | 러너 재설치(허브 전부 idle 일 때 — 지금 가능) | `cd ~/projects/curiocity-relay && git pull && bash scripts/hub-runner-install.sh` (all.json last_error "runner-folder change pending Kyu install") |

### 11-12 밤 ~ 11-13 새벽 프롬프트 결과
| ID | 내용 | 결과 |
|---|---|---|
| M0-1105-BJ | QRIS 시뮬레이션 런북 | storeport #235 머지(docs) · 단 "대시보드에서 pr_id 복사"는 실제 불가였음 |
| M0-1105-BK | QR 화면 Simulate 버튼(서버+앱) | fork #119 머지 · storeport #236 K1 대기 |
| M0-1105-BL | #236 세션 조회 키 버그(항상 404) 수정 | #236 에 포함 · 단위 10/10 |
| M1-1105-BL | #233 리베이스 | CI 초록 · K1 대기 |
| M1-1105-BM | fork master lint | #121 머지(errors 0 · warnings 46 유지) · vitest `void-refund-nav-bc` 2 fail 보고 → M2-1105-BD |
| M2-1105-BC | 환불·반품·내비 자동 테스트 | storeport #237 · fork #120 머지 |
| M3-1105-BM | fork assertions | #117 (허브가 직접 머지 — 규칙 위반 · device-incidents 기록) |
| M3-1105-BN | 결제수단 버튼 아이콘(Kyu 23:55) | fork #118 머지 → **실기 필요 K2** |
| M3-1105-BO | #118 playwright 타임아웃 | #118 에 포함 |
| R0-1105-DE · DF · DG | #233 · #118/#119/#236 · #236 수정분 리뷰 | 전부 APPROVE 상당 |
| **M2-1105-BD** | fork master vitest `void-refund-nav-bc` 2 fail 수정(테스트만) | **발부 11-13**(queue/m2/M2-1105-BD.md) |

### 판정 필요(오케)
- **storeport #232** `test(pos): 건네기 전 전액 환불 → reservation ghost 재현 (M2-1105-BB)` — **OPEN · handoff 에 언급 없음 · 판정 필요(오케)**. 내용: `/refund` 전액이 order.cancel + reservation 정리를 안 해 pending + 예약 잔류(#81 모양) 재현 · `it.failing` 2건(#BB-refund · #BB-stale). 수정 제안 = refund/route.ts 에 void R3 패턴(cancel + deleteReservationItems) 또는 stale 조건에 `payment_status==='refunded'`. 테스트 PR 머지 여부 + 서버 수정 발부(M0) 결정 필요. (M2-1105-BC #237 의 "BC-1 stale 보존"과 겹치는지 확인)

### 제품 결정 정본 (11-12~13)
- [decision-qris-20261112](decision-qris-20261112.md): QR 15분 · 자동 재발행 OFF · Admin POS Settings "Payment integrations" · 테스트 env fallback
- [decision-refund-nav-20261112](decision-refund-nav-20261112.md): 결제 주문 항상 Void+Refund · 미출고 환불 = 예약 해제 · 뒤로가기 모양 불변 · 제목 안 겹침 · View order → Orders 탭+상세
- [decision-split-delivery-test-20261112](decision-split-delivery-test-20261112.md): F1 결제수단 아이콘 · F2 Done 토스트 · F3 상세 Done
- **[decision-payment-icons-qris-sim-20261113](decision-payment-icons-qris-sim-20261113.md)** (신규):
  - Kyu 11-12 23:55 원문: "Payment 할때 Cash Card QRIS 옵션 고르는 버튼에도 Text 오른쪽에 아이콘을 넣어주었으면해." → fork #118
  - Kyu 11-13 00:09 원문: "xendit 에서는, Payment Requests 된 레코드가 없어" → 테스트 결제 버튼(fork #119 · storeport #236)
- Xendit: CurioCity 명의 테스트 계정(MEROS · CV · Test Mode) · 라이브/법인 구조는 첫 외부 고객 때 · 웹훅 = `https://api.meros.id/hooks/payment/xendit`(전부 200) · Railway `XENDIT_SECRET_KEY`·`XENDIT_WEBHOOK_TOKEN` 설정됨
- Stock cleanup 기준시간 선택 = 불필요

### 마일스톤 (Kyu 11-13 00:18 질문에 답한 것)
Xendit 끝 = Anchor 결제의 "테스트 모드" 완성까지. 남은 큰 것:
- Anchor: QRIS live(Xendit KYC · xenPlatform 구조) · 카드 EDC(MTI) · 프린터·서랍(EAS) · 고객·포인트·WA 영수증(라운드 C · 적립률/동의 문구 Kyu 결정) · 매장 투입 준비(상품·재고·직원 계정·Admin 리브랜딩 잔여)
- Wing(경량 온라인 주문 · 픽업 예약) 미착수 · CareAgent(WA) 미착수(Meta 번호 승인 외부 대기)

### 이연 (문서화 ○ · 구현 ✗ · 실기 ✗)
R0-CJ-3/4(세금 fallback 마커·다품목 정밀도) · split+QRIS 환불 · /refund-retry QRIS A안 · #236 pos-integration 실제 DB 케이스 · fork lint warnings 46 · BLE 프린터 · EAS 재빌드(Share PNG)

### 운영 규칙 신규(11-12~13 · 상세 handoff §5)
머지는 오케 몸 — 허브 PR 머지 금지 · 리뷰어 커밋·머지 금지 · ID 발급 전 `queue/<hub>/` 기존 파일 확인 · 리뷰 "주의/필수 아님"도 오케 판독 · fork 체크 API 403 → mergeable_state + 허브 리포트로 판정 · 머지 승인: 돈·재고·설정 = Kyu "머지해" / 그 외 R0 APPROVE + 새 CI 초록이면 오케 / docs-only 오케 바로.

**다음 ID**(쓰기 전 queue 폴더 확인): M0-1105-BM · M1-1105-BN · M2-1105-BE · M3-1105-BP · R0-1105-DH

## 11-11 통합 — P6·배달·결제 화면 (결정 파일 6개 · 원문은 각 파일 유지)

결정 정본(링크): [decision-p6-20261110](decision-p6-20261110.md)(환불·보이드·분할 Q1~Q5 · CARD 단말기 VOID/REFUND = PIN 없음 · 실패/CASH/QRIS = 현금 + 매니저 PIN · PIN 4자리 하루 1회 · Admin 표시) · [decision-p6-split-20261111](decision-p6-split-20261111.md)(S1~S4 "전부 권장." · 최대 2 tender · CASH 포함 시 PIN · 환불 현금부터 · 선주문과 상호 배타) · [decision-delivery-ui-20261110](decision-delivery-ui-20261110.md)(배달·선주문 결제 완료 화면 Hand over 제거 · courier 없는 fulfill 서버 거절 · 상태 표시 이름) · [decision-checkout-ui-20261111](decision-checkout-ui-20261111.md)(실기 A 원문 · 영수증 폭 🔴 2회째 · 경로 제목 · 현금 버튼 확정 규칙) · [decision-p6-test-20261111](decision-p6-test-20261111.md)(P6 실기 B 절차 · PIN 위치 변경 16:28) · [decision-refund-failure-20261111](decision-refund-failure-20261111.md)(환불 중간 실패 = A안 "남은 금액 다시 환불" · 17:53).

### ✅ 완료 (머지 · 실기 통과)
- ✅ 배달 결제 완료 화면 Done · Orders 목록 Awaiting dispatch · 주문 상세 상태 이름 — fork **#79 #83** 머지 · 실기(주문 상세) 통과 11-11.
- ✅ P6 서버 void/refund/반품 — storeport **#207 #208** 머지 · 앱 fork **#77 #80 #84** 머지(11-11). 401/423 키 정합(#77 · remaining_attempts/locked_until) 포함.
- ✅ 결제 화면 3건(영수증 폭 · 머리줄 Order #N · 현금 빠른 버튼) — fork **#85** 머지 · 실기 통과 11-11. (영수증 폭 🔴 2회 요구 해소)
- ✅ storeport **#209** 머지.
- ✅ 실기 A(11-10~11) 통과. (머지 sha 는 각 PR 페이지 참조 — 이 원장에는 미기재)

### 🔄 진행 중
- **P6 실기 B**(Void·환불·매니저 PIN · 상태판 K-1111-p6-test · 보류) — **Void 버튼 무반응(fork #86 · M3-1105-AJ · 원인 = 열린 시트 위에 PIN 시트(RN Modal) 중첩) 머지 뒤 오케가 "시작" 안내**. → R0-1105-BH 리뷰 대기.
- **[M3] P6 실기 B — PIN 숫자 키패드·칸 건너뜀 (decision-p6-test-20261111 17:12)** — 상태: 발부 **M3-1105-AL** · Kyu 원문: "void 시험에서 Manger PIN 을 입력하는 부분이 있는데, 비번 4자리를 입력하는 박스가 나오고 입력할수 있는 키보드가 나오는데, 문제는 키보드가 너무 큰게 나와. 즉, 숫자 키패드만 나오면 되는데, 알파벳까지 입력할수 있는 전체 키보드가 나오면서 화면을 다 잡아먹어. > 그냥 숫자 키패드만 나오도록변경. 그리고 숫자를 입력해보니, 숫자를 입력하는 칸이 4개가 있는데, 첫째 칸에 숫자를 입력하니 2번째 칸으로 커서가 넘어가는게 아니라 3번째 칸으로 넘어감. 내가 다시 포커스를 2번째 칸으로 옮겨서 숫자를 입력하니 4번째 칸으로 커서가 움직임. 이거 문제야. 원인파악해서 고쳐줘."
- **[M3] 키패드 재활용 (decision-p6-test-20261111 17:15)** — 소유 M3 · 상태: M3-1105-AL 진행 중 — 답 받은 뒤 기존 키패드 재활용 반영 · Kyu 원문: "앱 안에서 숫자 키패드가 따로 있었어. 같은 키패드를 쓰면될듯. 재활용필요!"
- **[M1] Void 실패 (decision-p6-test-20261111 17:15)** — 소유 M1 · 상태: **M1-1105-AS 발부**(11-11 17:22 WIB · #212 머지 c1148df 이후 main 기준) · Kyu 원문: "Void 도 실패야. order has active fulfillment ... 라는 검은 알약 toast 메세지가 나옴."
- **[M0] 환불 중간 실패 = "남은 금액 다시 환불" (decision-refund-failure-20261111 · Kyu 17:53 WIB)** — 소유: 서버 M0 · 앱 버튼 M3(서버 계약 착지 후 나중) · 상태: **M0-1105-AM 발부**(storeport #214 이어서 · R0-1105-BK CHANGES 반영 · AL 은 changes) · Kyu 원문: "A (권장): 지금 방식에 "남은 금액 다시 환불" 버튼을 더해" · 카드 환불은 비가역이라 진짜 롤백 불가 → 부분 환불은 기록·재시도 가능하면 허용 · S3(CASH 먼저) 유지.
- **Admin PIN = 왼쪽 메뉴**(Kyu 11-11 16:28 원문 "왼쪽 메뉴 방식으로 변경." · 11-11 15:17 의 "오른쪽 위 4자리 버튼" 요구를 대체 · 하단 카드 제거 · 페이지에 오늘 PIN 크게 + 다음 변경 시각 + 매장 + 날짜 · WIB 자정 자동 갱신) — storeport #211(M1-1105-AQ · DOM 주입)은 **머지 없이 닫음** → **M1-1105-AR**(공식 Admin UI route · 사이드바) 발부. 원장 대사 = "Admin PIN 위치 = 왼쪽 메뉴 (decision-p6-test-20261111 16:28)". ✅ 실기 통과 11/11 17:06 (#213 e5e2449)
- **나눠 결제**(P6 3차 · S1~S4 서버) — storeport **#212**(M0-1105-AJ) → R0-1105-BI 버그 2건 지적 → M0-1105-AK 수정 → R0-1105-BJ 재리뷰 APPROVE → **#212 머지 c1148df**(11-11). 앱 fork **#87**(M3-1105-AK · 나눠 결제 UI)은 R0-BJ CHANGES(split-tender/[draftOrderId].tsx:66 prettier lint 오류) — 수정 후 머지(#212 머지로 조건 충족). 후속: 영수증 renderer(M0-AK) · 앱 Pay in parts UI(M0-AL) · 추가 통합 시나리오(M0-AM).
  - **이연(M0-1105-AK · 11-11) — M0-1105-AL 진행**: 환불 때 나눠 결제 품목 몫이 원 결제 한도보다 크면 환불액이 먼저 잘리고 다른 결제 수단으로 재분배가 안 됨(`return/route.ts:262` refundableCap · test #68 skip) — M0-1105-AL 진행.
  - **이연(R0-1105-BI) — M0-1105-AL 진행**: 환불이 여러 결제에 걸쳐 일부만 실패하면 롤백이 없음(multi refundPaymentWorkflow 부분 실패 무롤백) — M0-1105-AL 진행 → R0-1105-BK 가 롤백 불가(비가역)로 CHANGES → 결정 A 로 **M0-1105-AM** 이 이어받음.
- **방법론 리포**(Kyu: 일하는 방식을 유실되지 않는 문서로) — `CuriocityDevAi/curiocity-devai-method`(private · 29파일 1,645줄 · v1.0 · 4567df4 · M2-1105-AG 착지). 남은 일: **Kyu 가 Claude GitHub 연결에 리포 추가(K-1111-method-access)** → 오케 검토 · MP-006 후보 2건(metrics 주간 집계 절차 · R0 APPROVE 후 오케 squash 머지에 대한 Kyu 명시 승인) 결정.

### ⏳ 외부 대기
- **Xendit key**(QRIS · EDC 자동) · **BLE 프린터 기기**(BT-58D 도착 시 실기) · **Sentry `pos-app`**(Kyu 프로젝트 생성) · Apple(EAS) 잔여.

### 대기 (발부 안 함)
- 서버: delivery 주문 courier 없는 fulfill(hand_over 포함) 400(#208 뒤 · 해소 여부 확인).
- 앱: 반품 품목 선택 화면 · Fulfill 시트(M3).
- 러너: 11-10 장치 사건 #6 #8 필수 · #10~#17 은 `ledger/device-incidents.md`.

## 🔴 운영 장애 (11-07 22:50~ · 11-09 판 기록 · 후속 확인 필요)
- Admin Orders 목록 + 앱 Orders 탭 "An unknown error" · 앱 영수증 화면 "Server Error" — 서버 로그 `logs/railway-api-20261107-1550-1607.log`: `captured_amount` undefined 123회 · `fulfillment polyfill failed: FulfillmentItem.sku null` · `Order id not found` 반복. 유력 뿌리 = #199 tenders "금액 다르면 pending collection 삭제" → dangling link → 목록 직렬화 500.
- M0-1105-V: 실제 작업 25분 뒤 **사용량 한도로 끊김 · push 0**(M1-Y 진단 · 6시간은 CLI 대기). → **M0-1105-W 재발부(11-09 11:05 · 같은 PR #200 · 항목별 push)**. (이후 #205 Fulfill 버그 · 주문 7개 복구 = 11-10 실기 통과. 목록 500 완전 해소 여부는 11-11 재확인 필요.)
- `[railway-ssh] SSH connected` 16:04Z — Kyu 아님. 금지 조항 ⑱ 전 프롬프트 전파 완료 · 허브 특정은 후순위. (11-11: Railway 멤버·감사 로그 확인 카드 K-1111-railway-check 완료.)

## 🔴 Kyu 실기 피드백 (11-07 · iPad · 1~7차) — 이력 (11-10 실기 통과 항목 반영)
- ✅ 카트 비움·Orders 표시 · 영수증 WIB·여백 · 시재 0 Open · 썸네일 · Pay 가드 · 캐셔 줄 · 세금 줄 · 로고 URL(Cloudflare R2).
- **[버그] Z Report 가 Open shift 시트에 덮임** — #60 뒤에도 동일 → M3-Q 진짜 뿌리(Modal race) · fork #64 착지 → R0-1105-AG 리뷰 (이후 상태 확인 필요 — 11-10 이후 머지 이력 기준).
- **[버그] Captured ✓ 이지만 Not fulfilled · Completed 안 됨 · Reserved 누적** → storeport #200 · #205 Fulfill 버그(주문 7개 복구) ✅ 실기 통과(11-10).
- **[요구] 영수증 로고 1.8배** — 프린터 60→110(M2-R · #63) + 화면 110(M3-1105-S · #62).
- **[요구] Pickup date/time 피커(iOS · 15분 · 빠른 칩)** — M3-1105-S/V ✅ #70 #72 #73 #76 #78 실기 통과(11-10).
- **[규칙] 검정 = 화면 넘어가는 결정 버튼만 · 옵션 선택 = 차콜(11-09 개정)** — ✅ #72 실기 통과.
- **[문구] `Product handed over to the customer.`** — #62.
- **[취소] POS Inventory 페이지**. **[완료] "Indar"→"Indah"** Kyu 수정.

## 🔴 Kyu 실기 피드백 (11-09 17:17 · iPad · #62) — M3-1105-V (이후 #70~#78 실기 통과로 대부분 해소)
- [버그] Pre-order 피커에서 날짜·시간 고르고 Confirm → 칸에 `Fri 13 Nov · :` (시간 비어 있음).
- [요구] 피커 안 시간 표시가 너무 작아 잘 안 눌림 — 시간과 "November 2026" 헤더 사이 간격·터치 영역 키우기.
- [버그/요구] 영수증 로고 커진 뒤 Hand over 버튼이 화면 밖으로 밀려 안 보임 — 2열/하단 고정 바 중 오케 판단.
- ✅ 옵션 칩 연회색 규칙 · 키보드 대신 달력 시트 · 빠른 칩 3개.

## Kyu 결정 정본 (11-04~09)
- **선택 표시 규칙 변경(11-09 22:00 · Kyu · 11-07 규칙 대체)**: "회색 박스+검은 테두리 선택 모양이 검은 Pay 버튼과 같이 보이면 디자인이 다운그레이드된 느낌 · 통일성 부족 · 다른 화면 선택 표시도 동일 → **검은 버튼에 흰 글자인 Pay 계열이되 무게가 좀 떨어지는 느낌으로 통일**". 오케 해석: 선택 = 진회색(차콜) 채움+흰 글자(무게 낮춤) · 결정 버튼(Pay·Confirm·Hand over) = 검정 그대로 · 미선택 = 흰+옅은 테두리. 피커 머리줄: "November 2026 영역을 시간(10:00)과 같은 폰트 크기로". → M1-1105-AC. ✅ 실기 통과 #72(11-10).
- **Fulfill 시트(11-09 17:17 · PR #65 Q1~Q3 전부 A)**: Q1 배송지·받는 사람 연락처 = **결제할 때**(Checkout 주소 단계) · Q2 Delivery Fulfill 필수 = **택배사만**(기사·연락처·운송장·메모 선택) · Q3 Delivery = **1단계**(Fulfill = 재고 차감 + Completed). ✅ #206+#75 배달 배송지 실기 통과(11-10).
- 반올림: 현금 Pembulatan 없음 · % round. 승인번호 6+4. WA 공유 먼저. 분할 P6. PG Xendit. Pre-order 기본 100% · DP% Admin(`preorder_deposit_pct`).
- **세금(11-07)**: ⓐ 가산 ⓑ 매장별 PB1 ⓒ SC=Subtotal×SC% · PB1=(Subtotal+SC)×PB1% · 로고 = URL.
- **전달 교통정리(11-07)**: Takeaway = Hand over 즉시 Fulfilled+차감+Completed. Pre-order = 계약금→(잔금)→앱 Orders Fulfill 시트(Pickup 기본 / Delivery: 택배사·기사·연락처·운송장·메모) 시점 차감. Delivery = 결제 → `awaiting_dispatch` → Fulfill 시트 → 차감·Completed. Admin 수동 전달 = 보정용만. 서버 계약 `fulfill {stage:'hand_over', method, courier, driver, contact, tracking_ref, note}`(#200).
- **토큰 비용(11-09)**: 토요일 한도 소진 주원인 = 허브 세션(전부 Opus · 상한 없음) + 오케 거대 컨텍스트 × 10분 tick + GitHub MCP 이중 반환. 결정: **R0·M2 = Sonnet · 허브 1회 실행 60분 상한 · heartbeat 30분 · 5허브 병렬 유지(상한 없음) · 감시 10분 유지(Kyu 작업 중만) · 오케·허브 세션 매일 새로 · 밤샘 자율 운영 당분간 없음**. → M1-Y 로 러너 반영 완료. (11-10: 감시 20분 · M1·M3 도 Sonnet 기본 — 프로필 메모리 참조)
- "백그라운드에서 무엇이 도는지 cmux 에서 보게"(11-09) — launchd 아래 cmux 탭 미표시 → M1-1105-Z.
- **MEROS 앱 UI 전부 영어 · 팔레트 D1 · P5 교대 ①~⑤**. 외부 신청: Apple Pending · Xendit·은행 미착수. Admin 비번 유지.

## 방법론 (요지 · ⑯~⑱ 11-07 · ⑲~㉑ 11-09)
①~⑮ 유지(R0 리뷰 · 파일 주인 · 계획 게이트 · 감시 10분/30분 · 목적 2~3줄+작업 큐 · chore 직접 머지 · 진단은 타 허브 · 상시 [REPORT] · 쌓인 PR 합쳐 · mock=fixture · Node 22).
⑯ 프롬프트 상태판 + claims 신호 · 러너 자동 투입 · 오케 tick 이 상태판 반영 · 머지 뒤 실기 필요→완료 · 러너 수정 = 수동 투입 + 새 파일 검증 후 교체(W 사고).
⑰ R0 체크 ⑦ RN 번들 안전(`node:` import 0 · 번들 가드 #61).
⑱ 허브 상시 금지: 운영 SSH · railway CLI · 운영 DB · 키체인/`security` · 허브 폴더 밖.
⑲ **세션 교체·인수인계**: 마감 = handoff 파일 + 두 원장 갱신 + 상태판 정합. 새 세션은 원장 3개로 시작 · 챗 기억에 의존 금지.
⑳ **비용 가드**: 모델 분리(R0·M2 Sonnet) · 60분 상한(초과 = blocked "timeout 60m") · heartbeat 30분 · 오케는 리포트 전문 대신 claim+요약 우선 읽기.
㉑ **(11-09) claim done ≠ 완료**: M3-R 이 코드 0인데 exit 0 → done 으로 표시됨. 오케는 착지 판정 시 PR 커밋 시각/리포트 파일로 확인 · 허브 프롬프트는 항목마다 commit+push · 45분 시점 미완 명시 후 종료 · 러너 검증은 M1-Z.

## StorePort / Meros (11-09 판 스냅샷 — 이력 · 최신 = 위 "11-11 통합")

### 착지 ✅ (11-09 기준)
- storeport main **4f3cd43**(#196 #197 #199). 열린 PR **#200**(M0-T/U · R0-AE 경미 반영 · M0-W 가 같은 PR 에 이어서). (이후 #200 · #205 · #207 · #208 · #209 머지)
- fork master **a0bfcd6**(#48~#61). 열린 PR **#62**(P4 탭) · **#63**(M2-R 프린터 로고) · **#64**(M3-Q Z Report 뿌리). (이후 #70~#85 머지)
- relay: hub-runner **v3**(M1-Y · pid 80967) · claim.mjs · r0/README ⑦ · handoff-20261109.

### 로드맵 (10-12 · 유지) · 전 제품 공통 · 머지 규칙(R0 APPROVE → squash · chore 직접) · K0/T0/N0 변동 없음.

## 🟡 Android POS 아이콘 M 크기 (Kyu 11-19 17:29 · 급하지 않음 · 다음 Android 재빌드 때 반드시 포함)
- Kyu 원문: "아까, 깔았었던 MEROS POS 앱(oppo) 도 M 싸이즈가 너무 크게 렌더링되었거든.그래서 급한건 아니니, 나중에 다시 재빌드할때는 M 싸이즈를 줄여서 아이콘 만드는것을 하는것을 잊지말자."
- 소유: fork(agilo-medusa-pos-fork) Android adaptive icon · 기준 = M3-1119-N(손님 화면 iOS 아이콘 M 축소) 에서 채택한 비율과 safe zone 규칙 재사용
- Kyu 18:15 손님 화면 아이콘 비율 선택 = **75%** (CD M = POS M 의 75%) — Android POS 쪽 크기 조정 때 이 비율감 참고
- 트리거: 다음 Android preview APK 빌드 발부 시 원장 대사에 포함 · 상태: 미착수

## 11-19 21:32 CareAgent Meta 앱 소유 (Kyu 결정)
- Kyu 원문: "이거를 꼭 soopsok 꺼로 만들지 말고, 그냥 앱이름은 CareAgent 로 하고, 이름은, Curiocity 로 할게."
- Meta 개발자 앱 = **CareAgent** · 비즈니스 포트폴리오 = **Curiocity** (플랫폼 소유) · 테스트 번호로 시작
- 후속(오케 메모): 실제 매장 번호 운영 시 매장 WhatsApp 계정을 매장 명의로 둘지(Curiocity 앱이 매장 계정에 연결하는 방식) 그때 Kyu 결정
- (Kyu 22:22) "curiocity 는 법인이 아니야. Soopsok 만 법인이야. 그래서 2번으로 진행하자." → WhatsApp 발신은 **PT Soopsok Sweets 포트폴리오 비즈니스 인증** 후 그 포트폴리오의 WhatsApp 계정을 Curiocity 앱(CareAgent)에 파트너 공유로 연결 · 원인: Curiocity WABA 2239808970243470 "계정 제한됨 — 비즈니스 인증 필요"(오류 131031) · 수신 webhook 은 정상

## 🔴 방법론 v2.0 — 전 과정 프레임워크화 · 진화 기록 · 로드맵 · SDD 편입 (Kyu 11-27 05:10 · 11-11 요구의 재언급)
- Kyu 원문: "설계서를 지속적을 업데이트하고, 구현시 설계서와비교하는 절차 … 앞으로 개발하는 모든 프로젝트에 적용했으면 해서, curiocity dev method 에 적용하고싶거든." / "이 전 과정을 개발 프레임워크(개발방법론)으로 남겨서, 다음 프로젝트에도 그대로 사용하고 싶거든." / "이 방법론도 진화를 해 나갈거야. 그 진화되는 과정도 기록해주었으면해 … 수많은 오류들을 만났고, 그것들을 하나씩 해결해가고 있잖아." / "향후에 어떻게 할거다 하는 계획도 있어야해.(예를들어 스테이징 환경 …)" / "다른 프로젝트를 할때 갑자기되던게 안되거나 할 여지는 없을지, 걱정이 되어서, 한번 정리를 하고 가고싶어."
- 결정: 이름 = SDD(spec-anchored) · living spec · spec drift check · spec-guard (decision-sdd-naming-20261127) · 오케 Fable · R0 선택적 Opus · 토큰 모니터링 (decision-oke-model-20261127) · Kyu 05:27 "go"
- 소유: 오케(뼈대 · 본문 01~09 갱신 · ROADMAP) + M2(HISTORY 역추적) · 리포 = CuriocityDevAi/curiocity-devai-method

| 항목 | 문서화 | 구현 | 실기 |
|---|---|---|---|
| README 11단계 · 10-sdd.md · ROADMAP.md · HISTORY 뼈대 · MP-010~012 | ✅ method 리포 main (오케 11-27) | — | Kyu 읽기 |
| HISTORY.md 채우기 (오류→원인→고친 규칙) | M2-1127-A 발부 | — | — |
| 01~09 본문 갱신 (러너 v8 · 자체 CI · 클라우드 0 · R0 클라우드 · 원장 색인) | 미착수 (HISTORY 착지 후) | — | — |
| 이식성 수정 (리포 목록 설정화 · 메모리 규칙 이전 · specs 제품 리포 이전) | ROADMAP R7~R9 등재 | 미착수 | — |
| 토큰 지표 ④ | ✅ metrics.md | 기준선 수집 중 | — |

## 🔴 ci-watch 진행 중 = 프롬프트별 9단계 띠 복구 + ci-watch 명세서 (Kyu 11-27 05:38 · 11-24 14:13 요구의 재언급)
- Kyu 원문: "원래 진행 중 섹션에는, 프롬프트 단위로 9단계중 어디를 지나고 있는지 표현해주는 원이 9개 있었고 … ci-watch 도 설계서가 없는 대표적인 케이스같아 … 왜 … 없어졌는지 추적해주고, 다시 만들어서 넣어줬으면해."
- 정본: decision-ci-watch-progress-band-20261127 · specs/screens/ci-watch.md · 소유 M0(M0-1127-A)

| 항목 | 문서화 | 구현 | 실기 |
|---|---|---|---|
| 추적(왜 사라졌나) | ✅ decision 파일 | — | — |
| ci-watch 명세서 | ✅ specs/screens/ci-watch.md (오케 11-27) | — | — |
| CW-PROG 9단계 띠 · CW-HEAD 진행 수 · CW-RENDER 로그 줄 · CW-VERSION | 명세 | M0-1127-A 발부 | Kyu 실화면 |

## 12-03 10:10 이관 정리 (Kyu 판정 · 11-30 이전 미발부 요구 → R 원장)
| 옛 항목 | 판정 | R |
|---|---|---|
| 11-17 중복 손님 병합·고유 인덱스·백필 | 보류 이관(재개 = 진짜 prod) | R044 |
| 11-19 Android POS 아이콘 M 크기 | **완료** — Kyu "이미 작아졌음" | — |
| 11-27 방법론 v2.0 남은 것 + 매일 마감 때 갱신 | 이관 | R045 |
| 11-13 이연 결제 3건 | 이관 | R046·R047·R048 |
| 11-13 #232 예약 유령 | 진단 발부 | R049 (M0-1203-D) |
| 11-11 반품 품목 화면 · Fulfill 시트 · courier 없는 fulfill 400 | 이관(400 은 진단) | R050·R051·R052 |
| BLE 프린터 BT-58D 실기 · EAS 재빌드(Share PNG) | **폐기** — Kyu "프린터 테스트까지 끝냈었어 · 지금은 필요없어진것같음" | — |
| 11-19 CareAgent WhatsApp 발신 | 이관 · 오케 상태 확인 중 | R053 |
| 11-27 ci-watch 9단계 띠 | 완료 후보 — tower 버그 수정 뒤 Kyu 화면 확인 | — |
이 절 이후 위 항목들의 정본 = ledger/reqs.jsonl (R044~R053).

| 12-30 15:40 | 🔴 "텔레그램에서 뜨는 (Wing 주소)에 접속해보면 이건 설계심 화면이지 wing 이 아니야. 설계심과 wing 화면을 분리해서 표현해줘야 할듯해" | M1 | M1-1219-IY 발부 |
| 12-30 17:40 · 17:52 | 🔴 "상품 상세 화면에서 상품 갯수를 선택 할수 있는 옵션이 들어갔는데 너무 큰것 같은데" → "추천으로 해주고"(B: 아래 묶음의 담기 왼쪽) | M2 | M2-1219-IS 발부 |
| 12-30 17:52 | 🔴 "장바구니에서 수량을 늘려봤는데 숫자가 다시 원복 되면서 첨부처럼 됨" | M0 | M0-1219-IO 발부 |
| 12-30 17:52 | 🔴 "my order 에서 canceled 라고 좀더 눈에띄게 나와야할듯해(눈에 더욱 띄도록). 특히 취소 일자와 시간까지 찍혔으면 해." | M3 | M3-1219-EF 발부 |
| 12-30 17:52 | 🟢 "너가 말한 화면 맨 아래 구성을 확인했을땐 잘 구현된듯해" · "돈 냇어요 눌렀을때 결제 완료 됨" · 취소 됨 | — | 실기 통과 |
| 12-30 17:57 | 🔴 "그 둘도 추천대로"(메일 한도 둘 · 노트북 화면에도 묻기 칸) | M1 · M0 | M1-1219-JA · M0-1219-IP 발부 |
| 12-31 23:08 | 🟢 수량 칸 "크기가 괜찮은지, 숫자가 맞게담겼는지 : 정상" · 장바구니 + / − "결과는 정상" | — | 실기 통과 |
| 12-31 23:10 · 23:18 | 🔴 "CART 라는것을 눌러서 checkout 하는 경우가 유일한 checkout 길이라면, 디자인적으로 cart 를 더 강조해야하는게 아닌가" → "A 로 하자. (장바구니에 뭐가 있으면 맨 아래 묶음에 VIEW CART · 2 items · Rp 72.000 → 줄이 계속 떠 있어)" | M0 | M0-1219-IR 발부 |
| 12-31 23:18 | 🔴 "CANCELED 인 경우에 눈에 띄는 변화가 생겼는데, 문제는, 눈에 띄다 못해, 너무 비관적인 느낌이야. … X는 없에야 … 너무 과했다 … 다른 전자상거래 케이스를 참조해서 나에게 cancel 을 어떻게 보여줄지 디자인으로 제안해줘." | M3 | 꼴 셋 제안 → Kyu 23:22 "A 디자인으로 하고, 딱지를 회색으로 하지말고, 눈에 더 잘띄는 색깔로 하자." → M3-1219-EG 발부 |
| 12-31 23:30 | 🔴 "내가 reset password 에 대해서 물었는데, 대답이 너무 유연하지 않게왔어. 가게에 대한것만 대답을 한다고했는데, wing 에 대한것도 대답을 해줘야하거든. 너무 모르는게 많은 AI 는 필요가 없거든." | M1 | M1-1219-JC 발부 |
| 12-31 23:30 | 🔴 "Log out 이 좌측 = 메뉴를 눌렀을때, 맨 아래에 로그아웃 버튼이 있는게 더 일반적이라면 그렇게 만들어줘." | M2 | M2-1219-IW 발부(일반적이라 판정) |
| 12-31 23:34 | 🔴 "좀더 광범위하게, 일반적이지 않게 설계되어있는 부분을 너가 찾아봐줘. 그래서 나에게 말해줬으면해. 내가 하면서, 뭔가 갸우뚱하면서 미간을 좁히는것보다, 너가 찾아봐주고, 서로 논의해서 wing 을 좀더 대중적으로 만드는작업이 아주 필요해보이는 시점이야." | R0 → 오케 → Kyu | 진단 R0-1219-LX · LY 발부(코드 0) → 목록을 Kyu 와 논의 |
| 12-31 23:34 | 🟢 비밀번호 찾기(가짜 메일함) "잘 됐어. 성공이야." | — | 실기 통과 |
