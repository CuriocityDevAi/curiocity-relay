M0-1219-CY · #746 · head bf38165be9a1bbaefe7724723932f5ed31dc94af · main 합침 · CI 대기 1개(heavy-mac-pos 줄 서는 중) · 나머지 초록

**쉬운 말 결론**
1. WhatsApp 번호 로그인(#746)을 최신 main 과 합쳤고, 이제 부딪히는 파일이 없습니다.
2. 번호로 로그인한 손님에게도 새로 들어온 "내 주문" · "내 정보" 화면이 열립니다(가짜 발송기로 직접 걸어 봄).
3. 아직 머지하면 안 됩니다: CI 한 개(heavy-mac-pos)가 맥 순서를 기다리고, 머리 커밋이 바뀌어 R0 확인과 Kyu 화면 승인이 남았습니다.

## 숨기지 않고 먼저 적는 것
- **코드를 기다리다 화면을 다시 열면 이미 받은 코드를 못 씁니다.** 번호를 다시 적으면 "1분 기다리세요"가 나오고, 1분 뒤 새 코드를 받아야 합니다. 합치기 전부터 있던 동작이라 고치지 않았습니다.
- CI `heavy-mac-pos` 결과는 **미검증**입니다(04:46 WIB 현재 queued · 같은 작업이 앞에 2건). 이 PR 이 main 과 다른 파일은 모두 `apps/wing` 안에 있습니다.

## 한 일
- 부딪힌 파일 4개: `apps/wing/src/wing/i18n/messages/{en,id,ja,ko}.json`. L9 문구와 L12 문구가 같은 자리에 들어간 것이라 둘 다 남김.
  - 언어마다 열쇠 397개 = 두 쪽의 합 · 겹친 열쇠 0 · 값이 바뀐 열쇠 0 (스크립트로 대조).
- 저절로 합쳐진 `login/page.tsx` 는 눈으로 확인: "내 주문" 단추(L9)와 번호 보이기(L12)가 둘 다 있음.
- 시험 1개 추가: `apps/wing/e2e/login.spec.ts` (다시 열기 + 번호 계정의 내 주문 · 내 정보).
- 커밋 2개: `c8af7ee2`(합치기 · 중간 push) · `bf38165b`(시험). force 없음 · `--no-verify` 없음 · 새 PR 없음.
- `git ls-remote origin M0-1219-CW` = 내 HEAD 와 같음. PR 본문에 부딪힌 파일 적음.

## 실측
| 명령 | 결과 |
| --- | --- |
| `pnpm check:pr` (마지막 커밋) | 종료 0 · PASS=5 FAIL=0 · Wing 단위 시험 166 통과 / 0 실패 |
| `bash e2e/run.sh login.spec.ts my.spec.ts` (합친 직후 빌드) | 종료 0 · 32 통과 |
| `playwright test login.spec.ts my.spec.ts` (시험 추가 뒤 · 같은 빌드) | 종료 0 · 34 통과 |
| CI | check · changes-filter · route · markers-and-forbidden · heavy-mac-cd 통과 / heavy-cloud 2개 건너뜀 / heavy-mac-pos 대기 |

추가한 시험은 처음에 2건(390 · 1280) 실패했습니다. "다시 열어도 받은 코드를 쓴다"고 제가 잘못 기대한 것이라, 화면 코드는 두고 시험을 지금 동작에 맞췄습니다.

화면 사진: `/Users/kyu.lee/projects/storeport-wts/M0-1219-CY/apps/wing/e2e/.out/shots/phone-390-login-phone-done.png` (로그인된 화면 · 번호와 "Pesanan saya" 단추 보임)

## 내기 전에
- [x] 번호 로그인 화면 다시 열기
  - 코드를 기다리다 다시 열기: 번호 칸이 빈 채로 열림 → 같은 번호면 1분 안내 → 1분 뒤 새 코드로 로그인됨(시험에서는 DB 시각을 2분 당김).
  - 로그인한 뒤 다시 열기: 번호를 또 묻지 않고 로그인된 화면이 나옴.
  - 로그아웃 뒤 다시 열기: 같은 번호로 다시 들어옴.

## 미검증
- heavy-mac-pos · 로그인과 내 주문 외의 나머지 Wing 걷기 시험(이번에 다시 안 돌림) · Safari · 진짜 폰 · 진짜 WhatsApp.

## 고른 것
- 선택지: (A) 일감 머리의 "새 가지 · PR 하나" (B) REQ 의 "M0-1219-CW 에 합치기 · 새 PR 금지".
- 채택: B.
- 이유: REQ 가 더 구체적이고 새 PR 을 막음. 로컬 가지만 `M0-1219-CY` 로 두고 `M0-1219-CW` 로 push.

## 다음 일감으로
- 코드를 기다리다 화면을 다시 열어도 받은 코드를 쓸 수 있게 할지 정하기. 폰에서 WhatsApp 앱에 다녀오는 사이 브라우저가 화면을 새로 고치면 겪을 수 있음(진짜 폰에서는 미확인).

## 정리
- 시험 서버(9329)와 시험 DB(`storeport_wing_e2e_m0cy`)는 제가 만든 것만 끄고 지움.
- 워크트리 `~/projects/storeport-wts/M0-1219-CY` 는 남겨 둠. 기존 `M0-1219-CW` 워크트리는 건드리지 않아 로컬이 원격보다 뒤에 있음.
- 진짜 LLM · WhatsApp · 결제 호출 0.

이연 순증감: **+1** (새로 미룬 것 1 − 끝낸 것 0)
