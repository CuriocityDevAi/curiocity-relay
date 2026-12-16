R0-1217-E · storeport #594 · CHANGES · blocker 2 · nit 4 · 본 head d995df5826ee9d0ef0c54df935e51c3761041023

쉬운 말 결론:
1. 돈: 가벼운 넘김은 heavy-cloud 와 같은 카운터를 써서 한 건씩은 맞게 센다. 그런데 iMac 이 꺼진 동안 한 번에 PR 여러 개를 넘기면, 그 heavy 배차들이 동시에 돌아 하루 8건을 1~2건 넘길 수 있다(B1 · 모의 재현).
2. 오감: iMac 이 켜져 있을 때 경로는 그대로다(실측). iMac 이 돌아오면 다음 실행부터 iMac 이다. 다만 넘기다 실패하면(머지 전에 갈라진 브랜치는 422) 원래 실행이 이미 취소되어 있어서, iMac 이 돌아와도 PR 이 스스로 풀리지 않는다(B2).
3. 남은 것: 작성자가 B1(PR 1개를 2건으로 미리 잡기)과 B2(띄운 뒤 취소하기)를 고친다 → 재리뷰. CI 빨강은 main 의 upstream STALE 이라 이 PR 과 무관하다.

## PR 리뷰
- https://github.com/CuriocityDevAi/storeport/pull/594#pullrequestreview-6380787520 (COMMENTED · 본문 첫 줄 `판정: CHANGES` · commit d995df5). 올리기 전에 `gh repo view` → CuriocityDevAi/storeport, `gh pr view 594` → #594 로 두 번 확인했고, 올린 뒤 주소가 storeport/pull/594 인 것을 확인했다.

## 1. 상한 공유 (카운터 근거)
- `light-fallback.sh:79` 가 `bash route-heavy.sh --quota` 를 부르고, 이것은 `route-heavy.sh:357-366` 에서 `_cloud_today` + `_extra_quota` 를 그대로 읽는다. 카운터는 하나다(CLOUD_DAILY_LIMIT=8 · `route-heavy.sh:57`).
- 가벼운 넘김 1건 = ubuntu-latest 에서 돈 markers-and-forbidden 1개(`route-heavy.sh:240-243`). 실제 잡 라벨 형식을 실측했다(실행 49897046578 heavy-cloud labels=["ubuntu-latest"]).
- 섞어서 9번째가 막히는지: PR 시험 "heavy7+light1 → 상한 도달" 과 "한도-1 에 PR 2개 → 1개만" 이 PASS 다(재실행 확인). **하지만** route 를 동시에 돌리는 모의(`IMAC_OFFLINE=true MOCK_CLOUD_TODAY=7` 두 개 병렬)에서 둘 다 `→ ubuntu-latest (used=7/8)` 가 나와 9건이 된다 → B1.
- 날짜 경계: **WIB 0시**(TZ=Asia/Jakarta · SINCE = UTC 전날 17:00). heavy-cloud 와 같다.

## 2. 거짓 오프라인 경우별 표
| 경우 | 동작 | 기본값 |
|---|---|---|
| iMac 가벼운 잡 도는 중(busy) | LIGHT_RUNNING=true → 넘김 없음 | iMac ✅ |
| 15분 안 된 대기 | 후보 없음 | iMac ✅ |
| 실행 목록 · 잡 목록 API 오류 | exit 1 · 넘김 없음 | iMac ✅ |
| 사용 건수 API 오류 · 지출 막힘 | 넘김 없음 | iMac ✅ |
| PR 정보 · 이미 넘김 여부 못 읽음 | 그 PR 은 그대로 둠 | iMac ✅ |
| 잡과 잡 사이 빈틈 + 대기 15분 넘음 | 다시 보지 않고 넘김 | 클라우드 ⚠ N1 (실측: 최근 60개 실행 가벼운 잡 대기 최대 166초 → 위험 낮음) |
| light 러너만 죽고 heavy iMac 은 살아 있음 | heavy 도 클라우드로 감 | ⚠ N2 |
판정 방식: GITHUB_TOKEN 으로는 러너 online 을 읽을 수 없어서 줄 상태(대기 900초 + 도는 curiocity-mac-light 잡 0)로 판단한다.

