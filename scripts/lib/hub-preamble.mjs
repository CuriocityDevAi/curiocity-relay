// scripts/lib/hub-preamble.mjs · M3-1130-Z (v8.6)
//
// 허브 세션에 주입되는 상시 고정 preamble 조립.
//
// 네 조항을 합친다:
//   ① REPORT_PATH (M1-1124-G): 리포트는 isolated 경로에만 쓴다 · git commit/push 금지.
//   ② relay WORKTREE 전용 (M1-1124-N · M3-1130-Z): relay(curiocity-relay) 작업은 반드시
//      ~/projects/curiocity-relay-wts/<ID> worktree 에서. 러너 폴더
//      (~/projects/curiocity-relay) 에서는 브랜치 생성 · 커밋 · rebase 금지.
//      ★ M3-1130-Z 추가: worktree 생성 --detach 명시 + push 는 HEAD:main 한정.
//      ★ M1-1211-D 변경: "push 는 HEAD:main 만" 이 허브 git 가드(main push 차단 · 러너 806행)와 정면 모순
//        (M0-1211-A·M3-1211-A 리포트) → "자기 작업 브랜치로 push + PR · main push 금지" 로 가드와 일치.
//        러너 자신의 claim·heartbeat·report HEAD:main push 는 러너 폴더 전용이라 그대로.
//   ③ "리포트는 마지막에 한 번" (M1-1125-C): 중간 리포트 제출로 세션 kill 유발 방지.
//   ④ 세션 위생 (M3-1130-T): 테스트·빌드 출력 요약, 큰 파일 범위 지정 읽기 유도.
//
// 사고 B 재현 (M3-1130-Z 원인):
//   허브가 `git worktree add <wts-path> -b <ID>` 로 작업 브랜치를 만들어 커밋 →
//   `git push origin <ID>` 로 올림 → 러너는 main 에서 못 읽고 오케가 PR 로 수거.
//   오늘(2026-11-30) 4건: M1-1130-X · M2-1130-V · R0-1130-X · M1-1130-AB.
//   원인: DEFAULT_WORKTREE_RULE 에 "어떻게 worktree 를 만들지" · "어떻게 push 하지"
//   미명시 → 허브가 자연스러운 git 명령(브랜치 생성 + 브랜치 push)을 선택.
//   수정: --detach 로 worktree 생성 강제 · push origin HEAD:main 으로 push 강제.
//
// 사고 A 재현 (M1-1124-N 원인):
//   허브 M1-1124-J 가 러너 폴더(~/projects/curiocity-relay) 에서
//   `git switch -c fix/M1-1124-J-ci-watch-deploy` 후 커밋 → 러너 claim push 가 그 위에 쌓임 →
//   `pull --rebase` 충돌 → push 전면 정지.
//
// 이 preamble 은 프롬프트 맨 앞에 붙어 허브(= claude 세션) 가 러너 폴더를 수정하지 않도록
// 강하게 유도한다. runtime 가드(main-guard) 가 사후 복구를 맡으므로 2중 방어.
//
// ⚠ 11-25 사고(오케 긴급 수정): preamble 은 cmux 화면에 셸 명령 인자('...')로 타이핑된다.
//   조항 사이를 '\n\n' 으로 이으면 줄바꿈이 Enter 로 들어가 zsh 가 `quote>` 상태에 갇히고
//   claude 가 시작되지 않는다(전 허브 정지 · pane busy 로 오판). 반드시 한 줄로 이을 것.

export const DEFAULT_REPORT_PATH_PREFIX =
  '리포트는 반드시 ${ABS_PATH} 에만 쓴다. 어떤 git 리포 안에도 리포트를 쓰지 말고 리포트를 commit/push 하지 말 것(올리는 건 러너). 프롬프트 [REPORT] 의 경로 지시보다 이 문구가 우선.';

export const DEFAULT_WORKTREE_RULE =
  'relay(curiocity-relay) 작업은 반드시 ~/projects/curiocity-relay-wts/<ID> worktree 에서만. ' +
  'worktree 생성: git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/<ID> origin/main 후 그 안에서 git switch -c <ID>. ' +
  'push 는 자기 작업 브랜치로(git push -u origin <ID>) 하고 PR 을 연다 · main push 금지(허브 git 가드가 차단) · PR 머지 금지. ' +
  '러너 폴더(~/projects/curiocity-relay)에서는 브랜치 생성 · 커밋 · rebase · stash · reset 전부 금지. ' +
  '러너 폴더는 러너의 상시 main 체크아웃이며 claim·heartbeat·report push 전용이다. ' +
  '러너 폴더에 쓴 모든 변경은 다음 tick 에 자동 복구(main 강제 리셋) 되어 사라진다.';

