R0-1219-AZ · relay #383 APPROVE · blocker 0 nit 4 · 범용 5항 통과 5/해당 없음 0 (빠짐 0) · 본 head 38b624521575b03c1c6d1b13e9e01eae62065e76

## 쉬운 말 결론
1. 정말 된다. `care on` 으로 7초 만에 상담봇 관리자 화면 틀이 떴고, 메뉴 9개가 모두 열린다. storeport 는 안 고쳐도 된다.
2. 전과 같고 안전하다. Wing 도 그대로 켜지고 꺼진다. `ds on` 쪽 코드는 바뀐 것이 없다. 끄면 남는 것이 없고, 관리자 화면은 바깥과 통신하지 않는다.
3. 머지해도 된다. 다만 main 과 문서 · 시험 수 파일 두 개가 부딪혀 먼저 풀어야 한다.

**Kyu 가 볼 화면**: 상담봇 관리자 화면 틀(`ds care on`) — 머지된 뒤부터. 지금은 화면마다 "아직 만드는 중이에요" 가 나온다.

## 머지할 때 (오케)
- `.github/workflows/sim-unit-floor.txt`: **756** 으로 적는다(main 742 · PR 750 · 합친 코드로 직접 세니 756개 초록).
- `docs/plans/wing-careagent-in-sim-plan-20261220.md`: 양쪽 절을 다 살린다.
- 코드는 저절로 합쳐진다.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/383#pullrequestreview-6429400606
(올리기 전 리포 · 번호 두 번 확인 · 올린 뒤 `curiocity-relay/pull/383` 확인. 같은 계정이라 승인이 막혀 COMMENT 로 올렸고 첫 줄이 `판정: APPROVE`)

## 실측 (Air · 포트 18596 · 채널 꺼짐)
| 명령 | 결과 | 종료 코드 |
| --- | --- | --- |
| `node scripts/sim-up.mjs care on` / `status` / `off` | 7초에 떴음 / 켜짐 / 꺼짐(프로세스 5개 · 포트 3개 모두 없어짐) | 0 |
| 직접 쓴 브라우저 시험(Chromium) | 메뉴 9/9 · 새로 고침 · 주소 11개 직접 열기 · 뒤로 · 앞으로 됨 · 폰 폭 390 넘침 0 · 관리자 화면 바깥 요청 0/107건 | 0 |
| `node sim/core/walk/run.mjs sim/apps/careagent-admin` | 2/2 (18단계 · 6단계) | 0 |
| `npm run test:unit` (PR head) | 750개 · 문제 0 | 0 |
| `npm run test:unit` (main 과 합친 코드) | 756개 · 문제 0 | 0 |
| `node --test scripts/__tests__/cmds.test.mjs` | 22/22 | 0 |
| `sim-charter-check.sh --mode report` | PR 36 · main 36 | 보고 모드 |
| `sim-up.mjs wing on` / `off` (따로 둔 홈 폴더) | 3분에 떴음(새 커밋 첫 빌드) · `/id` 200 / 남은 것 0 | 0 |
| Wing 이 켜진 채 `care on` | 먼저 끌 것을 알려 주고 멈춤 | 5 |
| `SIM_BOOT_REF=origin/main` 으로 `care on` | 화면이 없는 커밋이라 까닭을 말하고 멈춤 · 남은 것 0 | 재지 않음 |
| `cmds.sh ds on` · `off` · `status` · `care …` · `wing …` (흉내 실행) | 모두 맞는 함수로 이어짐 | 재지 않음 |

Kyu 실기 안내 5줄: 로컬 주소로 따라가 글자를 맞춰 봤고 맞다. 1번의 주소 여는 법과 2번의 Safari 는 아래 미검증.

설계심 겉틀은 구글 글꼴을 받아 온다. 이 PR 이 만든 것이 아니고 main 에 원래 있던 것이다. 관리자 화면이 보내는 요청은 아니다.

사진(임시 폴더라 나중에 지워진다):
- 폰: `/private/tmp/claude-501/s/537805613358/scratchpad/chromium-sim-phone.png`
- 컴퓨터: `/private/tmp/claude-501/s/537805613358/scratchpad/chromium-sim-desktop.png`

## nit 4
1. `proxy_prefixes` 는 손으로 맞추는 목록이다. storeport 에 새 화면이 생겼는데 빠뜨리면 그 화면에서 새로 고침할 때 404 가 난다. 알려 주는 시험은 없다.
2. 타임라인에 "알 수 없는 화면 (/who)" 로 나온다.
3. 처음 열면 폰 화면이 0.45배(1500×1000 창)라 글씨가 작다. 키우는 법이 안내 4번에만 있다.
4. `SIM_BOOT_REF` 를 `export` 해 두면 Wing 도 그 커밋으로 뜬다. 한 번만 앞에 붙여 쓰라고 적어 두면 좋다.

## 미검증
Tailscale https 주소 · Safari · 맥북에서 진짜 `ds care on` · 말풍선 실제 보내기 · `ds on` 실제로 켜기 · Wing 화면을 브라우저로 걷기(주소 응답만 봤다).

## 이연 순증감
**0** = 새로 미룬 것 0 − 끝낸 것 0

코드 수정 · push 0. 실채널 · 상시 설계심에 쓴 것 0. 진짜 LLM · WhatsApp · 결제 호출 0. 리뷰용 워크트리는 지웠다.
