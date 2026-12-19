R0-1219-M · storeport #620 APPROVE · blocker 0 nit 9 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 266255e66b156eb649c1924b69676345d408bd10

## 쉬운 말 결론
1. **정말 되나**: 된다. 가게를 열면 휴대폰 · 노트북 크기 모두 상품 목록에서 결제 앞까지 로그인 없이 걸린다.
2. **안전한가**: 안전하다. 설정을 켜지 않으면 모든 화면이 "준비 중"이고 검색에도 안 잡힌다. 기존 commerce-core · POS · 손님 화면 시험은 전부 초록이다.
3. **머지해도 되나**: 된다. CI 도 전부 초록이다. 다만 Wing 자체 시험이 CI 에서 안 돌아서, 그것을 넣는 일을 다음 일감으로 먼저 하길 권한다.

Kyu 확인 항목: 설계심이 아니라 Wing 이다. 머지 뒤에도 가게는 닫혀 있어 Kyu 가 볼 화면은 준비 중 화면뿐.

리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/620#pullrequestreview-6424773978
(리포와 번호를 올리기 전후로 확인함 · 같은 계정이라 승인이 422 로 막혀 COMMENT 로 올림 · 첫 줄 `판정: APPROVE` · 올린 뒤 nit 9 와 POS 통합 숫자를 같은 리뷰에 고쳐 넣음)

## 돌린 것

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | |
| 앱 폴더만 떼어 `pnpm install` · `pnpm build`(환경 변수 없음) | 0 | 닫힌 채 빌드됨 |
| 닫힌 가게에 `curl` | - | 주소 19개 준비 중 + noindex · health/robots/icon 은 그대로 · 쓰기 요청 404 |
| `pnpm --filter wing test` · `typecheck` · `lint` | 0 · 0 · 0 | 12 통과 |
| `pnpm e2e` (서버 9349 · 화면 8329/8328) | **1** | 17 통과 · 1 실패(nit 1) |
| 같은 걷기 시험 다시 | 0 | 18 통과 |
| commerce-core `pnpm test` · `typecheck` | 0 · 0 | 1159 통과 · 1 건너뜀 |
| customer-display · packages 3개 `test` | 0 | 696 · 86 통과 |
| commerce-core POS 통합(직접) | 0 | 92개 파일 중 82개에서 멈춤 · 1002 통과 · 8 건너뜀 · 실패 0 |
| CI(이 head) | 초록 | `heavy-cloud` 가 POS 통합 92개 파일 전부 돌림 · 실패 0 |

- 들여온 것: 원본 `cea3856` 을 받아 직접 대조. 고친 파일 71개 · 뺀 파일 3개가 `upstream.json` 과 같음. MIT 원문 같음.
- 비밀값 0 · 걷는 동안 바깥 호출 0 · 주문 생성 0 · commerce-core 의존성 판은 main 과 같음.
- 배포 관련 변경은 `apps/wing/Dockerfile` 의 빌드 때 받는 값 5줄뿐. 비어 있으면 닫힌 채로 빌드된다.
- **미검증**: 진짜 `docker build` · Railway 배포 · QRIS 를 고른 뒤.

## M3-1219-F [REQ] 항목별

| # | 항목 | 판정 |
|---|---|---|
| 1 | 스타터 들여오기 · 원본 커밋 · MIT | 됨 |
| 2 | 목록 → 결제 앞 · 로그인 없이 · IDR · 인도네시아 | 됨 |
| 3 | 이름 있는 변수 · 글자 파일 · 가게 이름은 설정에서 | 됨(남은 조각 = nit 2 · 3 · 4 · 8) |
| 4 | 닫힌 가게 · 검색 차단 · 상태 확인 주소 | 됨 |
| 5 | 진짜 결제 · 손님 자료 · 발송 0 | 됨 |
| 6 | 걷기 시험 390/노트북 · CI 초록 | 됨. 단 wing 시험은 CI 에 없음(nit 9) |
| DOC | README | 됨. "CI 에서 돈다" 문구만 틀림(nit 9) |
| REPORT | 리포트 | 안 됨(상한에 걸림) |

## 다음 일감으로 (nit 9)
1. **먼저**: wing `test` · `typecheck` 를 CI 에 넣기(nit 9). 지금은 닫힘 규칙이 깨져도 CI 가 못 잡는다. `ci.yml` wing 필터의 없어진 `next.config.ts` 도 같이 고친다(nit 5).
2. 걷기 시험의 이메일을 시험마다 다르게(nit 1). 새 DB 에서 두 크기가 동시에 같은 손님을 만들다 부딪힌다. 손님을 지우고 동시에 돌리면 3번 중 1번 실패, 하나씩은 3번 모두 통과.
3. S3 에 묶기: QRIS 를 고른 뒤 `pp_xendit_qris_default` 가 보일 코드(nit 4 · 코드로만 확인).
4. S8 에 묶기: 서버의 영어 오류가 손님에게 그대로 보임(nit 2) · `Enter card details` 영어 남음(nit 3).
5. S10 에 묶기: 카드 칸에 남은 색 값 2개(nit 8).
6. 열기 전 확인: 실제 DB 에 견본 카테고리(Shirts · Pants …)가 없는지(nit 7) · `/_next/static` 으로 시작하는 없는 주소가 준비 중 대신 가게의 404 화면을 냄(nit 6 · 상품은 안 보임).

## 뒤 일감과 겹침
- **S8(글자)**: 거의 끝. 두 언어 147개씩 · 언어 바꾸기 · 시험 있음. 남은 것은 위 4번.
- **S10(색)**: 이름 있는 변수는 끝(`tokens.css` 한 파일). 남은 것은 실제 색 값 · 머리/꼬리 모양 · WhatsApp 단추 · 명암비 시험 · 위 5번.

## 정리
- 내 시험 서버 · DB `storeport_r0_1219m` · 워크트리는 지움.
- 로컬 Postgres 에 `medusa-01ma7…-integration-1…` 시험 DB 가 5개 남아 있음. 같은 때 M2 시험도 돌고 있어 주인을 가릴 수 없어 두었음.

이연 순증감: **+9** (새로 미룬 것 9 − 끝낸 것 0)
