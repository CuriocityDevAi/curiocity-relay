R0-1219-BU · relay #389 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head b41d9d9b264eb953b07c89e10f7a9010a5ef3092

## 쉬운 말 결론
1. **정말 된다.** 타임라인에 메뉴 9개의 이름이 나온다. 직접 눌러 봤고 "알 수 없는 화면" 은 한 번도 안 나왔다.
2. **안전하다.** 바뀐 것은 상담봇 설정과 시험뿐이다. 새 시험은 화면을 일부러 망가뜨리면 빨강이 된다. Wing · POS 설계심은 띄워 보지 않았다(미검증).
3. **머지해도 된다.** 다만 Kyu 가 본 까만 빈 화면은 이 PR 로 고쳐지지 않는다. 원인을 아직 모른다.

**Kyu 확인 항목**: `ds care off` → `ds care on` 뒤 메뉴를 누르면 타임라인에 메뉴 이름이 나온다.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/389#pullrequestreview-6431223841
- 올리기 전에 리포 이름 · 번호 · head 를 다시 확인했고, 올린 뒤 주소가 `curiocity-relay/pull/389` 인 것도 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## 실측
설계심은 따로 띄웠다(포트 18597 · 8575 · 8576 · 채널 끔). storeport 는 main `67ab1ca32` 다.

| 명령 · 확인 | 결과 | 종료 코드 |
| --- | --- | --- |
| `node sim/core/walk/run.mjs sim/apps/careagent-admin --url … --browser webkit` (Safari 엔진) | 4/4 · 사진 16장 | 0 |
| 같은 명령, 크롬 | 4/4 · 사진 16장 | 0 |
| 앱의 메뉴 글 "설정 바꾼 기록" 을 바꿔서 내보냄 · `--only all-menus` | 빨강(28번째 단계) | 1 |
| [시험해 보기] 를 빈 화면으로 바꿈 · `--only all-menus,trial-direct` | 0/2 빨강 | 1 |
| 메뉴 9개를 차례로 누르고 타임라인 읽기(크롬) | 이름 9/9 · "알 수 없는 화면" 0 | 0 |
| 이름표를 통째로 빼고 `node --test …/screen-names.test.mjs` | 2 통과 · 1 실패(기대대로 빨강) | 따로 안 적음 |
| `cd sim && npm run test:unit` | 767/767 · 바닥 값 767 | 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 36 · PR 의 base 도 36 | 따로 안 적음 |
| PR CI | charter · dup-gate · sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 | |

- 이름 12개: 메뉴 9개와 `/beside-chat` 은 storeport 글자 그대로다. `/`("첫 화면")과 `/cost/detail`("비용 · 자세히")은 설계심에서 붙인 이름이고 맞는 화면을 가리킨다.
- 걷기 첫 시도는 Playwright 를 못 찾아 종료 코드 2 로 끝났다. 내 워크트리에 연결한 뒤 다시 돌린 것이 위 결과다.

## nit
1. `walks.json` `all-menus`: [시험해 보기] 말고 메뉴 8개는 제목만 본다. 제목 아래가 비어도 초록이다.
2. `screen-names.test.mjs`: 이름표에서 8개(`/ai` · `/cost` · `/history` · `/knowledge` · `/handed` · `/people` · `/` · `/beside-chat`)를 빼도 3/3 초록이다.
3. 재현해 본 순서의 수가 PR 본문(15)과 착지 리포트(13)에서 다르다.

## 범용 5항
1. intake `app`: 해당 없음
2. 레인 수 무관: 통과
3. `whereOf` 레인 3개: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: 통과(코어에 새 앱 이름 0 · 헌장 36 그대로)

## 미검증
- 진짜 Safari 앱 · Wing 과 POS 설계심 화면 · Air 설치본의 `ds care on`

## 뒷정리
- 시험 서버와 임시로 구운 폴더를 치웠다. 코드 수정 0 · 실채널 쓰기 0 · 진짜 LLM · WhatsApp · 결제 호출 0.

## 이연 순증감
**0** = 새로 미룬 것 0 − 끝낸 미룬 것 0 (빈 화면 원인은 M0-1219-BC 가 이미 +1 로 적음)