## 3. 복귀
넘김은 실행 하나(커밋)에만 적용되고 상태를 남기지 않는다. iMac 이 돌아오면 다음 PR 실행부터 iMac 에서 돈다(코드 확인). 예외는 B2 로, 취소된 뒤 다시 띄우지 못한 실행은 자동으로 다시 돌지 않는다.

## 4. 기존 동작
- PR 실행 49897046578: markers/route/changes-filter 가 ["self-hosted","curiocity-mac-light"] 라벨로 ci-box-storeport-light-imac 에서 돌았다(gh api 실측).
- 같은 입력(IS_PR=true MOCK_QUEUE=0)으로 옛 route-heavy.sh 와 새 것을 돌린 결과가 둘 다 `→ iMac (앞에 0건)` 이다.
- 카운터에서 event=pull_request 필터를 뺐다. push/수동 실행에는 heavy-cloud · ubuntu markers 가 없으므로 기존 숫자는 바뀌지 않는다.
- B2: 머지 전에 갈라진 브랜치(열린 PR 16개)에서는 넘김이 실패하면서 실행만 취소된다 → 이전의 "iMac 이 돌아오면 자동으로 이어짐" 동작이 깨진다.

## 5. 시험 재실행 (로컬 임시 사본 · scratchpad/sp594 · head d995df5)
- `bash .github/scripts/light-fallback.test.sh` → exit 0 · 26/26 (리포트 주장 26/26 과 일치)
- `bash .github/scripts/route-heavy.test.sh` → exit 0 · 53/53 (주장 53/53 일치)
- `bash .github/scripts/route-heavy.sh --test` → exit 0 · 10/10 (일치)
- `ruby -ryaml` ci.yml · light-cloud-fallback.yml 파싱 → exit 0 · `bash -n light-fallback.sh` ok
- actionlint: 로컬에 없어서 **미실행**. 대신 PR CI workflow-lint/actionlint ✅(실행 49897047130)
- B1 재현: route-heavy.sh 2개 병렬(IMAC_OFFLINE=true MOCK_CLOUD_TODAY=7) → 둘 다 ubuntu-latest
- 큐 대기 실측: 최근 60개 실행의 curiocity-mac-light 잡 대기 최대 166초

## CI 상태
markers-and-forbidden ❌ = upstream STALE(external-refs last_rebase 43일 > 42일). main 에도 같은 실패가 있고 이 PR 과 무관하다(M2-1217-D 가 푸는 중). 판정은 이것과 따로 냈다. route · changes-filter · actionlint · feature-map-check ✅. heavy-* 는 skipped.

## 미검증
실제 iMac 을 끈 끝-끝 동작 · 실제 클라우드 실행 · workflow_dispatch 422 실측(GitHub 문서상 동작으로 판단) · dorny/paths-filter 의 workflow_dispatch 비교 기준 · actionlint 로컬 실행

## 선택지
B1 수정 방향: A) fallback 이 PR 1개를 2건으로 미리 잡기 / B) route 가 진행 중인 넘김 실행을 예약으로 세기 / C) 넘김을 1회 1건으로 제한 → A 권장(가장 작고 합계 상한이 증명된다).

## 이연 순증감
+0 (새로 미룬 것 0 · 끝낸 것 0. B1·B2 는 이 PR 안에서 고칠 것으로 리뷰에 올림)

## 실제 친 명령 요약
gh pr view 594 (head d995df5) · git clone(임시) · 시험 3종 · route-heavy 병렬 모의 · gh api 잡 대기 조회 · gh pr review 594 --comment (exit 0)
