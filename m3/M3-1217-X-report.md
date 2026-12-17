M3-1217-X · relay #354 · head 72850c120 · 가드 점검 5/5 · dry-run · CI 3/3 초록(sim-e2e 는 꺼 둔 채 skipping)

쉬운 말 결론:
1. 설계심 PR 마다 화면 시험 103개를 Air 에서 자동으로 돌릴 워크플로 · 설치/지우기 스크립트 · Kyu 단계 안내를 PR #354 로 올렸다. 아직 꺼 둔 채다(러너 등록 뒤 변수 하나로 켬).
2. 남이 연 PR 이 Air 에서 못 돌게 막는 5가지가 파일에 다 있는지 기계가 확인한다(5/5 · 한 줄 빼면 빨강 확인).
3. Kyu 할 일: GitHub 설정 "외부 기여자 승인"이 지금 '처음 오는 사람만'이라 '모든 외부 기여자'로 바꿔야 한다 + simci 사용자 · 토큰 · 서비스 켜기(docs/sim-e2e-runner.md ①~⑥).

막힘: 없음(실제 등록 · 저장소 설정 변경은 지시대로 하지 않음 → Kyu 몫 K-1218-01).

## 저장소 Actions 설정 지금 값 (gh api 읽기만 · 12-18 04:4x WIB)
- actions/permissions: enabled=true · allowed_actions=all · sha_pinning_required=false
- fork-pr-contributor-approval: **approval_policy=first_time_contributors** → 목표 all_external_contributors (Kyu ②)
- actions/permissions/workflow: default_workflow_permissions=read · can_approve_pull_request_reviews=false
- visibility=public
- Air(이 기기) `ls ~/actions-runner*` → 없음 · Kyu 홈 /Users/kyu.lee 권한 755(~/.ssh 700 · gh hosts.yml 600) — 문서에 적음

## 만든 것 (relay 가지 M3-1217-X · 커밋 b2d42928d · 72850c120)
- .github/workflows/sim-e2e.yml — pull_request(sim/** · scripts/sim-* · scripts/__tests__/sim-*/** · specs/sim/**) + workflow_dispatch · pull_request_target 없음 · permissions contents: read · runs-on [self-hosted, sim-e2e] · 잡 if = dispatch || (pull_request && head.repo==repository && vars.SIM_E2E_ENABLED=='1') · concurrency 취소 · 40분 · 가드 점검 단계 · 포트 가드 · 러너 준비 확인(없으면 "⏹ 러너 설정 필요" 초록 끝) · playwright 1.65.0 · sim-flow · job summary · if: always() 포트 정리(이 사용자 프로세스만 · 8094/8095 제외)
- scripts/sim-e2e-runner-install.sh · sim-e2e-runner-uninstall.sh — --dry-run · --help · RUNNER_TOKEN 환경 변수만 · v2.339.1 osx-arm64 sha256 고정 · 본 계정/관리자/root/비밀 파일 있으면 종료 2 · 폴더 ~/actions-runner-relay-sim
- scripts/sim-e2e-guard-check.mjs + scripts/__tests__/sim-e2e-guard-check.test.mjs
- docs/sim-e2e-runner.md — ①~⑥ · 끄는 법 · 되돌리는 법 · 미검증 목록 (명령 블록 안 # 주석 0 · awk 확인)

## 실측 증거
- node --test scripts/__tests__/sim-e2e-guard-check.test.mjs → tests 9 · pass 9 · fail 0
- node scripts/sim-e2e-guard-check.mjs → 가드 점검 5/5 exit 0 · 같은 저장소 가드 한 줄 뺀 실제 파일 → 4/5 exit 1 → git checkout 되돌림 5/5
- npx @action-validator/cli sim-e2e.yml → exit 0 (paths glob 미검증 경고) · actionlint 없음 → 미검증
- install --dry-run (kyu.lee) → exit 2 · 멈춤 3건(본 계정 · 관리자 · gh hosts.yml) / SIM_E2E_DRYRUN_AS_USER=simci ADMIN=no → exit 0 · 할 일 5줄 / uninstall --dry-run → exit 0 · bash -n 둘 다 OK
- 공식 tarball 받아 shasum = 7858ee3f…6962 고정 값 일치(스크래치에서 받고 지움 · 설치 아님)
- 포트 가드 로컬 흉내: 정상 exit 0(SIM_E2E_PORTS=8089~8092 · 8392~8397) · SIM_CHANNEL_DIR 있음 exit 1 · 금지 포트 섞임 exit 1 / 준비 확인: 가짜 HOME → ready=0 · 요약 "러너 설정 필요" · worktree 사본(.git 파일) 놓치던 것 -d → -e 고침
- PR #354 CI: sim-unit pass · charter pass · dup-gate pass (3/3) · sim-e2e skipping(변수 꺼짐 · 대기열 안 걸림 확인)

## 선택지 · 채택 · 이유
- 켜고 끄기: 주석/변수/disable → 변수 SIM_E2E_ENABLED(대기열 안 걸림 · 변수 하나로 켬)
- 임시 포트: 18100~ 범위 새로 넘김(sim/** 수정 필요) vs 설정 replay.ports 가드 → 후자(sim/** 금지 · 이미 상시 포트와 안 겹침 · stack.mjs 가 8093~8098 늘 피함)
- 비공개 앱 코드: deploy key vs Kyu 로컬 사본 복사 + SIM_E2E_UPSTREAM_ROOT 당김 → 후자(러너 사용자 비밀 0)

## 이연 순증감: +2
- 새로 미룸 2: 가드 점검 시험을 GitHub 호스트 CI 에 넣기(기존 워크플로 4개 수정 금지라 못 넣음 · 지금은 sim-e2e 잡 첫 단계로만 돎) · actionlint 검증
- 끝낸 미룸 0 (실제 등록 · simci 103 통과 · 동시 포트 다툼 · Xendit 없는 103 은 원래 Kyu 단계 K-1218-01 몫으로 미검증 표기)
