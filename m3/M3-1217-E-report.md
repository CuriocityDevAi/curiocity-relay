M3-1217-E · relay #321 APPROVE blocker 0 nit 4 · 본 head af1b2efdc0fde84742dba8a49bfaea9847749213

쉬운 말 결론
1. 된다: Air 에서 `ds watch on|off|status` 를 치면 감시 장치(`~/.peer-watch-relay/scripts/ds.sh watch …`)로 인자 그대로 넘어간다. 감시 장치가 없으면 안내 한 줄을 내고 종료 1로 멈춘다.
2. 다른 `ds` 명령(on/off/status)과 다른 기기(맥북프로 · iMac · 텔레그램)의 목록은 그대로다. 바뀐 건 목록 칸 폭(공백)뿐이다.
3. Kyu 가 Air 에서 할 일: 머지 뒤 cmds 다시 설치(오케가 안내하는 줄) → `ds watch status` → '감시 장치: 켜짐' 이 나오는지 확인. 실기 확인은 아직 안 함(미검증).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/321#pullrequestreview-6382658160 (리포 CuriocityDevAi/curiocity-relay · PR 321 · commit_id af1b2efd… 확인)
- PR 작성자와 리뷰 계정이 같다(CuriocityDevAi). 그래서 COMMENT 리뷰로 올렸고 본문 첫 줄에 `판정: APPROVE` 를 적었다.
- 리뷰는 worktree ~/projects/curiocity-relay-wts/M3-1217-E 에서 했다(detached · head af1b2efd · 코드 수정·커밋 없음). 러너 폴더에서는 fetch 와 worktree add 만 했다.

## 실제로 친 명령 · 종료 코드 · 합계
- `bash -n scripts/cmds/cmds.sh` → 0
- `bash scripts/cmds/cmds.sh --check` → 0 · "목록 20줄 = 함수 1:1"
- `node --test scripts/__tests__/cmds.test.mjs scripts/__tests__/cmds-install.test.mjs` → 0 · tests 48 · pass 48 · fail 0 · skipped 0
- 망가뜨리기(scratch · `git checkout` 으로 되돌림 · 커밋 없음): watch 분기에서 `"$1"` 빼기 → 종료 1 · fail 1 / 없을 때 return 1→0 → 종료 1 · fail 1. 둘 다 새 시험이 잡았다.
- install.sh 를 HOME=임시 · CMDS_BASE=file:// 로 main(origin/main d8d267b, git archive)과 PR 에 각각 air/mbp/imac 설치 → 6번 모두 종료 0. 비교 결과:
  - bin 목록 · .zshrc 가 같다. 설치 출력은 목록 줄과 임시 경로만 다르다.
  - 공백을 빼고 `cmds` 목록을 비교하면 air 는 16→19줄로 +3줄(ds watch on/off/status)만 다르다. mbp 는 18줄, imac 은 3줄로 같다.
- 경계(종료 코드):
  - air `ds watch`·`ds watch foo` → "없는 명령" 2
  - imac `ds watch off` → "iMac에서는 안 먹는" 2
  - 텔레그램 `ds watch off` → "텔레그램에서는 안 먹는" 2 · 텔레그램 `ds` 목록은 on/off/status 3줄 그대로 0
  - mbp `ds` 목록에 watch 없음 0
  - unknown 자리 → 안내 1
  - CMDS_DRY 에서 ds on/off/status/watch* 이름이 함수와 맞게 연결됨 0
- 폭 11→15: grep `%-11s|padEnd(11|cmds.sh cmds|commands.txt` 결과 출력 칸 폭을 읽는 파서가 없다. 텔레그램 목록은 `이름 — 설명` 형식이라 영향 없음. ds-core parseCommand 는 이 PR 에서 안 바뀌었다.
- CI(`gh pr view --json statusCheckRollup`): charter · dup-gate · sim-unit 모두 SUCCESS. mergeStateStatus 는 조회 시점에 UNKNOWN 이었다. merge-base 이후 main 에서 scripts/cmds · cmds 시험 파일 변경은 0건.
- 로그: /private/tmp/claude-501/s/129608950811/scratchpad/{t1,t2,t3}.log · list-*.txt · inst-*.log · review.md

## nit (머지를 막지 않음)
1. `ds watch` 만 치면 "없는 명령"이 나온다. `ds.sh` 는 인자가 없으면 status 로 처리하니 cmds 에서도 그렇게 연결하면 좋다.
2. 안내 문구의 설치 경로는 relay 폴더 기준이라 홈에서는 그대로 칠 수 없다. 절대 경로로 적는 것을 권한다.
3. commands.txt 새 3줄의 `|` 칸 위치가 위 줄들과 어긋난다(보기만 다름).
4. 칸 폭 15 때문에 모든 기기의 목록 줄맞춤이 4칸 넓어졌다(의도한 변경 · 공백만).

## 이연 순증감
- 새로 미룬 것 0(nit 4개는 리뷰에만 적었고 일감으로 만들지 않음) − 끝낸 미룬 것 0 = **0**
