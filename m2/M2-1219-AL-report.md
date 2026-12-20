M2-1219-AL · relay #383 · head 38b624521 · ds care on 됨 · 관리자 화면 틀 뜸(메뉴 9) · storeport 고침 불필요 · charter 36

## 쉬운 말 결론
1. 상담봇 관리자 화면이 설계심에서 뜬다. #383 이 main 에 들어가면 맥북에서 `ds care on` 을 치면 된다(Air 에서 재 보니 켜는 데 6~8초).
2. 지금 보이는 것은 틀이다. 메뉴 9개를 오갈 수 있고, 화면마다 "아직 만드는 중이에요" 가 나온다. 흐름 그림과 비용 화면은 storeport main 에 들어오면 다시 켤 때 저절로 보인다.
3. storeport 는 고칠 것이 없다. 계획서의 일감 7은 하지 않아도 된다.

## 한 것
- 어댑터 `sim/apps/careagent-admin/`: 설정만, 실행 코드 0.
- `/care/` 밑으로 옮기지 않고 화면 주소(`/who` · `/cost` …)를 그대로 앞단에 넘겼다. 그래서 storeport 를 안 고친다.
- 코어의 범용 보탬 두 가지(앱 이름 없음)
  - 띄우기(`sim/core/boot/run.mjs`): 커밋 후보를 여럿 적으면 화면이 든 첫 커밋을 쓴다. 지금은 main 에 없어 가지 `M3-1219-Y` `90bc600` 으로 떴다. #649 가 머지되면 저절로 main 이다. 다른 커밋은 `--ref` 또는 `SIM_BOOT_REF`.
  - `scripts/sim-up.mjs`: 설정의 짧은 이름(`short`)으로도 켠다. 폴더 이름이 `careagent-admin` 이라 `ds care` 에 필요했다.
- 시험 하나가 모든 앱은 레인 2개 이상이라고 가정하고 있어 1개 이상으로 고쳤다(이 앱은 1개).
- Kyu 실기 안내 5줄: 계획서 11절.

## 선택 3줄
- 선택지: (A) `/care/` 밑으로 옮기기 · (B) 화면 주소 그대로 넘기기 · (C) 앞단이 화면 코드를 고쳐 쓰기
- 채택: B
- 이유: A 는 storeport 를 고쳐야 하고 C 는 깨지기 쉽다. B 는 설정만으로 된다. 대신 새 화면이 생기면 새로고침용으로 `proxy_prefixes` 에 주소 하나를 더한다(안 더해도 메뉴로는 열린다).

## 실측
| 확인 | 결과 |
| --- | --- |
| `sim-up.mjs care on` / `status` / `off` (포트 18396 · 채널 꺼짐) | 처음 8초(설치 · 빌드 포함) · 다시 6초 / 켜짐 / 남은 프로세스 0 · 포트 0 |
| 메모리 | 서버 4개 약 260MB · 빌드 폴더 246MB |
| 걷기 시험, 폰 폭 390 | 초록 2/2(18단계 · 6단계) · 사진 5장 · 막 0 · 가로 넘침 0 · 바깥 요청 0 |
| `npm run test:unit` | 초록 · 750개 · 종료 코드 0 (바닥 값 736 → 750) |
| `node --test scripts/__tests__/cmds.test.mjs` | 22/22 |
| `sim-charter-check.sh --mode report` | 합계 36 (그대로) |
| PR CI | charter · dup-gate · result · sim-unit · toy/replay 초록 · sim-e2e 는 건너뜀 |

사진(임시 폴더라 나중에 지워진다): `/private/tmp/claude-501/s/237987579571/scratchpad/w-menu/` · `/private/tmp/claude-501/s/237987579571/scratchpad/w-reload/` · 컴퓨터 폭 `/private/tmp/claude-501/s/237987579571/scratchpad/desk.png`

**미검증**: Tailscale https 주소 · Safari · 맥북에서 진짜 `ds care on`(명령 이어짐은 흉내 실행으로만 봤다) · 말풍선을 실제로 보내는 것.

실채널 · 상시 설계심(8094/8095) · 러너 폴더 작업 파일 · Tailscale 설정에 쓴 것 0. 진짜 LLM · WhatsApp · 결제 호출 0.

## 머지할 때 (오케)
- #382 와 두 파일이 부딪힌다. 코드는 저절로 합쳐진다.
  - `sim-unit-floor.txt`: 나중에 들어가는 쪽이 시험 수를 다시 세어 적는다.
  - 계획서: 맨 끝 절을 둘 다 살린다(#382 의 10절 · #383 의 11절).

## 범용 5항
1. intake `app`: 설정 `id` 를 기존 코어가 쓴다 · 저장 코드 변경 0
2. 레인 수 무관: 레인 1개로 동작 · 걷기가 설정의 모든 레인을 본다
3. `whereOf` 레인 3개: `sample-toy` 포함 모든 앱 설정으로 초록
4. 단계 사진: 함수 변경 0
5. 앱 이름 · 경로: 코어와 scripts 에 새 앱 이름 0 · 헌장 36

## 이연 순증감
**−2** = 새로 미룬 것 0 − 끝난 것 2(일감 8 완료 · 일감 7 불필요로 닫음)
