M0-1219-CO · storeport #734 APPROVE · blocker 0 nit 2 · 본 head 0a67d33339b252841717176429aec1297fb8f030

**쉬운 말 결론**
1. 됩니다. 상담봇을 건드린 PR 에서는 상담봇 시험이 돌고, Wing 만 건드린 PR 에서는 건너뜁니다.
2. 안전합니다. main 에 들어갈 때의 규칙은 전과 같고, 필수 검사 이름도 그대로 떠서 머지가 막히지 않는 구조입니다. 다만 실제로 건너뛴 PR 은 아직 없어 그 모습은 미검증입니다.
3. 머지해도 됩니다. 단, 필수 검사 `heavy-mac-pos` 가 아직 줄에서 대기 중이라 그것이 초록이 된 뒤입니다.

**Kyu 확인 항목**: CI (화면 변화 없음)

## 세 경우에 `heavy-mac-cd` 안에서 도는 것
`ci.yml` 필터와 `heavy-steps` 의 조건을 그대로 읽어 내 컴퓨터에서 계산했습니다.

| 바뀐 것 | contracts | brain | admin |
|---|---|---|---|
| 상담봇만 · 실제 PR #724 | 돈다 | 돈다 | 돈다 |
| Wing 만 · 실제 PR #728 | 건너뜀 | 건너뜀 | 돈다 |
| 공용 `careagent-contracts` | 돈다 | 돈다 | 돈다 |
| 공용 `receipt-lines` · `receipt-view-model` · `event-contracts` (상담봇이 안 씀) | 건너뜀 | 건너뜀 | 돈다 |

#731 · #732 · #733 은 건너뜀, #729(Wing + `pnpm-lock.yaml`)는 돈다. 작업자 리포트와 같습니다.

## blocker 네 가지
- **상담봇 PR 에서 시험이 안 돎**: 아님. 이 PR 의 실제 실행에서도 돌았습니다.
- **건너뛴 PR 이 `main-ci-green` 에 막힘**: 구조상 아님. 검사 자체는 뜨고 안의 단계만 건너뜁니다. 필수 검사 다섯 이름은 API 로 확인했습니다.
- **main push 에서 안 돎**: 아님. PR 이 아니면 늘 도는 값입니다(코드로 확인 · 실제 main 실행은 머지 전이라 미검증). PR 에 양보해 main 의 무거운 검사를 건너뛰는 기존 규칙은 그대로입니다.
- **공용 패키지를 바꿔도 안 돎**: 아님. 상담봇이 기대는 공용 패키지는 `careagent-contracts` 하나이고 필터에 있습니다.

## nit 2 (머지를 막지 않음)
1. `pnpm-lock.yaml` 같은 뿌리 파일**만** 바꾼 PR 은 "문서만 바뀐 PR" 로 잘못 분류돼 무거운 검사가 통째로 건너뛰어집니다. 이 PR 전부터 있던 구멍입니다. 고칠 줄은 리뷰에 적었습니다.
2. 줄어든 뒤 시간은 본문의 1.2~1.6분보다 조금 긴 약 2.1분일 수 있습니다(이번 실행 9분 10초에서 두 시험 단계를 뺀 계산).

## 실측 증거
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/734#pullrequestreview-6443168815 (`storeport/pull/734` 맞음 · 올린 뒤 다시 읽어 확인)
- APPROVE 는 같은 계정이라 422 로 막혀, COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올렸습니다.
- `node --test .github/scripts/careagent-filter.test.mjs` → 종료 0 · 4개 통과 · 실패 0
- `node t.cjs <워크트리>` (필터 대입 계산 · 임시 스크립트) → 종료 0
- CI 실행 50826504073 의 `heavy-mac-cd` 로그: contracts 410개 · admin 148개 · brain 1684개 통과, `verdict=passed`
- `gh api repos/CuriocityDevAi/storeport/rulesets/28342247` → 필수 검사 `route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd`
- 상담봇 시험 전체는 내 컴퓨터에서 다시 돌리지 않았습니다(위 CI 결과로 갈음).
- 진짜 AI · 결제 · 메시지 호출: 이 PR 은 CI 설정과 파일만 읽는 시험을 바꿔 새로 생기는 호출이 없습니다. 내가 부른 바깥은 GitHub 조회 · 리뷰와 npm 설치(계산용 패키지 2개)뿐입니다.
- 코드 수정 · push · 머지 0 · 확인용 워크트리는 지웠습니다.

## 다음 일감으로
- nit 1: 뿌리 설치 파일만 바꾼 PR 도 무거운 검사가 돌게 하기.

이연 순증감: **+1** (새로 미룬 것 1 = nit 1 · 끝낸 미룬 것 0)
