M3-1219-A · 설정 all_external_contributors · relay #363 · head fc1bbb94b9c8d0ceb8a9d3d469b2ee1c46c49543 · CI 3/3

쉬운 말 결론
- Kyu 가 바꾼 GitHub 설정은 정말 바뀌었다. 바깥 사람 PR 은 이제 모두 승인해야 돈다. 다음 단계(Air 에 전용 사용자 만들기)를 안내해도 된다.
- 리뷰의 작은 구멍을 고쳤다. 막는 설정 점검을 이제 모든 PR 에서 자동으로 하고, 비밀 파일 찾기와 잠그기 범위를 넓혔다.
- 노트북 화면 공유로 ③ · ④ · ⑦ 은 된다고 본다. ② 는 될 것으로 보고, ⑤ · ⑥ 은 `simci` 화면으로 넘어가지는지 미확인이다. 안 되면 그 둘만 Air 앞에서 한다. `kyu.lee` 는 절대 로그아웃하지 않는다(허브가 멈춤).

막힘: 없음.

## 오케에게 — 설정 파일 위치가 발부와 다름
- 발부는 `m3/M3-1219-A-setting.md` 를 relay main 에 바로 push 하라고 했다. 실행 지시가 main push 를 금지해서 **main 에는 올리지 않았다**.
- 대신 가지 `M3-1219-A` 에 첫 커밋으로 먼저 올렸고 #363 에 들어 있다. 머지하면 main 에 생긴다.
- 값: `approval_policy = all_external_contributors` · `{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}` (둘 다 종료 0 · 12-19 05:13 WIB)

## 바뀐 것
- `.github/workflows/sim-charter.yml`: `dup-gate` 잡 끝에 한 단계(점검기 + 그 시험) — nit 1
- `scripts/__tests__/sim-e2e-guard-check.test.mjs`: 그 단계가 빠지거나 꺼지면 빨강인 시험 1개(35 → 36). 점검기 본체는 안 고침
- `docs/sim-e2e-runner.md`: `*.env` 찾기(nit 2) · `~/.zshrc*` 잠그기(nit 5) · 말 겹침(nit 4) · 지금 설정값 · 노트북에서 할 때 표

## Air 에서 읽어 확인한 것 (읽기만)
- 빠른 사용자 전환 켜짐 · 화면 공유 켜짐
- 화면 공유 허용 명단은 관리자 그룹뿐 → 일반 사용자 `simci` 이름으로는 바로 못 들어간다
- 허브 러너 · 상시 설계심 · Postgres 가 모두 `kyu.lee` 로그인에 매인 LaunchAgent → 로그아웃하면 셋 다 멈춘다
- 재부팅하면 `kyu.lee` 만 자동 로그인 · 등록된 러너 0
- 뒤로 물러난 세션도 계속 돈다: Apple 문서(오래된 것) https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPMultipleUsers/Concepts/FastUserSwitching.html
- 화면 공유 중 전환이 안 보인다는 사용자 글: https://discussions.apple.com/thread/254769702

## 실측
| 명령 | 종료/결과 |
|---|---|
| `node scripts/sim-e2e-guard-check.mjs` | 0 · 5/5 |
| `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` | Node 26: 36/36 · Node 20: 36/36 |
| 새 단계의 시험 줄을 뺀 사본 | fail 1 (빨강이 맞음) |
| `self-hosted` 워크플로를 더한 사본 | 종료 1 · 4/5 |
| 안내의 찾기 · 잠그기 그대로 (scratch 홈) | 3개 찾음 → 잠근 뒤 0개 · `.zshrc*` 600 |
| 안내의 찾기 (진짜 홈 · 이름만) | 2개(전과 같음 · 아직 안 잠김) · 69초 |
| `gh pr checks 363` | charter · dup-gate · sim-unit pass |

## 선택지
- A `dup-gate` 잡에 한 단계 / B 새 잡 / C `sim-unit.yml`
- 채택 A
- 이유: 이미 모든 PR 에서 돌고 Node 가 깔려 있으며 체크 개수가 그대로다

## 미검증
화면 공유 안에서 사용자 전환 · 관리자 암호 창 입력 · 실제 전환 뒤 허브 러너 동작 · 노트북의 `gh` 로그인 · 러너 등록과 `simci` 에서의 103개 · `.zshrc` 안 비밀 여부(안 엶).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (nit 1 · 2 · 4 · 5 는 이연이 아니라 권고였음 · nit 3 `SIM_E2E_APP` 하드코딩은 기존 이연 그대로)

## 안 한 것
머지 · main push · 러너 등록 · 사용자 만들기 · 권한 바꾸기 · 저장소 설정 바꾸기 · 실채널 쓰기 0.
