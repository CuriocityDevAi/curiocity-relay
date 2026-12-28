M3-1219-DD · storeport #968 APPROVE · blocker 0 nit 1 · 본 head 01c7136cffd95131169997e93ef2429d843d60e1

**쉬운 말 결론**
1. 정말 되나: 된다. 허브가 켠 칸 둘과 Kyu 가 아직 안 본 문장이 이제 안내서의 "Kyu 가 볼 칸" 표 맨 위에 있다.
2. 전과 똑같은가: 설정 파일은 앞에서 견준 것과 한 글자도 같다. 바뀐 파일은 안내서 하나뿐이다.
3. 머지해도 되나: 리뷰로는 된다. 다만 이 PR 에는 CI 가 돌지 않았다. 머지 전에 CI 를 어떻게 볼지는 오케가 정한다.

리뷰: https://github.com/CuriocityDevAi/storeport/pull/968#pullrequestreview-6532939364 (올린 뒤 주소가 `storeport/pull/968` 인 것과 head 를 다시 확인함. 같은 계정이라 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)

## 요청마다
| 요청 | 결과 |
|---|---|
| 1. 표 세 줄 · 본문 두 줄 | 리뷰에 적은 대로 들어감. 표의 문장은 설정 파일의 글과 같음 |
| 2. 설정 파일이 그대로인가 | 같음. 두 head 의 파일 blob 이 같고 `git diff --exit-code` 종료 0 |

nit 1: `alert_at_percent` 줄은 한 달 한도만 말하는데, 같은 값이 하루 한도의 알림에도 쓰인다. 고칠 문장은 리뷰에 적었다. 머지를 막지 않는다.

## 돌려 본 것
| 명령 | 결과 |
|---|---|
| `git diff --stat 48b92f90 01c7136c` | 안내서 한 파일(+23 −14) |
| `vitest run tests/shop-config.test.ts tests/go-live-guide.test.ts`(한 줄기) | 12 통과 · 종료 0 |
| `pnpm typecheck`(careagent-brain) | 종료 0 |
| `prettier --check docs/careagent/go-live.md` | 종료 0 |

- 코드 수정 0 · push 0. 내가 만든 worktree 는 지웠다. 상시 설계심과 남의 프로세스는 건드리지 않았다.
- 진짜 AI · 결제 · 메시지 0. 바깥 호출은 GitHub 뿐이다.
- 미검증: 안내서의 줄을 진짜 Railway 에서 치는 것 · CI.

## Kyu 확인 항목
- 상담봇: 4번 걸음에서 파일을 넣기 전에 표의 처음 세 줄을 보고 그대로 켤지 정한다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
