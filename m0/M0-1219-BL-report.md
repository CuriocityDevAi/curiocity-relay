M0-1219-BL · 라벨 뗌 확인(04:58 JST) · 맥북이 도는 검사 0 · 21:00Z 뒤 맥북으로 갈 일 4종(맥북이 다시 온라인일 때만 · 지금 offline)

## 쉬운 말 결론
1. 맥북을 가방에 넣어도 된다. 맥북에서 도는 검사는 없고, 05:00 JST 확인 때 맥북 러너는 이미 꺼진 상태(offline)였다.
2. PR 의 무거운 검사는 이제 맥북으로 가지 않는다. iMac 이나 클라우드로만 간다.
3. 남은 틈 하나: 맥북이 깨어나 인터넷에 붙으면 main 머지 뒤 작은 일(사본 갱신 · Docker 점검 등)은 집을 수 있다. 막으려면 라벨 하나를 더 떼면 된다(4절 · 지시 밖이라 하지 않음).

## 1. 라벨 떼기
| 시각 | 한 일 | 결과 |
|---|---|---|
| 12-20 19:58:55Z (04:58 JST) | `gh api -X DELETE repos/CuriocityDevAi/storeport/actions/runners/21/labels/curiocity-mac-imac` | 성공 · 남은 라벨 = `self-hosted, macOS, ARM64, curiocity-mac, curiocity-mac-mbp` |
| 20:00:56Z (05:00 JST) | 러너 목록 다시 확인 | 21번(맥북)에 `curiocity-mac-imac` 없음 · offline · busy=false |

- 이 라벨을 가진 러너는 이제 23번 iMac heavy 하나(online). 러너 등록은 지우지 않았다. 맥북에 접속하지 않았다.
- 22번 `curiocity-mac-light` 도 offline 이다(이번에 건드리지 않음).

## 2. 변수 `HEAVY_FALLBACK_MBP`
- `on` → **`off`** (19:58:57Z · 종료 코드 0 · `gh variable list` 로 확인).
- 근거: `M0-1219-AP-report.md` 의 "맥북을 안 쓰기로 하면 끈다" 줄.
- 잃는 것은 없어 보인다: #685 의 route 로그에서 `on` 인데도 `mbp_state=unknown` 이라 맥북을 건너뛰었다(AP 리포트의 예상과 같음 · 이 한 건만 확인).

## 3. 맥북이 지금 도는 검사
- **0건.** 취소하거나 다시 건 실행도 0건.
- 12-20 15:00Z 이후 실행 184개의 잡 437개를 훑었다. 맥북의 마지막 일은 `ci-mirror-main`, 17:41:31Z(02:41 JST)에 성공으로 끝났다.
- `curiocity-mac-imac` 또는 `curiocity-mac-mbp` 를 기다리며 남은 잡도 0건이다.

## 4. `curiocity-mac` 만 요구하는 일 (21:00Z 뒤 맥북으로 갈 수 있는 것)
맥북에 `curiocity-mac` 라벨은 남아 있다. 맥북이 offline 이면 모두 iMac heavy 가 받는다.

| workflow | 언제 도나 | 잡 수 |
|---|---|---|
| `ci-mirror-main` | main push 마다(그 workflow 파일을 고친 PR 포함) | 1 |
| `docker-smoke` | main push 중 Dockerfile · commerce-core 의존성 · `packages/**` 변경 | 3 |
| `rehearsal-dispatch` | 손님 화면 관련 경로를 고친 PR | 1 |
| `nightly-commerce-core-smoke` | **수동 실행만**(예약은 주석으로 꺼져 있음 · 마지막 실행 07-28) | 1 |

- 예약 때문에 06:00 JST 뒤 저절로 맥북으로 갈 야간 smoke 는 없다.
- 위험한 경우: 맥북이 잠깐 깨어나 일을 집은 뒤 다시 잠들면 그 일은 중간에 끊긴다.
- 선택지: A) 그대로 둔다 · B) `curiocity-mac` 도 뗀다 · C) 맥북에서 러너 서비스를 끈다.
- 채택 = **A**(지시가 `curiocity-mac-imac` 하나만이라서). **권장 = B**, 승인만 있으면 된다.
  - 떼기: `gh api -X DELETE repos/CuriocityDevAi/storeport/actions/runners/21/labels/curiocity-mac`
  - 다시 달기: `gh api -X POST repos/CuriocityDevAi/storeport/actions/runners/21/labels -f 'labels[]=curiocity-mac'`

## 5. 줄 선 무거운 검사 (20:00:56Z)
| PR | 잡 | 기다리는 곳 |
|---|---|---|
| #692 (M2-1219-BK) | `heavy-mac-pos` · `heavy-mac-cd` | iMac light · 19:59:18Z 부터 |
| #685 (M0-1219-BG) | 무거운 잡은 아직 안 생김 · 앞 단계 `route` 등 3개가 대기 | iMac light · 19:54:25Z 부터 |
| #694 (M3-1219-BE) | 위와 같음 | iMac light · 19:59:46Z 부터 |

- #692 의 두 잡은 이름만 heavy 다. 실제 무거운 시험은 클라우드(`heavy-cloud`)가 돌리고, 이 잡은 iMac light 에서 도는 관문이다.
- **#685 가 50분 넘게 기다린 이유(한 줄)**: 하나뿐인 iMac heavy 를 main 의 `heavy-mac-pos` 가 48분 30초(18:48:38 ~ 19:37:08Z), 이어 main 의 `heavy-mac-cd` 가 4분(취소됨) 잡고 있었고, route 는 "앞에 1건"(한도 2)이라 클라우드로 넘기지 않았다.
- 그 결과 #685 의 `heavy-mac-pos` 는 18:50:23Z 에 줄 서서 19:41:27Z 에 시작했고(51분 대기) 19:45:45Z 에 성공했다. 그 뒤 새 push(fdf59b96)로 새 검사가 19:54Z 에 다시 줄을 섰다.
- 지금 막히는 곳은 무거운 줄이 아니라 **iMac light 한 대**다. 20:00:56Z 에 남은 잡 15개가 모두 light 대기였고, iMac heavy 는 비어 있었다.

## 6. 마무리
- PR 없음 · 코드/workflow/비밀값/배포 설정 변경 0 · LLM/WhatsApp/결제 호출 0. 바꾼 것은 러너 21번 라벨 하나와 변수 하나.
- 미검증: 변수 `off` 뒤 새로 도는 route 의 로그(light 줄에서 대기 중이라 아직 없음). 맥북이 언제 왜 offline 이 됐는지도 모른다.
- 이연 순증감: **+1** (새로 미룸 1 = `curiocity-mac` 라벨도 뗄지 승인 / 끝낸 미룬 것 0)
