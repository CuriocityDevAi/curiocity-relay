M2-1217-N · storeport #599 CHANGES blocker 1 nit 3 · 본 head ac35a36b8ab9228c0894ddffa40b810b3fe0bde0

쉬운 말 결론
1. 금액 계산을 깨면 PR 이 빨강이 된다(일부러 반올림을 깨니 4개 실패 · 종료 1 · 이 잡은 main 필수 체크). 다만 **시험 파일을 하나도 못 찾으면(폴더 이동·이름 변경) 0개 실행하고 초록** — 이게 막는 이유 1개.
2. 클라우드로 넘어가도 돈다: 러너 Node 가 22.6 미만이면 Node 22 를 받아서, 이상이면 그대로 돈다(워크플로 읽기 판정 · 클라우드 실제 실행은 금지라 미검증).
3. 다른 CI 는 그대로다: 바뀐 건 ci.yml 의 스텝 1개(+16줄)뿐 · heavy-mac-* · route · 라우팅 스크립트 무변경.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/599#pullrequestreview-6382667135 (리포·PR 번호 게시 전 2회 확인 · 게시 후 주소 `storeport/pull/599` 확인 · review commit_id = ac35a36b…)
- REQUEST_CHANGES 는 같은 계정이라 거부("Can not request changes on your own pull request") → COMMENT 리뷰, 본문 첫 줄 `판정: CHANGES`.
- B1(blocker): glob `apps/anchor/tests/**/*.test.ts` 가 0개를 찾으면 Node 22·26 모두 tests 0 · EXIT 0. 권장 수정 = node 호출 전 `find … -name '*.test.ts' | wc -l` 이 0 이면 `exit 1`.
- Nit: N1 스텝 이름이 실제 명령(glob)과 다름 · N2 주석 "1초 미만" ↔ iMac 실측 8초 · N3 `npx -y node@22` 판 미고정·레지스트리 의존(닫힌 쪽 실패라 낮음).

## 실제로 친 명령 · 종료 코드 · 합계
스크래치(/private/tmp/claude-501/s/930782309179/scratchpad/pr599)에 `git archive ac35a36b8ab9 apps/anchor` 로 풀고, 스텝 `run:` 본문을 그대로 step.sh 로 떠서 실행. 리포 파일 수정·커밋 없음.
| 상황 | 명령 | Node | EXIT | 합계 |
|---|---|---|---|---|
| 정상 | `bash step.sh` | 26.15.0 | 0 | 12 pass / 0 fail |
| 정상(22 갈래) | `npx -y node@22 --experimental-strip-types --test '…/**/*.test.ts'` | 22.24.0 | 0 | 12 / 0 |
| roundToMinorUnit 깸(56행 → `amount;`) | `bash step.sh` | 26.15.0 | 1 | 8 / 4 |
| 같은 깸 | npx node@22 … | 22.24.0 | 1 | 8 / 4 |
| tests 폴더 없음 | 위 둘 | 26 · 22 | **0 · 0** | tests 0 |
| 폴더만 있고 *.test.ts 없음 | 위 둘 | 26 · 22 | **0 · 0** | tests 0 |
| PATH 에 node 없음 | `env PATH=/usr/bin:/bin bash step.sh` | – | 127 | 빨강(닫힌 쪽) |
- 깬 파일은 되돌린 뒤 `diff` 로 PR head 와 동일 확인.
- `actionlint` 1.7.12(스크래치에 내려받음) `.github/workflows/ci.yml` → EXIT 0. shellcheck 미설치 → 셸 정적검사 미검증.
- `gh api repos/CuriocityDevAi/storeport/rules/branches/main` (읽기만) → 필수 체크 = route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd. 새 스텝 실패 → markers 빨강 → 머지 차단.
- 범위: `git diff origin/main...ac35a36b8ab9 --stat` → ci.yml 1개 +16/−0 · markers-and-forbidden 잡 안 스텝 1개. heavy-mac-* 는 원래부터 `needs.markers-and-forbidden.result == 'success'` → 라우팅 변화 없음.
- Node 갈래(읽기 판정): `light_runner=cloud` 면 `ubuntu-latest` · setup-node 없음 → 이미지 기본 Node 에 따라 둘 중 한 갈래. `--experimental-strip-types` 는 26.15 에서도 수용 확인. 클라우드 실제 실행 = 미검증(수동 실행 금지).
- PR CI(상태만): markers-and-forbidden(12/12 · 8초) · route · changes-filter · check · actionlint SUCCESS · heavy-cloud SKIPPED · heavy-mac-pos/cd QUEUED.
- 저장소 설정·변수·러너 무변경 · 워크플로 수동 실행 없음 · 코드 수정·커밋·push 없음.

## 이연 순증감
- 새로 미룬 것 0 (B1 은 이 PR 에서 고칠 것 · nit 3 은 PR 리뷰에 남김)
- 끝낸 미룬 것 0
- 순증감 = 0
