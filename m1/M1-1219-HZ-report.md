M1-1219-HZ · storeport #958 APPROVE · blocker 0 nit 1 · 본 head 350cccc8e4a9f43991df61291361e3ec869d450e

**쉬운 말 결론**
1. 이제 됩니다. "급히 끄기" 한 줄을 새 터미널의 아무 폴더에서 가짜로 쳤더니 봇이 꺼졌고, 다음 손님 글은 직원에게 갔습니다. 2번 걸음에서 4번 걸음까지도 멈추지 않고 이어집니다.
2. 안전합니다. 바뀐 것은 문서와 시험뿐이라 손님에게 달라지는 것이 없고, 돌린 시험은 모두 초록입니다. 진짜 Railway 에서는 아직 아무도 쳐 보지 않았습니다.
3. 머지해도 됩니다. 4번 걸음에 한 줄을 더하면 더 좋지만(아래 nit) 막을 일은 아닙니다.

Kyu 확인 항목: 상담봇 — 지금 할 것 없음(안내서를 따라 할 때 10번 걸음에서 끄기를 한 번 연습).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/958#pullrequestreview-6531899423 (리포 `CuriocityDevAi/storeport` · 주소가 `storeport/pull/958` 인 것을 올린 뒤 확인 · COMMENT 리뷰, 본문 첫 줄 `판정: APPROVE`)

## 앞의 blocker 2개
1. **급히 끄기 → 풀림.** 여섯 줄 모두 앞에 `cd ~/careagent-live && ` 가 있다.
2. **4번 걸음의 SSH 열쇠 → 풀림.** 2번 걸음에 열쇠 만들기와 등록이 들어갔다.

## nit
4번 걸음에서 처음 한 번 ssh 가 `yes` 를 적으라고 물을 것인데 안내서에 그 말이 없다(CLI 소스로만 봄). 더할 줄은 리뷰에 적었다.

## 실제로 친 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 시험은 하나씩)
| 명령 | 종료 · 합계 |
| --- | --- |
| `vitest run tests/go-live-guide.test.ts` | 0 · 4 통과 |
| `serve-walk` 임시 사본: 안내서의 줄을 글자 그대로, 줄마다 새 zsh 로 침(올리지 않음) | 0 · 2 통과 |
| ↳ 옛 줄 · 홈 폴더 | 그 줄은 종료 1 · 봇이 계속 답함 |
| ↳ 새 줄 · 아무 폴더 | 그 줄은 종료 0 · `봇을 껐다 (3판)` · 다음 글은 직원에게 |
| ↳ 새 줄을 또 · 홈과 `/` | 둘 다 종료 0 · `이미 꺼져 있다` |
| ↳ 2번 걸음 → 4번 걸음 → 설정 넣기 | 모두 종료 0 · `1판을 넣었다` |
| ↳ 다시 켜기 · `/` | 종료 0 · `봇을 켰다 (4판)` · 다시 답함 |
| `vitest run tests/serve-config-cli.test.ts` | 0 · 9 통과 |
| `tsc --noEmit` | 0 |
| `prettier --check`(바뀐 두 파일) | 0 |

`railway` 와 `ssh-keygen` 은 흉내, 상담함과 주문 서버는 가짜, DB 는 임시다. 진짜 AI · 결제 · WhatsApp · Railway 부름 0. 바깥으로 나간 것은 GitHub 읽기(공개된 Railway CLI 소스 5.91.2 포함)와 리뷰 올리기뿐이다.

로그: `/private/tmp/claude-501/s/421616752621/scratchpad/t-guide.log` · `/private/tmp/claude-501/s/421616752621/scratchpad/t-walk.log` · `/private/tmp/claude-501/s/421616752621/scratchpad/t-cli.log`(임시 폴더라 지워질 수 있음)

## 미검증
진짜 Railway 전부(로그인 · 열쇠 등록 · 진짜 `railway ssh`) · `brew install railway` · `docker build`. base 가 `main` 이 아니라 이 PR 의 CI 검사는 0개다.

코드 수정 · push 0. 리뷰용 worktree 는 지웠다.

이연 순증감: **0** (새로 미룸 0 · 끝낸 미룬 것 0)
