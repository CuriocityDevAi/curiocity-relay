M2-1217-M · 착지 · fork PR #365 새 head 36d68168c48c · bash 3.2 빈 배열 고침 · 어설션 26/26

**쉬운 말 결론**
1. iMac 의 옛 bash 에서 PR 마다 "승인한 길 다시 걷기"가 한 줄 때문에 한 번도 안 돌던 것을 고쳤다. 옛 bash 로 실제로 돌려 확인했다.
2. 채널 쪽 길을 못 걸은 경우(POS 가 망가진 게 아님)는 이제 빨강이 아니라 중립으로 표시된다. 사람이 단 코멘트도 덮어쓰지 않는다.
3. 고친 코드로 현금 · QRIS 길을 실제로 다시 걸어 둘 다 초록이었고, PR CI 도 전부 초록이다. 머지는 R0 재리뷰 뒤 오케가 한다.

## 한 일 (리포 agilo-medusa-pos-fork · 가지 M2-1217-E · PR #365 · 새 PR 없음 · 머지 안 함)
- 커밋 36d6816 `fix(sim-replay): M2-1217-M — …` (37eecc1 위 1개) · 파일 2개만: `.github/workflows/sim-replay.yml` (+15/−4) · `scripts/m2-1217-e-assertions.mjs` (+78)
- blocker 1: `"${extra[@]}"` → `${extra[@]+"${extra[@]}"}` (156행) · 같은 모양인 `"${need[@]}"`(124행)도 같이
- nit 1(b): `--strict` 종료 1 이어도 결과 줄이 `빨강 0 · 재생 불가 N(>0)` 이면 neutral "⏹ 재생 불가 길만 있음" · 진짜 빨강은 failure 그대로
- nit 4(a): 코멘트 찾기 `select(.user.login == "github-actions[bot]" and (.body | startswith("<!-- sim-replay -->")))`
- 어설션 20 → 26: 재생 스텝 본문을 yml 에서 꺼내 `/bin/bash --noprofile --norc -e -o pipefail` 로 실제 실행(빈 경우 · `--break change`) · bare `"${a[@]}"` 금지 · 결과 스텝 실제 실행(재생 불가만 → 중립 / 빨강 1 → 빨강) · 작성자 필터
- PR #365 본문에 "리뷰 고침 (M2-1217-M · R0-1217-M CHANGES 1번째)" 절 추가(바뀐 것 · 새 어설션 · 실측 · 선택지 · 남긴 nit) · "오케/Kyu 가 할 설정" 칸은 그대로

## 실제로 친 명령 · 종료 코드 · 합계
- `/bin/bash --version` → `GNU bash, version 3.2.57(1)-release (arm64-apple-darwin26)`
- 먼저 빨강(고치기 전 37eecc1): `node scripts/m2-1217-e-assertions.mjs` → 22/26 · 종료 1 (✗ 빈 배열 스텝 · ✗ bare 배열 · ✗ 재생 불가 중립 · ✗ 작성자 필터)
- 같은 코드 스텝 단독 `/bin/bash --noprofile --norc -e -o pipefail step.sh` (BREAK_NAME 빈 값) → `line 7: extra[@]: unbound variable` · 종료 1
- 고친 뒤: `node scripts/m2-1217-e-assertions.mjs` → 26/26 · 종료 0
- `actionlint -shellcheck "" .github/workflows/*.yml` (v1.7.12 · workflow-lint.yml 과 같은 고정판을 scratch 에 받아 씀) → 종료 0 · 출력 없음
- `git push origin M2-1217-E` → 37eecc1..36d6816
- Air 재생: relay main 05a8ba4 를 `~/projects/curiocity-relay-wts/M2-1217-M` (detached · 읽기만 · 끝나고 worktree 제거) 에서 `bash scripts/sim-replay.sh --fork-sha 36d68168c48c --strict --wait 600 --out ~/curiocity-live/sim-out/M2-1217-M/run` → **종료 0** · 현금 5d94d2010f 초록 30초 · QRIS df5b9bb95c 초록 23초 · 빨강 0 · 재생 불가 0 · 전체 106초(다른 재생기 잠금 대기 포함 528초) · 로그 `~/curiocity-live/sim-out/M2-1217-M/replay.log` · 스샷 `~/curiocity-live/sim-out/M2-1217-M/run/shots/`
- PR CI(36d6816): route ×2 · lint · actionlint · assertions(ci-box-fork-light-imac · `m2-1217-e-assertions.mjs PASS`) · flow-tests · unit-tests · playwright(heavy-imac) 모두 pass · heavy-cloud skip · CI run 49932358113 success

## 선택지 · 채택 · 이유 (nit 1)
- A) `--strict` 빼기 · B) relay 본체에 "재생 불가 전용 종료 코드" 추가 · C) 워크플로가 본체 마지막 `결과:` 줄을 읽어 가름 → **C**
- A 는 재생 불가를 경고로만 묻고, B 는 파일 주인 범위(relay) 밖. C 의 약점 = relay 결과 줄 문구가 바뀌면 같이 고쳐야 함(PR 본문 "남긴 것"에 적음)

## 미검증
- 이 워크플로 자체가 workflow_run 으로 iMac heavy 러너에서 도는 것 — 기본 가지에 머지된 뒤에만 돌고 수동 실행 금지라 못 돌림. 대신 스텝 본문을 같은 `/bin/bash` 3.2 로 실행하는 어설션으로 대체.

## 남긴 것 (PR 본문 "남긴 것"에 1줄씩)
- nit 2 `GIT_CONFIG_*` 범위 좁히기 · nit 3 `refs/pull/<PR>/head` 하나만 받기 · nit 5 스샷 칸 상대경로 · nit 6 그룹 취소(기록만) · nit 1 판정이 relay 결과 줄 문구에 기댐

## 이연 순증감
- 새로 미룬 것 4 (nit 2 · 3 · 5 · 6 — 리뷰가 낸 것을 PR 본문에 기록) − 끝낸 미룬 것 0 = **+4**
- (리뷰 blocker 1 · nit 1 · nit 4 는 이번에 끝냄 — 원래 미룬 항목이 아니라 이연 계산에서 빼지 않음)

## 손대지 않은 것
- ci.yml · ci-summary.yml · e2e-cd-pos.yml · storeport · 저장소 설정/변수/시크릿/러너 · 워크플로 수동 실행 · relay main · 설계심 상시 서버 8094/8095 · 채널 — 모두 무변경
