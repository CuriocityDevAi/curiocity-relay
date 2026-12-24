R0-1219-EX · storeport #760 APPROVE · blocker 0 nit 2 · 본 head cb330cb7605a32f3fc1d2c5a80c2078d92ab42e6

**쉬운 말 결론**
1. 정말 된다. 폰 크기 화면에서 접힌 상담봇은 ADD TO CART 아래에 앉고, 화면 밖으로 나가면 아래에 붙으며, 늘 하나다. 펼쳐도 뒤 화면이 넘어가고, 담아도 버튼 자리가 움직이지 않는다.
2. 노트북 화면은 전과 같다. 달라진 것은 담은 뒤 문구 줄이 없어진 것뿐이고, 그것은 Kyu 가 정한 대로다.
3. 머지해도 된다. 실제 iPhone · 안드로이드에서는 아직 아무도 안 봤으니 머지 뒤 Kyu 폰 확인이 필요하다.

**Kyu 확인 항목**: Wing — 폰에서 상품 화면을 끝까지 내렸다 올리며 접힌 상담봇이 옮겨 다니는 모양, 메뉴 화면 맨 아래에서 바가 조금 가려지는 것(nit 1)이 괜찮은지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/760#pullrequestreview-6498089328 (`storeport/pull/760` 확인함)
- 같은 계정이라 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`. head 는 시작할 때와 올리기 직전에 같았다.

## 직접 잰 것
390x844 · 1280x800, 데스크톱 Chromium. main cfae2320 과 같은 백엔드로 비교.

| [REQ] | 결과 |
|---|---|
| 1 접힘 제자리 | 단추 682~736, 바 766~814. 바는 묻기 칸 자리와 같은 크기 |
| 1 스크롤로 벗어남 | 화면 아래, 좌우 8px. 모두 773프레임에서 바는 늘 1개. 자리를 떠나는 순간 1프레임만 머리줄 뒤에 가려짐 |
| 1 펼침 | 좌우 · 아래 8px, 모서리 22px. 창 안 휠은 뒤 화면 0 이동, 창 밖 휠 300 은 300 이동 |
| 1 · 2 담기 | 담는 동안 모든 프레임에서 묶음 175 · 단추 54 · 바 top 736 · 문서 높이 2806 그대로 |
| 3 1280 | 창 · 알약 · Esc · `/` · 휠 · 바깥 누름이 main 과 좌표 · 초점까지 같음. 담은 뒤 묶음 높이만 108 → 78(문구 줄 삭제) |
| 4 admin-sync:170 | main 도 같은 줄(201), 같은 값(기대 0 · 실제 6)으로 실패 |
| 4 safari-1280 wide-pay | 기본 WebKit 으로는 main 도 똑같이 창을 못 열고 시간 초과. webkit-2405 로 돌리면 이 가지 · main 둘 다 통과 → 코드가 아니라 이 맥의 시험 환경 문제 |

## nit
1. 폰 메뉴 화면(`/id/store`)을 끝까지 내리면 앉은 바의 위 20px 이 머리줄에 가린 채 멈춘다(48 중 28 보임). main 은 이때 온전히 보였다. "다 가려지면 떠난다"의 결과라 사양 위반은 아니다.
2. PR 본문의 wide-pay "기존 실패"에 `WING_E2E_WEBKIT` 값을 적어 두면 다음 사람이 바로 통과를 본다.

## 친 명령 · 종료 코드
| 명령 | 결과 |
|---|---|
| pnpm --filter wing test | exit 0 · 176/176 |
| pnpm --filter wing typecheck | 빌드 전 exit 2(logo.svg 타입 파일이 아직 없음) → 빌드 뒤 exit 0 |
| next build (이 가지 · main) | exit 0 · exit 0 |
| playwright ask-seat ask-layer ask-dock ask-box (390 · 1280) | exit 0 · 68 통과 · 12 건너뜀 |
| playwright bag fast-tap add-while-loading product-pickup wide shell lettering (390 · 1280) | exit 0 · 74 통과 · 6 건너뜀 |
| playwright admin-sync.spec.ts:170 (이 가지 · main) | exit 1 · exit 1 (같은 실패) |
| playwright wide-pay safari-1280 (이 가지 · main) | exit 1 · exit 1 (WebKit 이 안 뜸) |
| 위와 같음 + webkit-2405 (이 가지 · main) | exit 0 · exit 0 |

- ask 시험은 처음에 내가 인자를 잘못 적어 exit 1 로 시작도 못 했다. 표는 바로잡은 뒤의 결과다.
- 스샷 · 로그: /private/tmp/claude-501/s/953126247606/scratchpad/shots · /private/tmp/claude-501/s/953126247606/scratchpad (임시 폴더라 지워질 수 있음)

## 미검증
- 실제 iPhone(주소창 · 키보드) · 안드로이드 진동
- 전체 e2e 한 번에 돌리기(바뀐 곳과 가까운 시험만 돌림)
- PR 에 적힌 ask-dock 의 가끔 실패는 이번 1회에서는 통과. 얼마나 자주인지는 재지 않음

## 안전
- 봇 · 결제 · 코드 발송은 모두 가짜로 띄웠다. 진짜 LLM · WhatsApp · 결제 호출 0.
- 코드 수정 0 · PR 가지 push 0. 내가 만든 서버(9369 · 8371 · 8372) · DB · 워크트리 2개는 치웠다. 8094/8095 와 남의 9349 는 건드리지 않았다.

**이연 순증감: 0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
