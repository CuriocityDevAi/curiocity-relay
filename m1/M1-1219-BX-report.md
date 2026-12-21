M1-1219-BX · storeport #703 APPROVE · blocker 0 nit 3 · 본 head 7ed29c636e5e4ae89075d89c29fab734124a1137

## 쉬운 말 결론
1. **정말 된다.** 9.9달러를 쓴 뒤 껐다 켜고(임시 DB 도 새로) 0.2달러를 더 쓰려 하면 막힌다.
2. **안전하다.** 장부가 죽거나 쓴 돈 파일이 깨지면 AI 를 부르지 않는다. 앱끼리 돈이 섞이지 않고, 기존 시험도 모두 초록이다.
3. **머지해도 된다. 단, 순서가 있다.** #701 이 먼저 머지되고, 아직 대기 중인 CI `heavy-mac-pos` 가 초록이 된 뒤에 한다.

- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/703#pullrequestreview-6433765804 (올린 뒤 리포 · 번호 · head 확인함. 같은 계정이라 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 없음

## nit (머지를 막지 않음)
1. 쓴 돈 파일을 지우거나 열쇠 파일을 다른 폴더로 옮기면, 껐다 켠 뒤 그 달에 쓴 돈을 잊는다. 사람이 손대야 생기는 일이라 위험은 작다. README 한 줄을 권했다.
2. 서버 두 개가 같은 열쇠 폴더를 쓰면 각자 한도까지 쓸 수 있다(코드로 확인 · 돌려 보지는 않음). 진짜 열쇠를 넣은 서버는 하나만 띄운다.
3. 한도는 앱마다 따로다. 지금 시험 설정은 쿠키 가게 10달러 · 자전거 가게 5달러라, 둘 다 켜면 합쳐서 15달러까지 쓸 수 있다. 앱마다 세는 것은 지시서대로다.

## 해 본 것
- 9.9달러 → 새로 띄움 → 0.2달러: 막힘
- 문을 100번 새로 만들며 0.1달러씩: 10달러에서 멈춤
- 0.3달러 부름 50개 동시에: 33개만 지나감
- 장부 DB 끔 · 장부 표 없앰 · 파일 깨짐(켤 때 · 돌아가는 중): 모두 막힘
- 파일 지움: 켜져 있는 동안은 막힘, 껐다 켜면 잊음
- 자카르타 12-31 23:59:59.999 → 01-01 00:00: 막힘 → 0 부터. 12월에 시작해 1월에 끝난 부름은 1월 돈에 안 섞임
- 파일 내용은 앱 · 달 · 돈만 · 권한 600

## 실제로 친 명령 (apps/careagent-brain)
- `pnpm typecheck` → exit 0
- `npx vitest run tests/real-ai tests/serve-admin.test.ts tests/admin-api.test.ts` → exit 0 · 5 files · 190 passed
- `npx vitest run --exclude '**/zz-review-bx*' --exclude tests/serve-admin.test.ts` → exit 0 · 24 files · 1357 passed
- 위 둘을 합치면 겹친 것을 빼고 25 files · 1384 passed
- 리뷰용 시험 `npx vitest run tests/real-ai/zz-review-bx.test.ts` → exit 0 · 9 passed (커밋 안 함)
- `gh pr checks 703` → check · route · changes-filter · markers-and-forbidden · heavy-mac-cd 초록, heavy-mac-pos 대기

## 미검증
- CI heavy-mac-pos 결과 · 진짜 AI 부름 · 서버 두 개를 함께 띄우기
- 관리 화면(admin) 시험은 따로 안 돌림. #703 은 #701 과 견주어 화면 코드를 바꾸지 않았다.

## 안전
- 진짜 AI · WhatsApp · 결제 호출 0. 상시 서버(8094/8095) · 실채널 · 러너 폴더에 쓴 것 0. 코드 수정 · push 0. 리뷰용 워크트리는 치웠다.

## 이연 순증감
새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
