M3-1219-AM · 맥북 러너 offline(19:42~20:02 JST, 11번 확인) · 라벨 안 더함 · #658 을 집은 러너 = iMac(19:58:11) · 맥북이 감당함/못 함 = 미검증(안 켜져서 못 봄) · #653 머지함(19:42:18 JST)

막힌 것: 맥북 러너가 아직 안 켜짐 → 풀 수 있는 사람 = Kyu(맥북 터미널).

## 쉬운 말 결론 (Kyu 에게 전할 말)
1. 맥북이 아직 꺼진 것으로 보인다. 20분을 지켜봤지만 켜지지 않아서 무거운 검사는 아직 iMac 혼자 한다. 맥북 터미널에서 `cd ~/actions-runner && ./run.sh` 를 치고 "Listening for Jobs" 가 나오면 켜진 것이다.
2. 켜기 전에 맥북에서 `pg_isready -h localhost -p 5432 -U postgres` 를 쳐 본다. "accepting connections" 가 아니면(또는 명령이 없다고 나오면) 검사용 데이터베이스가 준비되지 않은 것이고, 그대로면 큰 시험이 실패한다.
3. 켜진 뒤에는 우리가 설정 하나(라벨)를 더해야 맥북이 일을 받는다. 급하던 상담봇 검사(#658)는 그사이 iMac 이 시작했다.

## 1. 맥북 러너
- `gh api repos/CuriocityDevAi/storeport/actions/runners` 를 2분 간격으로 11번(19:42:20 ~ 20:02:27 JST) 봤고 모두 offline 이었다. 20:02:50 에 한 번 더 봐도 offline.
- 러너 번호 21 · 이름 `Youngkyus-MacBook-Pro-M1` 을 직접 확인했다. 라벨은 그대로다: `self-hosted, macOS, ARM64, curiocity-mac, curiocity-mac-mbp`.
- 지시대로 라벨은 더하지 않았다. 다시 걸기(rerun)도 하지 않았다. `HEAVY_FALLBACK_MBP` 는 `on` 그대로다.

## 2. #658 (head b941ee5)
- 실행 50607534326 의 `heavy-mac-pos` 를 iMac 이 19:58:11 JST 에 집었다. 20:02:50 에 도는 중이었고 결과는 아직 모른다.

## 3. #653 머지
- 머지 전 확인: head 982758d 일치 · 필수 검사 5개 모두 초록 · 같은 head 에 APPROVE 판정 2건(R0-1220-A, M3-1219-AL) · 머지 가능 상태 CLEAN.
- 지시받은 명령(`--squash --match-head-commit`, `--admin` 없음)으로 머지. 종료 코드 0 · main 커밋 f5efb5c.
- 🟡 **f5efb5c 의 main 큰 시험은 끝나지 않았다.** 실행 50614776001 은 19:58:07 에 취소됐다. 19:57:56 에 #659 가 main 에 들어와(b3c0d7f) 더 새 main 실행이 자리를 대신했다. GitHub 이 남긴 까닭: `Canceling since a higher priority waiting request for ci-refs/heads/main exists`. 시험 실패가 아니다.
- 볼 것: 새 main 실행 50616250483. 20:02:50 에는 아직 줄에 있었다. #653 의 새 규칙이 main 에서 큰 시험을 실제로 고르는지는 이 실행에서 확인할 수 있다(미검증).

## 4. 맥북이 켜지면 할 일 (오케 · 다음 일감)
1. 라벨 더하기: `gh api -X POST repos/CuriocityDevAi/storeport/actions/runners/21/labels -f 'labels[]=curiocity-mac-imac'`
2. 되돌리기: `gh api -X DELETE repos/CuriocityDevAi/storeport/actions/runners/21/labels/curiocity-mac-imac`
3. 맥북이 처음 집은 `heavy-mac-pos` 의 앞 10분 로그를 본다. 맥북에 미리 있어야 하는 것(`heavy-steps/action.yml` 에서 읽음):
   - `pg_isready` 와 `psql` 명령
   - `localhost:5432` 의 Postgres. 사용자 `postgres` 가 CI 시험용 기본 비밀번호로 로그인되고 데이터베이스를 만들 수 있어야 한다.
- workflow 를 훑어보니 `curiocity-mac-imac` 라벨을 요구하는 것은 ci.yml 의 무거운 검사(`heavy-mac-pos`, `heavy-mac-cd`)뿐이다. 이 라벨 때문에 다른 일이 맥북으로 새로 가지는 않는다. 다만 맥북은 이미 `curiocity-mac` 라벨이 있어, 켜지기만 해도 docker-smoke · 야간 smoke · rehearsal · ci-mirror-main 을 집을 수 있다.

## 5. 마무리
- PR 없음(지시대로) · 코드 수정 0 · 변수, 비밀값, 클라우드 한도 변경 0 · 실제 결제/메시지/LLM 호출 0. 코드 변경이 없어 POS 시험은 돌리지 않았다.
- 기술 선택지: 없음(지시에 정해진 길만 감).
- 이연 순증감: **0** (새로 미룸 0 / 끝낸 미룬 것 0). M0-1219-AP 가 미룬 2건(맥북 배차 확인 · 첫 10분 관찰)이 그대로 남아 있다.
