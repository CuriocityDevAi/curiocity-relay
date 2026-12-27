M1-1219-GW · relay #433 APPROVE · blocker 0 nit 1 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head b176312c5148e457b7b9db0f561317fe45d49a26

**쉬운 말 결론**
1. 됩니다. 폰 시험이 켜져 있는 동안은 시험 가게가 저절로 꺼지지 않고, 폰 시험이 끝나거나 죽으면 한 시간 뒤 꺼집니다. 진짜 폰 시험과 이어서 한 시간 넘겨 보는 것은 아직 안 해 봤습니다.
2. 다른 앱의 설계심은 전과 똑같습니다. 폰 시험 기록에서 열쇠나 폰 번호는 읽지 않습니다.
3. 머지해도 됩니다. 머지 뒤 10분쯤 기다렸다가, 시험 가게가 켜져 있으면 한 번 껐다 켭니다.

**Kyu 확인 항목 (설계심)**: 머지 10분쯤 뒤 `ds chat off` · `ds chat on` 하고 폰 시험을 켠 채 한 시간 넘게 둬도 링크가 열리는지 봅니다. 시험 가게를 다시 켜면 열쇠가 바뀌니 폰 시험은 그 뒤에 켭니다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/433#pullrequestreview-6519772831
- `curiocity-relay/pull/433` 이 맞는지 올리기 전과 뒤에 확인했습니다. 같은 계정이라 APPROVE 가 막혀 COMMENT 로 올렸고, 본문 첫 줄이 `판정: APPROVE` 입니다.

## 물은 것 네 가지
1. **무엇을 읽나**: `run.json` 을 열어 `pid` · `id` · `until` 세 칸만 씁니다. storeport main 의 `scripts/phone-test.mjs` 가 이 파일에 적는 것은 그 셋과 상태 · 시험 가게의 프로세스 번호와 태어난 때 · 꺼진 까닭(값은 가림) · 길 닫힘 여부 · 켜는 동안의 Tailscale 허락 주소입니다. 열쇠와 폰 번호는 없습니다. #433 은 나머지 칸을 쓰지도 로그에 남기지도 않습니다.
2. **한 시간 뒤 꺼지나**: 죽음 · 번호를 남이 다시 씀 · 끝날 시각이 지남 · 기록이 깨짐 모두 "안 쓰는 중" 으로 나왔습니다. 죽인 뒤 가짜 시계로 한 시간을 돌리니 안 쓴 시간이 3600초였습니다. 폰 시험은 길어야 240분이라 영영 켜져 있지 않습니다.
3. **다른 앱**: `in_use_by` 칸이 있는 앱은 talk-to-order 하나입니다. 칸이 없으면 빈 목록이라 새 줄이 아무 일도 안 합니다.
4. **설치본**: 상시 컨트롤러가 10분마다 main 을 보고 `~/curiocity-live/sim-always-on/relay` 를 스스로 바꿉니다. 오늘 로그에도 약 10분 간격으로 바뀐 기록이 있습니다. 손으로 할 것은 이미 켜 둔 시험 가게를 껐다 켜는 것 하나입니다.

## nit 1
- `in_use_by` 를 목록이 아니라 글자 하나로 적으면 오류가 나서 켠 가게가 내려갑니다(코드로 읽은 것 · 돌려 보지는 않음). 지금 설정은 목록이라 문제없습니다. 고칠 줄은 리뷰에 적었습니다.

## 실측
| 명령 | 결과 |
|---|---|
| `node --test --test-concurrency=1 sim/core/boot/__tests__/sim-up.test.mjs` | 27/27 · 종료 0 |
| `node --test --test-concurrency=1 sim/core/replay` | 75/75 · 종료 0 |
| `node --test sim/tests/talk-to-order.test.mjs` | 5/5 |
| 시험 합계 | 107/107 · 건너뜀 0 |
| 일부러 망가뜨리기: 프로세스 확인 뺌 / `until` 확인 뺌 | 둘 다 빨강(종료 1) · 되돌림 |
| 흉내 프로그램으로 따로 확인(`node probe.mjs`) | 살아 있음 true · 나머지 모두 false · 한 번 보는 데 2.7ms |
| `bash scripts/sim-charter-check.sh --mode report` | PR 36 · 바탕 커밋(9aabe6aaa) 36 |
| `git merge-tree --write-tree origin/main b176312c5` | 겹침 없음 · 종료 0 |
| `node --check` (고친 mjs 2개) | 종료 0 |
| PR 의 CI | sim-unit · charter · replay · dup-gate · result 통과 · sim-e2e 는 CI 가 건너뜀 |

- 시험은 한 번에 하나만 돌렸습니다. 헌장 검사와 파일 읽기는 replay 시험과 같은 때에 돌았습니다.
- 진짜 AI · WhatsApp · 결제 호출 0. 상시 설계심 · 실채널 · PR 가지에 쓴 것 0. 시험용 워크트리는 지웠습니다.

**미검증**: 진짜 폰 시험과 진짜 시험 가게를 같이 켜고 한 시간 넘기기 · sim-e2e.

## 범용 5항
1. intake app 필드: 해당 없음
2. 레인 수 무관: 해당 없음(화면 변경 없음)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로 금지: 통과(합계 36 그대로 · 폰 시험 기록의 자리는 앱 설정에 있음)

**이연 순증감: 0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
