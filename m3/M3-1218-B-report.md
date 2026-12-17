M3-1218-B · relay #354 · head 7efbf9999 · B1~B3 풀림 3/3 · 속임수 4/4 빨강 · CI 3/3 초록(sim-e2e 는 꺼 둔 채 skipped)

쉬운 말 결론:
1. 안내서가 이제 "남의 PR 을 막는 진짜 문은 GitHub 설정 하나뿐"이라고 바로 말하고, 그 설정 확인 · Kyu 계정 비밀 파일 잠그기를 러너 등록보다 먼저, 켜기 직전에 한 번 더 하게 순서를 바꿨다.
2. 점검기가 리뷰에서 나온 꾀부린 조건 4개(always() 덧붙이기 · != 덧붙이기 · ${{ }} 밖 || · toJSON(secrets))와 다른 워크플로 파일이 이 러너 라벨을 쓰는 것을 모두 빨강으로 잡는다.
3. 러너 토큰은 이제 화면에 안 보이게 입력받고(read -rs) 끝나면 지워서 셸 기록에 남지 않는다. 실제 등록 · 권한 변경은 하지 않았다(Kyu 몫).

## 무엇을 했나
- 브랜치: relay PR #354 의 `M3-1217-X` 에 이어 커밋 2개 push(새 PR 없음) — worktree `~/projects/curiocity-relay-wts/M3-1218-B`(로컬 가지 M3-1218-B → `HEAD:M3-1217-X`).
  - `db1e36204` fix(sim-e2e): 가드 점검 || 갈래 · secrets 낱말 · 다른 워크플로 러너 라벨 (B2) — 중간 push(시작 후 30분 안)
  - `7efbf9999` docs(sim-e2e): 포크 경계 = 저장소 설정 하나 · 등록 전 비밀 파일 잠금 · read -rs 토큰 (B1 · B3 · nit 3~5)
- 건드린 파일 5개(허용 6개 안): `docs/sim-e2e-runner.md` · `scripts/sim-e2e-guard-check.mjs` · `scripts/__tests__/sim-e2e-guard-check.test.mjs` · `scripts/sim-e2e-runner-install.sh` · `scripts/sim-e2e-runner-uninstall.sh` · `.github/workflows/sim-e2e.yml`(머리 주석 + 안내 단계 번호 한 줄만). `sim/**` 0.
- B1: 단계 순서 ① GitHub 설정(먼저) → ② simci → ③ 본 계정 비밀 파일 잠금(찾기 한 줄 · chmod go-rwx · chmod 700 ~/.hub-runner ~/.config ~/.claude · 다시 찾아 0 줄) → ④ 토큰 → ⑤ 설치 → ⑥ 서비스 → ⑦ 켜기 직전 재확인. "포크 PR 이 워크플로 · scripts/sim-* 를 고쳤으면 Approve and run 안 누름" 한 줄.
- B2: 잡 if 를 괄호 · 따옴표 밖 || 로 나눈 갈래마다 dispatch 와 정확히 같거나 && 조각 하나가 정확히 SAME_REPO · ${{ }} 밖 글자 / 여러 줄 if 빨강 · secrets 낱말 전체 · 같은 폴더 다른 yml 의 self-hosted/sim-e2e/macOS/ARM64/${{ }} runs-on 빨강.
- B3: 등록 · 지우기 모두 read -rs → export → 스크립트 → unset. 앞 빈칸 안내 삭제. 스크립트 Usage · 멈춤 문구 동일.
- nit 3(재부팅 뒤 simci 로그인) · 4(Postgres 역할 postgres · pg_isready 한 줄) · 5(clone --no-checkout → kyu/* 로 받아 detach → 가지) 안내 반영. nit 1 은 한 줄 안내만.
- PR #354 본문에 "고침 1차" 절 추가(B1~B3 · nit · 실측 · 선택지).

## 실측 (명령 · 종료 코드)
- `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` → tests 16 · pass 16 · fail 0 (속임수 4개 각각 빨강 시험 포함)
- `node scripts/sim-e2e-guard-check.mjs` → 가드 점검 5/5 · exit 0 (다른 워크플로 4개 검사)
- `bash -n` install / uninstall → 0 / 0
- install `--dry-run` 본 계정 → exit 2 · simci 흉내(`SIM_E2E_DRYRUN_AS_USER=simci SIM_E2E_DRYRUN_ADMIN=no`) → exit 0 · uninstall `--dry-run` → exit 0
- 안내 명령 블록 안 `#` 줄 수 → 0
- `bash scripts/sim-charter-check.sh --mode report` → TOTAL 36 (main 36 · 안 늘어남)
- 사본 만들기 순서(⑤-4): scratchpad 에서 pos-m3 · storeport 로 clone --no-checkout → fetch kyu/* → detach → branch -f → origin 자기 자신 → 워크플로의 당겨오기 2번 재현 → 둘 다 ok · status 0 (scratch 지움)
- 찾기 명령(③) 문법: 이 Mac 에서 실행 exit 0 · 약 55초 (나온 경로 내용은 열지 않음)
- CI(head 7efbf9999): charter pass · dup-gate pass · sim-unit pass · sim-e2e skipping(SIM_E2E_ENABLED 미설정 · 의도)
- 미검증: 실제 러너 등록 · simci 에서 103개 · simci 로 Postgres 접속(pg_hba) · 이름 밖 비밀 파일(찾기 명령은 .env*/*.pem/*.key 이름만 봄)

## 범용 5항
1. intake app 필드 — 해당 없음(intake 안 건드림)
2. 레인 수 무관 — 해당 없음(화면 · 사이드바 · 팝업 없음)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 금지 — 통과: charter 합계 main 36 = head 36 · `scripts/sim-e2e-*` 새 코드에 앱 이름 · POS 경로 · 업무 용어 0 (워크플로 env `SIM_E2E_APP` 은 이연 1건)

## 선택지 · 채택 · 이유
- 단계 번호: (A) 옛 번호 + ⓪ 끼우기 (B) 전체 다시 매김 → B: 순서가 곧 안전 조건이라 번호가 순서를 보여야 함 · 스크립트 · 워크플로 참조도 같이 고침.
- 다른 워크플로 검사 위치: (A) 새 ⑥ 항목 (B) ④ runs-on 에 합침 → B: "5가지" 숫자 · 워크플로 단계 이름 · 기존 시험 유지.
- macOS · ARM64 라벨도 빨강: 러너가 기본 라벨(self-hosted · macOS · ARM64)을 달고 있어 `runs-on: macOS` 만으로도 잡힐 수 있음.

## 이연 순증감
- 새로 미룸 1 (nit 2 `SIM_E2E_APP: meros-pos-cd` 저장소 변수로 빼기) − 이번에 끝낸 미룬 것 0 = **+1**
- (nit 1 ps 노출은 공식 방식 · 리뷰가 "그대로 둬도 됨" → 안내 한 줄로 닫음 · 이연 아님)

## 하지 않은 것
- 실제 러너 등록 · 설치 · 사용자 만들기 · chmod · 저장소 설정 변경 0 · 실채널 · 8094/8095 · 러너 relay 폴더 쓰기 0 · 머지 안 함.
