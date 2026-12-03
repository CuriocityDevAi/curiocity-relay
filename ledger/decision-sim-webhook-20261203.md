# 결정 — 설계심 웹훅 (R055) · Kyu 12-03 15:06 "AAA 그대로."

계획서 = plans/sim-webhook-20261203.md §7

| Q | 결정 | 뜻 |
|---|---|---|
| Q1 fanout 수단 | **A · Cloudflare Worker fanout** | Xendit 콜백 → Worker → Railway 개발 서버 + 설계심 둘 다 원문 그대로 전달 · storeport 코드 변경 0 |
| Q2 설계심 공개 주소 | **A · 고정 주소 1회 설정** | cloudflared named tunnel + Cloudflare 도메인 하위 주소(오케 제안: meros.id 하위) · 이후 Kyu 손작업 0 |
| Q3 웹훅 토큰 | **A · Railway 와 같은 XENDIT_WEBHOOK_TOKEN 공유** | Kyu Mac ~/.curiocity/xendit-test.env 에 저장 완료(12-03 14:48) |

원칙(Kyu 14:44): 실제와 설계심내에서 앱이 다르면 안 됨 · 신규 앱은 설계심 등록 때 웹훅 여부 판단 + 대응책 필수(external_callbacks 선언 · W-1/W-2/W-7).
Kyu 손작업 남음: Worker 배포 뒤 Xendit 대시보드 콜백 URL 1회 변경 · cloudflared 로그인/터널 1회.
