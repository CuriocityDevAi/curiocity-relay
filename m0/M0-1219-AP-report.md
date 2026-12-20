M0-1219-AP · HEAVY_FALLBACK_MBP 켬(12-20 19:33:45 JST) · 맥북 러너 offline(19:33~19:38 계속) · #658 = 아직 줄(집은 러너 없음) · #659 = iMac 이 이미 도는 중 · 맥북이 감당함/못 함 = 미검증(꺼져 있어 못 봄)

막힌 것 두 가지: ① 맥북 러너가 아직 안 켜짐 → Kyu. ② 켜져도 변수만으로는 일이 맥북으로 안 갈 가능성이 큼 → 오케가 아래 "다음 한 수" 로 풀 수 있음.

## 쉬운 말 결론 (Kyu 에게 전할 말)
1. 설정은 켰지만 맥북은 아직 일을 못 받는다. GitHub 에서 보면 맥북 러너가 꺼져 있다. 맥북 터미널에서 `cd ~/actions-runner && ./run.sh` 를 치고 "Listening for Jobs" 가 나오면 켜진 것이다. 그 뒤에도 설정 하나(아래 "다음 한 수")가 더 필요할 것으로 본다.
2. 쓰는 동안 맥북은 전원을 꽂고, 덮개를 열어 두고, 그 터미널 창을 닫지 않는다. 잠들면 하던 검사가 실패한다.
3. 끄고 싶으면 돌고 있는 검사가 없을 때 그 창에서 Ctrl+C. 검사 도중에 끄면 그 검사는 실패해서 다시 돌려야 한다.

## 1. HEAVY_FALLBACK_MBP 가 하는 일 (ci.yml · route-heavy.sh)
- 저장소 변수다. 값 `on` / 없으면 `off`. 켜기 전에는 변수가 없었다(=off).
- `on` 이면 route 가 "iMac 한가 → iMac, iMac 바쁨 + 맥북 online·한가 → 맥북(`curiocity-mac-mbp`), 아니면 예전 줄 길이 규칙" 으로 나눈다. draft PR · draft→ready 전환 · main push 는 맥북으로 안 간다.
- 맥북으로 가는 검사는 `heavy-mac-pos`, 그리고 가벼운 러너로 빠지지 않은 `heavy-mac-cd`. 러너는 route 때 정해지므로 이미 줄 선 검사는 변수를 켜도 iMac 줄에 그대로 있다.

## 2. 한 일과 본 것
| 시각(JST) | 명령 | 결과 |
|---|---|---|
| 19:33:45 | `gh variable set HEAVY_FALLBACK_MBP --body on -R CuriocityDevAi/storeport` | `gh variable list` 로 `on` 확인 |
| 19:33:45 · 19:35:46 · 19:37:47 | `gh api repos/CuriocityDevAi/storeport/actions/runners` | 맥북 세 번 모두 offline |
| 19:38:49 | 같은 명령 | 맥북 offline · iMac heavy 는 online, 일하는 중 |

- #658 (b941ee5) 실행 50607534326: `heavy-mac-pos` 줄 섬(iMac 라벨), `heavy-mac-cd` 초록.
- #659 (db25fab) 실행 50607992062: `heavy-mac-pos` 를 iMac 이 19:06:42 부터 도는 중, `heavy-mac-cd` 초록.
- **다시 걸기(rerun)는 안 했다.** 맥북이 꺼져 있어 다시 걸어도 맥북으로 못 가고, #659 는 돌던 것만 버린다.

## 3. 변수만으로는 안 될 것으로 보는 까닭 (실제 CI 로는 미검증)
- route 는 맥북이 online 인지 러너 목록 API 로 본다. 이 API 는 관리자 권한이 필요한데 ci.yml 은 `GITHUB_TOKEN` 을 쓰고, 이 토큰에는 그 권한을 줄 수 없다.
- 못 읽으면 `mbp_state=unknown` 이 되어 맥북을 건너뛰고 예전 줄 길이 규칙으로 간다. 이 길 때문에 검사가 빨강이 되지는 않는다.
- PR #550 본문에도 같은 우려가 "미검증" 으로 적혀 있다. 내가 오늘 허브에서 목록을 읽은 것은 허브의 gh 계정이라서이고, CI 토큰이 된다는 증거가 아니다.
- 확인법: 맥북 online · iMac 바쁨일 때 새 ci 실행의 route 로그에서 `mbp_state=` 를 본다. `idle` 이면 내 예상이 틀린 것이고 그대로 쓰면 된다.

## 4. 다음 한 수 (권장 · 승인 범위 밖이라 하지 않음)
- 선택지: A) 맥북 러너에 iMac 라벨을 더한다 · B) route 가 관리자 권한 토큰을 쓰게 고친다(비밀값 + workflow 수정) · C) 변수만 두고 기다린다.
- 권장 = **A**. 코드 수정이 없고, 다시 걸지 않아도 줄 선 #658 을 맥북이 바로 집을 수 있다.
- 명령: 켜기 `gh api -X POST repos/CuriocityDevAi/storeport/actions/runners/21/labels -f 'labels[]=curiocity-mac-imac'` · 되돌리기 `gh api -X DELETE repos/CuriocityDevAi/storeport/actions/runners/21/labels/curiocity-mac-imac`
- 순서: 맥북이 online 이 된 뒤 A → #658 을 집는지 확인 → 앞 10분 로그 확인. 도구가 없어 죽으면 라벨을 떼고 변수도 끈다.

## 5. 맥북이 감당할지
- 좋은 신호: 12-03 실행 47046024178 에서 맥북이 `heavy-mac-cd`(약 2분) 와 `heavy-mac-pos`(약 4분) 를 초록으로 끝냈다. 다만 4분이면 통합 시험 전체가 돌지 않았을 수 있다.
- 먼저 볼 것: 로컬 Postgres. `localhost:5432` · 사용자 `postgres` · 비밀번호 로그인이 필요하고, 검사가 띄워 주지 않는다. 맥북에서 `pg_isready -h localhost -p 5432 -U postgres` 로 확인. Node · pnpm 은 검사가 스스로 준비한다.

## 6. 변수를 켜 둔 채로 둔다 — 알아둘 것
- 부작용 하나: `on` 이면 "iMac 이 일하지 않음" 을 "한가함" 으로 읽어 iMac 으로 보낸다. iMac heavy 러너만 죽으면 예전의 "15분 멈춤 → 클라우드" 넘김이 걸리지 않을 수 있다(코드로 읽음 · 실측 아님). 맥북을 안 쓰기로 하면 끈다: `gh variable set HEAVY_FALLBACK_MBP --body off -R CuriocityDevAi/storeport`
- 맥북이 켜지면 변수와 상관없이 `curiocity-mac` 라벨만 요구하는 일(docker-smoke · 야간 smoke · rehearsal 등)도 집을 수 있다.

## 7. 마무리
- PR 없음 · 코드와 workflow 수정 0 · 클라우드 한도와 비밀값 변경 0 · 실제 결제/메시지/LLM 호출 0. POS 시험은 코드 변경이 없어 돌리지 않음.
- 이연 순증감: **+2** (새로 미룸 2 = 맥북으로 배차 확인 · 첫 10분 관찰 / 끝낸 미룬 것 0)
