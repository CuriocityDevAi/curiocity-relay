M0-1219-HB · relay #438 APPROVE · blocker 0 nit 4 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 6d2bda9eba7546360bfacf7fc23169317a3063a1

**쉬운 말 결론**
1. 정말 된다: 켜지는 쪽을 일부러 얼리자 60초 뒤 스피너가 "■ 멈춤" 으로 바뀌었고, 녹이자 2초 만에 다시 돌았다.
2. 전과 똑같다: `ds … on` 7개 모두 시각만 더해지고 주소 글 · 종료 코드는 그대로다. 파이프로 받으면 스피너 글자가 0 이다.
3. 머지해도 된다. 머지 뒤 맥마다 아래 설치 한 줄을 다시 쳐야 보인다. 진짜 `ds wing on` 으로는 아직 안 해 봤다.

**Kyu 확인 항목**: 도구 — 설치 한 줄을 친 뒤 다음에 `ds wing on` 을 켤 때 시각과 스피너가 보이는지.

## 머지 뒤 맥마다 칠 한 줄 (`docs/cmds.md` 그대로)
맥북프로:
```bash
if S=$(gh api -H 'Accept: application/vnd.github.raw' repos/CuriocityDevAi/curiocity-relay/contents/scripts/cmds/install.sh); then bash -c "$S" cmds mbp && exec zsh; else echo '✗ 못 받았습니다. 먼저 칠 것: brew install gh && gh auth login'; fi
```
Air 는 `cmds mbp` 를 `cmds air` 로, iMac 은 `cmds imac` 으로 바꾼다.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/438#pullrequestreview-6524649401 (리포 · 번호 438 확인 · 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`)

## 물음별 답
1. **살아 있음을 무엇으로 재나**: 켜기 기록에 글이 늘었거나, 켜지는 쪽 프로세스가 최근 10초에 CPU 를 5% 넘게 썼을 때.
   - 얼린 켜기(SIGSTOP · 기본 60초): 6초에 얼림 → 74초에 `멈춤 · 60초째` → 78초에 녹임 → 80초에 다시 돎.
   - 아무것도 안 켜진 Air 를 130초 읽기만: 거짓 움직임 신호 0.
   - 조용한 단계: 마지막 진짜 wing 켜기 기록에서 60초를 넘긴 단계는 wing-build(79초)뿐이고 CPU 를 쓰는 굽기다. install 은 18초. 글 없이 CPU 만 쓰는 가짜 켜기에서는 멈춤이라고 하지 않았다(PR 시험).
2. **터미널 아닌 곳**: 파이프로 받은 7개 명령에서 화면 제어 글자 0 · 스피너 글자 0(PR 시험). 허브 표시가 있으면 터미널이어도 제어 글자 0(PR 시험).
3. **7개 명령의 글**: main 의 `cmds.sh` 와 나란히 돌려 비교 — 시각을 빼면 같음 · stderr 같음 · 종료 코드 4/4 같음. `ds wing off` 도 같음.
4. **켜기가 깨지나**: Ctrl-C 뒤 남은 프로세스 0 · 실패 종료 코드 그대로.

## nit 4 (머지를 막지 않음)
1. 글도 CPU 도 거의 없는 60초 넘는 내려받기, 또는 재는 쪽만 도중에 죽은 때는 "멈춤" 으로 보인다. 켜기는 끊기지 않는다. "멈춘 듯" 이 더 정확하다.
2. `ds watch on` · `ds sync on` 은 재는 것이 안 떠서, 오래 걸리면 "움직임은 아직 못 재고 있어요" 로 남는다. 코드를 읽어 안 것이다.
3. 상시 컨트롤러가 약 10분마다 스스로 갱신하면 멈춘 켜기도 최대 1분쯤 다시 도는 것처럼 보일 수 있다. 코드와 기록을 읽어 안 것이고 재현은 안 했다.
4. 이 시험 파일들은 CI 가 돌리지 않는다.

## 돌린 것 (Air)
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `node --test --test-concurrency=1 scripts/__tests__/ds-on-show.test.mjs` | 0 | 8/8 |
| `node --test --test-concurrency=1 scripts/__tests__/cmds.test.mjs` | 0 | 25/25 |
| `node --test --test-concurrency=1 scripts/__tests__/cmds-install.test.mjs` | 0 | 38/38 |
| 얼린 켜기(내 가짜) | 0 | 위 1번 |
| `on-pulse.mjs` 130초 읽기만 | 내가 끝냄 | 신호 0 |
| 7개 명령 main 과 비교(내 가짜) | 4/4 같음(일부러 4로 끝나는 가짜) | 7/7 같음 |
| `bash -n` · `perl -c` · `node --check` · `cmds.sh --check` | 0 | 목록 35 = 함수 |

- 시험 합계 71/71 · `sim-charter-check.sh --mode report` 합계 36(PR 본문의 main 값 36 과 같음 · main 은 내가 따로 안 돌림).
- CI: charter · sim-unit · dup-gate 초록 · 머지 가능(MERGEABLE).
- 진짜 AI · 결제 · 메시지 호출 0. 상시 설계심과 켜져 있는 것은 켜고 끄지 않았다. 코드 수정 · push 0.

## 미검증
- 진짜 `ds wing on` · 진짜 맥북프로에서 ssh 로 켜기(가짜 ssh 시험만 있음).
- 여러 서버가 떠서 쉬는 가게 한 벌(`ds on`)에서 쉬는 CPU 합이 5% 아래인지.

## 범용 5항
1~4 해당 없음(채널 · 레인 · 단계 사진을 안 건드림) · 5 통과(`sim/` 변경 0 · 헌장 합계 안 늘어남).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0 · CI 에 시험 걸기는 R0-1219-JP 가 이미 적음)
