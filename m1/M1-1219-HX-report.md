M1-1219-HX · storeport #958 CHANGES · blocker 2 nit 3 · 본 head cdef14244269f42c52ed9f53f5695f98dd7257c9

**쉬운 말 결론**
1. 아직 그대로 따라 할 수 없습니다. 맨 위의 "급히 끄기" 한 줄이 새로 연 터미널에서는 거절되고 봇이 계속 답합니다. 4번 걸음도 SSH 열쇠가 없어서 멈춥니다.
2. 나머지는 맞습니다. 맞는 폴더에서 치면 정말 꺼지고, 위험한 걸음은 모두 "Kyu 만" 이며, 진짜 주소 · 번호 · 열쇠는 없습니다. 문서와 시험뿐이라 손님에게 달라지는 것도 없습니다.
3. 지금은 머지하지 않습니다. 고칠 것은 몇 줄이고 리뷰에 그대로 적었습니다. 고친 뒤 그 줄만 다시 보면 됩니다.

Kyu 확인 항목: 상담봇 — 지금 할 것 없음(안내서를 고친 뒤에 따라 하기).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/958#pullrequestreview-6531190758 (리포 `CuriocityDevAi/storeport` · 주소가 `storeport/pull/958` 인 것을 올린 뒤 확인 · 같은 계정이라 COMMENT 리뷰, 본문 첫 줄 `판정: CHANGES`)

## blocker
1. **급히 끄기**: `railway` 는 이어 둔 폴더(`~/careagent-live`)에서만 프로젝트를 찾는데 그 줄에 폴더로 가는 말이 없다. 고침: 여섯 줄 앞에 `cd ~/careagent-live && `.
2. **4번 걸음의 첫 줄**: 안내서는 "SSH 열쇠를 등록하겠냐고 묻는다" 고 하지만, 파일을 `<` 로 넣는 줄이라 묻지 않고 거절한다. 이 컴퓨터에는 SSH 열쇠도 없다. 고침: 2번 걸음에 열쇠 만들기와 `railway ssh keys add`.

둘 다 Railway CLI 5.91.2(brew 의 지금 판)의 소스에서 확인했다. 진짜 Railway 에는 붙지 않았다.

## nit
맨 위에 "다시 켜기는 10번" 이 없음 · 248줄의 로그 설명이 단정적임 · 1번 걸음에 저장소 폴더로 가는 줄이 없음.

## 실제로 친 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 하나씩)
| 명령 | 종료 · 합계 |
| --- | --- |
| `vitest run tests/go-live-guide.test.ts` | 0 · 3 통과 |
| `vitest run tests/serve-walk.test.ts` (1번 걸음) | 0 · 2 통과 |
| `vitest run tests/serve-config-cli.test.ts` | 0 · 9 통과 |
| `serve-walk` 임시 사본: 안내서의 급히 끄기 줄을 글자 그대로 침(올리지 않음) | 0 · 2 통과 |
| ↳ 홈 폴더에서 | 그 줄은 종료 1 · 봇이 계속 답함 |
| ↳ `~/careagent-live` 에서 | 그 줄은 종료 0 · `봇을 껐다 (3판)` · 다음 글은 직원에게 |
| 3번 걸음의 빈 상자 줄 | `wait` 가 나옴 |
| 8번 걸음의 2판 만드는 줄 | 0 · 2판과 보내기만 바뀜 |
| `tsc --noEmit` | 0 |

`railway` 는 폴더를 따지는 흉내, 상담함과 주문 서버는 가짜, DB 는 임시다. 진짜 AI · 결제 · WhatsApp · Railway 부름 0. 바깥으로 나간 것은 GitHub 와 brew 의 공개 정보 읽기, 그리고 리뷰 올리기뿐이다.

로그: `/private/tmp/claude-501/s/600402174625/scratchpad/` 의 `t-*.log`(임시 폴더라 지워질 수 있음)

## 미검증
진짜 Railway 화면과 `railway ssh` · `docker build` · 2 · 6번 걸음. 4번 걸음의 열쇠 거절은 소스로만 봤다. 7 · 9 · 10 · 11번은 기존 걷기 시험이 덮는 만큼만 봤다. base 가 `main` 이 아니라 CI 는 돌지 않는다.

코드 수정 · push 0. 리뷰용 worktree 는 지웠다.

이연 순증감: **0** (새로 미룸 0 · 끝낸 미룬 것 0)
