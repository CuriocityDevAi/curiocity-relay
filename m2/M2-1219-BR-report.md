M2-1219-BR · relay #396 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 7dc71e3b8cf8188470a6950034ac6cff79f58dcb

## 쉬운 말 결론
1. 정말 된다: `ds store on` 한 번에 다섯 칸이 다 뜬다(모두 200). POS · Wing · 관리 화면에 같은 상품 4개, POS와 Wing에 같은 사진 4장이 있다. 가게 이름은 Soopsok Sweets이고 Toko Uji는 한 곳에도 없다.
2. 전과 같고 안전하다: 켜는 도중 끄기, 두 번 켜기, 끄기 모두 남는 것이 0이다. care와 Wing 하나짜리 앱은 전처럼 뜬다. relay에 새 사진이나 가게 사실 값은 들어가지 않았다. 단위 시험은 805개 모두 통과했고 CI도 초록이다.
3. 머지해도 된다. 고칠 점 4개는 작다(PR 본문이 옛 상태 · 끄기 안내 이름 · 시험 한 줄의 방어 · "처음 크게 보이는 두 칸"은 코어 일감).

**Kyu 확인 항목**: `ds store on` 한 번 → 다섯 칸(POS · 손님 화면 · Wing · 가짜 은행 · 관리 화면).

PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/396#pullrequestreview-6432701859
- 상태 COMMENTED · commit_id 7dc71e3b… · 본문 첫 줄 `판정: APPROVE`
- 같은 계정이라 APPROVE가 막혔다(`Can not approve your own pull request`). 그래서 COMMENT로 올렸다.
- 올리기 전에 리포 `CuriocityDevAi/curiocity-relay`와 PR 396을 두 번 확인했다. head는 시작할 때와 올리기 직전 모두 7dc71e3b로 같았다. 이 head는 PR #397(코어 시험 3줄)을 합친 merge이고 base는 main이다(#394는 이미 main에 있음).

## 실제로 친 명령 · 종료 코드 · 합계
own-stack: 셸 포트 8791, `SIM_UP_HOME`은 이 세션의 임시 폴더, `SIM_CHANNEL=off`. 상시 서버 8094/8095, 실채널, 러너 폴더에는 쓰지 않았다. 진짜 LLM · WhatsApp · 결제 호출은 0이다. relay 작업은 `~/projects/curiocity-relay-wts/M2-1219-BR`(detach 워크트리)에서만 했고, 끝난 뒤 지웠다.

| 명령 | 결과 |
| --- | --- |
| `node scripts/sim-up.mjs store on` | 종료 0 · 40초. 구워 둔 것을 재사용했으므로 처음부터 굽는 시간은 미검증(작성자 실측은 3분 5초) |
| Air 메모리 | 켜기 전 남은 메모리 12,943MB · 떠 있는 동안 RSS 약 0.97GB |
| curl `/pos/` `/customer-display-web/` `/id` `/sim-pay` `/app/pickup` `/` | 6곳 모두 200 |
| 크로뮴 1280 · playwright | POS(/sell) · Wing(/id) · 관리(/app/pickup) 모두 상품 4개 · 케이크 0. POS와 Wing의 사진은 같은 주소 4장(`/id/sim-photos/*.jpg`). Toko Uji는 다섯 칸 모두 0 · 화면 오류 0 · 가로 넘침 0 |
| `GET /admin/stores` · stock-locations · products · `/store/products` | Soopsok Sweets(short_name SOOPSOK) · PIM 3, Plaza Senayan · 4개 handle · thumbnail은 같은 주소 |
| 두 번 켜기(`store on` 재실행) | 0.07초 · 새로 띄우지 않음 |
| `store off` | "남은 프로세스 0 · 남은 포트 0" · 8386~8389와 8791 LISTEN 0 · `wing-p8386.json` 0 · 프로세스 0 |
| 켠 지 15초에 `store off` | on 종료 1 "끄라는 말을 받음" · 남은 것 0 |
| `careagent-admin` on/off | 6초 · 200 · 남은 것 0 |
| `wing` on/off | 25초 · `/` `/id` 200 · 전처럼 Toko Uji 2(이 PR이 안 건드림) · 남은 것 0 |
| `node --test sim/verify/one-shop-adapter.test.mjs` | 종료 0 · 8/8 |
| `cd sim && npm run test:unit` | 종료 0 · 파일 61 · 돈 시험 805 · 바닥 값 805 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | PR 36 · main 36(같음) |
| `gh pr checks 396` | charter · dup-gate · sim-unit · toy/replay · result는 pass, sim-e2e는 skipping |

로그(이 맥의 임시 폴더): `/private/tmp/claude-501/s/330479978472/scratchpad/on1.log` · `/private/tmp/claude-501/s/330479978472/scratchpad/on2.log` · `/private/tmp/claude-501/s/330479978472/scratchpad/unit.log` · `/private/tmp/claude-501/s/330479978472/scratchpad/adapter.log` · 칸 스샷 `/private/tmp/claude-501/s/330479978472/scratchpad/pw/*.png`

## relay에 들어간 것 (git diff 13파일 확인)
- 가게 사실 값 0:
  - Store 이름 Soopsok Sweets와 매장 이름 PIM 3/Plaza Senayan은 main의 계획서에 이미 있고, 계획서의 통과 기준이다.
  - 값 · 열쇠 · 이메일 · 전화는 지어낸 견본(example.com · `+62 812-0000-0000` · made-up)이다.
- 진짜 사진 · 로고 0:
  - 새 jpg는 없다. 띄울 때 POS 폴더의 CC0 사진(SOURCES.md)을 복사본에만 놓는다.
  - `pos-row.png`는 POS · 손님 화면 줄만 담았다. 로고가 없고 가짜 자료다.
- 코어 시험 3줄(#397): composition만 빼는 필터다. 다른 앱 6개는 전처럼 돈다. 시험이 약해지지 않았다.

## 범용 5항
1. intake app 필드: 해당 없음. 채널 칸이 없고 코드도 0이다.
2. 레인 수 무관: 통과. 새 화면 코드가 0이다. 시험은 묶은 어댑터 설정의 칸을 세고, 가로 넘침은 0이다.
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진 레인 무관: 해당 없음. 새 함수가 0이다.
5. 앱 이름 · 경로: 통과. sim/core는 시험 3줄만 바뀌었고 앱 이름은 0이다. 헌장 합계 36 = main.

## nit (막지 않음)
1. PR 본문이 옛 상태다: "base M1-1219-BE" · "sim-unit 빨강 3건". 지금은 base가 main이고, #397이 들어왔고, CI가 초록이다.
2. sim-up 안내가 `ds one-shop off`로 나온다. 짧은 이름 `ds store off`로 안내하면 좋다.
3. `target-kinds.test.mjs`의 새 줄은 manifest.json이 있는지 확인하지 않고 읽는다. 지금 앱 6개는 모두 manifest.json이 있다.
4. 계획서 5절 3 "처음 크게 보이는 두 칸 = POS와 Wing"은 아직 안 됐다. 코어 일감이고 REQ 4에 따라 blocker가 아니다.

## 미검증
- 처음부터 굽는 시간(구운 것을 재사용했다)
- Safari
- Tailscale 문(443)
- 상시 설계심이나 허브 다섯과 동시에 돌 때의 메모리

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · nit 4는 리뷰에 적었고 새 일감으로 만들지 않음)