// M1-1125-C: 중간 리포트 제출(세션 중 파일 저장 + git touch) → head-moved 오탐 kill 재발 방지 유도.
export const DEFAULT_REPORT_ONCE_RULE =
  '리포트는 마지막에 한 번만 저장한다. 중간에 리포트 파일을 만들거나 수정했다가 지우지 말 것. 작업·커밋·PR 다 끝난 뒤 최종 요약만 리포트 파일에 쓴다.';

// M3-1130-T: 세션 위생 — 테스트·빌드·로그 출력 요약, 큰 파일 범위 지정 읽기 유도.
// cmux 화면 타이핑 시 개행 0 제약 준수 — 한 줄로 작성.
export const DEFAULT_SESSION_HYGIENE_RULE =
  '테스트·빌드·로그 출력은 전체를 대화에 들이지 말고 요약(| tail -40, 실패 목록, 숫자 줄)만 읽는다. 큰 파일은 필요한 부분만 범위를 지정해 읽는다.';

// M1-1130-G: 허브 발부문에 복사해 넣을 "CI 대기 넘겨받기" 안내 (한 단락).
//   오케가 발부문 끝에 그대로 붙여 넣는 용도. preamble 은 아님 — preamble 은
//   한 줄 제약이 있어서 여기엔 블록 예시를 넣을 수 없음.
export const HUB_CI_WAIT_GUIDE_SNIPPET = `
## CI 대기 넘겨받기

CI 를 \`gh run watch\` 같은 걸로 기다리지 마라. PR 올리고 리포트 끝에 CI-WAIT 블록을 쓰고 종료해라. 러너가 60s 이상 간격으로 CI 를 조회하다가 끝나면 결과(잡별 표 · 실패 로그 끝 80줄)를 담아 후속 프롬프트 \`queue/<hub>/<ID>-ci.md\` 를 자동 투입한다. 허브 세션은 그 사이 비어 있어 다음 일을 받을 수 있다.

예시:

\`\`\`
CI-WAIT:
- CuriocityDevAi/agilo-medusa-pos-fork#321
- CuriocityDevAi/storeport:run:46307923448
then: 전부 초록이면 PR 머지 + 리허설 재실행
\`\`\`

규칙:
- \`- <owner>/<repo>#<PR>\` 또는 \`- <owner>/<repo>:run:<run_id>\` 1줄에 1개씩.
- \`then:\` 는 완료 뒤 다음 세션이 할 일(한 줄). 비워도 됨.
- 90m 넘게 안 끝나면 \`ci-wait-expired\` 로 올라감(오케 판단).
`;

export function buildHubPreamble({
  absReportPath = null,
  reportPath = null,
  reportPrefix = DEFAULT_REPORT_PATH_PREFIX,
  worktreeRule = DEFAULT_WORKTREE_RULE,
  reportOnceRule = DEFAULT_REPORT_ONCE_RULE,
  sessionHygieneRule = DEFAULT_SESSION_HYGIENE_RULE,
  includeWorktreeRule = true,
  includeReportOnce = true,
  includeSessionHygiene = false,  // M3-1130-T: 세션 위생 조항 포함 여부 (기본 off, v8.4 에서 true 로 호출)
} = {}) {
  // M1-1125-C: `reportPath` alias (selftest 호환) — absReportPath 미지정 시 fallback.
  const abs = absReportPath || reportPath || null;
  const parts = [];
  if (abs) {
    const t = typeof reportPrefix === 'string' && reportPrefix.trim() ? reportPrefix : DEFAULT_REPORT_PATH_PREFIX;
    parts.push(t.replace(/\$\{ABS_PATH\}/g, abs));
  }
  if (includeWorktreeRule && worktreeRule) parts.push(worktreeRule);
  if (includeReportOnce && reportOnceRule) parts.push(reportOnceRule);
  // M3-1130-T: 세션 위생 조항
  if (includeSessionHygiene && sessionHygieneRule) parts.push(sessionHygieneRule);
  const joined = parts.join(' ').replace(/[\r\n]+/g, ' ');
  // M1-1125-C: 개행 0 어설션 (837c6c1 재발 방지). cmux 타이핑 시 zsh quote> 에 갇히는 것 원천 차단.
  if (joined.includes('\n') || joined.includes('\r')) {
    throw new Error(`[hub-preamble] FATAL: 조립된 preamble 에 개행이 섞여 있음 (837c6c1 재발 신호) · len=${joined.length}`);
  }
  return joined;
}
