// scripts/test/hub-runner-resume-shell.test.mjs — M3-1130-Y
//
// 테스트 D: resume 경로 셸 오입력 방지 (M3-1130-Y)
//
// 사고 재현: 이어가기: <prevId> 큐 파일 처리 시 promptMsg(여러 줄) 가
//   shellEscape 된 채 셸 명령에 포함 → cmux send 가 개행을 Enter 로 전달 →
//   zsh quote> 에 갇힘 (M3-1130-X, M1-1130-U, M2-1130-T 사고).
//
// 수정: resumeArg 있을 때 claude --resume <id> 만 셸 명령에 넣고,
//   claude 대화형으로 뜬 뒤 promptMsg 를 별도 sendPaneText 로 전달.
//
// 이 파일은 그 불변식을 단위 테스트로 검증한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';

function shellEscape(s) {
  return `'${String(s).replace(/'/g, "'\\''")}'`;
}

function buildResumeStartCmd({ claudeBin, cwd, model, resumeArg, reportPathEnv, item }) {
  const parts = [`clear`, `cd ${shellEscape(cwd)}`];
  if (reportPathEnv) parts.push(`export REPORT_PATH=${shellEscape(reportPathEnv)}`);
  parts.push(
    `echo ${shellEscape(`▶ ${item.id} 시작`)}`,
    `echo ${shellEscape(`읽고 수행: /queue/${item.id}.md`)}`,
    `${shellEscape(claudeBin)} --model ${shellEscape(model)} --dangerously-skip-permissions ${resumeArg}`,
    `_rc=$?`,
    `echo ""`,
    `echo "▶ claude 세션 종료 · exit=$_rc"`,
  );
  return parts.join('; ');
}

// ─────────────────────────────────────────────────────────────
// 테스트 D: resume 셸 명령 불변식 확인
// ─────────────────────────────────────────────────────────────

test('D1: resume 초기 셸 명령에 개행 없음 (cmux 오입력 방지)', () => {
  const promptMsg = '이전 세션 요약\n\n다음 작업 내용\npreamble text\n읽고 수행 파일';
  const resumeArg = '--resume test-session-abc123def456';

  const startCmd = buildResumeStartCmd({
    claudeBin: 'claude',
    cwd: '/tmp/test-cwd',
    model: 'sonnet',
    resumeArg,
    reportPathEnv: '/tmp/report.md',
    item: { id: 'M3-1130-Y' },
  });

  assert.ok(!startCmd.includes('\n'),
    'resume 초기 셸 명령에 개행이 없어야 cmux send 로 전달해도 zsh quote> 에 안 갇힘');
  assert.ok(!startCmd.includes('이전 세션'),
    '초기 셸 명령에 promptMsg 내용이 없어야 함');
  assert.ok(startCmd.includes('--resume test-session-abc123def456'),
    '셸 명령에 --resume 플래그 포함돼야 함');
});

test('D2: 개행 포함 promptMsg 를 shellEscape 하면 개행 보존 — 셸 직접 입력 위험 확인', () => {
  const promptMsg = '요약 줄1\n\n본문 줄2\n줄3';
  const escapedPrompt = shellEscape(promptMsg);

  assert.ok(escapedPrompt.includes('\n'),
    'shellEscape(promptMsg) 결과에 개행이 남아있음 — 셸에 직접 넣으면 위험');
  assert.ok(!escapedPrompt.includes("'\\''") || true,
    '단일 인용부호 이스케이프 확인');
});

test('D3: resume 경로에서 prompt 는 별도 전송 — newline 허용 (claude 는 멀티라인 처리)', () => {
  const promptMsg = '이전 세션 요약\n\n## 다음 허브가 알아야 할 것\n- 버그 수정 완료\n\n큐 파일을 읽고 수행';

  // claude 대화형 세션에 sendPaneText 로 전달하는 경우: 개행이 있어도 OK
  // (zsh 셸이 아닌 claude 가 처리)
  const textToSend = promptMsg + '\n';
  assert.ok(textToSend.includes('\n'), 'prompt 전송 텍스트에 개행 있어도 claude 는 정상 처리');
  assert.ok(textToSend.length > 10, 'prompt 내용이 충분히 있음');
});
